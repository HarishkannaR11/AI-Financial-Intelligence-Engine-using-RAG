"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';
import { ArrowUpRight, ArrowDownRight, DollarSign, Receipt, TrendingUp, AlertCircle } from 'lucide-react';

const mockRevenueData: any[] = [];
const mockGstData: any[] = [];

export function InsightsPanel() {
  return (
    <div className="space-y-6">
      {/* Top Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg shadow-indigo-900/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">Total Revenue</CardTitle>
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <DollarSign className="w-4 h-4 text-indigo-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">₹0.00</div>
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
               0% from last month
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg shadow-indigo-900/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">Pending Invoices</CardTitle>
            <div className="p-2 bg-rose-500/10 rounded-lg">
              <Receipt className="w-4 h-4 text-rose-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">0</div>
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
               0 invoices overdue
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg shadow-indigo-900/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-slate-300">Monthly Expenses</CardTitle>
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">₹0.00</div>
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
               0% from last month
            </p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-lg shadow-indigo-900/20 border-indigo-500/50">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-indigo-100">AI Insight</CardTitle>
            <AlertCircle className="w-4 h-4 text-indigo-100" />
          </CardHeader>
          <CardContent>
            <p className="text-sm mt-2 font-medium leading-tight">
              Awaiting financial data to generate insights.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-1 bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg shadow-indigo-900/10">
          <CardHeader>
            <CardTitle className="text-slate-100">Cashflow Trends</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockRevenueData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} tickFormatter={(val) => `₹${val}`} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: '1px solid #334155', color: '#f8fafc', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.3)' }}
                />
                <Area type="monotone" dataKey="value" stroke="#818cf8" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-1 bg-slate-900/60 backdrop-blur-xl border-slate-800/60 shadow-lg shadow-indigo-900/10">
          <CardHeader>
            <CardTitle className="text-slate-100">GST Analytics (Collected vs Paid)</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockGstData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#94a3b8'}} />
                <RechartsTooltip cursor={{fill: '#334155', opacity: 0.4}} contentStyle={{ backgroundColor: '#1e293b', borderRadius: '8px', border: '1px solid #334155', color: '#f8fafc', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.3)' }}/>
                <Bar dataKey="collected" fill="#818cf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="paid" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
