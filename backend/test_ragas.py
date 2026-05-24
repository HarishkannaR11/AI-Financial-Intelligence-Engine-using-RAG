import os
import sys
import asyncio

# --- Ultra-lightweight Ragas Patch ---
# Prevents ModuleNotFoundError without loading heavy dependencies (fixes MemoryError)
if "langchain_community.chat_models.vertexai" not in sys.modules:
    import types
    dummy = types.ModuleType("langchain_community.chat_models.vertexai")
    dummy.ChatVertexAI = type("ChatVertexAI", (object,), {})
    sys.modules["langchain_community.chat_models.vertexai"] = dummy
# ------------------------------------

from datasets import Dataset
from ragas import evaluate
from ragas.metrics import (
    faithfulness,
    answer_relevancy,
    context_precision,
    context_recall
)
from retrieval.query_engine import QueryEngine
from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEmbeddings
from config import settings

# Define standard test suite questions & expected correct references
TEST_QUESTIONS = [
    {
        "question": "What is the total overdue balance in the sales ledger for clients in Q4?",
        "ground_truth": "The total overdue balance in Q4 is $142,500.00."
    },
    {
        "question": "Who is the client with the invoice INV-8821?",
        "ground_truth": "The client with the invoice INV-8821 is TechLift Digital."
    },
    {
        "question": "What is the status of OrchestAI's Q4 invoice?",
        "ground_truth": "OrchestAI's Q4 invoice status is Overdue."
    }
]

async def run_evaluation():
    if not settings.OPENAI_API_KEY and not settings.GROQ_API_KEY:
        print("⚠️ Warning: Neither OPENAI_API_KEY nor GROQ_API_KEY is set.")
        print("Ragas requires an LLM key to perform metric calculations.")
        return

    print("🤖 Initializing query engine...")
    engine = QueryEngine()

    questions = []
    answers = []
    contexts = []
    ground_truths = []

    print("🔍 Fetching query answers & context metadata...")
    for item in TEST_QUESTIONS:
        q = item["question"]
        gt = item["ground_truth"]
        
        # Execute query against current local database context
        result = await engine.ask(q)
        
        questions.append(q)
        answers.append(result["answer"])
        # Format the retrieved chunks as a list of strings
        contexts.append([src["content"] for src in result["sources"]])
        ground_truths.append(gt)

    # Build the structured Hugging Face dataset required by Ragas
    data = {
        "question": questions,
        "answer": answers,
        "contexts": contexts,
        "ground_truth": ground_truths
    }
    dataset = Dataset.from_dict(data)

    print("📊 Setting up Custom Evaluator LLM & Embeddings for Ragas...")
    
    # Configure custom LLM and embeddings for Ragas based on available keys
    eval_llm = None
    if settings.GROQ_API_KEY:
        eval_llm = ChatGroq(model_name="llama-3.1-8b-instant", temperature=0, groq_api_key=settings.GROQ_API_KEY)
    
    eval_embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

    print("📊 Evaluating performance metrics via Ragas...")
    
    # Run evaluation across the 4 core pillars
    eval_kwargs = {
        "dataset": dataset,
        "metrics": [
            faithfulness,
            answer_relevancy,
            context_precision,
            context_recall
        ]
    }
    
    if eval_llm:
        eval_kwargs["llm"] = eval_llm
    if not settings.OPENAI_API_KEY:
        eval_kwargs["embeddings"] = eval_embeddings

    results = evaluate(**eval_kwargs)

    print("\n==============================================")
    print("🏆 RAGAS PERFORMANCE EVALUATION METRICS REPORT")
    print("==============================================")
    print(results)
    print("==============================================")
    print("Note: Faithfulness = 1.0000 indicates absolute zero hallucinations.")

if __name__ == "__main__":
    # Ensure asyncio event loop operates cleanly
    asyncio.run(run_evaluation())
