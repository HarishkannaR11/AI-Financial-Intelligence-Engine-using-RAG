"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { Activity, Database, DollarSign, Loader2, Server } from 'lucide-react';

export function AdminPanel() {
  const [health, setHealth] = useState<any>(null);
  const [usage, setUsage] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHealth = async () => {
    try {
      const res = await fetch('http://localhost:8000/health');
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
      }
    } catch (e) {
      console.error(e);
      setHealth({ status: 'error' });
    }
  };

  const fetchUsage = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/usage/summary');
      if (res.ok) {
        const data = await res.json();
        setUsage(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchHealth(), fetchUsage()]);
      setIsLoading(false);
    };
    loadData();

    // Poll health every 30 seconds
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">System Health</CardTitle>
            <div className={`p-2 rounded-lg ${health?.status === 'ok' ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
              <Server className={`w-4 h-4 ${health?.status === 'ok' ? 'text-emerald-400' : 'text-rose-400'}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">
              {health?.status === 'ok' ? 'Online' : 'Degraded'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Last checked: {new Date().toLocaleTimeString()}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">Total Queries (7d)</CardTitle>
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Activity className="w-4 h-4 text-indigo-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">{usage?.total_queries || 0}</div>
            <p className="text-xs text-slate-400 mt-1">
              Across all users
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">API Cost (7d)</CardTitle>
            <div className="p-2 bg-amber-500/10 rounded-lg">
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">
              ${(usage?.total_cost_usd || 0).toFixed(4)}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Estimated usage cost
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">Vector Index Size</CardTitle>
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Database className="w-4 h-4 text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">
              {health?.documents_indexed || 0}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              ChromaDB document chunks
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg">
        <CardHeader>
          <CardTitle className="text-slate-100">Cost Breakdown by Model</CardTitle>
        </CardHeader>
        <CardContent className="h-[350px]">
          {usage?.breakdown && usage.breakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usage.breakdown}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="model" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} tickFormatter={(val) => `$${val.toFixed(4)}`} />
                <RechartsTooltip cursor={{fill: '#334155', opacity: 0.4}} contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: '1px solid #334155', color: '#f8fafc' }}/>
                <Bar dataKey="cost_usd" name="Cost (USD)" fill="#818cf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500">
              No usage data available for this week.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
