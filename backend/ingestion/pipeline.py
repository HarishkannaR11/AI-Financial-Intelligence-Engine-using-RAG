import os
from parsing.pdf_parser import PDFParser
from parsing.csv_parser import CSVParser
from chunking.financial_chunker import FinancialChunker
from retrieval.vector_store import VectorStore

class IngestionPipeline:
    def __init__(self):
        self.pdf_parser = PDFParser()
        self.csv_parser = CSVParser()
        self.chunker = FinancialChunker()
        self.vector_store = VectorStore()

    async def run(self, file_path: str):
        ext = os.path.splitext(file_path)[1].lower()
        
        # 1. Parse Document
        if ext == '.pdf':
            docs = self.pdf_parser.parse(file_path)
        elif ext in ['.csv', '.xlsx']:
            docs = self.csv_parser.parse(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}")
            
        # 2. Chunk Documents
        chunks = self.chunker.chunk(docs)
        
        # 3. Store in Vector DB
        if chunks:
            self.vector_store.add_documents(chunks)
            
        return len(chunks)
