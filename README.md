# Financial Intelligence Brain

This is a production-style prototype for a Financial Intelligence System focused on Retrieval-Augmented Generation (RAG) for financial data.

## Project Structure

```text
H:\RAG\
├── frontend/             # Next.js 15, Tailwind, shadcn/ui
│   ├── src/
│   │   ├── app/          # App router pages
│   │   └── components/   # React components (Chat, Insights, Upload)
│   └── package.json
└── backend/              # FastAPI, LangChain, ChromaDB
    ├── api/              # API routes
    ├── chunking/         # Financial-context-aware chunking
    ├── embeddings/       # Embedding models configuration
    ├── ingestion/        # Document ingestion pipeline
    ├── parsing/          # PDF, CSV, Excel parsers
    ├── retrieval/        # Vector store & Query Engine
    ├── services/         # Core business logic
    ├── .env              # Environment variables
    └── main.py           # Entry point
```

## How to Run

### Backend (FastAPI + LangChain)
1. Open a terminal and navigate to `backend/`
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Create a `.env` file in the `backend/` folder and add your API keys:
   ```env
   OPENAI_API_KEY=your_openai_api_key
   ```
   *(If you omit the key, it will use local HuggingFace embeddings via `sentence-transformers`, but the generation part will need a dummy key or a local LLM).*
4. Run the backend server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### Frontend (Next.js 15)
1. Open a new terminal and navigate to `frontend/`
2. Install dependencies (already installed during setup):
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Access the dashboard at [http://localhost:3000](http://localhost:3000).

## RAG Architecture & Engineering Focus

This project is built to demonstrate **RAG Engineering** applied to financial contexts.

### 1. Document Ingestion & Parsing
- **PDFs**: Uses `pdfplumber` to extract text from invoices line-by-line.
- **CSVs/Excel**: Uses `pandas` to read transaction records. Crucially, each row is formatted into a text string while **preserving column metadata**. This allows us to inject structured metadata into the vector store.

### 2. Chunking Strategy
- Financial documents require specialized chunking. A naive 1000-character split might break a table row or an invoice line item in half.
- We use a `RecursiveCharacterTextSplitter` with smaller `chunk_size` (500) and strict separators (`["\n\n", "\n", " | ", ".", " "]`).
- Structured tabular data (CSV rows) are treated as single chunks to preserve the integrity of a transaction record.

### 3. Vector DB & Embeddings
- We utilize **ChromaDB** for local vector storage, ensuring sensitive financial data doesn't unnecessarily leak to cloud providers unless intended.
- **Sentence Transformers** (`all-MiniLM-L6-v2`) act as a free, local fallback for embeddings, while OpenAI handles production-grade semantic search when the key is provided.

### 4. Retrieval & Insight Generation
- The `QueryEngine` builds a stuff-documents chain.
- The retrieval searches the vector DB using `search_kwargs={"k": 5}` to find the top 5 most semantically relevant chunks.
- The system prompt enforces strict financial accuracy, telling the LLM to refuse answers if context is insufficient.

### 5. Frontend Analytics Dashboard
- Built with **Next.js 15** and **Tailwind CSS**.
- Recharts is used for dynamic financial visualizations.
- **shadcn/ui** provides a polished, accessible, and responsive interface mimicking a modern SaaS AI platform.
