from langchain_text_splitters import RecursiveCharacterTextSplitter
from typing import List
from langchain_core.documents import Document

class FinancialChunker:
    def __init__(self):
        # We use a smaller chunk size for financial documents to keep specific line items together
        # and not lose context.
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=500,
            chunk_overlap=50,
            separators=["\n\n", "\n", " | ", ".", " "]
        )

    def chunk(self, documents: List[Document]) -> List[Document]:
        # For structured documents like CSVs, chunking might not be strictly necessary 
        # if each row is a chunk, but we apply it to handle large text fields or PDFs.
        chunked_docs = []
        for doc in documents:
            if doc.metadata.get("document_type") == "transaction_record":
                # Transaction records are typically small enough
                chunked_docs.append(doc)
            else:
                chunks = self.text_splitter.split_documents([doc])
                chunked_docs.extend(chunks)
        return chunked_docs
