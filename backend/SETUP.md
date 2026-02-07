# 🚀 Quick Setup Guide

Follow these steps to get your backend running:

## Step 1: Configure Environment Variables

Open `backend/.env` and update the following with your Supabase credentials:

```env
# Get these from Supabase Project Settings > API
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# Get this from Supabase Project Settings > Database > Connection String
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT.supabase.co:5432/postgres
```

## Step 2: Run Database Migrations

```bash
cd backend
npm run migrate
```

Expected output:
```
🔄 Running database migrations...
  📄 Running: 001_extend_schema.sql
  ✅ Completed: 001_extend_schema.sql
  
  📄 Running: 002_indexes.sql
  ✅ Completed: 002_indexes.sql

✅ All migrations completed successfully!
```

## Step 3: Start the Backend Server

```bash
npm run dev
```

You should see:
```
╔══════════════════════════════════════════╗
║  🚀 Speak Easy Connect Backend           ║
╚══════════════════════════════════════════╝

🌐 Server running on port 3001
📡 Socket.IO enabled
🌍 Environment: development
🗣️  Default language: Haitian Creole (ht)

🔗 Health check: http://localhost:3001/health
📚 API base URL: http://localhost:3001/api

📅 Session scheduler started
```

## Step 4: Test the Backend

Open a new terminal and run:

```bash
curl http://localhost:3001/health
```

Expected response:
```json
{
  "status": "ok",
  "message": "Speak Easy Connect Backend",
  "timestamp": "2026-01-28T..."
}
```

## 🎉 You're all set!

Your backend is now running and ready to accept connections from your mobile app or frontend.

## 📡 Connecting from Frontend/Mobile

### REST API
```javascript
const API_URL = 'http://localhost:3001/api';

// Example: Login and get token from Supabase
const { data } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
});

const token = data.session.access_token;

// Make authenticated request
const response = await fetch(`${API_URL}/users/me`, {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept-Language': 'ht' // Haitian Creole
  }
});
```

### Socket.IO
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3001', {
  auth: {
    token: supabaseToken
  }
});

socket.on('connect', () => {
  console.log('Connected to backend');
  
  // Join a conversation
  socket.emit('join_conversation', conversationId);
  
  // Send a message
  socket.emit('send_message', {
    conversationId,
    content: 'Bonjou!' // Hello in Haitian Creole
  });
});

// Receive messages
socket.on('new_message', (message) => {
  console.log('New message:', message);
});
```

## 🔧 Troubleshooting

### Database Connection Failed
- Check your `DATABASE_URL` in `.env`
- Make sure your Supabase project is active
- Verify the password is correct

### Port Already in Use
- Change `PORT=3001` to another port in `.env`
- Or kill the process using port 3001

### Authentication Errors
- Verify `SUPABASE_SERVICE_ROLE_KEY` is correct
- Check that you're sending valid Supabase JWT tokens

## 📚 Next Steps

1. Review the README.md for full API documentation
2. Test all endpoints using the mobile app
3. Configure TURN servers for production WebRTC calls
4. Set up proper logging and monitoring

---

Happy coding! 🎉
