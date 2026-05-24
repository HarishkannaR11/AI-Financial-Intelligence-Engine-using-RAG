"use client";

import React, { useState } from 'react';
import { FileUpload } from "./FileUpload";
import { ChatInterface } from "./ChatInterface";
import { InsightsPanel } from "./InsightsPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrainCircuit, Upload, MessageSquare, LineChart, FileText } from 'lucide-react';

export function Dashboard() {
  return (
    <div className="container mx-auto p-4 md:p-8 space-y-8">
      <header className="flex items-center justify-between pb-6 border-b">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <BrainCircuit className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Financial Intelligence Brain</h1>
            <p className="text-muted-foreground">RAG-powered Financial Analysis & Insights</p>
          </div>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <LineChart className="w-4 h-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="w-4 h-4" /> Data Ingestion
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> AI Assistant
          </TabsTrigger>
          <TabsTrigger value="inspector" className="flex items-center gap-2">
            <FileText className="w-4 h-4" /> RAG Inspector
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
