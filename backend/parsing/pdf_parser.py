import pdfplumber
from typing import List, Dict, Any
from langchain_core.documents import Document

class PDFParser:
    def parse(self, file_path: str) -> List[Document]:
        documents = []
        with pdfplumber.open(file_path) as pdf:
            for i, page in enumerate(pdf.pages):
                text = page.extract_text()
                if text:
                    # Basic metadata extraction can happen here
                    metadata = {
                        "source": file_path,
                        "page": i + 1,
                        "document_type": "pdf_invoice" # Assuming invoices for MVP
                    }
                    doc = Document(page_content=text, metadata=metadata)
                    documents.append(doc)
        return documents
