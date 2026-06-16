import os
import json
import logging
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query

router = APIRouter()
logger = logging.getLogger("futurebot.api.log_feed")

async def get_last_log_lines(tail_count: int = 100) -> list:
    log_file_path = "logs/bot.log"
    if not os.path.exists(log_file_path):
        return []
    
    lines = []
    try:
        with open(log_file_path, "r", encoding="utf-8") as f:
            all_lines = f.readlines()
            target_lines = all_lines[-tail_count:]
            for line in target_lines:
                line = line.strip()
                if not line:
                    continue
                try:
                    data = json.loads(line)
                    lines.append({
                        "type": "LOG",
                        "level": data.get("level", "INFO"),
                        "message": data.get("message", ""),
                        "logger": data.get("logger", "futurebot"),
                        "timestamp": data.get("timestamp", "")
                    })
                except Exception:
                    lines.append({
                        "type": "LOG",
                        "level": "INFO",
                        "message": line,
                        "logger": "futurebot.raw",
                        "timestamp": ""
                    })
    except Exception as e:
        logger.error(f"Error reading log file for tail: {str(e)}")
        
    return lines

@router.get("/logs")
async def api_get_logs(tail: int = Query(100, ge=1, le=1000)):
    lines = await get_last_log_lines(tail)
    return {
        "success": True,
        "lines": lines
    }

async def handle_log_websocket(websocket: WebSocket, manager):
    await manager.connect(websocket, group="logs")
    
    # We can also push the last 50 logs immediately on connect so the feed isn't blank
    try:
        lines = await get_last_log_lines(50)
        for line in lines:
            await websocket.send_text(json.dumps(line))
    except Exception as e:
        logger.error(f"Error sending initial log tail: {str(e)}")

    try:
        while True:
            # Keep connection alive, listen for any messages (ignored)
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
