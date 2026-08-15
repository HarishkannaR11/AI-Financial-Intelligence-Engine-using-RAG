"use client";

import React, { useState } from 'react';
import { FileUpload } from "./FileUpload";
import { ChatInterface } from "./ChatInterface";
import { InsightsPanel } from "./InsightsPanel";
import { DocumentList } from "./DocumentList";
import { AdminPanel } from "./AdminPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrainCircuit, Upload, MessageSquare, LineChart, FileText, Database, Shield } from 'lucide-react';

export function Dashboard() {
  return (
    <div className="container mx-auto max-w-6xl p-4 md:p-8 space-y-8 animate-in fade-in duration-700">
      <header className="flex items-center justify-between pb-8 pt-4 border-b border-slate-800/60">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg shadow-indigo-500/20">
            <BrainCircuit className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-100 to-slate-400">
              Financial Intelligence Brain
            </h1>
            <p className="text-slate-400 mt-1 font-medium">RAG-powered Financial Analysis & Insights</p>
          </div>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-8">
        <TabsList className="grid w-full grid-cols-5 lg:w-[850px] h-14 bg-slate-900/50 backdrop-blur-md border border-slate-800/50 rounded-2xl p-1">
          <TabsTrigger value="overview" className="flex items-center gap-2 rounded-xl data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-400 data-[state=active]:shadow-none transition-all">
            <LineChart className="w-4 h-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="upload" className="flex items-center gap-2 rounded-xl data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-400 data-[state=active]:shadow-none transition-all">
            <Upload className="w-4 h-4" /> Ingestion
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-2 rounded-xl data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-400 data-[state=active]:shadow-none transition-all">
            <MessageSquare className="w-4 h-4" /> AI Chat
          </TabsTrigger>
          <TabsTrigger value="documents" className="flex items-center gap-2 rounded-xl data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-400 data-[state=active]:shadow-none transition-all">
            <Database className="w-4 h-4" /> Documents
          </TabsTrigger>
          <TabsTrigger value="admin" className="flex items-center gap-2 rounded-xl data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-400 data-[state=active]:shadow-none transition-all">
            <Shield className="w-4 h-4" /> Admin
          </TabsTrigger>
          <TabsTrigger value="inspector" className="items-center gap-2 rounded-xl data-[state=active]:bg-indigo-500/10 data-[state=active]:text-indigo-400 data-[state=active]:shadow-none transition-all hidden">
            <FileText className="w-4 h-4" /> Inspector
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <InsightsPanel />
        </TabsContent>

        <TabsContent value="upload">
          <FileUpload />
        </TabsContent>

        <TabsContent value="chat">
          <ChatInterface />
        </TabsContent>

        <TabsContent value="documents">
          <DocumentList />
        </TabsContent>

        <TabsContent value="admin">
          <AdminPanel />
        </TabsContent>

        <TabsContent value="inspector">
          <div className="p-8 border rounded-xl bg-card text-card-foreground shadow-sm">
            <h2 className="text-2xl font-semibold mb-4">Retrieval Debugger</h2>
            <p className="text-muted-foreground mb-4">
              Upload documents and query them to see vector search results, semantic scores, and chunk boundaries.
            </p>
            <div className="bg-muted/50 p-6 rounded-lg border text-sm font-mono">
              [RAG Pipeline Details will appear here after a query]
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
