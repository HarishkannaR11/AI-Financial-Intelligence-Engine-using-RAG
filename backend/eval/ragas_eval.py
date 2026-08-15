import os
import sys
import json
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
from ragas.metrics.collections import (
    faithfulness,
    answer_relevancy,
    context_precision,
    context_recall
)

# Add parent directory to path to import backend modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from retrieval.query_engine import QueryEngine
from langchain_groq import ChatGroq
from langchain_huggingface import HuggingFaceEmbeddings
from config import settings

async def run_evaluation():
    if not settings.OPENAI_API_KEY and not settings.GROQ_API_KEY:
        print("⚠️ Warning: Neither OPENAI_API_KEY nor GROQ_API_KEY is set.")
        print("Ragas requires an LLM key to perform metric calculations.")
        sys.exit(1)

    print("🤖 Initializing query engine...")
    engine = QueryEngine()

    questions = []
    answers = []
    contexts = []
    ground_truths = []

    test_file_path = os.path.join(os.path.dirname(__file__), 'test_questions.json')
    with open(test_file_path, 'r') as f:
        test_questions = json.load(f)

    print("🔍 Fetching query answers & context metadata...")
    for item in test_questions:
        q = item["question"]
        gt = item["ground_truth"]
        
        # We need to collect the streamed response
        full_answer = ""
        context_docs = []
        
        async for chunk in engine.ask_stream(q):
            if chunk.startswith("data: "):
                try:
                    data = json.loads(chunk[6:])
                    if data.get("chunk"):
                        full_answer += data["chunk"]
                    if data.get("metadata") and data["metadata"].get("sources"):
                        context_docs = [src["content"] for src in data["metadata"]["sources"]]
                except json.JSONDecodeError:
                    pass
        
        questions.append(q)
        answers.append(full_answer)
        contexts.append(context_docs)
        ground_truths.append(gt)

    data = {
        "question": questions,
        "answer": answers,
        "contexts": contexts,
        "ground_truth": ground_truths
    }
    dataset = Dataset.from_dict(data)

    print("📊 Setting up Custom Evaluator LLM & Embeddings for Ragas...")
    
    eval_llm = None
    if settings.GROQ_API_KEY:
        eval_llm = ChatGroq(model_name="llama-3.1-8b-instant", temperature=0, groq_api_key=settings.GROQ_API_KEY)
    
    eval_embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

    print("📊 Evaluating performance metrics via Ragas...")
    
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

    # Check faithfulness threshold
    faithfulness_score = results.get("faithfulness", 0)
    print(f"Faithfulness Score: {faithfulness_score}")
    
    if faithfulness_score < 0.85:
        print("❌ Evaluation failed: Faithfulness is below 0.85 threshold.")
        sys.exit(1)
    else:
        print("✅ Evaluation passed: Faithfulness is >= 0.85.")
        sys.exit(0)

if __name__ == "__main__":
    asyncio.run(run_evaluation())
