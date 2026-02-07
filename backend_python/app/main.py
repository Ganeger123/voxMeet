from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from .database import engine, Base, get_db
from . import models, schemas, auth
from .routers import servers, channels, auth as auth_router, notifications
from .sockets import sio_app
from .middleware import limiter, rate_limit_error_handler
from slowapi.errors import RateLimitExceeded
import uvicorn
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Discord MVP API",
    version="1.0.0",
    description="A Discord-like messaging platform backend with PWA support",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# ==================== Error Handlers ====================

app.add_exception_handler(RateLimitExceeded, rate_limit_error_handler)
app.state.limiter = limiter

# Trust proxy headers
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["*"])

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Length", "X-Total-Count"]
)

# ==================== Health & Status ====================

@app.get("/health")
async def health_check():
    """Health check endpoint for deployment monitoring"""
    return {
        "status": "ok",
        "service": "Discord MVP Backend",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.get("/api/v1/status")
async def api_status():
    """API status endpoint"""
    return {
        "status": "operational",
        "features": {
            "auth": "enabled",
            "servers": "enabled",
            "channels": "enabled",
            "messaging": "enabled",
            "notifications": "enabled",
            "websockets": "enabled"
        }
    }

# ==================== Routes ====================

# Auth routes
app.include_router(auth_router.router)

# Server management routes
app.include_router(servers.router)

# Channel management routes
app.include_router(channels.router)

# Notifications routes
app.include_router(notifications.router)

# ==================== User Endpoints ====================

@app.get("/api/v1/users/me", response_model=schemas.UserOut)
async def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    """Get current authenticated user profile"""
    return current_user

@app.put("/api/v1/users/me", response_model=schemas.UserOut)
async def update_user_profile(
    update_data: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update current user profile"""
    if update_data.username:
        existing = db.query(models.User).filter(
            models.User.username == update_data.username,
            models.User.id != current_user.id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Username already taken")
        current_user.username = update_data.username
    
    if update_data.avatar:
        current_user.avatar = update_data.avatar
    
    if update_data.bio:
        current_user.bio = update_data.bio
    
    db.commit()
    db.refresh(current_user)
    return current_user

@app.put("/api/v1/users/me/status", response_model=schemas.UserOut)
async def update_user_status(
    status_update: schemas.StatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Update current user status (online/offline/typing)"""
    if status_update.status not in [models.UserStatus.ONLINE, models.UserStatus.OFFLINE, models.UserStatus.TYPING]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    current_user.status = status_update.status
    current_user.last_seen = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    return current_user

@app.get("/api/v1/users/{user_id}", response_model=schemas.UserOut)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get user profile by ID"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.get("/api/v1/users", response_model=list[schemas.UserOut])
async def list_users(
    search: str = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """List all users (with optional search)"""
    query = db.query(models.User)
    
    if search:
        query = query.filter(
            (models.User.username.ilike(f"%{search}%")) |
            (models.User.email.ilike(f"%{search}%"))
        )
    
    users = query.limit(limit).offset(offset).all()
    return users

# ==================== WebSocket ====================

app.mount("/ws", sio_app)

# ==================== Startup & Shutdown ====================

@app.on_event("startup")
async def startup_event():
    """Initialize on startup"""
    logger.info("🚀 Discord MVP Backend starting...")
    logger.info("✅ Database connected")
    logger.info("✅ Socket.IO initialized")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("🛑 Discord MVP Backend shutting down...")

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
