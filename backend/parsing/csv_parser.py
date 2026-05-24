import pandas as pd
from typing import List
from langchain_core.documents import Document

class CSVParser:
    def parse(self, file_path: str) -> List[Document]:
        docs = []
        # Support both CSV and Excel
        if file_path.endswith('.csv'):
            df = pd.read_csv(file_path)
        else:
            df = pd.read_excel(file_path)
            
        # Convert each row to a document with financial context
        for index, row in df.iterrows():
            content = " | ".join([f"{col}: {val}" for col, val in row.items() if pd.notna(val)])
            metadata = {
                "source": file_path,
                "row": index,
                "document_type": "transaction_record"
            }
            # Adding row data to metadata for structured filtering
            for col, val in row.items():
                if pd.notna(val):
                    metadata[str(col)] = str(val)
                    
            docs.append(Document(page_content=content, metadata=metadata))
            
        return docs
