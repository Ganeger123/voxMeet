# Discord MVP Backend - Deployment Guide

## 🚀 Deployment Platforms

Choose your preferred platform and follow the steps below.

---

## 1️⃣ Railway (Recommended - Easiest)

Railway is the easiest way to deploy with automatic Git integration.

### Step 1: Create Railway Account
- Go to [railway.app](https://railway.app)
- Sign in with GitHub

### Step 2: Create New Project
- Click "Create New Project"
- Select "Deploy from GitHub"
- Select your fork of this repository

### Step 3: Configure Environment
- Railway will detect the Python backend
- Click on the backend service
- Go to Variables tab
- Add environment variables:

```env
DATABASE_URL=postgresql://user:password@host:5432/discord_mvp
SECRET_KEY=generate-a-random-string-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
ENVIRONMENT=production
DEBUG=false
```

### Step 4: Database
- Create a PostgreSQL plugin on Railway
- It will auto-populate DATABASE_URL

### Step 5: Deploy
- Push to main branch
- Railway auto-deploys!
- Your backend is live at: `https://your-service.railway.app`

---

## 2️⃣ Render (Easy)

Render has a generous free tier.

### Step 1: Create Render Account
- Go to [render.com](https://render.com)
- Sign in with GitHub

### Step 2: Create Web Service
- Click "New +"
- Select "Web Service"
- Connect your GitHub repository
- Select the `backend_python` directory

### Step 3: Configure
Fill in the settings:

```
Name: discord-mvp-backend
Environment: Python 3.11
Build Command: pip install -r requirements.txt
Start Command: uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Step 4: Environment Variables
Add in Environment variables section:

```env
DATABASE_URL=postgresql://user:pass@host:5432/db
SECRET_KEY=random-secret-key
ENVIRONMENT=production
DEBUG=false
```

### Step 5: Create PostgreSQL Database
- In Render dashboard, create PostgreSQL database
- Copy DATABASE_URL from the database dashboard

### Step 6: Deploy
- Click "Create Web Service"
- Render deploys automatically!

---

## 3️⃣ Fly.io (Performant)

Fly.io provides excellent global performance.

### Step 1: Install Fly CLI
```bash
curl -L https://fly.io/install.sh | sh

# Add to PATH
export PATH="$HOME/.fly/bin:$PATH"
```

### Step 2: Authenticate
```bash
fly auth login
```

### Step 3: Initialize App
```bash
cd backend_python
fly launch
```

Answer the prompts:
- Choose a name for your app
- Choose region (closest to you)
- No for Redis
- No for Postgres (we'll add externally)

### Step 4: Create Dockerfile Secret
```bash
fly secrets set SECRET_KEY="your-random-secret-key"
fly secrets set DATABASE_URL="postgresql://..."
fly secrets set ENVIRONMENT="production"
fly secrets set DEBUG="false"
```

### Step 5: Deploy
```bash
fly deploy
```

Your app is live at: `https://your-app.fly.dev`

---

## 4️⃣ DigitalOcean (App Platform)

For more control with managed services.

### Step 1: Create DigitalOcean Account
- Go to [digitalocean.com](https://digitalocean.com)
- Create account and setup billing

### Step 2: Create App
- Click "Apps" in sidebar
- Click "Create App"
- Connect GitHub repository
- Select `backend_python` directory

### Step 3: Configure Service
```
Name: discord-mvp-backend
Repo: your-repo
Branch: main
Build Command: pip install -r requirements.txt
Run Command: uvicorn app.main:app --host 0.0.0.0 --port 8080
HTTP Port: 8080
```

### Step 4: Create Database
- In DigitalOcean dashboard, create PostgreSQL database
- Copy credentials to environment variables

### Step 5: Add Environment Variables
```env
DATABASE_URL=your-postgres-url
SECRET_KEY=random-secret
ENVIRONMENT=production
DEBUG=false
```

### Step 6: Deploy
- Click "Create Resource"
- DigitalOcean deploys your app

---

## 5️⃣ Self-Hosted (VPS)

For maximum control.

### Prerequisites
- VPS with Ubuntu 22.04
- SSH access
- Domain name (optional but recommended)

### Step 1: SSH into VPS
```bash
ssh root@your-vps-ip
```

### Step 2: Install Dependencies
```bash
# Update system
apt update && apt upgrade -y

# Install Python
apt install python3 python3-pip python3-venv -y

# Install PostgreSQL
apt install postgresql postgresql-contrib -y

# Install Nginx (reverse proxy)
apt install nginx -y

# Install Certbot (SSL certificates)
apt install certbot python3-certbot-nginx -y
```

### Step 3: Clone Repository
```bash
cd /home
git clone your-repo-url discord-mvp
cd discord-mvp/backend_python
```

### Step 4: Setup Python Environment
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Step 5: Setup PostgreSQL
```bash
sudo -u postgres psql

# In PostgreSQL shell:
CREATE DATABASE discord_mvp;
CREATE USER discord_user WITH PASSWORD 'strong_password';
ALTER ROLE discord_user SET client_encoding TO 'utf8';
ALTER ROLE discord_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE discord_user SET default_transaction_deferrable TO on;
ALTER ROLE discord_user SET default_transaction_read_committed TO on;
GRANT ALL PRIVILEGES ON DATABASE discord_mvp TO discord_user;
\q
```

### Step 6: Create .env File
```bash
cat > /home/discord-mvp/backend_python/.env << EOF
DATABASE_URL=postgresql://discord_user:strong_password@localhost:5432/discord_mvp
SECRET_KEY=$(openssl rand -hex 32)
ENVIRONMENT=production
DEBUG=false
EOF
```

### Step 7: Create Systemd Service
```bash
sudo cat > /etc/systemd/system/discord-mvp.service << EOF
[Unit]
Description=Discord MVP Backend
After=network.target
Wants=postgresql.service

[Service]
User=discord-mvp
WorkingDirectory=/home/discord-mvp/backend_python
Environment="PATH=/home/discord-mvp/backend_python/venv/bin"
ExecStart=/home/discord-mvp/backend_python/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable discord-mvp
sudo systemctl start discord-mvp
```

### Step 8: Configure Nginx Reverse Proxy
```bash
sudo cat > /etc/nginx/sites-available/discord-mvp << 'EOF'
upstream discord_api {
    server 127.0.0.1:8000;
}

server {
    listen 80;
    server_name your-domain.com;
    client_max_body_size 10M;

    location / {
        proxy_pass http://discord_api;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/discord-mvp /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 9: Enable HTTPS (SSL)
```bash
sudo certbot --nginx -d your-domain.com
```

### Step 10: Verify Deployment
```bash
# Check service status
sudo systemctl status discord-mvp

# View logs
sudo journalctl -u discord-mvp -f

# Test endpoint
curl https://your-domain.com/health
```

---

## 📊 Post-Deployment Checklist

- [ ] Database backups configured
- [ ] Logging to persistent storage set up
- [ ] Monitoring/alerts configured
- [ ] HTTPS/SSL enabled
- [ ] CORS origins configured for frontend
- [ ] Rate limiting tuned for production
- [ ] Database indexes optimized
- [ ] Secrets securely stored
- [ ] Auto-scaling enabled (if applicable)
- [ ] CDN for static files (if applicable)

---

## 🔐 Production Security Checklist

- [ ] Change default database passwords
- [ ] Use strong `SECRET_KEY` (generate with `openssl rand -hex 32`)
- [ ] Set `DEBUG=false`
- [ ] Set `ENVIRONMENT=production`
- [ ] Configure specific `ALLOWED_ORIGINS` (not "*")
- [ ] Enable HTTPS only
- [ ] Set security headers in reverse proxy
- [ ] Enable rate limiting
- [ ] Setup request logging
- [ ] Configure automated backups
- [ ] Use environment variables for secrets
- [ ] Keep dependencies updated
- [ ] Setup monitoring/alerting

---

## 📈 Monitoring & Maintenance

### Health Checks
All platforms support health checks:
```
Health Check URL: https://your-domain.com/health
Expected Response: {"status":"ok"}
```

### Logs
- **Railway**: View in dashboard
- **Render**: View in dashboard  
- **Fly.io**: `fly logs`
- **DigitalOcean**: View in dashboard
- **Self-hosted**: `sudo journalctl -u discord-mvp -f`

### Database Backups
- **Railway**: Auto-backups included
- **Render**: Configure in dashboard
- **Fly.io**: Use DigitalOcean backups
- **DigitalOcean**: Enable automated backups
- **Self-hosted**: Setup `pg_dump` cron jobs

### Updates
```bash
# Update dependencies
pip install --upgrade -r requirements.txt

# Commit and push
git add requirements.txt
git commit -m "Update dependencies"
git push origin main

# Platform automatically redeploys
```

---

## 🆘 Troubleshooting Deployment

### "Application won't start"
1. Check logs for errors
2. Verify DATABASE_URL is correct
3. Ensure SECRET_KEY is set
4. Check Python version compatibility

### "Database connection failed"
1. Verify DATABASE_URL format
2. Check database is running
3. Verify database credentials
4. Check firewall rules

### "502 Bad Gateway"
1. Check backend logs
2. Verify backend is running
3. Check Nginx/reverse proxy config
4. Restart backend service

### "WebSocket connections fail"
1. Check CORS origins
2. Verify reverse proxy supports WebSockets
3. Check firewall allows WebSocket traffic
4. Review browser console for errors

---

## 📞 Support

- Check platform-specific documentation
- Review backend logs for error details
- Test locally before deploying
- Use `curl` to test endpoints
- Check GitHub issues for common problems
