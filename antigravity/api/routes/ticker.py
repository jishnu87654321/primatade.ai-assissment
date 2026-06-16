import logging
from typing import Optional
from fastapi import APIRouter, Request

router = APIRouter()
logger = logging.getLogger("futurebot.api.ticker")

@router.get("/ticker")
async def get_ticker(request: Request, symbol: str = "BTCUSDT"):
    client = request.app.state.client
    res = await client.get_ticker(symbol)
    
    # Binance returns structure: {"symbol": "BTCUSDT", "price": "64983.20", "time": 1718000000000}
    return {
        "success": True,
        "symbol": res.get("symbol"),
        "price": str(res.get("price", "0.00")),
        "raw": res
    }
