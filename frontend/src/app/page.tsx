import { Dashboard } from "@/components/Dashboard";

export const metadata = {
  title: 'Financial Intelligence Brain',
  description: 'AI-powered financial document analysis and insights using RAG.',
}

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Dashboard />
    </main>
  );
}
