import asyncio
import logging
from bot.validators import validate_order
from binance.exceptions import BinanceAPIException

logger = logging.getLogger("futurebot.orders")

async def place_order(client, symbol: str, side: str, order_type: str, quantity: float, price: float = None, stop_price: float = None) -> dict:
    """Validates parameters and places MARKET, LIMIT, or STOP_LIMIT order on Binance."""
    # Validate first
    errors = validate_order(symbol, side, order_type, quantity, price, stop_price)
    if errors:
        # Raise standard ValueError with error details
        error_code, error_msg = errors[0]
        logger.error(f"Order validation failed: {error_code} - {error_msg}")
        raise ValueError(f"{error_code}: {error_msg}")

    # Map STOP_LIMIT order type to Binance's STOP type
    if order_type == "STOP_LIMIT":
        res = await client.place_stop_limit_order(symbol, side, quantity, price, stop_price)
    elif order_type == "LIMIT":
        res = await client.place_limit_order(symbol, side, quantity, price)
    else:  # MARKET
        res = await client.place_market_order(symbol, side, quantity)

    logger.info(f"Order placed successfully: {res.get('orderId')} status: {res.get('status')}")
    return res

async def get_order_history(client, symbol: str = None, limit: int = 50, start_time: int = None, end_time: int = None) -> list:
    """Fetches order history. If symbol is not specified, pulls from a list of major assets in parallel."""
    filters = {}
    if limit:
        filters["limit"] = min(limit, 500)
    if start_time:
        filters["startTime"] = start_time
    if end_time:
        filters["endTime"] = end_time

    if symbol:
        try:
            return await client.get_all_orders(symbol, **filters)
        except BinanceAPIException as e:
            logger.error(f"Error fetching orders for {symbol}: {str(e)}")
            return []
    else:
        # Default symbols for global search
        target_symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"]
        tasks = []
        for sym in target_symbols:
            tasks.append(client.get_all_orders(sym, **filters))
        
        results = await asyncio.gather(*tasks, return_exceptions=True)
        orders = []
        for res in results:
            if isinstance(res, list):
                orders.extend(res)
            elif isinstance(res, Exception):
                logger.debug(f"Gather orders error (ignored): {str(res)}")
        
        # Sort merged orders by time descending
        orders.sort(key=lambda x: x.get("time", 0), reverse=True)
        return orders[:limit]

async def cancel_order(client, symbol: str, order_id: int) -> dict:
    """Cancels a specific order."""
    return await client.cancel_order(symbol, order_id)
