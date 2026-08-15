import os
import chromadb
from typing import List
from langchain_community.vectorstores import Chroma
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.retrievers import BM25Retriever
from langchain.retrievers import EnsembleRetriever
from config import settings

class VectorStore:
    def __init__(self):
        self.all_documents = []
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
        
        # Load existing documents for BM25
        existing_docs = self.vectorstore.get()
        if existing_docs and existing_docs.get("documents"):
            for doc, met in zip(existing_docs["documents"], existing_docs["metadatas"]):
                self.all_documents.append(Document(page_content=doc, metadata=met))

    def add_documents(self, documents: List[Document]):
        # Keep track of all documents for BM25
        self.all_documents.extend(documents)
        
        # Store in chunks to prevent overload
        batch_size = 100
        for i in range(0, len(documents), batch_size):
            batch = documents[i:i + batch_size]
            self.vectorstore.add_documents(batch)

    def as_retriever(self, search_kwargs=None):
        if search_kwargs is None:
            search_kwargs = {"k": 5}
            
        chroma_retriever = self.vectorstore.as_retriever(search_kwargs=search_kwargs)
        
        # If no documents have been added yet, just return chroma retriever to avoid BM25 errors
        if not self.all_documents:
            return chroma_retriever
            
        bm25_retriever = BM25Retriever.from_documents(self.all_documents)
        bm25_retriever.k = search_kwargs.get("k", 5)
        
        ensemble_retriever = EnsembleRetriever(
            retrievers=[bm25_retriever, chroma_retriever],
            weights=[0.5, 0.5]
        )
        return ensemble_retriever
        
    def get_all_documents(self):
        docs = self.vectorstore.get()
        return docs
        
    def delete_document(self, source: str):
        self.vectorstore._collection.delete(where={"source": source})
        # Rebuild BM25 documents
        self.all_documents = [doc for doc in self.all_documents if doc.metadata.get("source") != source]
