# Production Deployment Checklist - Discord MVP

## Pre-Deployment

### Code Quality
- [ ] All tests passing locally
- [ ] No console errors/warnings
- [ ] No hardcoded credentials
- [ ] Environment variables documented in `.env.example`

### Security
- [ ] Generate new `SECRET_KEY` for production
- [ ] Verify CORS origins are restricted (not `*`)
- [ ] Rate limiting enabled on auth endpoints
- [ ] HTTPS enforced (Render handles this)
- [ ] Database credentials in environment variables only

### Frontend Checklist
- [ ] Build succeeds: `npm run build`
- [ ] Environment variables set correctly
  - [ ] `VITE_API_BASE_URL` points to backend
  - [ ] `VITE_WS_URL` points to backend
- [ ] No hardcoded localhost URLs
- [ ] Assets optimized (images, fonts)
- [ ] Analytics/monitoring configured (optional)

### Backend Checklist
- [ ] Requirements.txt updated with all dependencies
- [ ] Database migrations tested locally
- [ ] API endpoints all functional
- [ ] WebSocket tested (at least basic connection)
- [ ] Error handling returns proper status codes
- [ ] Logging configured
- [ ] Health check endpoint working
- [ ] No SQLite path hardcoded (use DATABASE_URL)

## Render Deployment Steps

### 1. GitHub Preparation
```bash
# Ensure all changes are committed
git add .
git commit -m "Discord MVP - Production Ready"
git push origin main
```

### 2. Render Account Setup
- [ ] Create Render account
- [ ] Connect GitHub repository
- [ ] Authorize Render to access repo

### 3. Create Services

#### Backend Service
1. Click "New +" → "Web Service"
2. Select repository
3. Settings:
   - **Name**: `discord-mvp-backend` (or custom)
   - **Region**: `oregon` (closest to you)
   - **Runtime**: Python 3.11
   - **Build Command**: 
     ```
     cd backend_python && pip install -r requirements.txt && python -c "from app.database import engine; from app import models; models.Base.metadata.create_all(bind=engine)"
     ```
   - **Start Command**: 
     ```
     cd backend_python && uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
4. **Environment Variables**:
   - [ ] `DATABASE_URL` - (set after creating PostgreSQL)
   - [ ] `SECRET_KEY` - (generate new random key)
   - [ ] `ENVIRONMENT` = `production`
   - [ ] `PYTHONUNBUFFERED` = `1`

#### Frontend Service
1. Click "New +" → "Web Service"
2. Select repository
3. Settings:
   - **Name**: `discord-mvp-frontend` (or custom)
   - **Region**: Same as backend
   - **Runtime**: Node 18
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run preview`
4. **Environment Variables**:
   - [ ] `VITE_API_BASE_URL` = `https://[backend-service-name].onrender.com/api/v1`
   - [ ] `VITE_WS_URL` = `https://[backend-service-name].onrender.com`

### 4. Create Database
1. Click "New +" → "PostgreSQL"
2. Settings:
   - **Name**: `discord-mvp-db`
   - **Database**: `discord_mvp`
   - **User**: `discord_user`
   - **Region**: Same as backend
   - **PostgreSQL Version**: 15
3. Copy **Internal Database URL**
4. Add to backend service's `DATABASE_URL` environment variable

### 5. Deploy Services
1. Click "Create Web Service" for each service
2. Monitor build in "Logs" tab
3. Wait for "Service live" message

### 6. Verify Deployment

#### Test Backend
```bash
# Replace with your actual URL
curl https://your-backend-url.onrender.com/health
```
Expected response:
```json
{"status":"ok","service":"Discord MVP Backend","timestamp":"2026-02-06T..."}
```

#### Test Frontend
- Open `https://your-frontend-url.onrender.com`
- [ ] Page loads
- [ ] No 404 errors
- [ ] Navigation works
- [ ] Can navigate to signup page

#### Test Integration
- [ ] Sign up new user
- [ ] User data saved to database
- [ ] Can log in with new credentials
- [ ] Create server
- [ ] Server appears in list

## Post-Deployment

### Monitoring
- [ ] Enable Render alerts for service health
- [ ] Monitor logs for errors
- [ ] Check database usage

### Custom Domain (Optional)
1. Backend:
   - Service → Custom Domain
   - Add `api.yourdomain.com`
   - Add CNAME record to DNS pointing to Render URL
   
2. Frontend:
   - Service → Custom Domain
   - Add `yourdomain.com`
   - Add CNAME record to DNS

### Auto-Deploy from GitHub
- Service Settings → "Auto-Deploy" → Enable
- Automatically redeploy on git push

### Database Backup
- PostgreSQL service → Backups → Enable
- Keep automated backups enabled

### Scaling (if needed)
- Service → Instance Type → Upgrade from Free to Pro ($7/month)

## Rollback Plan

If deployment fails:
1. Service Logs show error
2. Click "Suspend" on service
3. Check logs, fix issue locally
4. Push fix to GitHub
5. Click "Resume" on Render service

## Environment Variables Reference

| Variable | Backend | Frontend | Example |
|----------|---------|----------|---------|
| `DATABASE_URL` | ✅ | ❌ | `postgresql://user:pass@host/db` |
| `SECRET_KEY` | ✅ | ❌ | Random 32+ char string |
| `ENVIRONMENT` | ✅ | ❌ | `production` |
| `VITE_API_BASE_URL` | ❌ | ✅ | `https://api-xyz.onrender.com/api/v1` |
| `VITE_WS_URL` | ❌ | ✅ | `https://api-xyz.onrender.com` |
| `PYTHONUNBUFFERED` | ✅ | ❌ | `1` |

## Troubleshooting

### 500 Errors on Backend
1. Check logs: Service → Logs
2. Common causes:
   - Missing DATABASE_URL
   - Database migration failed
   - SECRET_KEY not set
3. Solution: Set environment variable, redeploy

### Frontend Shows 404
1. Check build logs
2. Verify Start Command includes correct path
3. Ensure `npm run build` works locally

### Can't Connect to Backend from Frontend
1. Verify `VITE_API_BASE_URL` in frontend service
2. Check CORS in backend (should not be `*` in production)
3. Test direct curl to backend health endpoint

### Database Connection Refused
1. Check `DATABASE_URL` format
2. Ensure PostgreSQL service is running
3. Verify database user permissions

### Build Timeout
1. Reduce number of npm dependencies
2. Use `npm ci` instead of `npm install` (faster)
3. Upgrade to Paid tier for more build resources

## Support
- Render Docs: https://render.com/docs
- Discord MVP Issues: GitHub Issues
- Status: https://render.com/status

## Deployment Completed ✅
- Service URLs:
  - Backend: `https://...onrender.com`
  - Frontend: `https://...onrender.com`
- Database: PostgreSQL hosted on Render
- SSL/HTTPS: Automatic
- Backups: Enabled
- Auto-deploy: Enabled (on GitHub push)
