"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, User, Bot, Loader2, Sparkles, Database, Cpu } from 'lucide-react';
import { motion } from "framer-motion";

type Message = {
  role: 'user' | 'assistant';
  content: string;
  sources?: any[];
  metadata?: any;
};

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).substring(2, 15));
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMessage, session_id: sessionId }),
      });
      
      if (!response.body) throw new Error("No response body");
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = "";
      let metadata: any = {};
      let sources: any[] = [];
      
      setMessages(prev => [...prev, { role: 'assistant', content: "" }]);
      setIsLoading(false);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunkStr = decoder.decode(value);
        const lines = chunkStr.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              if (data.chunk) {
                assistantMessage += data.chunk;
              }
              if (data.metadata) {
                metadata = data.metadata;
                sources = data.metadata.sources || [];
              }
              
              setMessages(prev => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1] = {
                  role: 'assistant',
                  content: assistantMessage,
                  metadata: metadata,
                  sources: sources
                };
                return newMessages;
              });
            } catch (e) {
              console.error("Error parsing stream chunk", e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => {
        const newMessages = [...prev];
        if (newMessages[newMessages.length - 1].role === 'assistant' && !newMessages[newMessages.length - 1].content) {
            newMessages[newMessages.length - 1].content = 'Sorry, there was an error communicating with the backend API.';
        } else {
            newMessages.push({ role: 'assistant', content: 'Sorry, there was an error communicating with the backend API.' });
        }
        return newMessages;
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[700px]">
      <Card className="lg:col-span-2 flex flex-col h-full overflow-hidden bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-2xl shadow-indigo-900/10">
        <CardHeader className="bg-slate-900/80 pb-4 border-b border-slate-800/60">
          <CardTitle className="flex items-center gap-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            AI Financial Assistant
          </CardTitle>
          <CardDescription className="text-slate-400">Ask natural language questions about your financial data</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col p-0 overflow-hidden relative">
          <ScrollArea className="flex-1 p-4 z-10" ref={scrollRef}>
            <div className="space-y-4 pb-4">
              {messages.map((msg, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={i} 
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                      <Bot className="w-5 h-5 text-indigo-400" />
                    </div>
                  )}
                  <div className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${msg.role === 'user' ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-tr-none border border-indigo-400/30' : 'bg-slate-800/80 backdrop-blur-md rounded-tl-none border border-slate-700/50 text-slate-100'}`}>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    
                    {msg.metadata?.model_used && (
                      <div className="mt-2 mb-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/50 bg-background/50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300 w-fit">
                          <Cpu className="w-3 h-3" /> {msg.metadata.model_used}
                        </span>
                      </div>
                    )}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <p className="text-xs font-semibold flex items-center gap-1 mb-2">
                          <Database className="w-3 h-3" /> Sources ({msg.sources.length})
                        </p>
                        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                          {msg.sources.slice(0, 3).map((src: any, idx: number) => (
                            <div key={idx} className="text-[10px] bg-background/50 p-1.5 rounded border whitespace-nowrap">
                              {src.metadata?.source?.split('/').pop()?.split('\\').pop() || 'Document'}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 mt-1">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex gap-3 justify-start">
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                    <Bot className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="bg-slate-800/80 backdrop-blur-md rounded-2xl rounded-tl-none p-4 flex items-center gap-3 border border-slate-700/50">
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    <span className="text-sm text-slate-400 animate-pulse">Retrieving context & generating...</span>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          <div className="p-4 bg-slate-900/90 backdrop-blur-md border-t border-slate-800/60 z-20 relative">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input 
                value={input} 
                onChange={e => setInput(e.target.value)}
                placeholder="Ask about revenue, overdue invoices, unusual expenses..." 
                className="flex-1 rounded-full px-5 bg-slate-950/50 border-slate-700 focus-visible:ring-indigo-500"
                disabled={isLoading}
              />
              <Button type="submit" size="icon" className="rounded-full shrink-0 bg-indigo-500 hover:bg-indigo-600 shadow-md shadow-indigo-500/20" disabled={isLoading || !input.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg">
          <CardHeader className="pb-3 border-b border-slate-800/60">
            <CardTitle className="text-lg text-slate-200">Suggested Queries</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {[
              "What is the total overdue balance?",
              "Summarize Q4 revenue compared to Q1.",
              "List all transactions tagged as Office Supplies."
            ].map((q, i) => (
              <Button 
                key={i} 
                variant="outline" 
                className="w-full justify-start text-xs h-auto py-3 whitespace-normal text-left bg-slate-800/50 border-slate-700 hover:bg-indigo-500/10 hover:text-indigo-300 hover:border-indigo-500/30 transition-all"
                onClick={() => setInput(q)}
              >
                "{q}"
              </Button>
            ))}
          </CardContent>
        </Card>
        
        <Card className="bg-indigo-950/30 border-indigo-500/20 shadow-lg shadow-indigo-900/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
             <Database className="w-24 h-24" />
          </div>
          <CardHeader className="pb-3 relative z-10">
            <CardTitle className="text-lg flex items-center gap-2 text-indigo-300">
              <Database className="w-4 h-4" /> RAG Under the Hood
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
            <p className="text-xs text-slate-400 leading-relaxed">
              When you ask a question, the system embeds your query using <strong className="text-slate-200">Sentence Transformers</strong>, performs a vector search in <strong className="text-slate-200">ChromaDB</strong> with <strong className="text-indigo-400">BM25 Hybrid Retrieval</strong> to find the most relevant document chunks. It then reranks them using a <strong className="text-slate-200">Cross-Encoder</strong> and dynamically routes to <strong className="text-slate-200">Groq Llama 3.1</strong>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
