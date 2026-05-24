import chromadb

client = chromadb.PersistentClient(path="./chroma_db")

collection = client.get_or_create_collection(
    name="financial_data"
)

collection.add(
    documents=[
        "Invoice from ABC Traders amount 45000 GST 8100"
    ],
    ids=["inv_1"]
)

results = collection.query(
    query_texts=["highest GST invoice"],
    n_results=1
)

print(results)