# Deploying Discord MVP to Render

## Prerequisites
1. GitHub account with this repo pushed
2. Render account (render.com)
3. Custom domain (optional)

## Step-by-Step Deployment

### 1. Push Code to GitHub

```bash
git add .
git commit -m "Discord MVP - Ready for deployment"
git push origin main
```

### 2. Create Render Account
- Go to https://render.com
- Sign up with GitHub
- Authorize GitHub access

### 3. Deploy Using render.yaml

#### Option A: Automatic Deployment (Recommended)

1. In Render Dashboard, click **New +** → **Blueprint**
2. Select your GitHub repository
3. Give it a name: `discord-mvp`
4. Click **Create** - Render will read `render.yaml` and deploy both services

#### Option B: Manual Deployment

**Backend Service:**
1. Click **New +** → **Web Service**
2. Connect your GitHub repo
3. Settings:
   - Name: `discord-mvp-backend`
   - Runtime: Python 3.11
   - Build Command: `cd backend_python && pip install -r requirements.txt`
   - Start Command: `cd backend_python && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Environment Variables:
     ```
     DATABASE_URL=postgresql://...  (created below)
     SECRET_KEY=<generate-random-key>
     ENVIRONMENT=production
     PYTHONUNBUFFERED=1
     ```

**Frontend Service:**
1. Click **New +** → **Web Service**
2. Connect your GitHub repo
3. Settings:
   - Name: `discord-mvp-frontend`
   - Runtime: Node 18
   - Build Command: `npm install && npm run build`
   - Start Command: `npm run preview`
   - Environment Variables:
     ```
     VITE_API_BASE_URL=https://discord-mvp-backend.onrender.com/api/v1
     VITE_WS_URL=https://discord-mvp-backend.onrender.com
     ```

### 4. Create Database

1. In Render Dashboard, click **New +** → **PostgreSQL**
2. Settings:
   - Name: `discord-mvp-db`
   - Database: `discord_mvp`
   - User: `discord_user`
   - Region: Same as backend (Oregon recommended)
3. Copy the `Internal Database URL`
4. Add to backend environment variables as `DATABASE_URL`

### 5. Generate Secret Key

In terminal:
```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Add output to backend's `SECRET_KEY` environment variable.

### 6. Configure Database Connection

**Backend needs to use PostgreSQL instead of SQLite:**

Update `backend_python/app/database.py`:

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./discord_mvp.db")

# For PostgreSQL, ensure URL uses psycopg2 driver
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
```

### 7. Auto-migrations on Deploy

Create `backend_python/build.sh`:

```bash
#!/bin/bash
set -e

# Install dependencies
pip install -r requirements.txt

# Create tables
python -c "from app.database import engine; from app import models; models.Base.metadata.create_all(bind=engine)"
```

Update backend's Build Command in Render:
```
cd backend_python && bash build.sh
```

### 8. Set Custom Domains (Optional)

**Backend:**
1. Service Settings → Custom Domain
2. Add: `api.yourdomain.com`
3. Add CNAME record to your DNS

**Frontend:**
1. Service Settings → Custom Domain
2. Add: `yourdomain.com`
3. Add CNAME record to your DNS

### 9. Update Environment Variables

Once services are deployed, get their URLs:

**Backend Service:**
- Copy the URL (e.g., `https://discord-mvp-backend.onrender.com`)
- Add to frontend's `VITE_API_BASE_URL` and `VITE_WS_URL`

**Frontend Service:**
- Copy the URL (e.g., `https://discord-mvp-frontend.onrender.com`)

### 10. Verify Deployment

1. **Backend Health Check:**
   ```
   curl https://discord-mvp-backend.onrender.com/health
   ```
   Should return: `{"status":"ok","service":"Discord MVP Backend"}`

2. **Frontend:**
   Open `https://discord-mvp-frontend.onrender.com` in browser
   - Try signup
   - Try login
   - Try creating a server

3. **WebSocket:**
   Should auto-connect when authenticated

## Troubleshooting

### Database Connection Issues
- Check DATABASE_URL format: `postgresql://user:pass@host/dbname`
- Ensure "Render Postgres Internal Network" is enabled
- Check service logs in Render dashboard

### Frontend Can't Connect to Backend
- Verify `VITE_API_BASE_URL` is set correctly in frontend env
- Check CORS settings in backend
- Ensure backend is fully deployed and healthy

### Build Failures
- Check service logs: Services → [name] → Logs
- Common issues:
  - Missing dependencies in requirements.txt
  - Python version mismatch
  - Environment variables not set before build

### Slow Deployments
- First deployment takes 5-10 minutes
- Subsequent deploys are faster with caching
- Monitor in Logs tab

## Environment Variables Checklist

### Backend Service
- [ ] `DATABASE_URL` - PostgreSQL connection string
- [ ] `SECRET_KEY` - Random secure key (32+ chars)
- [ ] `ENVIRONMENT=production`
- [ ] `PYTHONUNBUFFERED=1`

### Frontend Service
- [ ] `VITE_API_BASE_URL=https://[backend-url]/api/v1`
- [ ] `VITE_WS_URL=https://[backend-url]`

## Post-Deployment

### Configure Production Features
1. Add custom domain
2. Enable auto-deploy from GitHub
3. Set up monitoring/alerts
4. Configure backups for database

### Scale Resources (if needed)
- Services → [name] → Settings → Instance Type
- Upgrade from Free tier for better performance

### Enable HTTPS
- Automatically enabled by Render
- Custom domains require DNS CNAME

## Costs
- **Free tier**: Limited hours per month, auto-pauses
- **Paid tier**: $7/month per service
- **Database**: $15/month PostgreSQL

## Next Steps
1. Push code to GitHub
2. Connect GitHub to Render
3. Deploy services
4. Share URL with users!

For support:
- Render Docs: https://render.com/docs
- GitHub Issues: Link to your repo
