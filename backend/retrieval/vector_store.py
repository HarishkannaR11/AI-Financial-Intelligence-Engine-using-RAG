import os
import chromadb
from typing import List
from langchain_community.vectorstores import Chroma
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings
from langchain_huggingface import HuggingFaceEmbeddings
from config import settings

class VectorStore:
    def __init__(self):
        # We use Sentence Transformers for local, free embeddings if no OpenAI key
        if settings.OPENAI_API_KEY:
            self.embeddings = OpenAIEmbeddings(api_key=settings.OPENAI_API_KEY)
        else:
            self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
            
        # Ensure Chroma DB directory exists
        os.makedirs(settings.CHROMA_DB_DIR, exist_ok=True)
        
        self.vectorstore = Chroma(
            collection_name="financial_docs",
            embedding_function=self.embeddings,
            persist_directory=settings.CHROMA_DB_DIR
        )

    def add_documents(self, documents: List[Document]):
        # Store in chunks to prevent overload
        batch_size = 100
        for i in range(0, len(documents), batch_size):
            batch = documents[i:i + batch_size]
            self.vectorstore.add_documents(batch)

    def as_retriever(self, search_kwargs=None):
        if search_kwargs is None:
            search_kwargs = {"k": 5}
        return self.vectorstore.as_retriever(search_kwargs=search_kwargs)
