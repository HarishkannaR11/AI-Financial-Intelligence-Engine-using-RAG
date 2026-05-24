from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import chromadb

app = FastAPI(title="Financial RAG API")

# Initialize Local ChromaDB
client = chromadb.PersistentClient(path="./chroma_db")

# Create or load the collection
collection = client.get_or_create_collection(name="financial_data")

class DocumentRequest(BaseModel):
    text: str
    metadata: dict = {}
    doc_id: str

class QueryRequest(BaseModel):
    query: str
    n_results: int = 2

@app.get("/")
def root():
    return {"message": "Financial RAG API is running"}

@app.post("/ingest")
def ingest_document(req: DocumentRequest):
    try:
        collection.add(
            documents=[req.text],
            metadatas=[req.metadata],
            ids=[req.doc_id]
        )
        return {"message": f"Successfully ingested document {req.doc_id}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/query")
def query_documents(req: QueryRequest):
    try:
        results = collection.query(
            query_texts=[req.query],
            n_results=req.n_results
        )
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
