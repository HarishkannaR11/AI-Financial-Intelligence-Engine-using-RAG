from fastapi import UploadFile
from typing import List
import os
import shutil
from config import settings
from ingestion.pipeline import IngestionPipeline
from retrieval.query_engine import QueryEngine

class RAGService:
    def __init__(self):
        self.ingestion_pipeline = IngestionPipeline()
        self.query_engine = QueryEngine()
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    async def process_files(self, files: List[UploadFile]):
        results = []
        for file in files:
            file_path = os.path.join(settings.UPLOAD_DIR, file.filename)
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Process the file via pipeline
            result = await self.ingestion_pipeline.run(file_path)
            results.append({"filename": file.filename, "status": "success", "chunks": result})
        
        return results

    async def query_stream(self, question: str, session_id: str = None):
        async for chunk in self.query_engine.ask_stream(question, session_id):
            yield chunk

    def get_documents(self):
        return self.query_engine.vector_store.get_all_documents()
        
    def delete_document(self, doc_id: str):
        self.query_engine.vector_store.delete_document(doc_id)

rag_service = RAGService()
