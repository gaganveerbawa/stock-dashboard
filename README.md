# 📈 Stock Data Intelligence Dashboard

A full-stack stock market data dashboard with real-time visualization and comparison features, fully containerized with Docker.

## 📊 Features

- **📈 Interactive Charts**: Beautiful price charts with technical indicators
- **🔄 Time Period Filters**: 7 days, 30 days, 90 days, 1 year views
- **⚖️ Stock Comparison**: Compare two stocks with performance analysis
- **🎯 Market Overview**: Top gainers and losers
- **🔍 Search**: Filter companies by name or symbol
- **🐳 Docker Ready**: One-command deployment

## 🏗️ Project Structure

```
stock-dashboard/
├── backend/                 # FastAPI backend
│   ├── main.py             # Main API server
│   ├── database.py         # Database models
│   ├── data_collector.py   # Data collection from Yahoo Finance
│   ├── config.py           # Configuration settings
│   ├── models.py           # Pydantic models
│   └── __init__.py         # Package init
├── static/                 # Frontend files
│   ├── index.html          # Main dashboard
│   ├── script.js           # JavaScript functionality
│   └── style.css           # Styling
├── data/                   # Database storage
│   └── stocks.db           # SQLite database (auto-created)
├── Dockerfile              # Docker configuration
├── docker-compose.yml      # Docker orchestration
├── docker-entrypoint.sh    # Container startup script
├── .dockerignore           # Docker build optimizations
├── requirements.txt        # Python dependencies
└── README.md              # This file
```

## 🚀 Quick Start (Docker - Recommended)

### Prerequisites
- **Docker Desktop** (Mac) or **Docker Engine** (Linux)
- **Docker Compose**

### One-Command Setup
```bash
# Clone and run
git clone <repository-url>
cd stock-dashboard
docker-compose up --build -d

# Access dashboard
open http://localhost:8000
```

### Docker Commands
```bash
# Start (background)
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Check status
docker ps
```

## 📡 API Endpoints

### Core Endpoints
- `GET /` - Main dashboard
- `GET /companies` - List all available companies
- `GET /data/{symbol}?days=X` - Stock data for X days
- `GET /summary/{symbol}` - Stock summary and metrics
- `GET /compare?symbol1=X&symbol2=Y&days=Z` - Compare two stocks
- `GET /market-overview` - Market gainers and losers
- `GET /docs` - Interactive API documentation (Swagger)

### Example API Calls
```bash
# Get Apple stock data for 30 days
curl "http://localhost:8000/data/AAPL?days=30"

# Compare Apple vs Microsoft for 90 days
curl "http://localhost:8000/compare?symbol1=AAPL&symbol2=MSFT&days=90"

# Get market overview
curl "http://localhost:8000/market-overview"
```

## 💾 Data Sources

- **Yahoo Finance API**: Real-time and historical stock data
- **20 Companies**: Mix of US and Indian stocks
- **1 Year History**: Daily price data with technical indicators
- **SQLite Database**: Local storage for fast access

## 📈 Features in Detail

### Stock Analysis
- **Price Charts**: Interactive line charts with 7-day moving average
- **Technical Indicators**: Daily returns, volatility, 52-week highs/lows
- **Time Periods**: Flexible date ranges for analysis
- **Company Info**: Sector, market cap, description

### Stock Comparison
- **Dual Charts**: Side-by-side price comparison
- **Performance Metrics**: Returns, correlation, winner analysis
- **Flexible Timeframes**: Compare over any selected period
- **Visual Analysis**: Color-coded performance indicators

### Market Overview
- **Top Gainers**: Best performing stocks (daily)
- **Top Losers**: Worst performing stocks (daily)
- **Data Date**: Clear indication of data freshness
- **Quick Insights**: At-a-glance market sentiment

## 🛠️ Technology Stack

### Backend
- **FastAPI**: Modern Python web framework
- **SQLAlchemy**: Database ORM
- **SQLite**: Lightweight database
- **Pydantic**: Data validation
- **yfinance**: Yahoo Finance API client

### Frontend
- **HTML5/CSS3**: Modern web standards
- **JavaScript ES6+**: Interactive functionality
- **Bootstrap 5**: Responsive UI framework
- **Chart.js**: Beautiful data visualization
- **Font Awesome**: Icon library

### Containerization
- **Docker**: Container platform
- **Docker Compose**: Multi-container orchestration
- **Multi-stage builds**: Optimized image size
- **Volume mounting**: Data persistence

## 📝 Data Collection

The dashboard automatically collects:
- **Historical Prices**: 1 year of daily data
- **Technical Indicators**: Moving averages, volatility
- **Company Information**: Sector, market cap, description
- **Daily Updates**: Manual refresh for latest data

### Data Refresh
```bash
# To refresh data with latest market information
docker-compose exec stock-dashboard python backend/data_collector.py
```

## 🔧 Configuration

Edit `backend/config.py` to customize:
- **Stock Symbols**: Add/remove companies
- **Data Periods**: Change historical data range
- **API Settings**: Adjust server configuration
- **Database Location**: Change database path

### Docker Configuration
```yaml
# docker-compose.yml
environment:
  - API_HOST=0.0.0.0
  - API_PORT=8000
volumes:
  - ./data:/app/data  # Database persistence
```

## 🚨 Important Notes

- **Data Source**: Yahoo Finance (delayed, not real-time)
- **Manual Refresh**: Data must be manually updated
- **Single User**: Designed for individual analysis
- **Local Storage**: All data stored locally
- **No Python venv**: Docker handles all dependencies

## 📱 Usage Tips

1. **Start with Overview**: Check market overview for trends
2. **Individual Analysis**: Click companies for detailed charts
3. **Compare Stocks**: Use comparison feature for relative performance
4. **Time Periods**: Use different timeframes for trend analysis
5. **Search**: Use search to quickly find specific companies

## 🎯 Project Goals

This project demonstrates:
- **Full-stack Development**: End-to-end application
- **Data Engineering**: Collection, cleaning, storage
- **API Design**: RESTful services with documentation
- **Frontend Development**: Interactive dashboards
- **Data Visualization**: Chart integration and analysis
- **Containerization**: Docker-based deployment
- **Production Ready**: Scalable architecture

## 🐳 Docker Benefits

- **Environment Consistency**: Works the same everywhere
- **Easy Deployment**: One command setup
- **No Dependencies**: Self-contained containers
- **Port Management**: Automatic port handling
- **Data Persistence**: Survives container restarts
- **Production Ready**: Standard deployment approach

## � License

This project is for educational purposes. Stock data is provided by Yahoo Finance and subject to their terms of service.

## 🔗 Additional Resources

- **[DOCKER_GUIDE.md](DOCKER_GUIDE.md)**: Complete Docker documentation
- **[API Documentation](http://localhost:8000/docs)**: Interactive API docs
- **Docker Hub**: Container registry for deployment

---

**🎉 Ready for production with Docker!**
