import time
import logging
from typing import Optional
from fastapi import APIRouter, Request, Query
from pydantic import BaseModel
from bot.orders import place_order, get_order_history
from bot.validators import validate_order

router = APIRouter()
logger = logging.getLogger("futurebot.api.orders")

class PlaceOrderRequest(BaseModel):
    symbol: str
    side: str
    type: str
    quantity: float
    price: Optional[float] = None
    stop_price: Optional[float] = None
    stopPrice: Optional[float] = None

def parse_time_param(param) -> Optional[int]:
    if not param:
        return None
    if isinstance(param, int):
        return param
    if isinstance(param, str):
        if param.isdigit():
            return int(param)
        try:
            from datetime import datetime
            clean_str = param.replace("Z", "+00:00")
            dt = datetime.fromisoformat(clean_str)
            return int(dt.timestamp() * 1000)
        except Exception:
            pass
    return None

@router.post("/orders/place")
async def api_place_order(request: Request, body: PlaceOrderRequest):
    client = request.app.state.client
    
    # Align stop_price parameter from either snake_case or camelCase
    s_price = body.stop_price if body.stop_price is not None else body.stopPrice
    
    # We validate order first using the validator to raise ValueError directly
    errors = validate_order(
        body.symbol,
        body.side,
        body.type,
        body.quantity,
        body.price,
        s_price
    )
    if errors:
        # FastAPI Central Exception Handler will format this as standard validation error
        raise ValueError(f"{errors[0][0]}: {errors[0][1]}")
        
    res = await place_order(
        client,
        body.symbol,
        body.side,
        body.type,
        body.quantity,
        body.price,
        s_price
    )
    
    # Broadcast updates if in mock mode
    if getattr(client, "is_mock", False):
        manager = request.app.state.manager
        # Broadcast ORDER_UPDATE
        order_update = {
            "type": "ORDER_UPDATE",
            "orderId": res.get("orderId"),
            "clientOrderId": res.get("clientOrderId"),
            "symbol": res.get("symbol"),
            "side": res.get("side"),
            "orderType": body.type,
            "status": res.get("status"),
            "executedQty": str(res.get("executedQty", "0.000")),
            "avgPrice": str(res.get("avgPrice", "0.00")),
            "realizedPnl": "0.00",
            "commission": "0.00",
            "commissionAsset": "USDT",
            "transactTime": res.get("updateTime") or int(time.time() * 1000)
        }
        await manager.broadcast(order_update)
        
        # Broadcast ACCOUNT_UPDATE
        from bot.account import get_balance, get_positions
        try:
            balances = await get_balance(client)
            positions = await get_positions(client)
            acc_update = {
                "type": "ACCOUNT_UPDATE",
                "totalWalletBalance": balances.get("totalWalletBalance"),
                "availableBalance": balances.get("availableBalance"),
                "totalUnrealizedProfit": balances.get("totalUnrealizedProfit"),
                "positions": positions,
                "timestamp": int(time.time() * 1000)
            }
            await manager.broadcast(acc_update)
        except Exception as ex:
            logger.error(f"Error broadcasting mock ACCOUNT_UPDATE: {str(ex)}")
    
    return {
        "success": True,
        "orderId": res.get("orderId"),
        "clientOrderId": res.get("clientOrderId"),
        "symbol": res.get("symbol"),
        "side": res.get("side"),
        "type": body.type,
        "status": res.get("status"),
        "executedQty": str(res.get("executedQty", "0.000")),
        "origQty": str(res.get("origQty", "0.000")),
        "avgPrice": str(res.get("avgPrice", "0.00")),
        "price": str(res.get("price", "0.00")),
        "stopPrice": str(res.get("stopPrice", "0.00")) if res.get("stopPrice") is not None else None,
        "timeInForce": res.get("timeInForce", "GTC"),
        "transactTime": res.get("updateTime") or res.get("transactTime") or int(time.time() * 1000),
        "message": "Order placed successfully",
        "raw": res
    }

@router.get("/orders/history")
async def api_order_history(
    request: Request,
    symbol: Optional[str] = None,
    side: Optional[str] = None,
    type: Optional[str] = Query(None, alias="type"),
    status: Optional[str] = None,
    from_time: Optional[str] = Query(None, alias="from"),
    to_time: Optional[str] = Query(None, alias="to"),
    limit: int = 50,
    offset: int = 0
):
    client = request.app.state.client
    
    start_ms = parse_time_param(from_time)
    end_ms = parse_time_param(to_time)
    
    raw_orders = await get_order_history(
        client,
        symbol=symbol,
        limit=500,  # Fetch a larger batch to filter locally
        start_time=start_ms,
        end_time=end_ms
    )
    
    filtered_orders = []
    for o in raw_orders:
        # Filter by side
        if side and o.get("side") != side:
            continue
        # Filter by type
        if type and o.get("type") != type:
            continue
        # Filter by status
        if status and o.get("status") != status:
            continue
            
        filtered_orders.append({
            "orderId": o.get("orderId"),
            "clientOrderId": o.get("clientOrderId"),
            "symbol": o.get("symbol"),
            "side": o.get("side"),
            "type": o.get("type"),
            "status": o.get("status"),
            "origQty": str(o.get("origQty", "0.000")),
            "executedQty": str(o.get("executedQty", "0.000")),
            "avgPrice": str(o.get("avgPrice", "0.00")),
            "price": str(o.get("price", "0.00")),
            "timeInForce": o.get("timeInForce", "GTC"),
            "time": o.get("time") or o.get("updateTime") or int(time.time() * 1000),
            "updateTime": o.get("updateTime") or o.get("time") or int(time.time() * 1000)
        })
        
    total = len(filtered_orders)
    # Paginate
    paginated = filtered_orders[offset : offset + limit]
    
    return {
        "success": True,
        "total": total,
        "limit": limit,
        "offset": offset,
        "orders": paginated
    }
