from langchain_groq import ChatGroq
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_classic.chains.combine_documents import create_stuff_documents_chain
from langchain_classic.chains import create_retrieval_chain
from retrieval.vector_store import VectorStore
from config import settings

class QueryEngine:
    def __init__(self):
        self.vector_store = VectorStore()
        self.retriever = self.vector_store.as_retriever(search_kwargs={"k": 5})
        
        if settings.GROQ_API_KEY:
            self.llm = ChatGroq(model_name="llama-3.1-8b-instant", temperature=0, groq_api_key=settings.GROQ_API_KEY)
        elif settings.OPENAI_API_KEY:
            self.llm = ChatOpenAI(model="gpt-3.5-turbo", temperature=0, api_key=settings.OPENAI_API_KEY)
        else:
            self.llm = ChatGroq(model_name="llama-3.1-8b-instant", temperature=0, groq_api_key="dummy")
            
        system_prompt = (
            "You are a Financial Intelligence Assistant. "
            "Use the following pieces of retrieved financial context to answer the user's question. "
            "If you cannot find the answer in the context, say that you don't know based on the provided documents. "
            "Always be precise with numbers and financial figures.\n\n"
            "Context: {context}"
        )
        
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            ("human", "{input}"),
        ])
        
        self.qa_chain = create_stuff_documents_chain(self.llm, self.prompt)
        self.rag_chain = create_retrieval_chain(self.retriever, self.qa_chain)

    async def ask(self, question: str):
        if not settings.OPENAI_API_KEY and not settings.GROQ_API_KEY:
             return {
                "answer": "API Key (GROQ or OPENAI) is missing. Please add it to the .env file. "
                          "For this prototype, it's required for generation, though embeddings use local models.",
                "sources": []
            }
            
        response = self.rag_chain.invoke({"input": question})
        
        sources = []
        for doc in response.get("context", []):
            sources.append({
                "content": doc.page_content,
                "metadata": doc.metadata
            })
            
        return {
            "answer": response["answer"],
            "sources": sources
        }
