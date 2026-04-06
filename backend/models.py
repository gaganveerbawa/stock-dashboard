from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional

# Response models for API
class StockDataResponse(BaseModel):
    symbol: str
    date: datetime
    open_price: float
    high_price: float
    low_price: float
    close_price: float
    volume: int
    daily_return: float
    ma7: float
    ma52_high: float
    ma52_low: float
    volatility: float
    
    class Config:
        from_attributes = True

class CompanyResponse(BaseModel):
    symbol: str
    name: str
    sector: str
    industry: str
    market_cap: float
    currency: str  # Add currency field
    currency_symbol: str  # Add currency symbol field
    description: str
    
    class Config:
        from_attributes = True

class StockSummaryResponse(BaseModel):
    symbol: str
    current_price: float
    day_change: float
    day_change_percent: float
    week_52_high: float
    week_52_low: float
    average_close: float
    volatility: float
    volume_avg: int

class StockComparisonResponse(BaseModel):
    symbol1: str
    symbol2: str
    correlation: float
    symbol1_data: List[StockDataResponse]
    symbol2_data: List[StockDataResponse]
    performance_comparison: dict

class ErrorResponse(BaseModel):
    error: str
    message: str
