"use client";

import React, { useState, useEffect } from 'react';
import { Activity } from 'lucide-react';

export function StatsBanner() {
  const [queries, setQueries] = useState<number>(0);

  const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/usage/summary');
      if (res.ok) {
        const data = await res.json();
        setQueries(data.total_queries || 0);
      }
    } catch (e) {
      console.error('Failed to fetch stats', e);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-900/80 backdrop-blur-md border-t border-slate-800/60 py-2 z-50">
      <div className="container mx-auto px-4 flex justify-center items-center gap-2 text-xs text-slate-400 font-medium">
        <Activity className="w-3.5 h-3.5 text-indigo-400" />
        <span>
          <strong className="text-slate-200">{queries}</strong> queries answered | Powered by <strong className="text-indigo-400">Llama 3.1</strong>
        </span>
      </div>
    </div>
  );
}
