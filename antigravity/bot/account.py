import logging

logger = logging.getLogger("futurebot.account")

async def get_balance(client) -> dict:
    """Fetches account information and returns the structured REST balance payload."""
    acc_info = await client.get_account_balance()
    
    # Process assets list, prioritizing USDT
    assets = []
    for asset in acc_info.get("assets", []):
        asset_name = asset.get("asset")
        if asset_name == "USDT":
            assets.append({
                "asset": asset_name,
                "walletBalance": str(asset.get("walletBalance", "0.00")),
                "availableBalance": str(asset.get("availableBalance", "0.00")),
                "unrealizedProfit": str(asset.get("unrealizedProfit", "0.00"))
            })
            
    if not assets:
        # Fallback default if USDT is missing from list
        assets.append({
            "asset": "USDT",
            "walletBalance": str(acc_info.get("totalWalletBalance", "0.00")),
            "availableBalance": str(acc_info.get("availableBalance", "0.00")),
            "unrealizedProfit": str(acc_info.get("totalUnrealizedProfit", "0.00"))
        })

    return {
        "success": True,
        "totalWalletBalance": str(acc_info.get("totalWalletBalance", "0.00")),
        "availableBalance": str(acc_info.get("availableBalance", "0.00")),
        "totalUnrealizedProfit": str(acc_info.get("totalUnrealizedProfit", "0.00")),
        "totalMarginBalance": str(acc_info.get("totalMarginBalance", "0.00")),
        "assets": assets
    }

async def get_positions(client) -> list:
    """Fetches account information and filters for non-zero open positions."""
    acc_info = await client.get_account_balance()
    positions = []
    
    for pos in acc_info.get("positions", []):
        try:
            amt = float(pos.get("positionAmt", 0))
            if amt != 0:
                positions.append({
                    "symbol": pos.get("symbol"),
                    "side": "LONG" if amt > 0 else "SHORT",
                    "positionAmt": str(pos.get("positionAmt")),
                    "entryPrice": str(pos.get("entryPrice")),
                    "unrealizedProfit": str(pos.get("unrealizedProfit")),
                    "leverage": str(pos.get("leverage"))
                })
        except (ValueError, TypeError):
            continue
            
    return positions
