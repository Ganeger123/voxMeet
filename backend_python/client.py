"""
Discord MVP API Client Example
This shows how to interact with the API from a Python client
(Frontend developers would use fetch/axios in JavaScript)
"""

import requests
import json
from typing import Optional, Dict, Any

BASE_URL = "http://localhost:8000/api/v1"
WS_URL = "ws://localhost:8000/ws"


class DiscordMVPClient:
    """Simple Discord MVP API client"""
    
    def __init__(self, base_url: str = BASE_URL):
        self.base_url = base_url
        self.token: Optional[str] = None
        self.user_id: Optional[int] = None
        self.session = requests.Session()
    
    def _headers(self) -> Dict[str, str]:
        """Get authorization headers"""
        headers = {"Content-Type": "application/json"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers
    
    # ==================== Auth ====================
    
    def register(self, email: str, username: str, password: str) -> Dict[str, Any]:
        """Register a new user"""
        response = self.session.post(
            f"{self.base_url}/auth/register",
            headers=self._headers(),
            json={
                "email": email,
                "username": username,
                "password": password
            }
        )
        return response.json()
    
    def login(self, email: str, password: str) -> Dict[str, Any]:
        """Login and get access token"""
        response = self.session.post(
            f"{self.base_url}/auth/login",
            headers=self._headers(),
            json={
                "email": email,
                "password": password
            }
        )
        data = response.json()
        if response.status_code == 200:
            self.token = data["access_token"]
            if "user" in data:
                self.user_id = data["user"]["id"]
        return data
    
    def get_me(self) -> Dict[str, Any]:
        """Get current user profile"""
        response = self.session.get(
            f"{self.base_url}/users/me",
            headers=self._headers()
        )
        return response.json()
    
    # ==================== Servers ====================
    
    def create_server(self, name: str, description: Optional[str] = None) -> Dict[str, Any]:
        """Create a new server"""
        response = self.session.post(
            f"{self.base_url}/servers",
            headers=self._headers(),
            json={
                "name": name,
                "description": description
            }
        )
        return response.json()
    
    def get_servers(self) -> list:
        """Get all user's servers"""
        response = self.session.get(
            f"{self.base_url}/servers",
            headers=self._headers()
        )
        return response.json()
    
    def get_server(self, server_id: int) -> Dict[str, Any]:
        """Get server details"""
        response = self.session.get(
            f"{self.base_url}/servers/{server_id}",
            headers=self._headers()
        )
        return response.json()
    
    def update_server(self, server_id: int, **kwargs) -> Dict[str, Any]:
        """Update server"""
        response = self.session.put(
            f"{self.base_url}/servers/{server_id}",
            headers=self._headers(),
            json=kwargs
        )
        return response.json()
    
    # ==================== Channels ====================
    
    def create_channel(self, server_id: int, name: str, channel_type: str = "TEXT") -> Dict[str, Any]:
        """Create a channel in a server"""
        response = self.session.post(
            f"{self.base_url}/channels",
            headers=self._headers(),
            json={
                "name": name,
                "type": channel_type,
                "server_id": server_id
            }
        )
        return response.json()
    
    def get_channel(self, channel_id: int) -> Dict[str, Any]:
        """Get channel details"""
        response = self.session.get(
            f"{self.base_url}/channels/{channel_id}",
            headers=self._headers()
        )
        return response.json()
    
    # ==================== Messages ====================
    
    def get_messages(self, channel_id: int, limit: int = 50, offset: int = 0) -> list:
        """Get messages in a channel"""
        response = self.session.get(
            f"{self.base_url}/channels/{channel_id}/messages",
            headers=self._headers(),
            params={"limit": limit, "offset": offset}
        )
        return response.json()
    
    def send_message(self, channel_id: int, content: str) -> Dict[str, Any]:
        """Send a message to a channel"""
        response = self.session.post(
            f"{self.base_url}/channels/{channel_id}/messages",
            headers=self._headers(),
            json={"content": content}
        )
        return response.json()
    
    def edit_message(self, channel_id: int, message_id: int, content: str) -> Dict[str, Any]:
        """Edit a message"""
        response = self.session.put(
            f"{self.base_url}/channels/{channel_id}/messages/{message_id}",
            headers=self._headers(),
            json={"content": content}
        )
        return response.json()
    
    def delete_message(self, channel_id: int, message_id: int) -> None:
        """Delete a message"""
        self.session.delete(
            f"{self.base_url}/channels/{channel_id}/messages/{message_id}",
            headers=self._headers()
        )
    
    # ==================== Notifications ====================
    
    def get_notifications(self, unread_only: bool = False) -> list:
        """Get user notifications"""
        response = self.session.get(
            f"{self.base_url}/notifications",
            headers=self._headers(),
            params={"unread_only": unread_only}
        )
        return response.json()
    
    def mark_notification_as_read(self, notification_id: int) -> Dict[str, Any]:
        """Mark notification as read"""
        response = self.session.put(
            f"{self.base_url}/notifications/{notification_id}/read",
            headers=self._headers()
        )
        return response.json()
    
    # ==================== Invites ====================
    
    def create_invite(self, server_id: int, max_uses: Optional[int] = None) -> Dict[str, Any]:
        """Create invite code for server"""
        response = self.session.post(
            f"{self.base_url}/servers/{server_id}/invites",
            headers=self._headers(),
            json={"max_uses": max_uses}
        )
        return response.json()
    
    def join_server(self, invite_code: str) -> Dict[str, Any]:
        """Join server via invite code"""
        response = self.session.post(
            f"{self.base_url}/invites/{invite_code}/join",
            headers=self._headers()
        )
        return response.json()


# ==================== Example Usage ====================

def main():
    """Example of using the API client"""
    
    # Initialize client
    client = DiscordMVPClient()
    
    print("🚀 Discord MVP API Client Example\n")
    
    # 1. Register
    print("1. Registering user...")
    user = client.register(
        email="alice@example.com",
        username="alice",
        password="alice_password_123"
    )
    print(f"✓ User created: {user['username']} ({user['email']})\n")
    
    # 2. Login
    print("2. Logging in...")
    login_response = client.login(
        email="alice@example.com",
        password="alice_password_123"
    )
    print(f"✓ Logged in with token: {client.token[:20]}...\n")
    
    # 3. Get current user
    print("3. Getting current user...")
    me = client.get_me()
    print(f"✓ Current user: {me['username']}\n")
    
    # 4. Create server
    print("4. Creating server...")
    server = client.create_server(
        name="My Awesome Server",
        description="A place for friends"
    )
    server_id = server['id']
    print(f"✓ Server created: {server['name']} (ID: {server_id})\n")
    
    # 5. Get servers
    print("5. Getting all servers...")
    servers = client.get_servers()
    print(f"✓ You have {len(servers)} server(s)\n")
    
    # 6. Create channel
    print("6. Creating channel...")
    channel = client.create_channel(
        server_id=server_id,
        name="general",
        channel_type="TEXT"
    )
    channel_id = channel['id']
    print(f"✓ Channel created: #{channel['name']}\n")
    
    # 7. Send message
    print("7. Sending message...")
    message = client.send_message(
        channel_id=channel_id,
        content="Hello everyone! 👋"
    )
    print(f"✓ Message sent: {message['content']}\n")
    
    # 8. Get messages
    print("8. Getting messages...")
    messages = client.get_messages(channel_id=channel_id)
    print(f"✓ Retrieved {len(messages)} message(s)\n")
    
    # 9. Create invite
    print("9. Creating invite...")
    invite = client.create_invite(server_id=server_id)
    print(f"✓ Invite code: {invite['invite_code']}\n")
    
    # 10. Get notifications
    print("10. Getting notifications...")
    notifications = client.get_notifications()
    print(f"✓ You have {len(notifications)} notification(s)\n")
    
    print("✨ API client test completed successfully!")


if __name__ == "__main__":
    # Run example
    # Uncomment to execute (requires running backend first)
    # main()
    
    print("Discord MVP API Client")
    print("=" * 50)
    print("This module provides a Python client for the Discord MVP API")
    print("\nUsage:")
    print("  from client import DiscordMVPClient")
    print("  client = DiscordMVPClient()")
    print("  client.login('email@example.com', 'password')")
    print("  servers = client.get_servers()")
    print("\nSee main() function for more examples")
