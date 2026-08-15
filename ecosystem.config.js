module.exports = {
  apps: [
    {
      name: 'financial-rag-backend',
      script: 'uvicorn',
      args: 'main:app --host 127.0.0.1 --port 8000',
      cwd: './backend',
      interpreter: 'python3',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production'
      },
      error_file: './logs/backend-err.log',
      out_file: './logs/backend-out.log',
      merge_logs: true,
      time: true
    },
    {
      name: 'financial-rag-frontend',
      script: 'npm',
      args: 'start',
      cwd: './frontend',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: './logs/frontend-err.log',
      out_file: './logs/frontend-out.log',
      merge_logs: true,
      time: true
    }
  ]
};
