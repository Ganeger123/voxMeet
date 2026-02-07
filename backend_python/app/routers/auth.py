from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


# ==================== Authentication ====================

@router.post("/register", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
async def register(
    user: schemas.UserCreate,
    db: Session = Depends(get_db)
):
    """Register a new user"""
    # Check if email already exists
    existing_email = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if username already exists
    existing_username = db.query(models.User).filter(models.User.username == user.username).first()
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Hash password
    hashed_password = auth.get_password_hash(user.password)
    
    # Create new user
    new_user = models.User(
        email=user.email,
        username=user.username,
        hashed_password=hashed_password,
        status=models.UserStatus.OFFLINE
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return new_user


@router.post("/login", response_model=schemas.Token)
async def login(
    user_credentials: schemas.UserLogin,
    db: Session = Depends(get_db)
):
    """Login user and return access token"""
    # Find user by email
    user = db.query(models.User).filter(models.User.email == user_credentials.email).first()
    
    if not user or not auth.verify_password(user_credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token
    access_token = auth.create_access_token(
        data={"sub": user.username},
        expires_delta=None
    )
    
    # Update last seen
    user.last_seen = datetime.utcnow()
    db.commit()
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/refresh", response_model=schemas.Token)
async def refresh_token(
    current_user: models.User = Depends(auth.get_current_user)
):
    """Refresh access token"""
    access_token = auth.create_access_token(
        data={"sub": current_user.username},
        expires_delta=None
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": current_user
    }


# ==================== User Profile ====================

@router.get("/me", response_model=schemas.UserOut)
async def get_current_user_profile(
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get current user profile"""
    return current_user


@router.put("/me", response_model=schemas.UserOut)
async def update_user_profile(
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update user profile"""
    if user_update.username:
        # Check if username is available
        existing = db.query(models.User).filter(
            models.User.username == user_update.username,
            models.User.id != current_user.id
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )
        
        current_user.username = user_update.username
    
    if user_update.avatar:
        current_user.avatar = user_update.avatar
    
    if user_update.bio:
        current_user.bio = user_update.bio
    
    if user_update.status:
        current_user.status = user_update.status
    
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    
    return current_user


@router.put("/me/status")
async def update_status(
    status_update: dict,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update user online status"""
    new_status = status_update.get("status")
    
    if new_status not in [e.value for e in models.UserStatus]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid status"
        )
    
    current_user.status = new_status
    current_user.last_seen = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    
    return {"status": current_user.status}


# ==================== Push Notifications ====================

@router.post("/me/push-subscription")
async def subscribe_to_push(
    subscription: schemas.PushSubscription,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Subscribe user to push notifications (PWA)"""
    current_user.push_subscription = {
        "endpoint": subscription.endpoint,
        "keys": subscription.keys
    }
    db.commit()
    
    return {"message": "Subscribed to push notifications"}


@router.delete("/me/push-subscription", status_code=status.HTTP_204_NO_CONTENT)
async def unsubscribe_from_push(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Unsubscribe user from push notifications"""
    current_user.push_subscription = None
    db.commit()
