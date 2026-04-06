# 🐳 Docker Setup Guide

## 📋 Prerequisites

1. **Install Docker Desktop** (Mac) or **Docker Engine** (Linux)
2. **Verify Docker is running**:
   ```bash
   docker --version
   docker-compose --version
   ```

## 🚀 Quick Start

### Option 1: Using Docker Compose (Recommended)

```bash
# Build and run the dashboard
docker-compose up --build

# Access the dashboard
open http://localhost:8000
```

### Option 2: Using Docker Build

```bash
# Build the image
docker build -t stock-dashboard .

# Run the container
docker run -p 8000:8000 -v $(pwd)/data:/app/data stock-dashboard

# Access the dashboard
open http://localhost:8000
```

## 📁 Docker Files Created

### `Dockerfile`
- Multi-stage build for optimal size
- Python 3.11 slim base image
- Automatic dependency installation
- Volume mounting for data persistence

### `docker-compose.yml`
- Main service: stock-dashboard
- Optional service: data-collector
- Volume mounting for database persistence
- Port mapping (8000:8000)

### `.dockerignore`
- Excludes unnecessary files
- Reduces image size
- Improves build performance

### `docker-entrypoint.sh`
- Auto-initializes database if needed
- Starts the server
- Handles first-time setup

## 🎯 Docker Benefits

### ✅ **Environment Consistency**
- Same Python version everywhere
- Same dependencies
- No "works on my machine" issues

### ✅ **Easy Deployment**
- One command to run
- No setup required
- Works on any system with Docker

### ✅ **Data Persistence**
- Database stored in mounted volume
- Survives container restarts
- Easy backup and restore

### ✅ **Scalability**
- Easy to scale horizontally
- Load balancer ready
- Production ready

## 📊 Docker Commands

### Build and Run
```bash
# Build and start
docker-compose up --build

# Start in background
docker-compose up -d

# Stop containers
docker-compose down

# View logs
docker-compose logs -f
```

### Data Management
```bash
# Initialize database (first time only)
docker-compose run --rm stock-dashboard python backend/data_collector.py

# Backup database
docker cp stock-dashboard:/app/data/stocks.db ./backup.db

# Restore database
docker cp ./backup.db stock-dashboard:/app/data/stocks.db
```

### Development
```bash
# Rebuild after changes
docker-compose up --build

# Access container shell
docker-compose exec stock-dashboard bash

# View running containers
docker ps
```

## 🔧 Configuration

### Environment Variables
```yaml
environment:
  - API_HOST=0.0.0.0
  - API_PORT=8000
  - PYTHONPATH=/app
```

### Volume Mounts
```yaml
volumes:
  - ./data:/app/data          # Database persistence
  - ./static:/app/static      # Live code updates (dev only)
```

## 🚀 Production Deployment

### Option 1: Docker Hub
```bash
# Tag and push
docker tag stock-dashboard yourusername/stock-dashboard:latest
docker push yourusername/stock-dashboard:latest

# Pull and run
docker pull yourusername/stock-dashboard:latest
docker run -p 8000:8000 -v /path/to/data:/app/data yourusername/stock-dashboard:latest
```

### Option 2: Cloud Services
- **AWS ECS** - Container service
- **Google Cloud Run** - Serverless containers
- **Azure Container Instances** - Managed containers
- **DigitalOcean App Platform** - Simple deployment

## 📈 Performance

### Image Size
- **Base**: ~150MB (Python 3.11 slim)
- **With dependencies**: ~400MB
- **Optimized**: ~300MB (with .dockerignore)

### Resource Usage
- **Memory**: ~200-500MB
- **CPU**: Low (mostly I/O bound)
- **Storage**: ~50MB (database grows with data)

## 🔍 Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Kill existing process
lsof -ti:8000 | xargs kill -9

# Or use different port
docker run -p 8001:8000 stock-dashboard
```

#### Database Not Found
```bash
# Initialize database
docker-compose exec stock-dashboard python backend/data_collector.py
```

#### Permission Issues
```bash
# Fix data directory permissions
sudo chown -R $USER:$USER ./data
chmod 755 ./data
```

### Debug Mode
```bash
# View container logs
docker-compose logs stock-dashboard

# Access shell for debugging
docker-compose exec stock-dashboard bash

# Rebuild with no cache
docker-compose build --no-cache
```

## 🎯 When to Use Docker

### ✅ **Use Docker When:**
- Deploying to production
- Multiple developers working on project
- Need consistent environments
- Want easy setup and deployment
- Planning to scale the application

### ❌ **Skip Docker When:**
- Simple local development only
- Don't need deployment consistency
- Prefer native Python setup
- Very small project

## 📝 Summary

Docker is **highly recommended** for your stock dashboard because:

1. **Easy setup** - One command to run everything
2. **Consistent environment** - Works the same everywhere
3. **Data persistence** - Database survives restarts
4. **Production ready** - Standard deployment approach
5. **Scalable** - Easy to add more features

**Your project is perfect for Docker!** 🎉
