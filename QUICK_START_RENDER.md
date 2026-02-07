# Discord MVP - Render Deployment (Quick Start)

## 5-Minute Setup

### Step 1: Prepare GitHub
```bash
# In project root
git add .
git commit -m "Ready for Render deployment"
git push origin main
```

### Step 2: Create Render Blueprint (Easiest)
1. Go to https://render.com
2. Login with GitHub
3. Click "New +" → "Blueprint"
4. Select your repository
5. Click "Create" - Render reads `render.yaml` and deploys everything

### Step 3: Add Environment Variables

**In Render Dashboard → Backend Service → Environment:**

```
SECRET_KEY=<generate-with: python -c "import secrets; print(secrets.token_urlsafe(32))">
ENVIRONMENT=production
PYTHONUNBUFFERED=1
DATABASE_URL=<will-add-after-PostgreSQL-creation>
```

**In Render Dashboard → Frontend Service → Environment:**

```
VITE_API_BASE_URL=https://discord-mvp-backend.onrender.com/api/v1
VITE_WS_URL=https://discord-mvp-backend.onrender.com
```

### Step 4: Create Database
1. Click "New +" → "PostgreSQL"
2. Name: `discord-mvp-db`
3. Copy the "Internal Database URL"
4. Add to backend's `DATABASE_URL`

### Step 5: Redeploy Backend
- Backend Service → Settings → "Deploy"
- Wait for deployment (2-3 minutes)

## Testing

### Backend Health
```bash
curl https://discord-mvp-backend.onrender.com/health
```

### Frontend
Open https://discord-mvp-frontend.onrender.com

### Full Test Flow
1. Sign up with email
2. Check email in backend logs (or directly in DB)
3. Create a server
4. Create a channel
5. Send a message (via REST API)

## What's Deployed

✅ **Backend (FastAPI)**
- User authentication (JWT)
- Server management
- Message storage
- WebSocket support
- 58+ API endpoints

✅ **Frontend (React)**
- Sign up / Login
- Server creation
- Real-time UI updates
- Responsive design

✅ **Database (PostgreSQL)**
- User data
- Servers & channels
- Messages
- Notifications

## Cost Estimate
- Backend service: Free (limited) or $7/month (Pro)
- Frontend service: Free (limited) or $7/month (Pro)  
- Database: $15/month (PostgreSQL)
- **Total: ~$22/month for production**

## Customize
- Change service names in `render.yaml`
- Add custom domain in Service Settings
- Enable auto-deploy from GitHub
- Configure monitoring/alerts

## Support
- Check logs: Service → Logs
- Render docs: https://render.com/docs
- See detailed guide: RENDER_DEPLOYMENT.md
- Troubleshoot: DEPLOYMENT_CHECKLIST.md

---

**All set!** Your Discord MVP is now live on Render! 🚀

Share your frontend URL with users. They can sign up and start using the app immediately.
