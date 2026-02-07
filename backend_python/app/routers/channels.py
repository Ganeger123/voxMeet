from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/api/v1/channels", tags=["channels"])


# ==================== Channels CRUD ====================

@router.post("", response_model=schemas.ChannelOut, status_code=status.HTTP_201_CREATED)
async def create_channel(
    channel: schemas.ChannelCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Create a new channel in a server (admin only)"""
    # Verify server exists and user is admin
    server = db.query(models.Server).filter(models.Server.id == channel.server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can create channels"
        )
    
    new_channel = models.Channel(
        name=channel.name,
        type=channel.type,
        server_id=channel.server_id
    )
    db.add(new_channel)
    db.commit()
    db.refresh(new_channel)
    
    return new_channel


@router.get("/{channel_id}", response_model=schemas.ChannelDetail)
async def get_channel(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get channel details"""
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    # Check if user is member of the server
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == channel.server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a member of this server"
        )
    
    messages = db.query(models.Message).filter(
        models.Message.channel_id == channel_id,
        models.Message.is_deleted == False
    ).order_by(models.Message.created_at.desc()).limit(50).all()
    
    return schemas.ChannelDetail(
        id=channel.id,
        name=channel.name,
        type=channel.type,
        server_id=channel.server_id,
        created_at=channel.created_at,
        messages=[schemas.MessageOut.model_validate(m) for m in messages]
    )


@router.put("/{channel_id}", response_model=schemas.ChannelOut)
async def update_channel(
    channel_id: int,
    channel_update: schemas.ChannelUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update channel (admin only)"""
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    server = db.query(models.Server).filter(models.Server.id == channel.server_id).first()
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can update channels"
        )
    
    if channel_update.name:
        channel.name = channel_update.name
    
    db.commit()
    db.refresh(channel)
    
    return channel


@router.delete("/{channel_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_channel(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Delete channel (admin only)"""
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    server = db.query(models.Server).filter(models.Server.id == channel.server_id).first()
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can delete channels"
        )
    
    db.delete(channel)
    db.commit()


# ==================== Messages CRUD ====================

@router.get("/{channel_id}/messages", response_model=List[schemas.MessageOut])
async def get_messages(
    channel_id: int,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get messages in a channel with pagination"""
    # Verify channel exists
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    # Check if user is member of the server
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == channel.server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a member of this server"
        )
    
    messages = db.query(models.Message).filter(
        models.Message.channel_id == channel_id,
        models.Message.is_deleted == False
    ).order_by(models.Message.created_at.desc()).limit(limit).offset(offset).all()
    
    return [schemas.MessageOut.model_validate(m) for m in messages]


@router.post("/{channel_id}/messages", response_model=schemas.MessageOut, status_code=status.HTTP_201_CREATED)
async def send_message(
    channel_id: int,
    message: schemas.MessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Send a message to a channel"""
    # Verify channel exists
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    # Check if user is member of the server
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == channel.server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a member of this server"
        )
    
    new_message = models.Message(
        content=message.content,
        author_id=current_user.id,
        channel_id=channel_id
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    
    return schemas.MessageOut.model_validate(new_message)


@router.put("/{channel_id}/messages/{message_id}", response_model=schemas.MessageOut)
async def update_message(
    channel_id: int,
    message_id: int,
    message_update: schemas.MessageUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Edit a message (author only)"""
    message = db.query(models.Message).filter(models.Message.id == message_id).first()
    if not message:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found"
        )
    
    if message.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only edit your own messages"
        )
    
    message.content = message_update.content
    message.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(message)
    
    return schemas.MessageOut.model_validate(message)


@router.delete("/{channel_id}/messages/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_message(
    channel_id: int,
    message_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Delete a message (author only)"""
    message = db.query(models.Message).filter(models.Message.id == message_id).first()
    if not message:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found"
        )
    
    if message.author_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only delete your own messages"
        )
    
    message.is_deleted = True
    message.content = "[deleted]"
    db.commit()


# ==================== Unread Messages ====================

@router.post("/{channel_id}/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_channel_as_read(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Mark channel as read for current user"""
    # Verify channel exists
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    # Check if user is member
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == channel.server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a member of this server"
        )
    
    # Get or create unread record
    unread = db.query(models.ChannelUnread).filter(
        models.ChannelUnread.user_id == current_user.id,
        models.ChannelUnread.channel_id == channel_id
    ).first()
    
    if not unread:
        unread = models.ChannelUnread(
            user_id=current_user.id,
            channel_id=channel_id,
            unread_count=0
        )
        db.add(unread)
    else:
        unread.unread_count = 0
        unread.last_read_at = datetime.utcnow()
    
    db.commit()


@router.get("/{channel_id}/unread", response_model=schemas.ChannelUnreadOut)
async def get_unread_count(
    channel_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get unread count for a channel"""
    channel = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Channel not found"
        )
    
    unread = db.query(models.ChannelUnread).filter(
        models.ChannelUnread.user_id == current_user.id,
        models.ChannelUnread.channel_id == channel_id
    ).first()
    
    if not unread:
        unread = models.ChannelUnread(
            user_id=current_user.id,
            channel_id=channel_id,
            unread_count=0
        )
        db.add(unread)
        db.commit()
        db.refresh(unread)
    
    return schemas.ChannelUnreadOut.model_validate(unread)
