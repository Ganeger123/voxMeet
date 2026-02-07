# Discord MVP Backend - Quick Reference Card

## 🚀 Server Status
```
✅ Running: http://localhost:8000
🏥 Health: http://localhost:8000/health
📚 Docs: http://localhost:8000/api/docs
```

## 🔑 Key Endpoints

### Auth
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
```

### Servers
```
POST   /api/v1/servers
GET    /api/v1/servers
GET    /api/v1/servers/{id}
PUT    /api/v1/servers/{id}
DELETE /api/v1/servers/{id}
```

### Channels
```
POST   /api/v1/channels
GET    /api/v1/channels/{id}
POST   /api/v1/channels/{id}/messages
GET    /api/v1/channels/{id}/messages
```

### WebSocket
```
socket.emit('send_message', {channel_id, content})
socket.emit('typing', {channel_id})
socket.on('new_message', data => {...})
```

## 📝 Example: Register & Create Server

```bash
# 1. Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","username":"john","password":"Pass123!"}'

# 2. Login (get token)
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"Pass123!"}'

# 3. Create Server (use token from login)
curl -X POST http://localhost:8000/api/v1/servers \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"My Server"}'
```

## 🔌 WebSocket Example

```javascript
const socket = io('http://localhost:8000', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

// Send message
socket.emit('send_message', {
  channel_id: 1,
  content: 'Hello!'
});

// Listen for messages
socket.on('new_message', (msg) => {
  console.log(msg);
});

// Typing indicator
socket.emit('typing', { channel_id: 1 });
```

## 📂 File Structure
```
backend_python/
  ├── app/
  │   ├── main.py
  │   ├── models.py
  │   ├── schemas.py
  │   ├── auth.py
  │   ├── sockets.py
  │   └── routers/
  │       ├── auth.py
  │       ├── servers.py
  │       ├── channels.py
  │       └── notifications.py
  ├── .env
  ├── requirements.txt
  └── tests.py
```

## 🛠️ Common Tasks

### Test Health
```bash
curl http://localhost:8000/health
```

### List Servers
```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:8000/api/v1/servers
```

### Send Message
```bash
curl -X POST \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Hello"}' \
  http://localhost:8000/api/v1/channels/1/messages
```

## 🔐 Auth Flow
1. **Register**: POST `/auth/register` → User created
2. **Login**: POST `/auth/login` → Get JWT token
3. **Use Token**: Add `Authorization: Bearer <TOKEN>` to requests
4. **Refresh**: POST `/auth/refresh` → Get new token

## 📊 Database Tables
- `users` - User accounts
- `servers` - Discord servers
- `server_members` - User-server relationships
- `channels` - Text channels
- `messages` - Chat messages
- `server_invites` - Invite codes
- `notifications` - Real-time notifications

## 🚀 Start Backend
```bash
# Activate venv first
.\.venv\Scripts\Activate.ps1

# Navigate to backend
cd backend_python

# Run server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## 📚 Documentation Files
- `README_DISCORD_MVP.md` - Full docs
- `QUICKSTART.md` - Quick start
- `DEPLOYMENT.md` - Deploy guide
- `API_CLIENT_EXAMPLE.py` - API client

## 🔑 Important Values

| Item | Value |
|------|-------|
| API Base | `http://localhost:8000` |
| API v1 | `http://localhost:8000/api/v1` |
| WebSocket | `ws://localhost:8000/ws` |
| Docs | `http://localhost:8000/api/docs` |
| Health | `http://localhost:8000/health` |

## ⚡ Tips
- Use `/api/docs` for interactive testing
- All requests need `Authorization: Bearer <TOKEN>` except auth endpoints
- WebSocket needs token in auth object
- Messages are paginated: add `?limit=50&offset=0`
- Use typing events for real-time indicators

## 🐛 Troubleshooting
```
Port already in use?
  Kill process: Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process

Module not found?
  Install: pip install -r requirements.txt

WebSocket won't connect?
  Check CORS in .env, verify token is valid
```

## 🎯 Next Steps
1. ✅ Backend running
2. → Build frontend
3. → Connect to endpoints
4. → Deploy to production

---
**Everything you need on one page!** 📄
