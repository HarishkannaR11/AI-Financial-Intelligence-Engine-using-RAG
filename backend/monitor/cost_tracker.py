import sqlite3
import os
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(__file__), 'usage.db')

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS usage (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ip_address TEXT,
            model TEXT,
            input_tokens INTEGER,
            output_tokens INTEGER,
            cost_usd REAL,
            timestamp TEXT
        )
    ''')
    conn.commit()
    conn.close()

def log_usage(ip_address: str, model: str, input_tokens: int, output_tokens: int):
    # Rough estimate of costs
    if "llama" in model.lower():
        # Groq Llama 3 8b pricing estimation
        cost = (input_tokens / 1_000_000) * 0.05 + (output_tokens / 1_000_000) * 0.08
    else:
        cost = (input_tokens / 1_000_000) * 0.50 + (output_tokens / 1_000_000) * 1.50
        
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
        INSERT INTO usage (ip_address, model, input_tokens, output_tokens, cost_usd, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (ip_address, model, input_tokens, output_tokens, cost, datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()

def get_usage_summary():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    
    seven_days_ago = (datetime.utcnow() - timedelta(days=7)).isoformat()
    
    c.execute('SELECT SUM(cost_usd), COUNT(id) FROM usage WHERE timestamp >= ?', (seven_days_ago,))
    row = c.fetchone()
    total_cost = row[0] or 0.0
    total_queries = row[1] or 0
    
    c.execute('SELECT model, SUM(cost_usd), COUNT(id) FROM usage WHERE timestamp >= ? GROUP BY model', (seven_days_ago,))
    breakdown = []
    for row in c.fetchall():
        breakdown.append({
            "model": row[0],
            "cost_usd": row[1],
            "queries": row[2]
        })
        
    conn.close()
    
    return {
        "total_cost_usd": total_cost,
        "total_queries": total_queries,
        "breakdown": breakdown
    }
