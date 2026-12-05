# Backend API — School Todo List Management System

## Setup & Run

```bash
npm install
cp .env.example .env
# Populate MONGO_URI and JWT_SECRET in .env
npm run dev     # Development with nodemon
npm start       # Production mode
```

## EC2 + PM2 + Nginx Deployment Commands

```bash
# On Ubuntu EC2 instance
sudo apt update && sudo apt install -y git nginx curl
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2

git clone <your-repo-url> ~/app
cd ~/app/backend
npm ci --omit=dev
cp .env.example .env
nano .env

pm2 start src/server.js --name school-todo-api
pm2 save
pm2 startup
```

### Example Nginx Reverse Proxy (`/etc/nginx/sites-available/school-todo-api`)

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
