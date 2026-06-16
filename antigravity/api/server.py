import os
import time
import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from binance.exceptions import BinanceAPIException

from api.ws.manager import ConnectionManager
from api.ws.price_feed import start_price_stream, handle_price_websocket
from api.ws.order_feed import start_order_stream, handle_orders_websocket, handle_account_websocket
from api.ws.log_feed import handle_log_websocket
from api.ws import log_feed
from api.routes import orders, account, ticker, health
from bot.logging_config import setup_logger
from bot.client import BinanceFuturesClient, NetworkError
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", ".env"))

# Instantiate ConnectionManager and logging
manager = ConnectionManager()
logger = setup_logger(ws_broadcast_fn=manager.broadcast)

# Initialize Binance Client
api_key = os.getenv("BINANCE_API_KEY", "")
api_secret = os.getenv("BINANCE_API_SECRET", "")
client = BinanceFuturesClient(api_key=api_key, api_secret=api_secret)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    logger.info("FutureBot Antigravity starting up...")
    app.state.client = client
    app.state.manager = manager
    app.state.start_time = time.time()
    
    # Run the background streaming tasks
    await client.start_simulation(manager)
    price_task = asyncio.create_task(start_price_stream(client, manager, "BTCUSDT"))
    order_task = asyncio.create_task(start_order_stream(client, manager))
    
    yield
    
    # Shutdown logic
    logger.info("FutureBot Antigravity shutting down...")
    await client.stop_simulation()
    price_task.cancel()
    order_task.cancel()
    await asyncio.gather(price_task, order_task, return_exceptions=True)

app = FastAPI(title="FutureBot Antigravity", lifespan=lifespan)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# HTTP Request Logging Middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    # Redact sensitive parameters if logged, but here we just log path
    logger.info(f"Incoming REST Request: {request.method} {request.url.path}")
    start = time.perf_counter()
    response = await call_next(request)
    duration = int((time.perf_counter() - start) * 1000)
    logger.info(f"REST Response: {request.method} {request.url.path} | Status: {response.status_code} | Duration: {duration}ms")
    return response

# Exception Handlers mapping to standard envelopes
@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    msg = errors[0]["msg"] if errors else "Validation error"
    loc = ".".join(str(x) for x in errors[0]["loc"]) if errors else ""
    
    logger.error(f"Validation Error: {msg} on {loc}")
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error": {
                "code": "VALIDATION_ERROR",
                "message": f"{msg} (field: {loc})",
                "detail": str(errors)
            }
        }
    )

@app.exception_handler(ValueError)
async def value_error_handler(request: Request, exc: ValueError):
    msg_str = str(exc)
    parts = msg_str.split(": ", 1)
    if len(parts) == 2:
        code, msg = parts
    else:
        code = "VALIDATION_ERROR"
        msg = msg_str
        
    logger.error(f"Value Error: {code} - {msg}")
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "error": {
                "code": code,
                "message": msg,
                "detail": msg_str
            }
        }
    )

@app.exception_handler(BinanceAPIException)
async def binance_handler(request: Request, exc: BinanceAPIException):
    code = "BINANCE_API_ERROR"
    # Map common margin issues
    if str(exc.code) in ("-2019", "-2027", "-1015"):
        code = "INSUFFICIENT_BALANCE"
    elif exc.status_code == 429:
        code = "RATE_LIMIT_EXCEEDED"
    elif str(exc.code) in ("-1121", "-4164"):
        code = "INVALID_SYMBOL"
        
    logger.error(f"Binance API Error: Code {exc.code} | Message: {exc.message}")
    return JSONResponse(
        status_code=400,
        content={
            "success": False,
            "error": {
                "code": code,
                "message": exc.message,
                "detail": f"Binance error code: {exc.code}"
            }
        }
    )

@app.exception_handler(NetworkError)
async def network_error_handler(request: Request, exc: NetworkError):
    logger.error(f"Network Error: {exc.message}")
    return JSONResponse(
        status_code=503,
        content={
            "success": False,
            "error": {
                "code": "NETWORK_ERROR",
                "message": exc.message,
                "detail": exc.detail or ""
            }
        }
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled server exception", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": {
                "code": "UNKNOWN_ERROR",
                "message": "An unexpected error occurred.",
                "detail": str(exc)
            }
        }
    )

# Include REST Routers
app.include_router(orders.router, prefix="/api")
app.include_router(account.router, prefix="/api")
app.include_router(ticker.router, prefix="/api")
app.include_router(health.router, prefix="/api")
app.include_router(log_feed.router, prefix="/api")

# WebSocket Routes
@app.websocket("/ws/prices")
async def ws_prices(websocket: WebSocket):
    logger.info("WS Prices client attempting connection...")
    await handle_price_websocket(websocket, manager)

@app.websocket("/ws/orders")
async def ws_orders(websocket: WebSocket):
    logger.info("WS Orders client attempting connection...")
    await handle_orders_websocket(websocket, manager)

@app.websocket("/ws/logs")
async def ws_logs(websocket: WebSocket):
    logger.info("WS Logs client attempting connection...")
    await handle_log_websocket(websocket, manager)

@app.websocket("/ws/account")
async def ws_account(websocket: WebSocket):
    logger.info("WS Account client attempting connection...")
    await handle_account_websocket(websocket, manager, client)
