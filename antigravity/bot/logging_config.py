import logging
import logging.handlers
import json
import os
from datetime import datetime, timezone

class JSONFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "funcName": record.funcName,
        })

class WebSocketLogHandler(logging.Handler):
    def __init__(self, broadcast_fn):
        super().__init__()
        self.broadcast_fn = broadcast_fn  # ConnectionManager.broadcast

    def emit(self, record):
        import asyncio
        # Pre-format message using the standard JSON format for the WS stream:
        log_entry = {
            "type": "LOG",
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                loop.create_task(self.broadcast_fn(log_entry))
        except Exception:
            pass  # never let logging crash the app

def setup_logger(ws_broadcast_fn=None) -> logging.Logger:
    logger = logging.getLogger("futurebot")
    logger.setLevel(logging.DEBUG)

    # Avoid duplicate handlers if setup_logger is called multiple times
    if logger.handlers:
        return logger

    # Ensure logs directory exists
    os.makedirs("logs", exist_ok=True)

    # File handler — rotating, max 5MB, keep 3 backups
    fh = logging.handlers.RotatingFileHandler(
        "logs/bot.log", maxBytes=5_000_000, backupCount=3, encoding="utf-8"
    )
    fh.setFormatter(JSONFormatter())
    logger.addHandler(fh)

    # Console handler — human readable
    ch = logging.StreamHandler()
    ch.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s"))
    logger.addHandler(ch)

    # WebSocket handler — live feed to UI
    if ws_broadcast_fn:
        wsh = WebSocketLogHandler(ws_broadcast_fn)
        # Note: WebSocket handler uses format to build the JSON message
        wsh.setFormatter(JSONFormatter())
        logger.addHandler(wsh)

    return logger
