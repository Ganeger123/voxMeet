# Speak Easy Connect - Backend

A production-ready Node.js backend for language exchange application with **Haitian Creole** as a first-class supported language.

## 🌟 Features

- ✅ **RESTful API** with Express.js
- ✅ **Real-time messaging** via Socket.IO
- ✅ **Audio-only calling** with WebRTC signaling
- ✅ **Language practice events** and live sessions
- ✅ **Multi-language support** (Haitian Creole, English, French, Spanish)
- ✅ **JWT authentication** with Supabase
- ✅ **PostgreSQL database**
- ✅ **Rate limiting** and security best practices

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL database (or Supabase account)
- Supabase project for authentication

### Installation

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Copy environment template
copy .env.example .env

# Edit .env file with your credentials
# - DATABASE_URL
# - SUPABASE_URL
# - SUPABASE_SERVICE_ROLE_KEY
# - JWT_SECRET

# Run database migrations
npm run migrate

# Start development server
npm run dev
```

The server will start on http://localhost:3001

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/          # Database, Supabase, i18n config
│   ├── controllers/     # Request handlers
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── middlewares/     # Auth, validation, errors
│   ├── socket/          # Socket.IO handlers
│   ├── webrtc/          # WebRTC signaling
│   ├── locales/         # Translations (ht, en, fr, es)
│   └── server.js        # Main entry point
├── migrations/          # SQL migrations
└── package.json
```

## 🔌 API Endpoints

### Users
- `GET /api/users/me` - Get current user profile
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/me` - Update profile
- `PUT /api/users/me/languages` - Update languages
- `PUT /api/users/me/status` - Update online status
- `GET /api/users` - Discover users (with filters)

### Conversations & Messages
- `GET /api/conversations` - Get user conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:id/messages` - Get messages
- `POST /api/conversations/:id/messages` - Send message
- `PUT /api/conversations/messages/:id/read` - Mark as read

### Events
- `GET /api/events` - Get upcoming events
- `POST /api/events` - Create event
- `GET /api/events/:id` - Get event details
- `PUT /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event
- `POST /api/events/:id/join` - Join event
- `DELETE /api/events/:id/leave` - Leave event

### Sessions
- `GET /api/sessions/:id` - Get session details
- `POST /api/sessions/:id/join` - Join session
- `DELETE /api/sessions/:id/leave` - Leave session

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

## 🔌 Socket.IO Events

### Chat Events
- `join_conversation` - Join conversation room
- `send_message` - Send real-time message
- `typing_start` / `typing_stop` - Typing indicators
- `message_read` - Mark message as read
- `new_message` - Receive new message (emitted by server)

### Call Events
- `call_initiate` - Start audio call
- `call_offer` - Send WebRTC offer
- `call_answer` - Send WebRTC answer
- `ice_candidate` - Exchange ICE candidates
- `call_accept` / `call_reject` - Accept/reject call
- `call_end` - End active call

### Session Events (Group Audio)
- `join_session` - Join live practice session
- `leave_session` - Leave session
- `session_message` - Send group chat message
- `peer_offer` / `peer_answer` / `peer_ice_candidate` - Multi-peer WebRTC

## 🌍 Localization

The backend supports 4 languages with Haitian Creole as default:

- **Haitian Creole (ht)** - Default
- English (en)
- French (fr)
- Spanish (es)

Set language via `Accept-Language` header:
```bash
curl -H "Accept-Language: ht" http://localhost:3001/api/users
```

All error messages and notifications are automatically translated.

## 🔐 Authentication

Uses Supabase JWT tokens. Include in requests:

```bash
Authorization: Bearer YOUR_SUPABASE_JWT_TOKEN
```

For Socket.IO connections:
```javascript
const socket = io('http://localhost:3001', {
  auth: {
    token: 'YOUR_SUPABASE_JWT_TOKEN'
  }
});
```

## 🗄️ Database

PostgreSQL schema includes:
- `profiles` - User profiles
- `user_languages` - Languages spoken/learning
- `conversations` - 1-to-1 conversations
- `messages` - Chat messages
- `events` - Practice events
- `event_participants` - Event participation
- `live_sessions` - Active practice sessions
- `session_messages` - Group chat
- `call_sessions` - Audio call records
- `notifications` - User notifications

## 📝 Environment Variables

```env
PORT=3001
NODE_ENV=development

DATABASE_URL=postgresql://user:password@localhost:5432/speak_easy_connect

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h

STUN_SERVER=stun:stun.l.google.com:19302
LOG_LEVEL=info
```

## 🧪 Testing

```bash
# Test database connection
node -e "import('./src/config/database.js').then(db => db.query('SELECT NOW()'))"

# Start server
npm run dev

# Health check
curl http://localhost:3001/health
```

## 🔧 Development Scripts

```bash
npm run dev      # Start with auto-reload
npm start        # Start production server
npm run migrate  # Run database migrations
```

## 📞 WebRTC Configuration

The backend uses Google's public STUN server by default. For production, configure TURN servers in `.env`:

```env
TURN_SERVER=turn:your-turn-server.com
TURN_USERNAME=username
TURN_CREDENTIAL=password
```

## 🛡️ Security Features

- Helmet.js security headers
- CORS protection
- Rate limiting (5 req/min for auth, 100/min for API)
- JWT token validation
- SQL injection protection via parameterized queries
- Row Level Security (RLS) in PostgreSQL

## 🎯 Haiti & Haitian Creole Focus

This backend is specifically designed for:
- Users in Haiti
- Haitian diaspora
- Anyone learning or practicing Haitian Creole

**Kreyòl Ayisyen** (Haitian Creole) is the default language for all system messages.

---

Built with ❤️ for language learners worldwide, starting with Haiti 🇭🇹
