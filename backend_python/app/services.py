"""
Notification Service
Handles sending notifications, push notifications, and notification management
"""

import requests
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from . import models
from datetime import datetime


class NotificationService:
    """Service for handling notifications"""
    
    @staticmethod
    def create_notification(
        db: Session,
        user_id: int,
        notification_type: str,
        title: str,
        body: Optional[str] = None,
        data: Optional[Dict[str, Any]] = None
    ) -> models.Notification:
        """Create a notification"""
        notification = models.Notification(
            user_id=user_id,
            type=notification_type,
            title=title,
            body=body,
            data=data
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification
    
    @staticmethod
    def send_push_notification(
        user: models.User,
        title: str,
        body: str,
        icon: Optional[str] = None,
        data: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Send push notification to user (PWA)"""
        if not user.push_subscription:
            return False
        
        try:
            subscription = user.push_subscription
            endpoint = subscription.get("endpoint")
            keys = subscription.get("keys", {})
            
            payload = {
                "notification": {
                    "title": title,
                    "body": body,
                    "icon": icon or "/logo-192.png",
                    "badge": "/badge-72.png",
                    "data": data or {}
                }
            }
            
            # For MVP, we'll log instead of actually sending
            # In production, use a service like Firebase Cloud Messaging
            print(f"[PUSH] Sending to {user.username}: {title}")
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to send push notification: {str(e)}")
            return False
    
    @staticmethod
    def notify_message_received(
        db: Session,
        channel: models.Channel,
        author: models.User,
        message_content: str
    ):
        """Notify server members about new message"""
        # Get all members of the server except the author
        members = db.query(models.ServerMember).filter(
            models.ServerMember.server_id == channel.server_id,
            models.ServerMember.user_id != author.id
        ).all()
        
        for member in members:
            user = db.query(models.User).filter(models.User.id == member.user_id).first()
            if user:
                # Create in-app notification
                NotificationService.create_notification(
                    db=db,
                    user_id=user.id,
                    notification_type="message",
                    title=f"{author.username} in #{channel.name}",
                    body=message_content[:100],
                    data={
                        "channel_id": channel.id,
                        "server_id": channel.server_id,
                        "author_id": author.id
                    }
                )
                
                # Send push notification
                NotificationService.send_push_notification(
                    user=user,
                    title=f"New message in #{channel.name}",
                    body=f"{author.username}: {message_content[:50]}",
                    data={
                        "type": "message",
                        "channel_id": str(channel.id)
                    }
                )
    
    @staticmethod
    def notify_user_mention(
        db: Session,
        mentioned_user: models.User,
        author: models.User,
        channel: models.Channel,
        message_content: str
    ):
        """Notify user when mentioned"""
        NotificationService.create_notification(
            db=db,
            user_id=mentioned_user.id,
            notification_type="mention",
            title=f"{author.username} mentioned you",
            body=message_content[:100],
            data={
                "channel_id": channel.id,
                "server_id": channel.server_id,
                "author_id": author.id
            }
        )
        
        NotificationService.send_push_notification(
            user=mentioned_user,
            title=f"{author.username} mentioned you",
            body=message_content[:50]
        )
    
    @staticmethod
    def notify_server_invite(
        db: Session,
        invited_user: models.User,
        server: models.Server,
        invite_code: str
    ):
        """Notify user about server invite"""
        NotificationService.create_notification(
            db=db,
            user_id=invited_user.id,
            notification_type="server_invite",
            title=f"You're invited to {server.name}",
            body=server.description or "Join our server!",
            data={
                "server_id": server.id,
                "invite_code": invite_code
            }
        )
        
        NotificationService.send_push_notification(
            user=invited_user,
            title=f"You're invited to {server.name}",
            body="Tap to join"
        )
    
    @staticmethod
    def notify_member_joined(
        db: Session,
        server: models.Server,
        new_member: models.User,
        channel_id: Optional[int] = None
    ):
        """Notify members when new user joins"""
        members = db.query(models.ServerMember).filter(
            models.ServerMember.server_id == server.id
        ).all()
        
        for member in members:
            if member.user_id != new_member.id:
                user = db.query(models.User).filter(models.User.id == member.user_id).first()
                if user:
                    NotificationService.create_notification(
                        db=db,
                        user_id=user.id,
                        notification_type="member_joined",
                        title=f"{new_member.username} joined {server.name}",
                        data={
                            "server_id": server.id,
                            "user_id": new_member.id
                        }
                    )
    
    @staticmethod
    def get_unread_count(db: Session, user_id: int) -> int:
        """Get total unread notification count"""
        return db.query(models.Notification).filter(
            models.Notification.user_id == user_id,
            models.Notification.is_read == False
        ).count()


def create_notification_service() -> NotificationService:
    """Factory function for notification service"""
    return NotificationService()
