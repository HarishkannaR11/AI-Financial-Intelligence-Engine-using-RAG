"use client";

import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadCloud, FileType2, FileText, FileSpreadsheet, Loader2, CheckCircle2 } from 'lucide-react';

export function FileUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles(Array.from(e.target.files));
    }
  };

  const getFileIcon = (type: string) => {
    if (type.includes('pdf')) return <FileType2 className="w-6 h-6 text-red-500" />;
    if (type.includes('csv')) return <FileText className="w-6 h-6 text-green-500" />;
    if (type.includes('sheet') || type.includes('excel')) return <FileSpreadsheet className="w-6 h-6 text-green-600" />;
    return <FileText className="w-6 h-6 text-gray-500" />;
  };

  const uploadFiles = async () => {
    if (files.length === 0) return;
    setIsUploading(true);
    setUploadStatus(null);
    
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await fetch('http://localhost:8000/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) throw new Error('Upload failed');
      
      setUploadStatus('success');
      setTimeout(() => {
        setFiles([]);
        setUploadStatus(null);
      }, 3000);
    } catch (error) {
      console.error('Error uploading files:', error);
      setUploadStatus('error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-xl shadow-indigo-900/10">
        <CardHeader className="border-b border-slate-800/60 pb-4">
          <CardTitle className="text-slate-100">Ingest Documents</CardTitle>
          <CardDescription className="text-slate-400">Upload invoices (PDF), statements (CSV), or GST reports (Excel) into the RAG vector store.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div 
            className={`border-2 border-dashed rounded-xl p-10 text-center flex flex-col items-center justify-center transition-all cursor-pointer ${isDragging ? 'border-indigo-500 bg-indigo-500/10 scale-[1.02]' : 'border-slate-700 bg-slate-900/50 hover:bg-slate-800/80 hover:border-indigo-400/50'}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              multiple 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileSelect}
              accept=".pdf,.csv,.xlsx,.xls"
            />
            <div className="p-4 bg-indigo-500/10 rounded-full mb-4 shadow-inner shadow-indigo-500/20">
              <UploadCloud className="w-8 h-8 text-indigo-400" />
            </div>
            <h3 className="text-lg font-semibold mb-1 text-slate-200">Click or drag files to upload</h3>
            <p className="text-sm text-slate-400 mb-4">PDF, CSV, Excel (max 10MB each)</p>
            <Button variant="secondary" className="bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700">Browse Files</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-xl shadow-indigo-900/10 flex flex-col">
        <CardHeader className="border-b border-slate-800/60 pb-4">
          <CardTitle className="text-slate-100">Ingestion Queue</CardTitle>
          <CardDescription className="text-slate-400">Files ready to be chunked, embedded, and stored.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col flex-1 min-h-[300px] pt-6">
          {files.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
              <FileType2 className="w-12 h-12 mb-3 opacity-20" />
              <p>No files selected yet.</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2">
              {files.map((file, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-800 transition-colors">
                  {getFileIcon(file.type)}
                  <div className="flex-1 truncate">
                    <p className="text-sm font-medium truncate text-slate-200">{file.name}</p>
                    <p className="text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {files.length > 0 && (
            <div className="mt-auto pt-4 border-t border-slate-800/60">
              <Button 
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/20" 
                onClick={uploadFiles} 
                disabled={isUploading || uploadStatus === 'success'}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : uploadStatus === 'success' ? (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Added to Vector DB
                  </>
                ) : (
                  'Start Ingestion Pipeline'
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
