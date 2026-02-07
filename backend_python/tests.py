"""Test suite for Discord MVP API"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db
from app import models, schemas

# Use SQLite in-memory database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


class TestAuth:
    """Test authentication endpoints"""
    
    def test_register(self):
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "username": "testuser",
                "password": "testpass123"
            }
        )
        assert response.status_code == 201
        assert response.json()["username"] == "testuser"
        assert response.json()["email"] == "test@example.com"
    
    def test_register_duplicate_email(self):
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "username": "testuser1",
                "password": "testpass123"
            }
        )
        response = client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "username": "testuser2",
                "password": "testpass123"
            }
        )
        assert response.status_code == 400
    
    def test_login(self):
        # Register first
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "username": "testuser",
                "password": "testpass123"
            }
        )
        
        # Login
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "test@example.com",
                "password": "testpass123"
            }
        )
        assert response.status_code == 200
        assert "access_token" in response.json()
        assert response.json()["token_type"] == "bearer"


class TestServers:
    """Test server endpoints"""
    
    @pytest.fixture
    def user_token(self):
        # Register and login
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "username": "testuser",
                "password": "testpass123"
            }
        )
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "test@example.com",
                "password": "testpass123"
            }
        )
        return response.json()["access_token"]
    
    def test_create_server(self, user_token):
        response = client.post(
            "/api/v1/servers",
            headers={"Authorization": f"Bearer {user_token}"},
            json={
                "name": "Test Server",
                "description": "A test server"
            }
        )
        assert response.status_code == 201
        assert response.json()["name"] == "Test Server"
    
    def test_get_servers(self, user_token):
        # Create a server first
        client.post(
            "/api/v1/servers",
            headers={"Authorization": f"Bearer {user_token}"},
            json={
                "name": "Test Server",
                "description": "A test server"
            }
        )
        
        # Get servers
        response = client.get(
            "/api/v1/servers",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert response.status_code == 200
        assert len(response.json()) > 0


class TestChannels:
    """Test channel endpoints"""
    
    @pytest.fixture
    def setup(self):
        # Register and login
        client.post(
            "/api/v1/auth/register",
            json={
                "email": "test@example.com",
                "username": "testuser",
                "password": "testpass123"
            }
        )
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "test@example.com",
                "password": "testpass123"
            }
        )
        token = response.json()["access_token"]
        
        # Create server
        server_response = client.post(
            "/api/v1/servers",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "name": "Test Server",
                "description": "A test server"
            }
        )
        server_id = server_response.json()["id"]
        
        return token, server_id
    
    def test_create_channel(self, setup):
        token, server_id = setup
        response = client.post(
            "/api/v1/channels",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "name": "general",
                "type": "TEXT",
                "server_id": server_id
            }
        )
        assert response.status_code == 201
        assert response.json()["name"] == "general"


class TestMessages:
    """Test messaging endpoints"""
    
    def test_get_messages(self):
        # This would need setup with a channel first
        pass


class TestHealth:
    """Test health check"""
    
    def test_health_check(self):
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
    
    def test_api_status(self):
        response = client.get("/api/v1/status")
        assert response.status_code == 200
        assert response.json()["status"] == "operational"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
