FROM python:3.13-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY app/ ./app/

# Create models directory
RUN mkdir -p models

# Copy env (if available at build time - use docker secrets in production)
# COPY .env.local ../.env.local

# Run ML training on first launch, then start server
COPY start.py .
CMD ["python", "start.py"]

EXPOSE 8000
