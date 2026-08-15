#!/bin/bash
set -e

echo "Starting update process..."

# Pull latest changes
git pull origin main

# Update backend dependencies
echo "Updating backend..."
cd backend
source venv/bin/activate
pip install -r requirements.txt
cd ..

# Update and build frontend
echo "Updating frontend..."
cd frontend
npm install
npm run build
cd ..

# Restart PM2 processes with zero downtime
echo "Reloading FastAPI backend..."
pm2 reload financial-rag-backend --update-env

echo "Reloading Next.js frontend..."
pm2 reload financial-rag-frontend --update-env

# Reload Nginx (don't restart)
echo "Reloading Nginx..."
sudo nginx -s reload

# Health Check & Rollback
echo "Verifying deployment..."
sleep 5
if curl -f http://localhost:8000/health; then
  echo "Deploy successful!"
else
  echo "Deploy failed - rolling back!"
  git stash
  pm2 reload all
  exit 1
fi
