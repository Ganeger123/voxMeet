"""Utility functions for Discord MVP Backend"""
import re
from typing import Optional
from datetime import datetime
import bleach
import logging

logger = logging.getLogger(__name__)

# Allowed HTML tags for message content
ALLOWED_TAGS = ['b', 'i', 'strong', 'em', 'code', 'pre']
ALLOWED_ATTRIBUTES = {}


def sanitize_message_content(content: str) -> str:
    """
    Sanitize message content to prevent XSS attacks
    
    Args:
        content: Raw message content
    
    Returns:
        Sanitized content safe to store and display
    """
    if not content:
        return ""
    
    # Remove dangerous characters and HTML
    cleaned = bleach.clean(
        content,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        strip=True
    )
    
    return cleaned.strip()


def validate_username(username: str) -> bool:
    """
    Validate username format
    
    Args:
        username: Username to validate
    
    Returns:
        True if valid, False otherwise
    """
    if not username or len(username) < 3 or len(username) > 32:
        return False
    
    # Allow alphanumeric, underscore, hyphen
    pattern = r'^[a-zA-Z0-9_-]+$'
    return bool(re.match(pattern, username))


def validate_email(email: str) -> bool:
    """
    Basic email validation
    
    Args:
        email: Email to validate
    
    Returns:
        True if valid format
    """
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def generate_invite_code(length: int = 10) -> str:
    """
    Generate a random invite code
    
    Args:
        length: Length of code
    
    Returns:
        Random alphanumeric code
    """
    import secrets
    import string
    
    characters = string.ascii_letters + string.digits
    return ''.join(secrets.choice(characters) for _ in range(length))


def format_datetime(dt: Optional[datetime]) -> Optional[str]:
    """
    Format datetime to ISO format
    
    Args:
        dt: Datetime object
    
    Returns:
        ISO formatted string or None
    """
    if dt is None:
        return None
    return dt.isoformat()


def get_pagination_params(limit: int = 50, offset: int = 0) -> dict:
    """
    Validate and return pagination parameters
    
    Args:
        limit: Number of items per page (max 100)
        offset: Number of items to skip
    
    Returns:
        Validated pagination params
    """
    limit = min(max(limit, 1), 100)  # Clamp between 1-100
    offset = max(offset, 0)  # Ensure non-negative
    
    return {
        "limit": limit,
        "offset": offset
    }


def calculate_unread_count(
    last_read_at: Optional[datetime],
    latest_message_at: Optional[datetime]
) -> int:
    """
    Calculate unread message count based on timestamps
    
    Args:
        last_read_at: When user last read messages
        latest_message_at: When latest message was created
    
    Returns:
        Estimated unread count (0 if all read)
    """
    if not latest_message_at:
        return 0
    
    if not last_read_at or latest_message_at > last_read_at:
        return 1  # At least 1 unread
    
    return 0


def truncate_string(text: str, max_length: int = 100, suffix: str = "...") -> str:
    """
    Truncate string to max length
    
    Args:
        text: Text to truncate
        max_length: Maximum length
        suffix: Suffix to add if truncated
    
    Returns:
        Truncated text
    """
    if len(text) <= max_length:
        return text
    
    return text[:max_length - len(suffix)] + suffix


def is_mention(text: str) -> bool:
    """
    Check if message contains mentions (@user)
    
    Args:
        text: Message text
    
    Returns:
        True if contains @mentions
    """
    return bool(re.search(r'@[\w_-]+', text))


def extract_mentions(text: str) -> list[str]:
    """
    Extract all mentions from text
    
    Args:
        text: Message text
    
    Returns:
        List of mentioned usernames
    """
    matches = re.findall(r'@([\w_-]+)', text)
    return list(set(matches))  # Remove duplicates


def is_valid_url(url: str) -> bool:
    """
    Validate if string is a valid URL
    
    Args:
        url: URL string
    
    Returns:
        True if valid URL
    """
    pattern = r'^https?://[^\s/$.?#].[^\s]*$'
    return bool(re.match(pattern, url))


def parse_hashtags(text: str) -> list[str]:
    """
    Parse hashtags from text
    
    Args:
        text: Text to parse
    
    Returns:
        List of hashtags (without #)
    """
    matches = re.findall(r'#([\w_]+)', text)
    return list(set(matches))  # Remove duplicates


class Logger:
    """Custom logger for Discord MVP"""
    
    @staticmethod
    def info(message: str, **kwargs):
        """Log info message"""
        logger.info(message, extra=kwargs)
    
    @staticmethod
    def warning(message: str, **kwargs):
        """Log warning"""
        logger.warning(message, extra=kwargs)
    
    @staticmethod
    def error(message: str, **kwargs):
        """Log error"""
        logger.error(message, extra=kwargs)
    
    @staticmethod
    def debug(message: str, **kwargs):
        """Log debug"""
        logger.debug(message, extra=kwargs)
