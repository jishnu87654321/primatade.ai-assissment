import time
import asyncio
import logging
from fastapi import APIRouter, Request

router = APIRouter()
logger = logging.getLogger("futurebot.api.health")

@router.get("/status")
async def get_status(request: Request):
    client = request.app.state.client
    start_time = request.app.state.start_time
    
    try:
        latency = await client.ping()
        connected = latency != -1
        server_time = int(time.time() * 1000)
    except Exception as e:
        logger.error(f"Health check ping to Binance failed: {str(e)}", exc_info=True)
        latency = -1
        server_time = int(time.time() * 1000)
        connected = False

    uptime = int(time.time() - start_time)
    
    return {
        "success": True,
        "connected": connected,
        "testnet": True,
        "latencyMs": latency,
        "uptime": uptime,
        "baseUrl": client.BASE_URL,
        "serverTime": server_time
    }
