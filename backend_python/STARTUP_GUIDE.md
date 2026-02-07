# Discord MVP Backend - Startup Guide

## 🚀 Quick Start (5 minutes)

### Option A: Docker Compose (Recommended)
The easiest way to get everything running locally.

```bash
# 1. Navigate to backend directory
cd backend_python

# 2. Start all services
docker-compose up -d

# 3. Check if running
curl http://localhost:8000/health

# 4. Access API docs
# Open browser: http://localhost:8000/api/docs
```

**Database**: PostgreSQL runs in a container
**Backend**: Python FastAPI on port 8000
**Redis**: Optional caching (port 6379)

---

### Option B: Local Development
For development without Docker.

```bash
# 1. Navigate to backend directory
cd backend_python

# 2. Create Python virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Copy environment file
cp .env.example .env

# 5. Edit .env with your database
# For SQLite (default, no setup needed):
# DATABASE_URL=sqlite:///./discord_mvp.db

# For PostgreSQL (requires running PostgreSQL):
# DATABASE_URL=postgresql://user:password@localhost:5432/discord_mvp

# 6. Start the server
uvicorn app.main:app --reload

# Server runs on: http://localhost:8000
```

---

## 📚 Verify Installation

### Health Check
```bash
curl http://localhost:8000/health

# Response should be:
# {"status":"ok","service":"Discord MVP Backend","version":"1.0.0","timestamp":"..."}
```

### API Documentation
Open in browser:
- **Swagger UI**: http://localhost:8000/api/docs
- **ReDoc**: http://localhost:8000/api/redoc

### Test API Call
```bash
# Register a user
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "john_doe",
    "password": "securepassword123"
  }'

# Expected response (201 Created):
# {"id":1,"email":"test@example.com","username":"john_doe",...}
```

---

## 🔑 First Steps

### 1. Register a User
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "username": "alice",
    "password": "alice_password_123"
  }'
```

### 2. Login
```bash
TOKEN=$(curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "alice_password_123"
  }' | jq -r '.access_token')

echo $TOKEN  # Save this for next requests
```

### 3. Get Current User
```bash
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 4. Create a Server
```bash
curl -X POST http://localhost:8000/api/v1/servers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Awesome Server",
    "description": "A place for friends"
  }'
```

### 5. View Your Servers
```bash
curl -X GET http://localhost:8000/api/v1/servers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🔌 WebSocket Testing

### Using WebSocket Testing Tool

Install a WebSocket client:
```bash
npm install -g wscat
# or
pip install websocket-client
```

### Connect via WebSocket
```bash
# Get your token first (from login)
TOKEN="your_jwt_token_here"

# Connect to WebSocket
wscat -c "ws://localhost:8000/ws?token=$TOKEN"

# In the WebSocket terminal, send this to join a channel:
{
  "type": "join_channel",
  "channel_id": 1
}
```

### Send a Message
```json
{
  "type": "send_message",
  "channel_id": 1,
  "content": "Hello everyone!"
}
```

---

## 🛠️ Common Issues & Solutions

### Issue: "Database connection error"
**Solution**: 
- If using Docker: Wait 10 seconds for PostgreSQL to start
- If local: Ensure PostgreSQL is running and DATABASE_URL is correct
- If using SQLite: Make sure you have write permissions

### Issue: "Port 8000 already in use"
**Solution**:
```bash
# Find what's using port 8000
lsof -i :8000  # macOS/Linux
netstat -ano | findstr :8000  # Windows

# Use a different port
uvicorn app.main:app --port 8001 --reload
```

### Issue: "ModuleNotFoundError: No module named 'app'"
**Solution**:
```bash
# Make sure you're in the backend_python directory
cd backend_python

# Reinstall dependencies
pip install -r requirements.txt
```

### Issue: "WebSocket connection refused"
**Solution**:
- Check that backend is running (curl http://localhost:8000/health)
- Ensure CORS is enabled in main.py
- Check browser console for detailed errors

---

## 🔧 Configuration

### Edit `.env` file

Create or edit `.env` file in `backend_python/`:

```env
# ========== Database ==========
# SQLite (default, no setup needed)
DATABASE_URL=sqlite:///./discord_mvp.db

# PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/discord_mvp

# ========== Security ==========
SECRET_KEY=change-this-to-a-random-string-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# ========== Server ==========
DEBUG=true
ENVIRONMENT=development
PORT=8000

# ========== CORS ==========
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,http://localhost:8080
```

---

## 📊 Database Schema

The backend creates these tables automatically:

- **users** - User accounts
- **servers** - Discord-like servers
- **server_members** - User membership in servers
- **channels** - Text/voice channels
- **messages** - Chat messages
- **server_invites** - Invite codes for servers
- **notifications** - User notifications

---

## 📝 Running Tests

```bash
# Install test dependencies (included in requirements.txt)
pip install pytest

# Run all tests
pytest

# Run with verbose output
pytest -v

# Run specific test file
pytest tests.py::TestAuth

# Run with coverage
pytest --cov=app
```

---

## 🚀 Deployment Checklist

Before deploying to production:

- [ ] Set strong `SECRET_KEY` in `.env`
- [ ] Set `DEBUG=false`
- [ ] Use PostgreSQL (not SQLite)
- [ ] Configure `ALLOWED_ORIGINS` for your domain
- [ ] Set `ENVIRONMENT=production`
- [ ] Use HTTPS/TLS (reverse proxy)
- [ ] Set up VAPID keys for push notifications
- [ ] Configure SMTP for email notifications
- [ ] Set up automated backups for database
- [ ] Configure logging to persistent storage
- [ ] Add monitoring/uptime checks

---

## 📚 Next Steps

1. **Frontend Integration**: Connect your React/Vue/Angular app to this API
2. **Database**: Migrate to PostgreSQL for production
3. **Authentication**: Add Google OAuth/GitHub login
4. **File Upload**: Implement avatar/image uploads
5. **Push Notifications**: Set up PWA notifications
6. **Rate Limiting**: Fine-tune rate limits for your use case

---

## 📖 Documentation Links

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [SQLAlchemy Docs](https://docs.sqlalchemy.org/)
- [Socket.IO Python Docs](https://python-socketio.readthedocs.io/)
- [JWT Authentication](https://pyjwt.readthedocs.io/)
- [Pydantic Docs](https://docs.pydantic.dev/)

---

## 🆘 Need Help?

1. Check the **README_DISCORD_MVP.md** for detailed API documentation
2. Look at **main.py** for the FastAPI setup
3. Check **routers/** folder for endpoint implementations
4. Review **models.py** for database schema
5. See **sockets.py** for WebSocket event handlers

---

## 🎉 You're All Set!

Your Discord MVP backend is now running. Start building amazing things! 🚀
