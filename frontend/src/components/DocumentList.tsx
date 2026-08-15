"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, FileText, Loader2, Database } from 'lucide-react';

export function DocumentList() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/documents');
      const data = await response.json();
      
      // Process chunks into unique documents
      const docsMap = new Map();
      if (data && data.metadatas && data.documents) {
        data.metadatas.forEach((meta: any, idx: number) => {
          const source = meta.source;
          if (!source) return;
          if (!docsMap.has(source)) {
            docsMap.set(source, {
              id: source,
              filename: source.split('/').pop()?.split('\\').pop() || 'Unknown File',
              chunkCount: 1,
              sourcePath: source
            });
          } else {
            docsMap.get(source).chunkCount += 1;
          }
        });
      }
      setDocuments(Array.from(docsMap.values()));
    } catch (error) {
      console.error('Error fetching documents:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleDelete = async (sourcePath: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    
    setIsDeleting(sourcePath);
    try {
      await fetch(`http://localhost:8000/api/documents/${encodeURIComponent(sourcePath)}`, {
        method: 'DELETE',
      });
      await fetchDocuments();
    } catch (error) {
      console.error('Error deleting document:', error);
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-xl shadow-indigo-900/10">
      <CardHeader className="border-b border-slate-800/60 pb-4">
        <CardTitle className="flex items-center gap-2 text-slate-100">
          <Database className="w-5 h-5 text-indigo-400" />
          Ingested Documents
        </CardTitle>
        <CardDescription className="text-slate-400">Manage files indexed in the vector database</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {isLoading ? (
          <div className="flex items-center justify-center p-8 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mr-2 text-indigo-400" />
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center p-8 border border-dashed border-slate-700 rounded-xl text-slate-400 bg-slate-900/50">
            No documents ingested yet. Upload some files to get started!
          </div>
        ) : (
          <div className="space-y-4">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between p-4 border border-slate-700/50 rounded-xl bg-slate-800/50 hover:bg-slate-800 hover:border-indigo-500/30 transition-all shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-indigo-500/10 rounded-xl shadow-inner shadow-indigo-500/20">
                    <FileText className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-slate-200">{doc.filename}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {doc.chunkCount} {doc.chunkCount === 1 ? 'chunk' : 'chunks'}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                  onClick={() => handleDelete(doc.sourcePath)}
                  disabled={isDeleting === doc.sourcePath}
                >
                  {isDeleting === doc.sourcePath ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
