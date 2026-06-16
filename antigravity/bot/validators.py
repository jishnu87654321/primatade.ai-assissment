from typing import Optional

def validate_order_params(
    symbol: str,
    side: str,
    order_type: str,
    quantity: float | str,
    price: float | str | None = None,
    stop_price: float | str | None = None
) -> tuple[bool, list[tuple[str, str]]]:
    """
    Validates order parameters and returns (is_valid: bool, errors: list of (error_code, message)).
    Collects all validation errors at once. Does not trigger side effects.
    """
    errors = []

    # 1. Symbol validation
    if not symbol or not isinstance(symbol, str):
        errors.append(("INVALID_SYMBOL", "Symbol is required."))
    elif symbol != symbol.upper():
        errors.append(("INVALID_SYMBOL", "Symbol must be uppercase."))

    # 2. Side validation
    if not side or not isinstance(side, str) or side not in ("BUY", "SELL"):
        errors.append(("INVALID_SIDE", f'Invalid side "{side}". Must be BUY or SELL.'))

    # 3. Order Type validation
    if not order_type or not isinstance(order_type, str) or order_type not in ("MARKET", "LIMIT", "STOP_LIMIT"):
        errors.append(("INVALID_ORDER_TYPE", f'Invalid order type "{order_type}". Must be MARKET, LIMIT, or STOP_LIMIT.'))

    # 4. Quantity validation
    if quantity is None:
        errors.append(("INVALID_QUANTITY", "Quantity must be greater than 0."))
    else:
        try:
            qty_val = float(quantity)
            if qty_val <= 0:
                errors.append(("INVALID_QUANTITY", "Quantity must be greater than 0."))
        except (ValueError, TypeError):
            errors.append(("INVALID_QUANTITY", f'Invalid quantity "{quantity}". Must be a positive number.'))

    # 5. Price validation (Required for LIMIT & STOP_LIMIT)
    if order_type in ("LIMIT", "STOP_LIMIT"):
        if price is None:
            errors.append(("PRICE_REQUIRED", "Price is required for LIMIT and STOP_LIMIT orders."))
        else:
            try:
                price_val = float(price)
                if price_val <= 0:
                    errors.append(("PRICE_REQUIRED", "Price must be greater than 0."))
            except (ValueError, TypeError):
                errors.append(("PRICE_REQUIRED", "Price must be a valid number."))

    # 6. Stop Price validation (Required for STOP_LIMIT)
    if order_type == "STOP_LIMIT":
        if stop_price is None:
            errors.append(("STOP_PRICE_REQUIRED", "Stop price is required for STOP_LIMIT orders."))
        else:
            try:
                stop_price_val = float(stop_price)
                if stop_price_val <= 0:
                    errors.append(("STOP_PRICE_REQUIRED", "Stop price must be greater than 0."))
            except (ValueError, TypeError):
                errors.append(("STOP_PRICE_REQUIRED", "Stop price must be a valid number."))

    return len(errors) == 0, errors

def validate_order(symbol, side, order_type, quantity, price, stop_price):
    """Backwards compatible wrapper to return list of errors only."""
    _, errors = validate_order_params(symbol, side, order_type, quantity, price, stop_price)
    return errors
