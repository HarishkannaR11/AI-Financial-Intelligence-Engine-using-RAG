from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from api.routes import router
from services.rag_service import rag_service
from monitor.cost_tracker import init_db
from datetime import datetime
import traceback
import logging
import os

# Setup error logging
os.makedirs("logs", exist_ok=True)
logging.basicConfig(
    filename="logs/errors.log",
    level=logging.ERROR,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Initialize monitor db
init_db()

app = FastAPI(title="Financial Intelligence Brain API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global Exception: {str(exc)}\n{traceback.format_exc()}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "An internal server error occurred.",
            "type": exc.__class__.__name__,
            "timestamp": datetime.utcnow().isoformat()
        }
    )

app.include_router(router, prefix="/api")

@app.get("/health")
async def health_check():
    vector_db_connected = False
    documents_indexed = 0
    try:
        if rag_service.query_engine and rag_service.query_engine.vector_store:
            db_data = rag_service.query_engine.vector_store.vectorstore.get()
            if db_data and "ids" in db_data:
                documents_indexed = len(db_data["ids"])
                vector_db_connected = True
    except Exception as e:
        logger.error(f"Health check vector DB error: {str(e)}")
        
    return {
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat(),
        "vector_db_connected": vector_db_connected,
        "documents_indexed": documents_indexed
    }

@app.get("/")
async def root():
    return {"message": "Financial Intelligence API is running"}
