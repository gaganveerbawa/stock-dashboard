from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta
from typing import List, Optional
import pandas as pd
import numpy as np

from database import get_db, Stock, Company
from models import (
    StockDataResponse, CompanyResponse, StockSummaryResponse, 
    StockComparisonResponse, ErrorResponse
)
from config import API_HOST, API_PORT

# Initialize FastAPI app
app = FastAPI(
    title="Stock Data Intelligence Dashboard",
    description="A REST API for stock market data analysis and visualization",
    version="1.0.0"
)

# Mount static files
import os
app.mount("/static", StaticFiles(directory=os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")), name="static")

@app.get("/debug", response_class=HTMLResponse)
async def debug_page():
    """
    Debug page for testing
    """
    try:
        debug_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "debug_dashboard.html")
        with open(debug_path, "r") as f:
            return HTMLResponse(content=f.read())
    except FileNotFoundError:
        return HTMLResponse(content="<h1>Debug page not found</h1>")

@app.get("/", response_class=HTMLResponse)
async def read_root():
    """
    Serve the main dashboard page
    """
    try:
        html_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "index.html")
        with open(html_path, "r") as f:
            return HTMLResponse(content=f.read())
    except FileNotFoundError:
        return HTMLResponse(content="""
        <html>
            <head><title>Stock Dashboard</title></head>
            <body>
                <h1>Stock Data Intelligence Dashboard</h1>
                <p>Frontend not found. Please access the API endpoints directly.</p>
                <p><a href="/docs">API Documentation</a></p>
            </body>
        </html>
        """)

@app.get("/companies", response_model=List[CompanyResponse])
async def get_companies(db: Session = Depends(get_db)):
    """
    Get list of all available companies
    """
    try:
        companies = db.query(Company).all()
        return companies
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/data/{symbol}", response_model=List[StockDataResponse])
async def get_stock_data(
    symbol: str, 
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """
    Get stock data for a specific symbol for the last N days
    """
    try:
        # Calculate start date
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        # Query stock data
        stock_data = db.query(Stock).filter(
            Stock.symbol == symbol.upper(),
            Stock.date >= start_date,
            Stock.date <= end_date
        ).order_by(desc(Stock.date)).all()
        
        if not stock_data:
            raise HTTPException(status_code=404, detail=f"No data found for symbol: {symbol}")
        
        return stock_data
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/summary/{symbol}", response_model=StockSummaryResponse)
async def get_stock_summary(symbol: str, db: Session = Depends(get_db)):
    """
    Get 52-week summary for a stock
    """
    try:
        # Get the most recent data point
        latest_data = db.query(Stock).filter(
            Stock.symbol == symbol.upper()
        ).order_by(desc(Stock.date)).first()
        
        if not latest_data:
            raise HTTPException(status_code=404, detail=f"No data found for symbol: {symbol}")
        
        # Get 52-week high and low
        week_52_data = db.query(
            func.max(Stock.high_price).label('week_52_high'),
            func.min(Stock.low_price).label('week_52_low'),
            func.avg(Stock.close_price).label('avg_close'),
            func.avg(Stock.volatility).label('avg_volatility'),
            func.avg(Stock.volume).label('avg_volume')
        ).filter(
            Stock.symbol == symbol.upper(),
            Stock.date >= datetime.now() - timedelta(days=365)
        ).first()
        
        # Get previous day's data for change calculation
        previous_data = db.query(Stock).filter(
            Stock.symbol == symbol.upper(),
            Stock.date < latest_data.date
        ).order_by(desc(Stock.date)).first()
        
        day_change = 0
        day_change_percent = 0
        if previous_data:
            day_change = latest_data.close_price - previous_data.close_price
            day_change_percent = (day_change / previous_data.close_price) * 100
        
        summary = StockSummaryResponse(
            symbol=symbol.upper(),
            current_price=latest_data.close_price,
            day_change=day_change,
            day_change_percent=day_change_percent,
            week_52_high=week_52_data.week_52_high or latest_data.high_price,
            week_52_low=week_52_data.week_52_low or latest_data.low_price,
            average_close=round(week_52_data.avg_close, 2),
            volatility=round(week_52_data.avg_volatility, 4),
            volume_avg=int(week_52_data.avg_volume or 0)
        )
        
        return summary
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/compare", response_model=StockComparisonResponse)
async def compare_stocks(
    symbol1: str = Query(..., description="First stock symbol"),
    symbol2: str = Query(..., description="Second stock symbol"),
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db)
):
    """
    Compare performance of two stocks
    """
    try:
        # Get data for both symbols
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days)
        
        data1 = db.query(Stock).filter(
            Stock.symbol == symbol1.upper(),
            Stock.date >= start_date,
            Stock.date <= end_date
        ).order_by(Stock.date).all()
        
        data2 = db.query(Stock).filter(
            Stock.symbol == symbol2.upper(),
            Stock.date >= start_date,
            Stock.date <= end_date
        ).order_by(Stock.date).all()
        
        if not data1:
            raise HTTPException(status_code=404, detail=f"No data found for symbol: {symbol1}")
        if not data2:
            raise HTTPException(status_code=404, detail=f"No data found for symbol: {symbol2}")
        
        # Calculate correlation using closing prices
        df1 = pd.DataFrame([(d.date, d.close_price) for d in data1], columns=['date', 'close1'])
        df2 = pd.DataFrame([(d.date, d.close_price) for d in data2], columns=['date', 'close2'])
        
        # Merge on date to align data points
        merged = pd.merge(df1, df2, on='date', how='inner')
        
        if len(merged) < 2:
            correlation = 0
        else:
            correlation = merged['close1'].corr(merged['close2'])
            if pd.isna(correlation):
                correlation = 0
        
        # Calculate performance comparison
        perf1_start = data1[0].close_price
        perf1_end = data1[-1].close_price
        perf1_return = ((perf1_end - perf1_start) / perf1_start) * 100
        
        perf2_start = data2[0].close_price
        perf2_end = data2[-1].close_price
        perf2_return = ((perf2_end - perf2_start) / perf2_start) * 100
        
        performance_comparison = {
            "symbol1_return": round(perf1_return, 2),
            "symbol2_return": round(perf2_return, 2),
            "winner": symbol1.upper() if perf1_return > perf2_return else symbol2.upper(),
            "correlation": round(correlation, 4)
        }
        
        comparison = StockComparisonResponse(
            symbol1=symbol1.upper(),
            symbol2=symbol2.upper(),
            correlation=round(correlation, 4),
            symbol1_data=data1,
            symbol2_data=data2,
            performance_comparison=performance_comparison
        )
        
        return comparison
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/market-overview")
async def get_market_overview(db: Session = Depends(get_db)):
    """
    Get market overview with top gainers and losers
    """
    try:
        # Get the most recent data point for each symbol
        subquery = db.query(
            Stock.symbol,
            func.max(Stock.date).label('latest_date')
        ).group_by(Stock.symbol).subquery()
        
        latest_stocks = db.query(Stock).join(
            subquery,
            (Stock.symbol == subquery.c.symbol) & (Stock.date == subquery.c.latest_date)
        ).all()
        
        # Convert to list with daily returns (already calculated)
        stocks_with_returns = []
        for stock in latest_stocks:
            stocks_with_returns.append({
                'symbol': stock.symbol,
                'price': stock.close_price,
                'change': stock.daily_return,  # Use pre-calculated daily return
                'volume': stock.volume
            })
        
        # Sort by change
        top_gainers = sorted(stocks_with_returns, key=lambda x: x['change'], reverse=True)[:5]
        top_losers = sorted(stocks_with_returns, key=lambda x: x['change'])[:5]
        
        return {
            'top_gainers': top_gainers,
            'top_losers': top_losers,
            'total_stocks': len(stocks_with_returns),
            'data_date': latest_stocks[0].date.strftime('%Y-%m-%d') if latest_stocks else None,
            'description': f'Top performers for {latest_stocks[0].date.strftime("%B %d, %Y")}' if latest_stocks else "No data available"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    """
    Health check endpoint
    """
    return {"status": "healthy", "timestamp": datetime.now()}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=API_HOST, port=API_PORT)
