from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text, DateTime, Enum, UniqueConstraint, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from .database import Base

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MODERATOR = "moderator"
    USER = "user"

class UserStatus(str, enum.Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    TYPING = "typing"
    IDLE = "idle"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    avatar = Column(String, nullable=True)
    bio = Column(String, nullable=True)
    status = Column(Enum(UserStatus), default=UserStatus.OFFLINE)
    role = Column(Enum(UserRole), default=UserRole.USER)
    last_seen = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    push_subscription = Column(JSON, nullable=True)  # PWA push notification endpoint
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    servers_owned = relationship("Server", back_populates="owner", cascade="all, delete-orphan")
    memberships = relationship("ServerMember", back_populates="user", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="author", cascade="all, delete-orphan")
    invites_created = relationship("ServerInvite", back_populates="creator", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")

class Server(Base):
    __tablename__ = "servers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(Text, nullable=True)
    icon = Column(String, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    owner = relationship("User", back_populates="servers_owned")
    channels = relationship("Channel", back_populates="server", cascade="all, delete-orphan")
    members = relationship("ServerMember", back_populates="server", cascade="all, delete-orphan")
    invites = relationship("ServerInvite", back_populates="server", cascade="all, delete-orphan")

class ChannelType(str, enum.Enum):
    TEXT = "text"
    VOICE = "voice"

class Channel(Base):
    __tablename__ = "channels"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    type = Column(Enum(ChannelType), default=ChannelType.TEXT)
    server_id = Column(Integer, ForeignKey("servers.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    server = relationship("Server", back_populates="channels")
    messages = relationship("Message", back_populates="channel", cascade="all, delete-orphan")

class ServerMember(Base):
    __tablename__ = "server_members"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    server_id = Column(Integer, ForeignKey("servers.id"))
    role = Column(Enum(UserRole), default=UserRole.USER)
    joined_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="memberships")
    server = relationship("Server", back_populates="members")

class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text)
    author_id = Column(Integer, ForeignKey("users.id"), index=True)
    channel_id = Column(Integer, ForeignKey("channels.id"), index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    is_deleted = Column(Boolean, default=False)

    author = relationship("User", back_populates="messages")
    channel = relationship("Channel", back_populates="messages")


class ServerInvite(Base):
    __tablename__ = "server_invites"

    id = Column(Integer, primary_key=True, index=True)
    server_id = Column(Integer, ForeignKey("servers.id"), index=True)
    invite_code = Column(String(16), unique=True, index=True)
    creator_id = Column(Integer, ForeignKey("users.id"))
    max_uses = Column(Integer, nullable=True)  # None = unlimited
    uses = Column(Integer, default=0)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    server = relationship("Server", back_populates="invites")
    creator = relationship("User", back_populates="invites_created")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    type = Column(String)  # message, mention, server_invite, etc
    title = Column(String)
    body = Column(Text, nullable=True)
    data = Column(JSON, nullable=True)  # Additional context (server_id, channel_id, etc)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="notifications")


class ChannelUnread(Base):
    __tablename__ = "channel_unreads"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    channel_id = Column(Integer, ForeignKey("channels.id"), index=True)
    last_read_at = Column(DateTime(timezone=True), server_default=func.now())
    unread_count = Column(Integer, default=0)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (UniqueConstraint('user_id', 'channel_id', name='uq_user_channel'),)
