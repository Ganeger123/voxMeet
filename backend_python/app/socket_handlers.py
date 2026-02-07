"""
Socket.IO Handlers for Real-Time Features
Handles WebSocket connections for:
- Real-time messaging
- Typing indicators
- Presence tracking
- User status updates
"""

import socketio
from typing import Dict, Set
from datetime import datetime
from .database import SessionLocal
from . import models, auth

# Create Socket.IO instance
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins=['*'],
    ping_timeout=60,
    ping_interval=25
)

# In-memory storage for active connections
active_connections: Dict[str, Dict] = {}
typing_users: Dict[int, Set[str]] = {}  # channel_id -> set of user_ids


@sio.event
async def connect(sid, environ):
    """Handle new WebSocket connection"""
    query_string = environ.get('QUERY_STRING', '')
    token = None
    
    # Parse token from query string
    if 'token=' in query_string:
        token = query_string.split('token=')[1].split('&')[0]
    
    if not token:
        return False
    
    # Validate token
    payload = auth.decode_token(token)
    if not payload:
        return False
    
    username = payload.get('sub')
    db = SessionLocal()
    user = db.query(models.User).filter(models.User.username == username).first()
    db.close()
    
    if not user:
        return False
    
    # Store connection info
    active_connections[sid] = {
        'user_id': user.id,
        'username': user.username,
        'connected_at': datetime.utcnow(),
        'channels': set()
    }
    
    # Update user status
    db = SessionLocal()
    user = db.query(models.User).filter(models.User.id == user.id).first()
    user.status = models.UserStatus.ONLINE
    user.last_seen = datetime.utcnow()
    db.commit()
    db.close()
    
    print(f"✅ User {username} connected: {sid}")
    return True


@sio.event
async def disconnect(sid):
    """Handle WebSocket disconnection"""
    if sid in active_connections:
        conn = active_connections[sid]
        user_id = conn['user_id']
        username = conn['username']
        
        # Update user status
        db = SessionLocal()
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            user.status = models.UserStatus.OFFLINE
            user.last_seen = datetime.utcnow()
            db.commit()
        db.close()
        
        del active_connections[sid]
        print(f"❌ User {username} disconnected: {sid}")


@sio.event
async def join_channel(sid, data):
    """Join a channel for real-time updates"""
    if sid not in active_connections:
        return {'error': 'Not authenticated'}
    
    channel_id = data.get('channel_id')
    if not channel_id:
        return {'error': 'channel_id required'}
    
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    # Verify user is member of the channel's server
    db = SessionLocal()
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    
    if not channel:
        db.close()
        return {'error': 'Channel not found'}
    
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == channel.server_id,
        models.ServerMember.user_id == user_id
    ).first()
    db.close()
    
    if not member:
        return {'error': 'Not a member of this channel\'s server'}
    
    # Join Socket.IO room
    room_name = f"channel_{channel_id}"
    await sio.enter_room(sid, room_name)
    
    # Track joined channels
    if 'channels' not in conn:
        conn['channels'] = set()
    conn['channels'].add(channel_id)
    
    # Notify others
    await sio.emit(
        'user_joined',
        {
            'user_id': user_id,
            'username': conn['username'],
            'channel_id': channel_id,
            'timestamp': datetime.utcnow().isoformat()
        },
        to=room_name
    )
    
    return {'status': 'joined', 'channel_id': channel_id}


@sio.event
async def leave_channel(sid, data):
    """Leave a channel"""
    if sid not in active_connections:
        return {'error': 'Not authenticated'}
    
    channel_id = data.get('channel_id')
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    room_name = f"channel_{channel_id}"
    await sio.leave_room(sid, room_name)
    
    if 'channels' in conn:
        conn['channels'].discard(channel_id)
    
    # Notify others
    await sio.emit(
        'user_left',
        {
            'user_id': user_id,
            'username': conn['username'],
            'channel_id': channel_id,
            'timestamp': datetime.utcnow().isoformat()
        },
        to=room_name
    )
    
    return {'status': 'left', 'channel_id': channel_id}


@sio.event
async def send_message(sid, data):
    """Send a message in real-time"""
    if sid not in active_connections:
        return {'error': 'Not authenticated'}
    
    channel_id = data.get('channel_id')
    content = data.get('content', '').strip()
    
    if not channel_id or not content:
        return {'error': 'channel_id and content required'}
    
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    # Save message to database
    db = SessionLocal()
    
    # Verify access
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        db.close()
        return {'error': 'Channel not found'}
    
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == channel.server_id,
        models.ServerMember.user_id == user_id
    ).first()
    
    if not member:
        db.close()
        return {'error': 'Not a member'}
    
    # Create message
    message = models.Message(
        content=content,
        author_id=user_id,
        channel_id=channel_id
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    
    # Get author info
    author = db.query(models.User).filter(models.User.id == user_id).first()
    db.close()
    
    # Broadcast to all users in channel
    room_name = f"channel_{channel_id}"
    await sio.emit(
        'new_message',
        {
            'message_id': message.id,
            'content': message.content,
            'author_id': author.id,
            'author_name': author.username,
            'author_avatar': author.avatar,
            'channel_id': channel_id,
            'timestamp': message.created_at.isoformat()
        },
        to=room_name
    )
    
    return {
        'status': 'sent',
        'message_id': message.id,
        'timestamp': message.created_at.isoformat()
    }


@sio.event
async def typing(sid, data):
    """User typing indicator"""
    if sid not in active_connections:
        return
    
    channel_id = data.get('channel_id')
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    # Track typing user
    if channel_id not in typing_users:
        typing_users[channel_id] = set()
    typing_users[channel_id].add(user_id)
    
    room_name = f"channel_{channel_id}"
    await sio.emit(
        'user_typing',
        {
            'user_id': user_id,
            'username': conn['username'],
            'channel_id': channel_id
        },
        to=room_name,
        skip_sid=sid  # Don't send back to sender
    )


@sio.event
async def stop_typing(sid, data):
    """User stopped typing"""
    if sid not in active_connections:
        return
    
    channel_id = data.get('channel_id')
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    if channel_id in typing_users:
        typing_users[channel_id].discard(user_id)
    
    room_name = f"channel_{channel_id}"
    await sio.emit(
        'user_stop_typing',
        {
            'user_id': user_id,
            'username': conn['username'],
            'channel_id': channel_id
        },
        to=room_name
    )


@sio.event
async def update_status(sid, data):
    """Update user status (online/offline/idle)"""
    if sid not in active_connections:
        return
    
    status = data.get('status')
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    if status not in ['online', 'offline', 'idle', 'typing']:
        return {'error': 'Invalid status'}
    
    # Update database
    db = SessionLocal()
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if user:
        user.status = status
        user.last_seen = datetime.utcnow()
        db.commit()
    db.close()
    
    # Broadcast to all channels user is in
    for channel_id in conn.get('channels', []):
        room_name = f"channel_{channel_id}"
        await sio.emit(
            'user_status_changed',
            {
                'user_id': user_id,
                'username': conn['username'],
                'status': status,
                'timestamp': datetime.utcnow().isoformat()
            },
            to=room_name
        )
    
    return {'status': 'updated'}


@sio.event
async def edit_message(sid, data):
    """Edit a message"""
    if sid not in active_connections:
        return {'error': 'Not authenticated'}
    
    message_id = data.get('message_id')
    new_content = data.get('content', '').strip()
    channel_id = data.get('channel_id')
    
    if not all([message_id, new_content, channel_id]):
        return {'error': 'Missing required fields'}
    
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    # Update database
    db = SessionLocal()
    message = db.query(models.Message).filter(models.Message.id == message_id).first()
    
    if not message:
        db.close()
        return {'error': 'Message not found'}
    
    if message.author_id != user_id:
        db.close()
        return {'error': 'Can only edit your own messages'}
    
    message.content = new_content
    message.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(message)
    db.close()
    
    # Broadcast edit
    room_name = f"channel_{channel_id}"
    await sio.emit(
        'message_edited',
        {
            'message_id': message_id,
            'content': new_content,
            'updated_at': message.updated_at.isoformat()
        },
        to=room_name
    )
    
    return {'status': 'edited'}


@sio.event
async def delete_message(sid, data):
    """Delete a message"""
    if sid not in active_connections:
        return {'error': 'Not authenticated'}
    
    message_id = data.get('message_id')
    channel_id = data.get('channel_id')
    
    if not all([message_id, channel_id]):
        return {'error': 'Missing required fields'}
    
    conn = active_connections[sid]
    user_id = conn['user_id']
    
    # Update database
    db = SessionLocal()
    message = db.query(models.Message).filter(models.Message.id == message_id).first()
    
    if not message:
        db.close()
        return {'error': 'Message not found'}
    
    if message.author_id != user_id:
        db.close()
        return {'error': 'Can only delete your own messages'}
    
    message.is_deleted = True
    message.content = '[deleted]'
    db.commit()
    db.close()
    
    # Broadcast deletion
    room_name = f"channel_{channel_id}"
    await sio.emit(
        'message_deleted',
        {
            'message_id': message_id
        },
        to=room_name
    )
    
    return {'status': 'deleted'}
