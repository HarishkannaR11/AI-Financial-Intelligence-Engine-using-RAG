from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import List
from pydantic import BaseModel
from services.rag_service import rag_service

router = APIRouter()

class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    answer: str
    sources: List[dict] = []

@router.post("/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    try:
        results = await rag_service.process_files(files)
        return {"message": "Files successfully processed", "details": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        response = await rag_service.query(request.query)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
