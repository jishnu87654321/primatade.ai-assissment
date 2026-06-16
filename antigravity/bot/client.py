import logging
import asyncio
import time
import random
import requests
from binance.client import Client
from binance.exceptions import BinanceAPIException

logger = logging.getLogger("futurebot.client")

class NetworkError(Exception):
    def __init__(self, message: str, detail: str = None):
        super().__init__(message)
        self.message = message
        self.detail = detail

class BinanceFuturesClient:
    BASE_URL = "https://testnet.binancefuture.com"
    WS_BASE = "wss://stream.binancefuture.com"

    def __init__(self, api_key: str, api_secret: str):
        self.api_key = api_key
        self.api_secret = api_secret
        self.logger = logger
        
        # Check if we should run in mock mode
        is_empty = not api_key or not api_secret
        is_placeholder = (
            "your_testnet_api" in api_key or 
            "your_testnet_api" in api_secret or
            "mock" in api_key.lower() or
            "mock" in api_secret.lower()
        )
        
        if is_empty or is_placeholder:
            self.is_mock = True
            self.client = None
            self.logger.warning("BINANCE_API_KEY or BINANCE_API_SECRET contains placeholders or is empty. Client starting in MOCK MODE.")
            
            # Local Paper Trading State
            self.mock_wallet_balance = 10000.00
            self.mock_available_balance = 10000.00
            self.mock_unrealized_pnl = 0.00
            self.mock_positions = {}  # symbol -> position dict
            self.mock_orders = []     # list of order dicts
            self.last_prices = {}     # symbol -> float
            self.sim_task = None
            self.manager = None
        else:
            self.is_mock = False
            self.client = Client(api_key, api_secret, testnet=True, requests_params={"timeout": 9.0})
            self.logger.info("BinanceFuturesClient initialized for Futures Testnet (Real Mode)")

    async def start_simulation(self, manager):
        if not self.is_mock:
            return
        self.manager = manager
        if not self.sim_task:
            self.sim_task = asyncio.create_task(self._run_simulation())
            self.logger.info("Mock Mode: Started Paper Trading simulation loop.")

    async def stop_simulation(self):
        if self.sim_task:
            self.sim_task.cancel()
            try:
                await self.sim_task
            except asyncio.CancelledError:
                pass
            self.sim_task = None
            self.logger.info("Mock Mode: Stopped Paper Trading simulation loop.")

    async def _run_simulation(self):
        while True:
            try:
                # Fetch live prices for supported major symbols from Binance public API
                url = "https://fapi.binance.com/fapi/v1/ticker/price"
                res = await asyncio.to_thread(requests.get, url, timeout=4)
                if res.status_code == 200:
                    tickers = res.json()
                    for t in tickers:
                        sym = t["symbol"]
                        if sym in ("BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT"):
                            self.last_prices[sym] = float(t["price"])
                
                # Update positions unrealized PnL & execute matching active orders
                await self._update_mock_state()
            except asyncio.CancelledError:
                break
            except Exception as e:
                self.logger.error(f"Error in mock simulation loop: {e}")
            await asyncio.sleep(1.5)

    async def _update_mock_state(self):
        # Calculate unrealized profit/loss on active positions
        self.mock_unrealized_pnl = 0.0
        for sym, pos in list(self.mock_positions.items()):
            cur_price = self.last_prices.get(sym)
            if cur_price:
                amt = float(pos["positionAmt"])
                entry = float(pos["entryPrice"])
                pnl = (cur_price - entry) * amt
                pos["unrealizedProfit"] = f"{pnl:.4f}"
                self.mock_unrealized_pnl += pnl

        # Re-evaluate open orders (limit & stop limit)
        for o in self.mock_orders:
            if o["status"] != "NEW":
                continue
                
            sym = o["symbol"]
            price_now = self.last_prices.get(sym)
            if not price_now:
                continue
                
            limit_price = float(o["price"]) if o["price"] and float(o["price"]) > 0 else None
            stop_price = float(o["stopPrice"]) if "stopPrice" in o and o["stopPrice"] and float(o["stopPrice"]) > 0 else None
            side = o["side"]
            o_type = o.get("type", o.get("origType", "LIMIT"))
            
            should_fill = False
            fill_price = price_now
            
            if o_type == "STOP" or o_type == "STOP_LIMIT":
                if side == "BUY" and price_now >= stop_price:
                    should_fill = True
                    fill_price = limit_price or stop_price
                elif side == "SELL" and price_now <= stop_price:
                    should_fill = True
                    fill_price = limit_price or stop_price
            elif o_type == "LIMIT":
                if side == "BUY" and price_now <= limit_price:
                    should_fill = True
                    fill_price = limit_price
                elif side == "SELL" and price_now >= limit_price:
                    should_fill = True
                    fill_price = limit_price
                    
            if should_fill:
                o["status"] = "FILLED"
                o["avgPrice"] = f"{fill_price:.2f}"
                o["executedQty"] = o["origQty"]
                o["updateTime"] = int(time.time() * 1000)
                
                self._execute_mock_trade(sym, side, float(o["origQty"]), fill_price)
                self.logger.info(f"Mock Order Filled: {o['orderId']} ({o_type} {side} {sym}) @ {fill_price}")
                
                # Broadcast real-time notifications via ws manager
                if self.manager:
                    order_update = {
                        "type": "ORDER_UPDATE",
                        "orderId": o["orderId"],
                        "clientOrderId": o["clientOrderId"],
                        "symbol": o["symbol"],
                        "side": o["side"],
                        "orderType": o_type,
                        "status": "FILLED",
                        "executedQty": str(o["executedQty"]),
                        "avgPrice": str(o["avgPrice"]),
                        "realizedPnl": "0.00",
                        "commission": "0.00",
                        "commissionAsset": "USDT",
                        "transactTime": o["updateTime"]
                    }
                    await self.manager.broadcast(order_update)
                    
                    # Also broadcast account update
                    acc_update = {
                        "type": "ACCOUNT_UPDATE",
                        "totalWalletBalance": f"{self.mock_wallet_balance:.2f}",
                        "availableBalance": f"{self.mock_available_balance:.2f}",
                        "totalUnrealizedProfit": f"{self.mock_unrealized_pnl:.2f}",
                        "positions": list(self.mock_positions.values()),
                        "timestamp": int(time.time() * 1000)
                    }
                    await self.manager.broadcast(acc_update)

        # Update available balance after position valuation changes
        margin_required = 0.0
        for s, p in self.mock_positions.items():
            margin_required += (abs(float(p["positionAmt"])) * float(p["entryPrice"])) / float(p["leverage"])
        self.mock_available_balance = self.mock_wallet_balance + self.mock_unrealized_pnl - margin_required

    def _execute_mock_trade(self, symbol: str, side: str, qty: float, price: float):
        trade_amt = qty if side == "BUY" else -qty
        
        pos = self.mock_positions.get(symbol)
        if not pos:
            pos = {
                "symbol": symbol,
                "positionAmt": "0.00",
                "entryPrice": "0.00",
                "unrealizedProfit": "0.00",
                "leverage": "10",
                "positionSide": "BOTH"
            }
            self.mock_positions[symbol] = pos
            
        cur_amt = float(pos["positionAmt"])
        cur_entry = float(pos["entryPrice"])
        
        new_amt = cur_amt + trade_amt
        
        realized_pnl = 0.0
        if cur_amt == 0:
            new_entry = price
        elif (cur_amt > 0 and trade_amt > 0) or (cur_amt < 0 and trade_amt < 0):
            new_entry = ((cur_amt * cur_entry) + (trade_amt * price)) / new_amt
        else:
            closed_qty = min(abs(cur_amt), abs(trade_amt))
            if cur_amt > 0:
                realized_pnl = (price - cur_entry) * closed_qty
            else:
                realized_pnl = (cur_entry - price) * closed_qty
                
            self.mock_wallet_balance += realized_pnl
            
            if abs(new_amt) < 1e-8:
                new_entry = 0.0
                new_amt = 0.0
            else:
                new_entry = cur_entry
                
        pos["positionAmt"] = f"{new_amt:.5f}"
        pos["entryPrice"] = f"{new_entry:.2f}"
        
        if new_amt == 0.0:
            if symbol in self.mock_positions:
                del self.mock_positions[symbol]
                
        margin_required = 0.0
        for s, p in self.mock_positions.items():
            margin_required += (abs(float(p["positionAmt"])) * float(p["entryPrice"])) / float(p["leverage"])
            
        self.mock_available_balance = self.mock_wallet_balance + self.mock_unrealized_pnl - margin_required

    def _execute_sync(self, func, *args, **kwargs):
        """Helper to run synchronous python-binance calls in a separate thread to avoid blocking."""
        func_name = func.__name__
        redacted_kwargs = {k: ("***" if "secret" in k.lower() or "key" in k.lower() else v) for k, v in kwargs.items()}
        self.logger.debug(f"Outgoing Request: {func_name} | Args: {args} | Kwargs: {redacted_kwargs}")
        
        try:
            res = func(*args, **kwargs)
            self.logger.debug(f"Incoming Response: {func_name} | Result keys/length: {list(res.keys()) if isinstance(res, dict) else len(res) if isinstance(res, list) else res}")
            return res
        except BinanceAPIException as e:
            self.logger.error(f"Binance API Error in {func_name}: Code {e.code} | Message: {e.message}")
            raise e
        except requests.exceptions.RequestException as e:
            self.logger.error(f"Network Error in {func_name}: {str(e)}")
            raise NetworkError(f"Connection to Binance failed: {str(e)}", detail=str(e))
        except Exception as e:
            self.logger.error(f"Unknown Error in {func_name}: {str(e)}")
            raise e

    # ── Orders ──────────────────────────────────────────────
    # ── Orders ──────────────────────────────────────────────
    async def place_market_order(self, symbol: str, side: str, quantity: float) -> dict:
        self.logger.info(f"Placing MARKET order: {side} {quantity} {symbol}")
        
        if self.is_mock:
            price_now = self.last_prices.get(symbol.upper())
            if not price_now:
                try:
                    url = f"https://fapi.binance.com/fapi/v1/ticker/price?symbol={symbol.upper()}"
                    res = requests.get(url, timeout=3)
                    if res.status_code == 200:
                        price_now = float(res.json()["price"])
                except Exception:
                    pass
            if not price_now:
                price_now = 65000.00
                
            order_id = int(time.time() * 1000) + random.randint(100, 999)
            res = {
                "orderId": order_id,
                "clientOrderId": f"mock_mkt_{int(time.time())}",
                "symbol": symbol.upper(),
                "side": side.upper(),
                "status": "FILLED",
                "price": "0.00",
                "avgPrice": f"{price_now:.2f}",
                "origQty": str(quantity),
                "executedQty": str(quantity),
                "cumQty": str(quantity),
                "cumQuote": f"{(quantity * price_now):.2f}",
                "timeInForce": "GTC",
                "type": "MARKET",
                "reduceOnly": False,
                "closePosition": False,
                "positionSide": "BOTH",
                "stopPrice": "0.00",
                "workingType": "CONTRACT_PRICE",
                "origType": "MARKET",
                "updateTime": int(time.time() * 1000)
            }
            self.mock_orders.append(res)
            self._execute_mock_trade(symbol.upper(), side.upper(), quantity, price_now)
            self.logger.debug(f"Mock Response: place_market_order | Result: {res}")
            return res
            
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_create_order,
            symbol=symbol,
            side=side,
            type="MARKET",
            quantity=quantity
        )

    async def place_limit_order(self, symbol: str, side: str, quantity: float, price: float) -> dict:
        self.logger.info(f"Placing LIMIT order: {side} {quantity} {symbol} @ {price}")
        
        if self.is_mock:
            order_id = int(time.time() * 1000) + random.randint(100, 999)
            res = {
                "orderId": order_id,
                "clientOrderId": f"mock_lim_{int(time.time())}",
                "symbol": symbol.upper(),
                "side": side.upper(),
                "status": "NEW",
                "price": str(price),
                "avgPrice": "0.00",
                "origQty": str(quantity),
                "executedQty": "0.000",
                "cumQty": "0.000",
                "cumQuote": "0.00",
                "timeInForce": "GTC",
                "type": "LIMIT",
                "reduceOnly": False,
                "closePosition": False,
                "positionSide": "BOTH",
                "stopPrice": "0.00",
                "workingType": "CONTRACT_PRICE",
                "origType": "LIMIT",
                "updateTime": int(time.time() * 1000)
            }
            self.mock_orders.append(res)
            self.logger.debug(f"Mock Response: place_limit_order | Result: {res}")
            return res

        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_create_order,
            symbol=symbol,
            side=side,
            type="LIMIT",
            quantity=quantity,
            price=price,
            timeInForce="GTC"
        )

    async def place_stop_limit_order(self, symbol: str, side: str, quantity: float, price: float, stop_price: float) -> dict:
        self.logger.info(f"Placing STOP_LIMIT order: {side} {quantity} {symbol} @ {price} (stop: {stop_price})")
        
        if self.is_mock:
            order_id = int(time.time() * 1000) + random.randint(100, 999)
            res = {
                "orderId": order_id,
                "clientOrderId": f"mock_stp_{int(time.time())}",
                "symbol": symbol.upper(),
                "side": side.upper(),
                "status": "NEW",
                "price": str(price),
                "avgPrice": "0.00",
                "origQty": str(quantity),
                "executedQty": "0.000",
                "cumQty": "0.000",
                "cumQuote": "0.00",
                "timeInForce": "GTC",
                "type": "STOP_LIMIT",
                "reduceOnly": False,
                "closePosition": False,
                "positionSide": "BOTH",
                "stopPrice": str(stop_price),
                "workingType": "CONTRACT_PRICE",
                "origType": "STOP",
                "updateTime": int(time.time() * 1000)
            }
            self.mock_orders.append(res)
            self.logger.debug(f"Mock Response: place_stop_limit_order | Result: {res}")
            return res

        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_create_order,
            symbol=symbol,
            side=side,
            type="STOP",
            quantity=quantity,
            price=price,
            stopPrice=stop_price,
            timeInForce="GTC"
        )

    async def get_order(self, symbol: str, order_id: int) -> dict:
        if self.is_mock:
            for o in self.mock_orders:
                if o["orderId"] == order_id:
                    return o
            return {
                "orderId": order_id,
                "clientOrderId": f"mock_{order_id}",
                "symbol": symbol.upper(),
                "side": "BUY",
                "status": "NEW",
                "price": "65000.00",
                "avgPrice": "0.00",
                "origQty": "0.001",
                "executedQty": "0.000",
                "timeInForce": "GTC",
                "type": "LIMIT",
                "updateTime": int(time.time() * 1000)
            }
            
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_get_order,
            symbol=symbol,
            orderId=order_id
        )

    async def get_all_orders(self, symbol: str, **filters) -> list:
        if self.is_mock:
            matching = [o for o in self.mock_orders if o["symbol"].upper() == symbol.upper()]
            matching.sort(key=lambda x: x.get("updateTime", 0), reverse=True)
            return matching
            
        params = {"symbol": symbol}
        if "limit" in filters:
            params["limit"] = filters["limit"]
        if "startTime" in filters:
            params["startTime"] = filters["startTime"]
        if "endTime" in filters:
            params["endTime"] = filters["endTime"]
        
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_get_all_orders,
            **params
        )

    async def cancel_order(self, symbol: str, order_id: int) -> dict:
        self.logger.info(f"Cancelling order {order_id} for symbol {symbol}")
        if self.is_mock:
            for o in self.mock_orders:
                if o["orderId"] == order_id:
                    o["status"] = "CANCELED"
                    o["updateTime"] = int(time.time() * 1000)
                    return o
            return {
                "orderId": order_id,
                "symbol": symbol.upper(),
                "status": "CANCELED"
            }
            
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_cancel_order,
            symbol=symbol,
            orderId=order_id
        )

    # ── Account ─────────────────────────────────────────────
    async def get_account_balance(self) -> dict:
        if self.is_mock:
            pos_list = list(self.mock_positions.values())
            return {
                "totalWalletBalance": f"{self.mock_wallet_balance:.2f}",
                "availableBalance": f"{self.mock_available_balance:.2f}",
                "totalUnrealizedProfit": f"{self.mock_unrealized_pnl:.2f}",
                "totalMarginBalance": f"{(self.mock_wallet_balance + self.mock_unrealized_pnl):.2f}",
                "assets": [
                    {
                        "asset": "USDT",
                        "walletBalance": f"{self.mock_wallet_balance:.2f}",
                        "availableBalance": f"{self.mock_available_balance:.2f}",
                        "unrealizedProfit": f"{self.mock_unrealized_pnl:.2f}"
                    }
                ],
                "positions": pos_list
            }
            
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_account
        )

    async def get_positions(self) -> list:
        if self.is_mock:
            return list(self.mock_positions.values())
            
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_position_information
        )

    # ── Market data ─────────────────────────────────────────
    async def get_ticker(self, symbol: str) -> dict:
        if self.is_mock:
            try:
                url = f"https://fapi.binance.com/fapi/v1/ticker/price?symbol={symbol.upper()}"
                res = await asyncio.to_thread(requests.get, url, timeout=4)
                if res.status_code == 200:
                    data = res.json()
                    return {
                        "symbol": symbol.upper(),
                        "price": data.get("price", "0.00"),
                        "time": int(time.time() * 1000)
                    }
            except Exception as e:
                self.logger.error(f"Error fetching live ticker: {e}")
            return {
                "symbol": symbol.upper(),
                "price": "64983.20",
                "time": int(time.time() * 1000)
            }
            
        return await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_symbol_ticker,
            symbol=symbol
        )

    async def ping(self) -> int:
        start_time = time.perf_counter()
        if self.is_mock:
            try:
                url = "https://fapi.binance.com/fapi/v1/ping"
                await asyncio.to_thread(requests.get, url, timeout=4)
                return int((time.perf_counter() - start_time) * 1000)
            except Exception:
                return -1
            
        await asyncio.to_thread(self._execute_sync, self.client.futures_time)
        latency = int((time.perf_counter() - start_time) * 1000)
        return latency

    # ── User Data Stream ────────────────────────────────────
    async def get_listen_key(self) -> str:
        if self.is_mock:
            return "mock_listen_key_12345"
            
        res = await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_stream_get_listen_key
        )
        if isinstance(res, dict) and "listenKey" in res:
            return res["listenKey"]
        return res

    async def keepalive_listen_key(self, listen_key: str):
        if self.is_mock:
            return
        await asyncio.to_thread(
            self._execute_sync,
            self.client.futures_stream_keepalive,
            listenKey=listen_key
        )
