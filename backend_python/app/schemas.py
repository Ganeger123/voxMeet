from typing import List, Optional
from pydantic import BaseModel, EmailStr
from datetime import datetime
from .models import UserRole, UserStatus, ChannelType

# ==================== Auth ====================
class Token(BaseModel):
    access_token: str
    token_type: str
    user: Optional["UserOut"] = None

class TokenData(BaseModel):
    username: Optional[str] = None

class UserBase(BaseModel):
    email: EmailStr
    username: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    username: Optional[str] = None
    avatar: Optional[str] = None
    bio: Optional[str] = None

class StatusUpdate(BaseModel):
    status: UserStatus

class UserOut(UserBase):
    id: int
    avatar: Optional[str] = None
    bio: Optional[str] = None
    status: UserStatus
    role: UserRole
    last_seen: datetime
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== Channels ====================
class ChannelBase(BaseModel):
    name: str
    type: ChannelType = ChannelType.TEXT

class ChannelCreate(ChannelBase):
    server_id: int

class ChannelUpdate(BaseModel):
    name: Optional[str] = None

class ChannelOut(ChannelBase):
    id: int
    server_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ChannelDetail(ChannelOut):
    messages: List["MessageOut"] = []

# ==================== Servers ====================
class ServerMemberOut(BaseModel):
    user_id: int
    server_id: int
    role: UserRole
    joined_at: datetime
    user: UserOut

    class Config:
        from_attributes = True

class ServerBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None

class ServerCreate(ServerBase):
    pass

class ServerUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None

class ServerOut(ServerBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ServerDetail(ServerOut):
    channels: List[ChannelOut] = []
    members: List[ServerMemberOut] = []
    member_count: int = 0

# ==================== Messages ====================
class MessageBase(BaseModel):
    content: str

class MessageCreate(MessageBase):
    channel_id: int

class MessageUpdate(BaseModel):
    content: str

class MessageOut(MessageBase):
    id: int
    author_id: int
    channel_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    is_deleted: bool
    author: Optional[UserOut] = None

    class Config:
        from_attributes = True

class MessageWithAuthor(MessageOut):
    author: UserOut

# ==================== Invites ====================
class ServerInviteCreate(BaseModel):
    max_uses: Optional[int] = None
    expires_at: Optional[datetime] = None

class ServerInviteOut(BaseModel):
    id: int
    server_id: int
    invite_code: str
    creator_id: int
    max_uses: Optional[int]
    uses: int
    is_active: bool
    expires_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== Notifications ====================
class NotificationOut(BaseModel):
    id: int
    user_id: int
    type: str
    title: str
    body: Optional[str]
    data: Optional[dict]
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# ==================== Channel Unread ====================
class ChannelUnreadOut(BaseModel):
    id: int
    user_id: int
    channel_id: int
    last_read_at: datetime
    unread_count: int

    class Config:
        from_attributes = True

# ==================== Real-time Events ====================
class TypingIndicator(BaseModel):
    user_id: int
    channel_id: int
    username: str

class UserPresence(BaseModel):
    user_id: int
    status: UserStatus
    channel_id: Optional[int] = None

# ==================== PWA ====================
class PushSubscription(BaseModel):
    endpoint: str
    keys: dict

class PushNotificationPayload(BaseModel):
    title: str
    body: str
    icon: Optional[str] = None
    data: Optional[dict] = None

# Update forward references
Token.model_rebuild()
UserOut.model_rebuild()
ChannelDetail.model_rebuild()
ServerDetail.model_rebuild()
MessageOut.model_rebuild()
