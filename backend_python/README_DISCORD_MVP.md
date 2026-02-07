# Discord MVP Backend - Python/FastAPI

A production-ready Discord-like messaging platform backend with WebSocket support, real-time messaging, and PWA capabilities.

## 🌟 Features

### Core Features
- ✅ **Authentication**: Email/password + JWT tokens
- ✅ **Servers & Channels**: Discord-style server/channel architecture
- ✅ **Real-time Messaging**: WebSocket support via Socket.IO
- ✅ **User Presence**: Online/offline/typing status
- ✅ **Permissions**: Role-based access control (Admin, Moderator, User)
- ✅ **Invites**: Server invite link generation
- ✅ **Notifications**: Real-time notifications + PWA push support
- ✅ **Message Management**: Edit, delete, pagination
- ✅ **User Discovery**: Search and list users

### Technical Highlights
- 🚀 **FastAPI**: Modern, fast Python web framework
- 🔌 **Socket.IO**: Real-time bidirectional communication
- 🗄️ **SQLAlchemy**: ORM with PostgreSQL/MySQL support
- 🔐 **JWT Authentication**: Secure token-based auth
- 🛡️ **Security**: CORS, rate limiting, XSS protection
- 📱 **PWA Ready**: Push notifications, offline sync ready
- 🐳 **Docker**: Full containerization support

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- PostgreSQL 12+ (or SQLite for dev)
- Docker & Docker Compose (optional)

### Installation

#### Option 1: Local Development
```bash
# Clone repository
cd backend_python

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Update .env with your database credentials

# Run database migrations (if using Alembic)
alembic upgrade head

# Start development server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Option 2: Docker Compose
```bash
# Start all services (PostgreSQL + Backend)
docker-compose up -d

# Check logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

### Verify Installation

```bash
# Health check
curl http://localhost:8000/health

# API docs
http://localhost:8000/api/docs
```

## 📁 Project Structure

```
backend_python/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app & routes
│   ├── auth.py                 # JWT authentication logic
│   ├── database.py             # SQLAlchemy setup
│   ├── models.py               # Database models
│   ├── schemas.py              # Pydantic schemas
│   ├── sockets.py              # Socket.IO handlers
│   └── routers/
│       ├── auth.py             # Auth endpoints
│       ├── servers.py          # Server management
│       ├── channels.py         # Channel management + messaging
│       └── notifications.py    # Notification endpoints
├── requirements.txt
├── .env.example
├── Dockerfile
├── docker-compose.yml
└── README.md (this file)
```

## 🔌 API Endpoints

### Authentication
```
POST   /api/v1/auth/register          # Register new user
POST   /api/v1/auth/login             # Login (returns JWT)
POST   /api/v1/auth/refresh           # Refresh token
GET    /api/v1/auth/me                # Get current user
```

### Users
```
GET    /api/v1/users/me               # Current user profile
PUT    /api/v1/users/me               # Update profile
PUT    /api/v1/users/me/status        # Update status (online/offline/typing)
GET    /api/v1/users/{user_id}        # Get user by ID
GET    /api/v1/users                  # Search users (with ?search=query)
```

### Servers
```
POST   /api/v1/servers                # Create server
GET    /api/v1/servers                # Get user's servers
GET    /api/v1/servers/{server_id}    # Get server details
PUT    /api/v1/servers/{server_id}    # Update server
DELETE /api/v1/servers/{server_id}    # Delete server (owner only)
```

### Server Members & Invites
```
GET    /api/v1/servers/{server_id}/members              # List members
DELETE /api/v1/servers/{server_id}/members/{user_id}    # Remove member (admin)
POST   /api/v1/servers/{server_id}/invites              # Create invite
GET    /api/v1/servers/{server_id}/invites              # List invites
POST   /api/v1/invites/{invite_code}/join               # Join server via invite
```

### Channels
```
POST   /api/v1/channels                              # Create channel
GET    /api/v1/channels/{channel_id}                 # Get channel details
PUT    /api/v1/channels/{channel_id}                 # Update channel
DELETE /api/v1/channels/{channel_id}                 # Delete channel (admin)
GET    /api/v1/channels/{channel_id}/messages        # Get messages (paginated)
POST   /api/v1/channels/{channel_id}/messages        # Send message
PUT    /api/v1/channels/{channel_id}/messages/{id}   # Edit message
DELETE /api/v1/channels/{channel_id}/messages/{id}   # Delete message
```

### Notifications
```
GET    /api/v1/notifications              # Get notifications
GET    /api/v1/notifications/unread-count # Get unread count
PUT    /api/v1/notifications/{id}/read    # Mark as read
PUT    /api/v1/notifications/read-all     # Mark all as read
DELETE /api/v1/notifications/{id}         # Delete notification
```

## 🔗 WebSocket Events

### Connection
```
connect      # User connects (requires JWT token)
disconnect   # User disconnects
```

### Channels
```
join_channel(channel_id)    # Join a channel room
leave_channel(channel_id)   # Leave a channel room
```

### Messaging
```
send_message({
  channel_id: int,
  content: str
})

// Response
new_message({
  id: int,
  content: str,
  channel_id: int,
  author_id: int,
  author_username: str,
  created_at: datetime,
  is_deleted: bool
})
```

### Presence
```
// Outgoing
typing(channel_id)          # User is typing
stop_typing(channel_id)     # User stopped typing

// Incoming
user_typing({user_id, channel_id})
user_stopped_typing({user_id, channel_id})
user_joined_channel({user_id, channel_id})
user_left_channel({user_id, channel_id})
user_connected({user_id, username})
user_disconnected({user_id})
```

### Message Management
```
edit_message({
  message_id: int,
  content: str
})

delete_message({
  message_id: int
})
```

## 🔐 Authentication

### JWT Token
- Obtain token via `/api/v1/auth/login`
- Include in requests: `Authorization: Bearer <token>`
- Include in WebSocket: Query param `?token=<token>` or Header

### Example Login Flow
```bash
# Register
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "username": "john_doe",
    "password": "securepassword"
  }'

# Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword"
  }'

# Response
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer",
  "user": { ... }
}

# Use token
curl -X GET http://localhost:8000/api/v1/users/me \
  -H "Authorization: Bearer eyJhbGc..."
```

## 📊 Database Models

### User
- `id`, `email`, `username`, `hashed_password`
- `avatar`, `bio`, `status`, `role`
- `last_seen`, `created_at`, `updated_at`

### Server
- `id`, `name`, `description`, `icon`
- `owner_id`, `created_at`, `updated_at`

### ServerMember
- `id`, `user_id`, `server_id`, `role`
- `joined_at`, `updated_at`

### Channel
- `id`, `name`, `type` (TEXT/VOICE), `server_id`
- `created_at`, `updated_at`

### Message
- `id`, `content`, `channel_id`, `author_id`
- `created_at`, `updated_at`, `is_deleted`

### ServerInvite
- `id`, `invite_code`, `server_id`, `creator_id`
- `max_uses`, `uses`, `is_active`, `expires_at`
- `created_at`

### Notification
- `id`, `user_id`, `type`, `title`, `body`
- `data`, `is_read`, `created_at`

## 🛡️ Security Features

- **Password Hashing**: bcrypt with salt
- **JWT Tokens**: HS256 algorithm
- **CORS**: Configurable origins
- **Rate Limiting**: Prevents abuse
- **XSS Protection**: HTML sanitization with bleach
- **SQL Injection**: SQLAlchemy parameterized queries
- **HTTPS Ready**: Can be behind reverse proxy
- **CSRF**: Implicit with stateless JWT auth

## 📱 PWA Support

The backend is optimized for Progressive Web Apps:

- **WebSocket support** for real-time updates
- **Push notification** endpoints (ready for service workers)
- **Pagination** for efficient data loading
- **Offline sync ready** (message queue for offline messages)
- **Lightweight API** responses optimized for mobile

### Push Notifications (Future)
Set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` in `.env` for PWA push support.

## 🚀 Deployment

### Railway
```bash
# Connect your Git repo and select Python
# Set environment variables in Railway dashboard
# Auto-deploys on push
```

### Render
```bash
# Create Web Service
# Point to this directory
# Set build command: pip install -r requirements.txt
# Set start command: uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Fly.io
```bash
# Install CLI
brew install flyctl

# Launch
fly launch

# Deploy
fly deploy
```

### Self-Hosted (Docker)
```bash
# Build image
docker build -t discord-mvp-backend .

# Run container
docker run -p 8000:8000 \
  -e DATABASE_URL="postgresql://..." \
  -e SECRET_KEY="..." \
  discord-mvp-backend
```

## 📈 Performance Tips

1. **Database Indexing**: Add indexes on frequently queried columns
2. **Connection Pooling**: SQLAlchemy handles this automatically
3. **Caching**: Redis integration ready (see docker-compose.yml)
4. **Message Pagination**: Always use limit/offset for large datasets
5. **WebSocket Rooms**: Socket.IO room-based broadcasting is efficient

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check DATABASE_URL in .env
# Ensure PostgreSQL is running
# Test connection: psql postgresql://user:pass@localhost:5432/db
```

### JWT Token Errors
```bash
# Ensure SECRET_KEY is set in .env
# Check token expiration (ACCESS_TOKEN_EXPIRE_MINUTES)
# Verify token format: "Bearer <token>"
```

### WebSocket Connection Failed
```bash
# Check CORS origins in main.py
# Ensure client sends token in query params or headers
# Check browser console for errors
```

## 📝 Development

### Run Tests
```bash
pytest
```

### Format Code
```bash
black app/
isort app/
```

### Type Checking
```bash
mypy app/
```

### Database Migrations (Alembic)
```bash
# Create migration
alembic revision --autogenerate -m "description"

# Apply migration
alembic upgrade head

# Rollback
alembic downgrade -1
```

## 📖 API Documentation

- **Interactive Docs**: http://localhost:8000/api/docs (Swagger UI)
- **ReDoc**: http://localhost:8000/api/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

- **Issues**: Report via GitHub Issues
- **Discussions**: GitHub Discussions
- **Email**: support@example.com

---

Built with ❤️ using FastAPI + Socket.IO
