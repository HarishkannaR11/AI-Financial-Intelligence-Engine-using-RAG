# 🧠 Deep Dive: RAG Architecture, Execution Flow & Technical Stack

This document provides a highly technical, rigorous exploration of the **AI-Driven Financial Intelligence Engine's** architecture, core RAG mechanics, system data flows, and technical stack details.

---

## 1. The Technology Stack: Engineered for Speed and Precision

The technical stack is deliberately divided into three primary layers: **In-Browser Analytical UX**, **Asynchronous API Middleware**, and the **AI Orchestration & Persistence Engine**.

```text
 ┌─────────────────────────────────────────────────────────────┐
 │                 FRONTEND: Next.js 15 & React                │
 │    [Dynamic Dashboard] ──> [Recharts UI] ──> [Chat View]     │
 └──────────────┬───────────────────────────────▲──────────────┘
                │ HTTP POST                     │ JSON
                │ multipart/form-data           │ Response
 ┌──────────────▼───────────────────────────────┴──────────────┐
 │                  BACKEND: FastAPI API Server                │
 │    [/api/upload Router]             [/api/chat Router]       │
 └──────────────┬───────────────────────────────▲──────────────┘
                │ Internal Method Call          │ Context Injection
 ┌──────────────▼───────────────────────────────┴──────────────┐
 │                RAG ORCHESTRATION & RETRIEVAL                │
 │  ┌───────────────────────┐       ┌───────────────────────┐  │
 │  │    Ingestion &        │       │     Query Engine      │  │
 │  │    Parsing Pipeline   │       │   (LangChain RAG)     │  │
 │  └───────────┬───────────┘       └───────────▲───────────┘  │
 │              │ Write                         │ Query (k=5)  │
 │  ┌───────────▼───────────┐       ┌───────────┴───────────┐  │
 │  │  Embeddings Adapter   │       │   ChromaDB Vector     │  │
 │  │  (OpenAI / Local HF)  ├──────>│   Persistent Store    │  │
 │  └───────────────────────┘       └───────────────────────┘  │
 └─────────────────────────────────────────────────────────────┘
```

### A. Backend API & Ingestion Engine
* **FastAPI**: Used as the asynchronous API framework. FastAPI operates on ASGI (Asynchronous Server Gateway Interface) standards, yielding high concurrent request performance matching Go and Node.js. It natively integrates **Pydantic v2** for immediate type-safe request parsing, strict data validation, and clean Swagger/OpenAPI runtime schema generation.
* **LangChain Ecosystem**: Operates as the general abstract runtime for prompt templates, chat histories, document wrappers, and retrieval execution. It leverages `create_retrieval_chain` and `create_stuff_documents_chain` to construct reliable prompt-context assemblies.
* **File Parsers**:
  * `pdfplumber`: Unlike standard OCR or pure PDF string extractors (which split text columns across physical pages), `pdfplumber` analyzes exact text block boundaries and coordinates, allowing extraction of table objects line-by-line while maintaining visual flow.
  * `pandas`: Handles structural CSV/XLSX ingestion. Pandas treats files as mathematical series data, preserving spatial relationships (cells, columns, index offsets) and enabling metadata mapping.

### B. Embedding & Indexing Layer
* **ChromaDB**: An embedded vector store designed for AI development. It stores vectorized data persistently using a local SQLite backing store and handles fast vector search algorithms via HNSW (Hierarchical Navigable Small World) indices.
* **Dual Embeddings Strategy**:
  1. **Production (OpenAI Embeddings)**: Utilizes `text-embedding-3-small` (1536-dimensional float vector representation), optimizing high-dimensional semantic clustering.
  2. **Local Fallback (Sentence-Transformers)**: Runs `all-MiniLM-L6-v2` locally via HuggingFace embeddings. It outputs 384-dimensional dense vectors using cosine similarity distance calculations, operating entirely on CPU with a minimal memory footprint.

### C. Large Language Models (LLM Interface)
* **Groq Cloud Infrastructure**: Integrates **Llama 3.1 (8B & 70B)** models. Groq’s custom LPU (Language Processing Unit) architecture generates responses with extremely low time-to-first-token (TTFT) rates, allowing near-instantaneous streaming.
* **OpenAI (GPT-3.5-Turbo / GPT-4o-mini)**: Serves as a reasoning-heavy alternative, executing dense financial parsing, multi-step math calculations, and transaction reconciliation.

### D. Frontend Interface
* **Next.js 15 & React 19**: Modern layout construction with Next.js App Router for optimal rendering splitting.
* **Framer Motion**: Manages state-based visual transition animations (e.g., dynamic chat rendering, upload completion flashes).
* **Recharts**: Builds dynamic, responsive visual interfaces representing financial data trends parsed directly out of natural language document contexts.

---

## 2. Granular Step-by-Step RAG Execution Flow

Here is a step-by-step trace of what happens to your data, from file upload to chat response.

### 🔄 Flow A: The Data Ingestion Pipeline
```mermaid
sequenceDiagram
    autonumber
    actor User as User / Frontend UI
    participant API as FastAPI Gateway
    participant Pipe as Ingestion Pipeline
    participant Parser as Parser Module
    participant Chunker as Financial Chunker
    participant Embed as Embeddings Adapter
    participant DB as ChromaDB Index

    User->>API: POST /api/upload (Multipart Files)
    API->>API: Write file securely to backend/uploads/
    API->>Pipe: run(file_path)
    
    alt File is .pdf
        Pipe->>Parser: PDFParser.parse()
        Parser->>Parser: Extract text page-by-page using pdfplumber
        Parser-->>Pipe: List[Document] with source & page metadata
    else File is .csv or .xlsx
        Pipe->>Parser: CSVParser.parse()
        Parser->>Parser: Load table using Pandas
        Parser->>Parser: Format each row: "ColA: ValA | ColB: ValB"
        Parser->>Parser: Load cell values into metadata dictionary
        Parser-->>Pipe: List[Document] with row-level cell metadata
    end

    Pipe->>Chunker: chunk(documents)
    alt document_type == "transaction_record"
        Chunker->>Chunker: Keep row document whole (No splitting)
    else document_type == "pdf_invoice"
        Chunker->>Chunker: RecursiveCharacterTextSplitter (Size: 500, Overlap: 50)
    end
    Chunker-->>Pipe: List[Document] (Optimized Chunks)

    Pipe->>Embed: Embed chunks (OpenAI or local all-MiniLM-L6-v2)
    Embed-->>DB: Add vectorized documents + metadata to Chroma collection
    DB-->>User: HTTP 200 (File ingested, total chunks calculated)
```

---

### 💬 Flow B: Query & Conversational Retrieval
```mermaid
sequenceDiagram
    autonumber
    actor User as User / Frontend UI
    participant API as FastAPI Gateway
    participant RAG as LangChain RAG Chain
    participant DB as ChromaDB Index
    participant LLM as LLM Engine (Groq/OpenAI)

    User->>API: POST /api/chat { "query": "Find total Q4 revenue" }
    API->>RAG: rag_chain.invoke({ "input": query })
    
    RAG->>DB: Query vector space (Top 5 matches using cosine similarity)
    DB-->>RAG: Return 5 closest Document Chunks (Text + Metadata)
    
    RAG->>RAG: Format system prompt template (Inject context chunks)
    RAG->>LLM: Send structured prompt (Context + User Question)
    
    Note over LLM: Evaluates text details.<br/>If information is missing, refuses to answer<br/>to prevent hallucination.
    
    LLM-->>RAG: Return generated, validated text response
    RAG-->>API: Return response schema (answer + source locations)
    API-->>User: HTTP 200 (JSON answer with interactive source references)
```

---

## 3. Core RAG Strategies (Why this is not a basic RAG)

### I. Tabular Preservation Strategy
In simple RAG systems, loading a CSV splits cell strings arbitrarily. If a system chunks text by index length, row items will get disconnected from their headers:
```text
Row 1: Date=2026-05-24, ID=INV-88, Client=TechLift, Balance=85000, Status=Overdue
```
If chunked naively, the text might split right after `Client=Tech`, causing the retrieval of `Lift, Balance=85000` to lose the context of the client name entirely.

**Our Engine's Solution**:
Our `CSVParser` treats each tabular row as a **discrete document**.
1. It flattens the row into a structured, descriptive text format:
   ```text
   source: uploads/sales_ledger.csv | row: 42 | InvoiceID: INV-8821 | Client: TechLift Digital | Balance: 85000 | Quarter: Q4 | Status: Overdue
   ```
2. It assigns **every key-value pair as a top-level metadata field**:
   ```json
   {
     "source": "uploads/sales_ledger.csv",
     "row": 42,
     "InvoiceID": "INV-8821",
     "Client": "TechLift Digital",
     "Balance": "85000",
     "Quarter": "Q4",
     "Status": "Overdue"
   }
   ```
This dual-injection process preserves structural clarity for semantic vectorization while enabling precise backend metadata filtering.

### II. Financial Guardrail Prompts
The `QueryEngine` enforces strict prompt instructions to prevent model hallucinations:
```text
You are a Financial Intelligence Assistant.
Use the following pieces of retrieved financial context to answer the user's question.
If you cannot find the answer in the context, say that you don't know based on the provided documents.
Always be precise with numbers and financial figures.
```
By binding the model to the context, we prevent the LLM from trying to guess missing numbers or extrapolating balance balances that do not exist inside the uploaded database logs.

### III. Performance Optimized Batching
Large files (e.g., ledgers with thousands of rows) can crash vector DB connection channels when written concurrently.
Our engine runs a batching loop inside `VectorStore`:
```python
batch_size = 100
for i in range(0, len(documents), batch_size):
    batch = documents[i:i + batch_size]
    self.vectorstore.add_documents(batch)
```
This restricts the connection footprint, prevents thread blocking, and maintains low memory footprints during heavy ingestion routines.
