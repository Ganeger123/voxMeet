import socketio
from typing import Dict, Tuple
from .database import SessionLocal
from . import models, auth
from datetime import datetime
import jwt
from fastapi import HTTPException

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
sio_app = socketio.ASGIApp(sio)

# Track connected users: sid -> user_id
connected_users: Dict[str, int] = {}
# Track user channels: user_id -> set of channel_ids
user_channels: Dict[int, set] = {}
# Track typing users: channel_id -> set of user_ids
channel_typing: Dict[int, set] = {}


def get_token_from_handshake(environ):
    """Extract JWT token from handshake headers or query params"""
    query_string = environ.get('QUERY_STRING', '')
    if 'token=' in query_string:
        token = query_string.split('token=')[1].split('&')[0]
        return token
    
    auth_header = environ.get('HTTP_AUTHORIZATION', '')
    if auth_header.startswith('Bearer '):
        return auth_header[7:]
    
    return None


async def get_user_from_token(token: str):
    """Decode JWT token and return user"""
    try:
        from .auth import SECRET_KEY, ALGORITHM
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if not username:
            return None
        
        db = SessionLocal()
        try:
            user = db.query(models.User).filter(models.User.username == username).first()
            return user
        finally:
            db.close()
    except Exception as e:
        print(f"Token decode error: {e}")
        return None


@sio.event
async def connect(sid, environ):
    """Handle user connection with JWT authentication"""
    print(f"🔗 Client connecting: {sid}")
    
    token = get_token_from_handshake(environ)
    if not token:
        print(f"❌ No token provided for {sid}")
        return False
    
    user = await get_user_from_token(token)
    if not user:
        print(f"❌ Invalid token for {sid}")
        return False
    
    # Store user connection
    connected_users[sid] = user.id
    if user.id not in user_channels:
        user_channels[user.id] = set()
    
    # Update user status to online
    db = SessionLocal()
    try:
        db_user = db.query(models.User).filter(models.User.id == user.id).first()
        db_user.status = models.UserStatus.ONLINE
        db_user.last_seen = datetime.utcnow()
        db.commit()
    finally:
        db.close()
    
    print(f"✅ User {user.username} ({user.id}) connected")
    await sio.emit("user_connected", {"user_id": user.id, "username": user.username})


@sio.event
async def disconnect(sid):
    """Handle user disconnection"""
    if sid not in connected_users:
        return
    
    user_id = connected_users[sid]
    
    # Update user status to offline
    db = SessionLocal()
    try:
        user = db.query(models.User).filter(models.User.id == user_id).first()
        if user:
            user.status = models.UserStatus.OFFLINE
            user.last_seen = datetime.utcnow()
            db.commit()
    finally:
        db.close()
    
    # Broadcast disconnection
    await sio.emit("user_disconnected", {"user_id": user_id})
    
    # Clean up
    del connected_users[sid]
    if user_id in user_channels:
        for channel_id in user_channels[user_id]:
            if channel_id in channel_typing:
                channel_typing[channel_id].discard(user_id)
        del user_channels[user_id]
    
    print(f"❌ User {user_id} disconnected")


@sio.event
async def join_channel(sid, data):
    """Join a specific channel"""
    if sid not in connected_users:
        return {"error": "Not authenticated"}
    
    user_id = connected_users[sid]
    channel_id = data.get("channel_id")
    
    if not channel_id:
        return {"error": "Channel ID required"}
    
    # Verify user has access to channel
    db = SessionLocal()
    try:
        channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
        if not channel:
            return {"error": "Channel not found"}
        
        # Check if user is member of server
        server_member = db.query(models.ServerMember).filter(
            models.ServerMember.server_id == channel.server_id,
            models.ServerMember.user_id == user_id
        ).first()
        
        if not server_member:
            return {"error": "Not a member of this server"}
    finally:
        db.close()
    
    # Join room
    await sio.enter_room(sid, f"channel_{channel_id}")
    user_channels[user_id].add(channel_id)
    
    # Notify others
    await sio.emit("user_joined_channel", {
        "channel_id": channel_id,
        "user_id": user_id
    }, room=f"channel_{channel_id}", skip_sid=sid)
    
    print(f"👤 User {user_id} joined channel {channel_id}")


@sio.event
async def leave_channel(sid, data):
    """Leave a specific channel"""
    if sid not in connected_users:
        return
    
    user_id = connected_users[sid]
    channel_id = data.get("channel_id")
    
    if channel_id and user_id in user_channels:
        user_channels[user_id].discard(channel_id)
        
        # Remove typing status
        if channel_id in channel_typing:
            channel_typing[channel_id].discard(user_id)
            await sio.emit("user_stopped_typing", {
                "channel_id": channel_id,
                "user_id": user_id
            }, room=f"channel_{channel_id}")
        
        await sio.leave_room(sid, f"channel_{channel_id}")
        
        # Notify others
        await sio.emit("user_left_channel", {
            "channel_id": channel_id,
            "user_id": user_id
        }, room=f"channel_{channel_id}")
    
    print(f"👤 User {user_id} left channel {channel_id}")


@sio.event
async def send_message(sid, data):
    """Send a message to a channel"""
    if sid not in connected_users:
        return {"error": "Not authenticated"}
    
    user_id = connected_users[sid]
    channel_id = data.get("channel_id")
    content = data.get("content", "").strip()
    
    if not channel_id or not content:
        return {"error": "Channel ID and content required"}
    
    # Save to database
    db = SessionLocal()
    try:
        # Verify user has access
        channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
        if not channel:
            return {"error": "Channel not found"}
        
        server_member = db.query(models.ServerMember).filter(
            models.ServerMember.server_id == channel.server_id,
            models.ServerMember.user_id == user_id
        ).first()
        
        if not server_member:
            return {"error": "Not a member of this server"}
        
        # Sanitize content (basic XSS protection)
        from bleach import clean
        clean_content = clean(content, tags=[], strip=True)
        
        # Create message
        message = models.Message(
            content=clean_content,
            channel_id=channel_id,
            author_id=user_id,
            created_at=datetime.utcnow()
        )
        db.add(message)
        db.commit()
        db.refresh(message)
        
        # Get author info
        author = db.query(models.User).filter(models.User.id == user_id).first()
        
        # Broadcast message
        msg_data = {
            "id": message.id,
            "content": message.content,
            "channel_id": channel_id,
            "author_id": user_id,
            "author_username": author.username,
            "author_avatar": author.avatar,
            "created_at": message.created_at.isoformat(),
            "updated_at": message.updated_at.isoformat() if message.updated_at else None,
            "is_deleted": False
        }
        
        await sio.emit("new_message", msg_data, room=f"channel_{channel_id}")
        
        # Clear typing indicator
        if channel_id in channel_typing:
            channel_typing[channel_id].discard(user_id)
            await sio.emit("user_stopped_typing", {
                "channel_id": channel_id,
                "user_id": user_id
            }, room=f"channel_{channel_id}")
        
        return {"message_id": message.id}
        
    except Exception as e:
        print(f"❌ Error saving message: {e}")
        return {"error": "Failed to save message"}
    finally:
        db.close()


@sio.event
async def typing(sid, data):
    """Notify that user is typing"""
    if sid not in connected_users:
        return
    
    user_id = connected_users[sid]
    channel_id = data.get("channel_id")
    
    if channel_id:
        if channel_id not in channel_typing:
            channel_typing[channel_id] = set()
        
        channel_typing[channel_id].add(user_id)
        
        await sio.emit("user_typing", {
            "channel_id": channel_id,
            "user_id": user_id
        }, room=f"channel_{channel_id}", skip_sid=sid)


@sio.event
async def stop_typing(sid, data):
    """Notify that user stopped typing"""
    if sid not in connected_users:
        return
    
    user_id = connected_users[sid]
    channel_id = data.get("channel_id")
    
    if channel_id and channel_id in channel_typing:
        channel_typing[channel_id].discard(user_id)
        
        await sio.emit("user_stopped_typing", {
            "channel_id": channel_id,
            "user_id": user_id
        }, room=f"channel_{channel_id}", skip_sid=sid)


@sio.event
async def edit_message(sid, data):
    """Edit a message"""
    if sid not in connected_users:
        return {"error": "Not authenticated"}
    
    user_id = connected_users[sid]
    message_id = data.get("message_id")
    content = data.get("content", "").strip()
    
    if not message_id or not content:
        return {"error": "Message ID and content required"}
    
    db = SessionLocal()
    try:
        message = db.query(models.Message).filter(models.Message.id == message_id).first()
        
        if not message:
            return {"error": "Message not found"}
        
        if message.author_id != user_id:
            return {"error": "Can only edit your own messages"}
        
        # Sanitize content
        from bleach import clean
        clean_content = clean(content, tags=[], strip=True)
        
        message.content = clean_content
        message.updated_at = datetime.utcnow()
        db.commit()
        
        # Broadcast edit
        await sio.emit("message_edited", {
            "message_id": message_id,
            "content": clean_content,
            "updated_at": message.updated_at.isoformat(),
            "channel_id": message.channel_id
        }, room=f"channel_{message.channel_id}")
        
        return {"success": True}
        
    except Exception as e:
        print(f"❌ Error editing message: {e}")
        return {"error": "Failed to edit message"}
    finally:
        db.close()


@sio.event
async def delete_message(sid, data):
    """Delete a message"""
    if sid not in connected_users:
        return {"error": "Not authenticated"}
    
    user_id = connected_users[sid]
    message_id = data.get("message_id")
    
    if not message_id:
        return {"error": "Message ID required"}
    
    db = SessionLocal()
    try:
        message = db.query(models.Message).filter(models.Message.id == message_id).first()
        
        if not message:
            return {"error": "Message not found"}
        
        if message.author_id != user_id:
            return {"error": "Can only delete your own messages"}
        
        channel_id = message.channel_id
        db.delete(message)
        db.commit()
        
        # Broadcast deletion
        await sio.emit("message_deleted", {
            "message_id": message_id,
            "channel_id": channel_id
        }, room=f"channel_{channel_id}")
        
        return {"success": True}
        
    except Exception as e:
        print(f"❌ Error deleting message: {e}")
        return {"error": "Failed to delete message"}
    finally:
        db.close()
