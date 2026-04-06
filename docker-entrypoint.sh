#!/bin/bash

# Wait for database directory to be available
mkdir -p /app/data

# Check if database exists, if not, initialize it
if [ ! -f "/app/data/stocks.db" ]; then
    echo "Database not found. Running data collection..."
    python backend/data_collector.py
else
    echo "Database exists. Starting server..."
fi

# Start the FastAPI server
exec python backend/main.py
