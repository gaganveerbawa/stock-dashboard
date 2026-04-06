import os
from pathlib import Path

# Base directory
BASE_DIR = Path(__file__).parent.parent

# Database configuration
DATABASE_URL = f"sqlite:///{BASE_DIR}/data/stocks.db"

# Stock symbols to track (Indian stocks only)
STOCK_SYMBOLS = [
    # Indian Stocks (NSE)
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
    "HINDUNILVR.NS", "SBIN.NS", "BAJFINANCE.NS", "BHARTIARTL.NS", "KOTAKBANK.NS"
]

# API Configuration
API_HOST = "0.0.0.0"
API_PORT = 8000
