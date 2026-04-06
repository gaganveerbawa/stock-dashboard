import yfinance as yf
import pandas as pd
import requests
from typing import Dict, Optional
from sqlalchemy.orm import Session
from database import Stock, Company, get_db, create_tables
from config import STOCK_SYMBOLS
import logging
import time
import random

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class StockDataCollector:
    def __init__(self):
        self.symbols = STOCK_SYMBOLS

    def _fetch_with_retry(self, fn, label: str, retries: int = 3):
        for attempt in range(retries):
            try:
                return fn()
            except Exception as e:
                err = str(e)
                if "429" in err or "Too Many Requests" in err:
                    wait = (2 ** attempt) * random.uniform(10, 20)
                    logger.warning(f"Rate limited on {label}. Waiting {wait:.1f}s (attempt {attempt+1}/{retries})...")
                    time.sleep(wait)
                else:
                    logger.error(f"Error on {label}: {err}")
                    return None
        logger.error(f"All retries exhausted for {label}")
        return None

    def fetch_stock_data(self, symbol: str, period: str = "1y") -> Optional[pd.DataFrame]:
        def _fetch():
            ticker = yf.Ticker(symbol)
            data = ticker.history(period=period)
            if data.empty:
                logger.warning(f"No data found for symbol: {symbol}")
                return None
            data.reset_index(inplace=True)
            data['Date'] = pd.to_datetime(data['Date']).dt.tz_localize(None)
            data.columns = [col.strip() for col in data.columns]
            data = data[['Date', 'Open', 'High', 'Low', 'Close', 'Volume']]
            logger.info(f"Fetched {len(data)} rows for {symbol}")
            return data
        return self._fetch_with_retry(_fetch, label=f"history:{symbol}")

    def calculate_technical_indicators(self, df: pd.DataFrame) -> pd.DataFrame:
        df['daily_return'] = (df['Close'] - df['Open']) / df['Open'] * 100
        df['ma7'] = df['Close'].rolling(window=7, min_periods=1).mean()
        df['ma52_high'] = df['Close'].rolling(window=252, min_periods=1).max()
        df['ma52_low'] = df['Close'].rolling(window=252, min_periods=1).min()
        df['volatility'] = df['daily_return'].rolling(window=30, min_periods=1).std()
        df['daily_return'] = df['daily_return'].fillna(0)
        df['ma7'] = df['ma7'].fillna(df['Close'])
        df['ma52_high'] = df['ma52_high'].fillna(df['Close'])
        df['ma52_low'] = df['ma52_low'].fillna(df['Close'])
        df['volatility'] = df['volatility'].fillna(0)
        return df

    def get_company_info(self, symbol: str) -> Optional[Dict]:
        def _fetch():
            ticker = yf.Ticker(symbol)
            info = ticker.info  # Use full info for better data
            
            # All stocks are Indian, so default to INR
            currency = 'INR'
            currency_symbol = '₹'
            
            # Get sector and industry from info
            sector = info.get('sector', 'Unknown')
            industry = info.get('industry', 'Unknown')
            
            market_cap = info.get('marketCap', 0)
            if market_cap:
                market_cap = market_cap 
            
            return {
                'symbol': symbol,
                'name': info.get('longName', symbol),
                'sector': sector,
                'industry': industry,
                'market_cap': market_cap,
                'currency': currency,
                'currency_symbol': currency_symbol,
                'description': info.get('longBusinessSummary', '')
            }
        result = self._fetch_with_retry(_fetch, label=f"company_info:{symbol}")
        if result is None:
            logger.warning(f"Using fallback company info for {symbol}")
            return {'symbol': symbol, 'name': symbol, 'sector': 'Unknown',
                    'industry': 'Unknown', 'market_cap': 0, 'description': ''}
        return result

    def save_to_database(self, db: Session, symbol: str, df: pd.DataFrame):
        try:
            db.query(Stock).filter(Stock.symbol == symbol).delete()
            for _, row in df.iterrows():
                db.add(Stock(
                    symbol=symbol, date=row['Date'],
                    open_price=float(row['Open']), high_price=float(row['High']),
                    low_price=float(row['Low']), close_price=float(row['Close']),
                    volume=int(row['Volume']), daily_return=float(row['daily_return']),
                    ma7=float(row['ma7']), ma52_high=float(row['ma52_high']),
                    ma52_low=float(row['ma52_low']), volatility=float(row['volatility'])
                ))
            db.commit()
            logger.info(f"Saved {len(df)} records for {symbol}")
        except Exception as e:
            db.rollback()
            logger.error(f"Error saving data for {symbol}: {str(e)}")

    def save_company_info(self, db: Session, company_data: Dict):
        try:
            existing = db.query(Company).filter(Company.symbol == company_data['symbol']).first()
            
            if existing:
                # Update existing record
                for key, value in company_data.items():
                    if hasattr(existing, key):
                        setattr(existing, key, value)
            else:
                # Create new record
                company = Company(**company_data)
                db.add(company)
            
            db.commit()
            logger.info(f"Successfully saved company info for {company_data['symbol']}")
            
        except Exception as e:
            db.rollback()
            logger.error(f"Error saving company info: {str(e)}")

    def _check_connectivity(self) -> bool:
        try:
            r = requests.get("https://finance.yahoo.com", timeout=10)
            logger.info(f"✅ Yahoo Finance reachable: HTTP {r.status_code}")
            return True
        except Exception as e:
            logger.error(f"❌ Cannot reach Yahoo Finance: {e}")
            return False

    def collect_all_data(self):
        create_tables()
        logger.info("Checking network connectivity...")
        if not self._check_connectivity():
            logger.error("NETWORK ERROR: Cannot reach Yahoo Finance. Check DNS settings.")
            return

        db = next(get_db())
        try:
            for i, symbol in enumerate(self.symbols):
                logger.info(f"Collecting data for {symbol}...")
                if i > 0:
                    delay = random.uniform(1.0, 3.0)
                    logger.info(f"Waiting {delay:.1f}s...")
                    time.sleep(delay)

                stock_data = self.fetch_stock_data(symbol)
                if stock_data is not None:
                    stock_data = self.calculate_technical_indicators(stock_data)
                    self.save_to_database(db, symbol, stock_data)

                time.sleep(random.uniform(1.0, 3.0))

                company_info = self.get_company_info(symbol)
                if company_info is not None:
                    self.save_company_info(db, company_info)

                logger.info(f"Completed {symbol}")
        finally:
            db.close()


if __name__ == "__main__":
    collector = StockDataCollector()
    collector.collect_all_data()
    print("Data collection completed!")