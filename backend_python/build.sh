#!/bin/bash
set -e

echo "Building Discord MVP Backend..."

# Install dependencies
echo "Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Create database tables
echo "Initializing database..."
python -c "
from app.database import engine
from app import models
models.Base.metadata.create_all(bind=engine)
print('Database tables created successfully')
"

echo "Build complete!"
