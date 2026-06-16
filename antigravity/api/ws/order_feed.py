import asyncio
import json
import logging
import time
import websockets
from fastapi import WebSocket, WebSocketDisconnect
from bot.account import get_balance, get_positions

logger = logging.getLogger("futurebot.ws.order_feed")

async def keepalive_loop(client, listen_key: str):
    logger.info("Starting listenKey keep-alive loop (runs every 30 minutes)")
    while True:
        try:
            await asyncio.sleep(30 * 60)
            logger.info("Sending keep-alive ping for listenKey")
            await client.keepalive_listen_key(listen_key)
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error(f"Error keeping listenKey alive: {str(e)}")

async def start_order_stream(client, manager):
    logger.info("Starting User Data Stream background task...")
    
    if getattr(client, "is_mock", False):
        logger.info("Mock Mode: User Data Stream mock loop running (idle).")
        while True:
            try:
                await asyncio.sleep(3600)
            except asyncio.CancelledError:
                break
        return
        
    reconnect_delay = 1
    
    while True:
        try:
            # 1. Fetch listenKey
            listen_key = await client.get_listen_key()
            logger.info(f"ListenKey obtained: {listen_key}")
            
            # Start keep-alive
            keepalive_task = asyncio.create_task(keepalive_loop(client, listen_key))
            
            # 2. Connect to WebSocket
            url = f"wss://stream.binancefuture.com/ws/{listen_key}"
            logger.info(f"Connecting to Binance User Stream: {url}")
            
            try:
                async with websockets.connect(url) as ws:
                    logger.info("Successfully connected to User Data Stream WS")
                    reconnect_delay = 1
                    
                    async for message in ws:
                        data = json.loads(message)
                        event_type = data.get("e")
                        logger.debug(f"User Stream Event: {event_type}")
                        
                        if event_type == "ORDER_TRADE_UPDATE":
                            o = data.get("o", {})
                            order_update = {
                                "type": "ORDER_UPDATE",
                                "orderId": o.get("i"),
                                "clientOrderId": o.get("c"),
                                "symbol": o.get("s"),
                                "side": o.get("S"),
                                "orderType": o.get("o"),
                                "status": o.get("X"),
                                "executedQty": str(o.get("z")),
                                "avgPrice": str(o.get("ap")),
                                "realizedPnl": str(o.get("rp")),
                                "commission": str(o.get("n", "0")),
                                "commissionAsset": o.get("N", "USDT"),
                                "transactTime": o.get("T", int(time.time() * 1000))
                            }
                            logger.info(f"Broadcasting ORDER_UPDATE: {o.get('i')} status: {o.get('X')}")
                            await manager.broadcast(order_update)
                            
                        elif event_type == "ACCOUNT_UPDATE":
                            try:
                                balances = await get_balance(client)
                                positions = await get_positions(client)
                                acc_update = {
                                    "type": "ACCOUNT_UPDATE",
                                    "totalWalletBalance": balances.get("totalWalletBalance"),
                                    "availableBalance": balances.get("availableBalance"),
                                    "totalUnrealizedProfit": balances.get("totalUnrealizedProfit"),
                                    "positions": positions,
                                    "timestamp": data.get("E", int(time.time() * 1000))
                                }
                                logger.info("Broadcasting ACCOUNT_UPDATE")
                                await manager.broadcast(acc_update)
                            except Exception as ex:
                                logger.error(f"Error handling ACCOUNT_UPDATE event: {str(ex)}")
            finally:
                keepalive_task.cancel()
                await asyncio.gather(keepalive_task, return_exceptions=True)
                
        except asyncio.CancelledError:
            logger.info("User Data Stream background task cancelled.")
            break
        except Exception as e:
            logger.error(f"User Data Stream connection error: {str(e)}")
            await asyncio.sleep(reconnect_delay)
            reconnect_delay = min(reconnect_delay * 2, 60)

async def handle_orders_websocket(websocket: WebSocket, manager):
    await manager.connect(websocket, group="orders")
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def handle_account_websocket(websocket: WebSocket, manager, client):
    await manager.connect(websocket, group="account")
    
    # Immediately push initial account state upon connection
    try:
        balances = await get_balance(client)
        positions = await get_positions(client)
        initial_payload = {
            "type": "ACCOUNT_UPDATE",
            "totalWalletBalance": balances.get("totalWalletBalance"),
            "availableBalance": balances.get("availableBalance"),
            "totalUnrealizedProfit": balances.get("totalUnrealizedProfit"),
            "positions": positions,
            "timestamp": int(time.time() * 1000)
        }
        await websocket.send_text(json.dumps(initial_payload))
    except Exception as e:
        logger.error(f"Error fetching initial account state: {str(e)}")
        
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
