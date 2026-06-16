import json
import logging
from fastapi import WebSocket

logger = logging.getLogger("futurebot.ws.manager")

class ConnectionManager:
    def __init__(self):
        self.active: list[WebSocket] = []
        self.groups: dict[str, list[WebSocket]] = {
            "prices": [],
            "orders": [],
            "account": [],
            "logs": []
        }

    async def connect(self, ws: WebSocket, group: str = None):
        await ws.accept()
        self.active.append(ws)
        if group and group in self.groups:
            self.groups[group].append(ws)
            logger.info(f"WebSocket client connected to group '{group}'. Active in group: {len(self.groups[group])}")
        else:
            logger.info(f"WebSocket client connected (no group). Active connections: {len(self.active)}")

    def disconnect(self, ws: WebSocket):
        if ws in self.active:
            self.active.remove(ws)
        for g in self.groups:
            if ws in self.groups[g]:
                self.groups[g].remove(ws)
        logger.info(f"WebSocket client disconnected. Active connections: {len(self.active)}")

    async def broadcast(self, data: dict, group: str = None):
        # Auto-route by payload type if group is not explicitly provided
        if not group:
            payload_type = data.get("type")
            if payload_type == "PRICE_UPDATE":
                group = "prices"
            elif payload_type == "ORDER_UPDATE":
                group = "orders"
            elif payload_type == "ACCOUNT_UPDATE":
                group = "account"
            elif payload_type == "LOG":
                group = "logs"

        msg = json.dumps(data)
        targets = self.groups.get(group, self.active) if group else self.active
        
        if not targets:
            return

        for ws in list(targets):
            try:
                await ws.send_text(msg)
            except Exception as e:
                logger.debug(f"Broadcast failed for connection: {str(e)}")
                try:
                    self.disconnect(ws)
                except Exception:
                    pass
