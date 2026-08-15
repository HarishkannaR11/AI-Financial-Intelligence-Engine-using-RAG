#!/bin/bash
set -e

echo "Starting AWS Deployment Setup for Ubuntu 22.04..."

# 1. Update and install dependencies
sudo apt update && sudo apt upgrade -y
sudo apt install -y software-properties-common
sudo add-apt-repository ppa:deadsnakes/ppa -y
sudo apt update
sudo apt install -y curl nginx python3.11 python3.11-venv python3-pip

# 2. Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 3. Install PM2
sudo npm install -g pm2

# 4. Setup directories and permissions
mkdir -p logs
mkdir -p vector_db
chmod 777 vector_db

# 5. Setup Python Virtual Environment
cd backend
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd ..

# 6. Build Frontend
cd frontend
npm install
npm run build
cd ..

# 7. Configure Nginx and Environment Variables
if [ -f "secrets.env" ]; then
  source secrets.env
  if [ -n "$GROQ_API_KEY" ]; then
    echo "GROQ_API_KEY=\"$GROQ_API_KEY\"" | sudo tee -a /etc/environment
  fi
  if [ -n "$OPENAI_API_KEY" ]; then
    echo "OPENAI_API_KEY=\"$OPENAI_API_KEY\"" | sudo tee -a /etc/environment
  fi
else
  echo "Warning: secrets.env not found. Skipping environment variables injection."
fi

sudo cp nginx.conf /etc/nginx/sites-available/financial-rag
sudo ln -sf /etc/nginx/sites-available/financial-rag /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# 8. Start Services
sudo systemctl restart nginx
pm2 start ecosystem.config.js
pm2 save
pm2 startup | sudo bash

# 9. Setup Daily Backups
mkdir -p /home/ubuntu/backups
chmod 700 /home/ubuntu/backups
(crontab -l 2>/dev/null; echo "0 2 * * * tar -czf /home/ubuntu/backups/chroma_\$(date +\%Y\%m\%d).tar.gz /home/ubuntu/financial-intelligence-engine/vector_db && find /home/ubuntu/backups -name \"chroma_*.tar.gz\" -mtime +7 -delete") | crontab -

echo "Setup completed successfully! The app should now be running."
