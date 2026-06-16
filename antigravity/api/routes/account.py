import logging
from fastapi import APIRouter, Request
from bot.account import get_balance

router = APIRouter()
logger = logging.getLogger("futurebot.api.account")

@router.get("/account/balance")
async def get_account_balance(request: Request):
    client = request.app.state.client
    # Let the central server exception handlers wrap any BinanceAPIException or NetworkError
    res = await get_balance(client)
    return res
