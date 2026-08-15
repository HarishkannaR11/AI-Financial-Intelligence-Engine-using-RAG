from langchain_groq import ChatGroq
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import HumanMessage, AIMessage
import json
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser
from retrieval.vector_store import VectorStore
from sentence_transformers import CrossEncoder
from config import settings

class QueryEngine:
    def __init__(self):
        self.sessions = {}
        self.vector_store = VectorStore()
        # Retrieve top 10 for reranking
        self.retriever = self.vector_store.as_retriever(search_kwargs={"k": 10})
        self.cross_encoder = CrossEncoder('cross-encoder/ms-marco-MiniLM-L-6-v2')
        
        if settings.GROQ_API_KEY:
            self.llm_fast = ChatGroq(model_name="llama-3.1-8b-instant", temperature=0, groq_api_key=settings.GROQ_API_KEY)
            self.llm_reasoning = ChatGroq(model_name="llama-3.1-70b-versatile", temperature=0, groq_api_key=settings.GROQ_API_KEY)
        elif settings.OPENAI_API_KEY:
            self.llm_fast = ChatOpenAI(model="gpt-3.5-turbo", temperature=0, api_key=settings.OPENAI_API_KEY)
            self.llm_reasoning = ChatOpenAI(model="gpt-4o", temperature=0, api_key=settings.OPENAI_API_KEY)
        else:
            self.llm_fast = ChatGroq(model_name="llama-3.1-8b-instant", temperature=0, groq_api_key="dummy")
            self.llm_reasoning = ChatGroq(model_name="llama-3.1-70b-versatile", temperature=0, groq_api_key="dummy")
            
        system_prompt = (
            "You are a Financial Intelligence Assistant. "
            "Use the following pieces of retrieved financial context to answer the user's question. "
            "If you cannot find the answer in the context, say that you don't know based on the provided documents. "
            "Always be precise with numbers and financial figures.\n\n"
            "Context: {context}"
        )
        
        self.prompt = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            MessagesPlaceholder(variable_name="chat_history", optional=True),
            ("human", "{input}"),
        ])
        
        router_prompt = ChatPromptTemplate.from_messages([
            ("system", "You are a query router. Classify the user's query as either 'lookup' or 'reasoning'. "
                       "'lookup' is for finding specific facts or numbers. "
                       "'reasoning' is for aggregations, comparisons, or analysis. "
                       "Respond with ONLY the word 'lookup' or 'reasoning'."),
            ("human", "{query}")
        ])
        self.router_chain = router_prompt | self.llm_fast

    async def ask_stream(self, question: str, session_id: str = None):
        if not settings.OPENAI_API_KEY and not settings.GROQ_API_KEY:
            yield f"data: {json.dumps({'chunk': 'API Key (GROQ or OPENAI) is missing.'})}\n\n"
            return
            
        if session_id and session_id not in self.sessions:
            self.sessions[session_id] = []
            
        chat_history = self.sessions.get(session_id, [])[-10:] if session_id else []
        
        # 1. Route Query
        router_res = await self.router_chain.ainvoke({"query": question})
        router_text = router_res.content.strip().lower()
        query_type = "reasoning" if "reasoning" in router_text else "lookup"
        
        selected_llm = self.llm_reasoning if query_type == "reasoning" else self.llm_fast
        
        qa_chain = (
            RunnablePassthrough.assign(
                context=lambda x: "\n\n".join(doc.page_content for doc in x["context"])
            )
            | self.prompt
            | selected_llm
            | StrOutputParser()
        )
        
        # 2. Retrieve Documents
        # Pass the last Human message to retriever? No, just the question for simplicity as per requirements
        docs = self.retriever.invoke(question)
        
        # 3. Rerank Documents
        if docs:
            pairs = [[question, doc.page_content] for doc in docs]
            scores = self.cross_encoder.predict(pairs)
            
            doc_score_pairs = list(zip(docs, scores))
            doc_score_pairs.sort(key=lambda x: x[1], reverse=True)
            top_docs = [doc for doc, score in doc_score_pairs[:3]]
        else:
            top_docs = []
            
        sources = [{"content": doc.page_content, "metadata": doc.metadata} for doc in top_docs]
        
        # 4. Stream Answer
        metadata_sent = False
        full_answer = ""
        
        async for chunk in qa_chain.astream({"context": top_docs, "input": question, "chat_history": chat_history}):
            full_answer += chunk
            data = {"chunk": chunk}
            if not metadata_sent:
                data["metadata"] = {
                    "model_used": selected_llm.model_name if hasattr(selected_llm, "model_name") else selected_llm.model,
                    "query_type": query_type,
                    "sources": sources
                }
                metadata_sent = True
                
            yield f"data: {json.dumps(data)}\n\n"
            
        if session_id:
            self.sessions[session_id].extend([
                HumanMessage(content=question),
                AIMessage(content=full_answer)
            ])
            self.sessions[session_id] = self.sessions[session_id][-10:]
