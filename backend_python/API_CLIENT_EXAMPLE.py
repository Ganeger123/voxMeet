"""
API Client Examples for Discord MVP Backend
This file demonstrates how to interact with the Discord MVP API from Python
"""

import requests
import json
from typing import Optional, List, Dict, Any
from datetime import datetime

# Configuration
API_BASE_URL = "http://localhost:8000"
API_V1 = f"{API_BASE_URL}/api/v1"

class DiscordAPIClient:
    """Python client for Discord MVP API"""
    
    def __init__(self, base_url: str = API_V1):
        self.base_url = base_url
        self.token: Optional[str] = None
        self.session = requests.Session()
    
    # ==================== Authentication ====================
    
    def register(self, email: str, username: str, password: str) -> Dict[str, Any]:
        """Register a new user"""
        response = self.session.post(
            f"{self.base_url}/auth/register",
            json={
                "email": email,
                "username": username,
                "password": password
            }
        )
        response.raise_for_status()
        return response.json()
    
    def login(self, email: str, password: str) -> Dict[str, Any]:
        """Login and get access token"""
        response = self.session.post(
            f"{self.base_url}/auth/login",
            json={
                "email": email,
                "password": password
            }
        )
        response.raise_for_status()
        data = response.json()
        self.token = data["access_token"]
        return data
    
    def refresh_token(self) -> Dict[str, Any]:
        """Refresh access token"""
        if not self.token:
            raise ValueError("Not authenticated")
        
        headers = {"Authorization": f"Bearer {self.token}"}
        response = self.session.post(
            f"{self.base_url}/auth/refresh",
            headers=headers
        )
        response.raise_for_status()
        data = response.json()
        self.token = data["access_token"]
        return data
    
    def _get_headers(self) -> Dict[str, str]:
        """Get headers with authentication"""
        if not self.token:
            raise ValueError("Not authenticated. Call login() first.")
        return {"Authorization": f"Bearer {self.token}"}
    
    # ==================== Users ====================
    
    def get_current_user(self) -> Dict[str, Any]:
        """Get current user profile"""
        response = self.session.get(
            f"{self.base_url}/users/me",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def get_user(self, user_id: int) -> Dict[str, Any]:
        """Get user by ID"""
        response = self.session.get(
            f"{self.base_url}/users/{user_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def update_profile(self, username: Optional[str] = None, 
                      avatar: Optional[str] = None,
                      bio: Optional[str] = None) -> Dict[str, Any]:
        """Update current user profile"""
        data = {}
        if username:
            data["username"] = username
        if avatar:
            data["avatar"] = avatar
        if bio:
            data["bio"] = bio
        
        response = self.session.put(
            f"{self.base_url}/users/me",
            json=data,
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def update_status(self, status: str) -> Dict[str, Any]:
        """Update user status (online/offline/typing)"""
        response = self.session.put(
            f"{self.base_url}/users/me/status",
            json={"status": status},
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def search_users(self, search: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Search for users"""
        response = self.session.get(
            f"{self.base_url}/users",
            params={"search": search, "limit": limit},
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    # ==================== Servers ====================
    
    def create_server(self, name: str, description: Optional[str] = None,
                     icon: Optional[str] = None) -> Dict[str, Any]:
        """Create a new server"""
        data = {"name": name}
        if description:
            data["description"] = description
        if icon:
            data["icon"] = icon
        
        response = self.session.post(
            f"{self.base_url}/servers",
            json=data,
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def get_servers(self) -> List[Dict[str, Any]]:
        """Get all servers for current user"""
        response = self.session.get(
            f"{self.base_url}/servers",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def get_server(self, server_id: int) -> Dict[str, Any]:
        """Get server details"""
        response = self.session.get(
            f"{self.base_url}/servers/{server_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def update_server(self, server_id: int, name: Optional[str] = None,
                     description: Optional[str] = None,
                     icon: Optional[str] = None) -> Dict[str, Any]:
        """Update server"""
        data = {}
        if name:
            data["name"] = name
        if description:
            data["description"] = description
        if icon:
            data["icon"] = icon
        
        response = self.session.put(
            f"{self.base_url}/servers/{server_id}",
            json=data,
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def delete_server(self, server_id: int) -> None:
        """Delete server"""
        response = self.session.delete(
            f"{self.base_url}/servers/{server_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
    
    def get_server_members(self, server_id: int) -> List[Dict[str, Any]]:
        """Get server members"""
        response = self.session.get(
            f"{self.base_url}/servers/{server_id}/members",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def remove_member(self, server_id: int, user_id: int) -> None:
        """Remove member from server"""
        response = self.session.delete(
            f"{self.base_url}/servers/{server_id}/members/{user_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
    
    # ==================== Invites ====================
    
    def create_invite(self, server_id: int, max_uses: Optional[int] = None,
                     expires_at: Optional[str] = None) -> Dict[str, Any]:
        """Create server invite"""
        data = {}
        if max_uses:
            data["max_uses"] = max_uses
        if expires_at:
            data["expires_at"] = expires_at
        
        response = self.session.post(
            f"{self.base_url}/servers/{server_id}/invites",
            json=data,
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def get_invites(self, server_id: int) -> List[Dict[str, Any]]:
        """Get server invites"""
        response = self.session.get(
            f"{self.base_url}/servers/{server_id}/invites",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def join_with_invite(self, invite_code: str) -> Dict[str, Any]:
        """Join server with invite code"""
        response = self.session.post(
            f"{self.base_url}/invites/{invite_code}/join",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    # ==================== Channels ====================
    
    def create_channel(self, server_id: int, name: str,
                      channel_type: str = "TEXT") -> Dict[str, Any]:
        """Create a channel"""
        response = self.session.post(
            f"{self.base_url}/channels",
            json={
                "server_id": server_id,
                "name": name,
                "type": channel_type
            },
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def get_channel(self, channel_id: int) -> Dict[str, Any]:
        """Get channel details"""
        response = self.session.get(
            f"{self.base_url}/channels/{channel_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def update_channel(self, channel_id: int, name: Optional[str] = None) -> Dict[str, Any]:
        """Update channel"""
        data = {}
        if name:
            data["name"] = name
        
        response = self.session.put(
            f"{self.base_url}/channels/{channel_id}",
            json=data,
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def delete_channel(self, channel_id: int) -> None:
        """Delete channel"""
        response = self.session.delete(
            f"{self.base_url}/channels/{channel_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
    
    # ==================== Messages ====================
    
    def get_messages(self, channel_id: int, limit: int = 50,
                    offset: int = 0) -> List[Dict[str, Any]]:
        """Get messages from channel"""
        response = self.session.get(
            f"{self.base_url}/channels/{channel_id}/messages",
            params={"limit": limit, "offset": offset},
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def send_message(self, channel_id: int, content: str) -> Dict[str, Any]:
        """Send message to channel"""
        response = self.session.post(
            f"{self.base_url}/channels/{channel_id}/messages",
            json={"content": content},
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def edit_message(self, channel_id: int, message_id: int,
                    content: str) -> Dict[str, Any]:
        """Edit a message"""
        response = self.session.put(
            f"{self.base_url}/channels/{channel_id}/messages/{message_id}",
            json={"content": content},
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def delete_message(self, channel_id: int, message_id: int) -> None:
        """Delete a message"""
        response = self.session.delete(
            f"{self.base_url}/channels/{channel_id}/messages/{message_id}",
            headers=self._get_headers()
        )
        response.raise_for_status()
    
    # ==================== Notifications ====================
    
    def get_notifications(self, unread_only: bool = False,
                         limit: int = 50) -> List[Dict[str, Any]]:
        """Get notifications"""
        response = self.session.get(
            f"{self.base_url}/notifications",
            params={"unread_only": unread_only, "limit": limit},
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def mark_notification_read(self, notification_id: int) -> Dict[str, Any]:
        """Mark notification as read"""
        response = self.session.put(
            f"{self.base_url}/notifications/{notification_id}/read",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()
    
    def get_unread_count(self) -> Dict[str, Any]:
        """Get unread notification count"""
        response = self.session.get(
            f"{self.base_url}/notifications/unread-count",
            headers=self._get_headers()
        )
        response.raise_for_status()
        return response.json()


# ==================== Example Usage ====================

if __name__ == "__main__":
    # Initialize client
    client = DiscordAPIClient()
    
    # Register
    print("📝 Registering user...")
    user = client.register(
        email="testuser@example.com",
        username="testuser",
        password="SecurePass123!"
    )
    print(f"✅ User created: {user['username']}")
    
    # Login
    print("\n🔐 Logging in...")
    login_response = client.login(
        email="testuser@example.com",
        password="SecurePass123!"
    )
    print(f"✅ Logged in, token: {login_response['access_token'][:20]}...")
    
    # Get current user
    print("\n👤 Getting current user...")
    current_user = client.get_current_user()
    print(f"✅ Current user: {current_user['username']}")
    
    # Create server
    print("\n🖥️  Creating server...")
    server = client.create_server(
        name="My Test Server",
        description="A test server for Discord MVP"
    )
    print(f"✅ Server created: {server['name']} (ID: {server['id']})")
    
    # Get servers
    print("\n📋 Getting user servers...")
    servers = client.get_servers()
    print(f"✅ User has {len(servers)} server(s)")
    
    # Create channel
    print(f"\n📢 Creating channel in server {server['id']}...")
    channel = client.create_channel(
        server_id=server['id'],
        name="announcements"
    )
    print(f"✅ Channel created: {channel['name']} (ID: {channel['id']})")
    
    # Send message
    print(f"\n💬 Sending message to channel {channel['id']}...")
    message = client.send_message(
        channel_id=channel['id'],
        content="Hello, Discord MVP! 🎉"
    )
    print(f"✅ Message sent (ID: {message['id']})")
    
    # Get messages
    print(f"\n📚 Getting messages from channel...")
    messages = client.get_messages(channel_id=channel['id'])
    print(f"✅ Retrieved {len(messages)} message(s)")
    
    # Create invite
    print(f"\n🔗 Creating invite for server...")
    invite = client.create_invite(server_id=server['id'])
    print(f"✅ Invite created: {invite['invite_code']}")
    
    # Get notifications
    print(f"\n🔔 Getting notifications...")
    notifications = client.get_notifications()
    print(f"✅ Retrieved {len(notifications)} notification(s)")
    
    print("\n✨ All examples completed!")
