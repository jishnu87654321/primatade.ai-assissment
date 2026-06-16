import asyncio
import json
import logging
import time
import websockets
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger("futurebot.ws.price_feed")

class PriceStreamer:
    def __init__(self):
        self.client = None
        self.manager = None
        self.current_symbol = "btcusdt"
        self.binance_task = None
        self.logger = logger
        self._lock = asyncio.Lock()

    async def start(self, client, manager, symbol: str):
        self.client = client
        self.manager = manager
        self.current_symbol = symbol.lower()
        await self._restart_stream()

    async def change_symbol(self, symbol: str):
        async with self._lock:
            sym_lower = symbol.lower()
            if sym_lower == self.current_symbol:
                return
            self.logger.info(f"Switching global price stream from {self.current_symbol.upper()} to {sym_lower.upper()}")
            self.current_symbol = sym_lower
            await self._restart_stream()

    async def _restart_stream(self):
        if self.binance_task:
            self.binance_task.cancel()
            await asyncio.gather(self.binance_task, return_exceptions=True)
            self.binance_task = None
        
        self.binance_task = asyncio.create_task(self._run_binance_loop(self.current_symbol))

    async def _run_binance_loop(self, symbol: str):
        # Using the Binance Futures public stream URL
        url = f"wss://stream.binancefuture.com/ws/{symbol.lower()}@ticker"
        self.logger.info(f"Connecting to Binance price WS: {url}")
        
        reconnect_delay = 1
        while True:
            try:
                async with websockets.connect(url) as ws:
                    self.logger.info(f"Successfully connected to Binance price WS for {symbol.upper()}")
                    reconnect_delay = 1
                    async for message in ws:
                        data = json.loads(message)
                        
                        price = data.get("c", "0.00")
                        price_change = data.get("p", "0.00")
                        if float(price_change) > 0 and not price_change.startswith("+"):
                            price_change = "+" + price_change
                            
                        price_change_percent = data.get("P", "0.00")
                        try:
                            # Format price change percent (e.g. +0.002)
                            pct = float(price_change_percent) / 100.0
                            price_change_percent = f"{'+' if pct > 0 else ''}{pct:.4f}"
                        except Exception:
                            pass
                            
                        payload = {
                            "type": "PRICE_UPDATE",
                            "symbol": symbol.upper(),
                            "price": price,
                            "priceChange": price_change,
                            "priceChangePercent": price_change_percent,
                            "high24h": data.get("h", "0.00"),
                            "low24h": data.get("l", "0.00"),
                            "volume24h": data.get("v", "0.00"),
                            "timestamp": data.get("E", int(time.time() * 1000))
                        }
                        await self.manager.broadcast(payload)
            except asyncio.CancelledError:
                self.logger.info(f"Binance price stream loop for {symbol.upper()} cancelled.")
                break
            except Exception as e:
                self.logger.error(f"Binance price WS error for {symbol.upper()}: {str(e)}")
                await asyncio.sleep(reconnect_delay)
                reconnect_delay = min(reconnect_delay * 2, 60)

price_streamer = PriceStreamer()

async def start_price_stream(client, manager, symbol: str):
    await price_streamer.start(client, manager, symbol)

async def handle_price_websocket(websocket: WebSocket, manager):
    await manager.connect(websocket, group="prices")
    try:
        while True:
            data_text = await websocket.receive_text()
            try:
                data = json.loads(data_text)
                if data.get("action") == "subscribe" and "symbol" in data:
                    new_sym = data["symbol"]
                    await price_streamer.change_symbol(new_sym)
            except Exception as e:
                logger.error(f"Error handling client price ws request: {str(e)}")
    except WebSocketDisconnect:
        manager.disconnect(websocket)
