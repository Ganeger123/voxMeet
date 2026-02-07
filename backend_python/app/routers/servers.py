from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import secrets
from datetime import datetime

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/api/v1/servers", tags=["servers"])


# ==================== Servers CRUD ====================

@router.post("", response_model=schemas.ServerOut, status_code=status.HTTP_201_CREATED)
async def create_server(
    server: schemas.ServerCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Create a new server"""
    new_server = models.Server(
        name=server.name,
        description=server.description,
        icon=server.icon,
        owner_id=current_user.id
    )
    db.add(new_server)
    db.commit()
    db.refresh(new_server)
    
    # Create default "general" channel
    default_channel = models.Channel(
        name="general",
        type=models.ChannelType.TEXT,
        server_id=new_server.id
    )
    db.add(default_channel)
    
    # Add owner as admin member
    member = models.ServerMember(
        user_id=current_user.id,
        server_id=new_server.id,
        role=models.UserRole.ADMIN
    )
    db.add(member)
    db.commit()
    
    return new_server


@router.get("", response_model=List[schemas.ServerDetail])
async def get_servers(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get all servers for current user"""
    servers = db.query(models.Server).join(
        models.ServerMember, models.Server.id == models.ServerMember.server_id
    ).filter(models.ServerMember.user_id == current_user.id).all()
    
    result = []
    for server in servers:
        channels = db.query(models.Channel).filter(models.Channel.server_id == server.id).all()
        members = db.query(models.ServerMember).filter(models.ServerMember.server_id == server.id).all()
        
        result.append(schemas.ServerDetail(
            id=server.id,
            name=server.name,
            description=server.description,
            icon=server.icon,
            owner_id=server.owner_id,
            created_at=server.created_at,
            updated_at=server.updated_at,
            channels=[schemas.ChannelOut.model_validate(ch) for ch in channels],
            members=[schemas.ServerMemberOut.model_validate(m) for m in members],
            member_count=len(members)
        ))
    
    return result


@router.get("/{server_id}", response_model=schemas.ServerDetail)
async def get_server(
    server_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get server details"""
    # Check if user is member
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a member of this server"
        )
    
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    channels = db.query(models.Channel).filter(models.Channel.server_id == server_id).all()
    members = db.query(models.ServerMember).filter(models.ServerMember.server_id == server_id).all()
    
    return schemas.ServerDetail(
        id=server.id,
        name=server.name,
        description=server.description,
        icon=server.icon,
        owner_id=server.owner_id,
        created_at=server.created_at,
        updated_at=server.updated_at,
        channels=[schemas.ChannelOut.model_validate(ch) for ch in channels],
        members=[schemas.ServerMemberOut.model_validate(m) for m in members],
        member_count=len(members)
    )


@router.put("/{server_id}", response_model=schemas.ServerOut)
async def update_server(
    server_id: int,
    server: schemas.ServerCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update server (admin only)"""
    server_obj = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server_obj.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can update"
        )
    
    server_obj.name = server.name
    server_obj.description = server.description
    server_obj.icon = server.icon
    server_obj.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(server_obj)
    
    return server_obj


@router.delete("/{server_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_server(
    server_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Delete server (admin only)"""
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can delete"
        )
    
    db.delete(server)
    db.commit()


# ==================== Server Members ====================

@router.get("/{server_id}/members", response_model=List[schemas.ServerMemberOut])
async def get_server_members(
    server_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get all members of a server"""
    # Check if user is member
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not a member of this server"
        )
    
    members = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == server_id
    ).all()
    
    return [schemas.ServerMemberOut.model_validate(m) for m in members]


@router.post("/{server_id}/members/{user_id}/role")
async def update_member_role(
    server_id: int,
    user_id: int,
    role: models.UserRole,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update member role (admin only)"""
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can update roles"
        )
    
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == server_id,
        models.ServerMember.user_id == user_id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found"
        )
    
    member.role = role
    db.commit()
    db.refresh(member)
    
    return schemas.ServerMemberOut.model_validate(member)


@router.delete("/{server_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def kick_member(
    server_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Kick member from server (admin only)"""
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can kick members"
        )
    
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == server_id,
        models.ServerMember.user_id == user_id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found"
        )
    
    db.delete(member)
    db.commit()


@router.post("/{server_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
async def leave_server(
    server_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Leave a server"""
    member = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Not a member of this server"
        )
    
    # Don't allow owner to leave
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if server.owner_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Server owner cannot leave"
        )
    
    db.delete(member)
    db.commit()


# ==================== Invites ====================

@router.post("/{server_id}/invites", response_model=schemas.ServerInviteOut, status_code=status.HTTP_201_CREATED)
async def create_invite(
    server_id: int,
    invite_data: schemas.ServerInviteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Create server invite (admin only)"""
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can create invites"
        )
    
    # Generate unique invite code
    invite_code = secrets.token_urlsafe(8)
    
    invite = models.ServerInvite(
        server_id=server_id,
        invite_code=invite_code,
        creator_id=current_user.id,
        max_uses=invite_data.max_uses,
        expires_at=invite_data.expires_at
    )
    
    db.add(invite)
    db.commit()
    db.refresh(invite)
    
    return invite


@router.get("/{server_id}/invites", response_model=List[schemas.ServerInviteOut])
async def get_server_invites(
    server_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get all invites for a server (admin only)"""
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can view invites"
        )
    
    invites = db.query(models.ServerInvite).filter(models.ServerInvite.server_id == server_id).all()
    
    return [schemas.ServerInviteOut.model_validate(i) for i in invites]


@router.post("/join/{invite_code}", response_model=schemas.ServerDetail)
async def join_server_by_invite(
    invite_code: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Join server using invite code"""
    invite = db.query(models.ServerInvite).filter(
        models.ServerInvite.invite_code == invite_code
    ).first()
    
    if not invite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid invite code"
        )
    
    # Check if invite is valid
    if not invite.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invite is no longer active"
        )
    
    if invite.expires_at and invite.expires_at < datetime.utcnow():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invite has expired"
        )
    
    if invite.max_uses and invite.uses >= invite.max_uses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invite has reached max uses"
        )
    
    # Check if already member
    existing = db.query(models.ServerMember).filter(
        models.ServerMember.server_id == invite.server_id,
        models.ServerMember.user_id == current_user.id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already a member of this server"
        )
    
    # Add user to server
    member = models.ServerMember(
        user_id=current_user.id,
        server_id=invite.server_id,
        role=models.UserRole.USER
    )
    db.add(member)
    
    # Increment invite uses
    invite.uses += 1
    
    db.commit()
    
    # Return server details
    server = db.query(models.Server).filter(models.Server.id == invite.server_id).first()
    channels = db.query(models.Channel).filter(models.Channel.server_id == server.id).all()
    members = db.query(models.ServerMember).filter(models.ServerMember.server_id == server.id).all()
    
    return schemas.ServerDetail(
        id=server.id,
        name=server.name,
        description=server.description,
        icon=server.icon,
        owner_id=server.owner_id,
        created_at=server.created_at,
        updated_at=server.updated_at,
        channels=[schemas.ChannelOut.model_validate(ch) for ch in channels],
        members=[schemas.ServerMemberOut.model_validate(m) for m in members],
        member_count=len(members)
    )


@router.delete("/{server_id}/invites/{invite_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_invite(
    server_id: int,
    invite_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Delete invite (admin only)"""
    server = db.query(models.Server).filter(models.Server.id == server_id).first()
    if not server:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Server not found"
        )
    
    if server.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only server owner can delete invites"
        )
    
    invite = db.query(models.ServerInvite).filter(
        models.ServerInvite.id == invite_id,
        models.ServerInvite.server_id == server_id
    ).first()
    
    if not invite:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invite not found"
        )
    
    db.delete(invite)
    db.commit()

