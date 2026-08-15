from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from typing import List, Optional
from pydantic import BaseModel
import json
import re
from fastapi import Request
from services.rag_service import rag_service
from monitor.cost_tracker import log_usage, get_usage_summary

router = APIRouter()

class ChatRequest(BaseModel):
    query: str
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    answer: str
    sources: List[dict] = []
    metadata: dict = {}

@router.post("/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    if len(files) > 5:
        raise HTTPException(status_code=400, detail="Maximum 5 files allowed per upload")
        
    allowed_extensions = {".pdf", ".csv", ".xlsx"}
    for file in files:
        ext = "." + file.filename.split(".")[-1].lower() if "." in file.filename else ""
        if ext not in allowed_extensions:
            raise HTTPException(status_code=400, detail=f"File extension {ext} not allowed. Only .pdf, .csv, .xlsx are supported.")
            
        # Check size without loading entirely into memory
        file.file.seek(0, 2)
        size = file.file.tell()
        file.file.seek(0)
        if size > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail=f"File {file.filename} exceeds maximum size of 10MB.")

    try:
        results = await rag_service.process_files(files)
        return {"message": "Files successfully processed", "details": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat")
async def chat(request: ChatRequest, req: Request):
    try:
        # Sanitize query
        query = re.sub(r'<[^>]*>', '', request.query).strip()
        if not query:
            raise HTTPException(status_code=400, detail="Query cannot be empty.")
        if len(query) > 500:
            raise HTTPException(status_code=400, detail="Query exceeds maximum length of 500 characters.")
        
        request.query = query
        async def token_tracking_stream():
            input_tokens = len(request.query.split()) * 1.3
            output_tokens = 0
            model_used = "unknown"
            
            async for chunk in rag_service.query_stream(request.query, request.session_id):
                if chunk.startswith("data: "):
                    try:
                        data = json.loads(chunk[6:])
                        if data.get("chunk"):
                            output_tokens += len(data["chunk"].split()) * 1.3
                        if data.get("metadata") and data["metadata"].get("model_used"):
                            model_used = data["metadata"]["model_used"]
                    except:
                        pass
                yield chunk
            
            # Log usage when stream completes
            ip_address = req.client.host if req.client else "unknown"
            log_usage(
                ip_address=ip_address,
                model=model_used,
                input_tokens=int(input_tokens),
                output_tokens=int(output_tokens)
            )

        return StreamingResponse(
            token_tracking_stream(),
            media_type="text/event-stream"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/usage/summary")
async def usage_summary():
    try:
        return get_usage_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/documents")
async def get_documents():
    try:
        return rag_service.get_documents()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str):
    try:
        rag_service.delete_document(doc_id)
        return {"message": f"Document {doc_id} deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
