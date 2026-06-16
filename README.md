# PrimeTrade.ai — Binance Futures Trading Bot Dashboard

> **A professional-grade, real-time trading dashboard connected to Binance Futures Testnet.**  
> Place orders, monitor positions, stream live prices, and track your full trading history — all from one sleek web interface.

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
   - [Prerequisites](#prerequisites)
   - [Step 1 — Clone & Install Frontend](#step-1--clone--install-frontend)
   - [Step 2 — Set Up Python Backend](#step-2--set-up-python-backend)
   - [Step 3 — Configure API Keys](#step-3--configure-api-keys)
   - [Step 4 — Run the App](#step-4--run-the-app)
5. [Pages & Features](#pages--features)
   - [Landing Page](#-landing-page)
   - [Dashboard](#-dashboard)
   - [Place Order](#-place-order)
   - [Order History](#-order-history)
   - [Live Feed](#-live-feed)
6. [Real-Time Data Streams](#real-time-data-streams)
7. [REST API Reference](#rest-api-reference)
8. [WebSocket Channels](#websocket-channels)
9. [Order Types Supported](#order-types-supported)
10. [Trading Modes](#trading-modes)
11. [Keyboard Shortcuts](#keyboard-shortcuts)
12. [Environment Variables](#environment-variables)
13. [Architecture Diagram](#architecture-diagram)
14. [Troubleshooting](#troubleshooting)

---

## Overview

**PrimeTrade.ai** is a full-stack automated trading bot dashboard built for **Binance Futures Testnet (USDT-M)**. It provides:

- ✅ Real-time price charts with live candle building
- ✅ Live order book (depth 20) streamed from Binance
- ✅ Market, Limit, and Stop-Limit order placement
- ✅ Full order history with filtering and CSV/JSON export
- ✅ WebSocket-powered live backend log feed
- ✅ Account balance & position tracking
- ✅ Smart fallback to Paper Trading mode when no API keys are provided

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, TailwindCSS, Zustand, Recharts |
| **Backend** | FastAPI (Python 3.x), Uvicorn, python-binance |
| **Real-time** | WebSockets (FastAPI + Binance public streams) |
| **State** | Zustand v5 (global client-side store) |
| **Routing** | Wouter (lightweight React router) |
| **UI Components** | Radix UI, Lucide Icons, Sonner (toasts) |
| **Exchange** | Binance Futures Testnet (`testnet.binancefuture.com`) |

---

## Project Structure

```
primetrade.ai/
│
├── client/                        # React frontend
│   └── src/
│       ├── pages/                 # Dashboard, PlaceOrder, OrderHistory, LiveFeed
│       ├── components/            # PriceChart, OrderBook, OrdersTable, LogFeed...
│       ├── hooks/                 # useTradingSession.ts  ← WebSocket orchestration
│       ├── stores/                # tradingStore.ts       ← Global Zustand state
│       └── layouts/               # DashboardLayout (sidebar + topbar)
│
├── antigravity/                   # Python FastAPI backend
│   ├── api/
│   │   ├── routes/                # orders.py, account.py, ticker.py, health.py
│   │   ├── ws/                    # price_feed.py, order_feed.py, log_feed.py
│   │   └── server.py              # FastAPI app entrypoint
│   ├── bot/
│   │   ├── client.py              # BinanceFuturesClient (real + mock modes)
│   │   ├── orders.py              # Order placement logic
│   │   ├── validators.py          # Order validation rules
│   │   └── account.py             # Balance & position fetching
│   ├── .env                       # API keys (git-ignored)
│   └── requirements.txt
│
├── vite.config.ts                 # Dev proxy: /api → localhost:8000
└── package.json
```

---

## Getting Started

### Prerequisites

| Tool | Minimum Version |
|---|---|
| Node.js | 18+ |
| Python | 3.10+ |
| pnpm | 10+ |

### Step 1 — Clone & Install Frontend

```bash
# Install Node dependencies
pnpm install

# Start the Vite dev server (port 3000)
pnpm dev
```

### Step 2 — Set Up Python Backend

```powershell
# Navigate to the backend folder
cd antigravity

# Create a virtual environment
python -m venv .venv

# Activate it (Windows PowerShell)
.\.venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt
```

### Step 3 — Configure API Keys

1. Go to [https://testnet.binancefuture.com](https://testnet.binancefuture.com) and register
2. Navigate to **API Management** → generate a new key pair
3. Create/edit the file `antigravity/.env`:

```env
BINANCE_API_KEY=your_api_key_here
BINANCE_API_SECRET=your_api_secret_here
BINANCE_TESTNET_URL=https://testnet.binancefuture.com
LOG_LEVEL=DEBUG
LOG_FILE=logs/bot.log
```

> **Note:** If you leave the API keys blank or use placeholder values, the app automatically runs in **Paper Trading Mode** (see [Trading Modes](#trading-modes)).

### Step 4 — Run the App

Open **two terminals**:

**Terminal 1 — Python API server:**
```powershell
cd antigravity
.\.venv\Scripts\Activate.ps1
python -m uvicorn api.server:app --port 8000 --reload
```

**Terminal 2 — Frontend dev server:**
```bash
pnpm dev
```

Then open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## Pages & Features

### 🏠 Landing Page
**URL:** `http://localhost:3000/`

The entry point of the app. Features:
- Animated hero section with a rotating lock logo
- "Launch Dashboard" CTA button
- Feature highlights overview

---

### 📊 Dashboard
**URL:** `http://localhost:3000/dashboard`

Your real-time trading control center.

#### Stat Cards (auto-update every second)
| Card | What it Shows |
|---|---|
| **Open Positions** | Count of active futures positions |
| **Total PnL** | Net profit/loss since session start (Wallet − $10,000 baseline) |
| **Orders Today** | Orders placed since midnight |
| **Win Rate** | % of sell orders that closed above average buy price |

#### Price Chart
- **Real-time candle building** — every price tick from the WebSocket updates the current candle's High/Low/Close
- **Timeframes:** 1m · 5m · 15m · 1h · 4h · 1d — switching fetches fresh historical candles from Binance
- **Symbols:** BTC · ETH · BNB · SOL — switching re-subscribes all streams
- **24h Stats bar:** High, Low, Volume, LIVE pulse indicator
- Color themes: green chart when price is up, red when down

#### Order Book (Live Depth)
- Sourced directly from Binance Futures public `@depth20@100ms` stream
- Shows top 10 Ask levels (red) and top 10 Bid levels (green)
- Animated depth bars proportional to order size
- Mid-price with ▲/▼ direction indicator
- Live spread calculation

#### Recent Orders Table
Last 10 orders placed this session with status badges (FILLED / NEW / CANCELLED).

#### Live Log Feed
Last 20 backend log entries streamed via WebSocket, with pause/resume control.

---

### 📝 Place Order
**URL:** `http://localhost:3000/place-order`

Place orders directly to Binance Futures Testnet.

#### Order Form Fields

| Field | Description |
|---|---|
| **Symbol** | Trading pair (BTCUSDT, ETHUSDT, BNBUSDT, SOLUSDT) |
| **Side** | BUY or SELL |
| **Order Type** | MARKET, LIMIT, STOP_LIMIT |
| **Quantity** | Amount in base asset (e.g. 0.001 BTC) |
| **Price** | Required for LIMIT and STOP_LIMIT |
| **Stop Price** | Required for STOP_LIMIT — triggers the limit order |

#### Order Preview Panel
Live estimation panel shows:
- Estimated total value in USDT
- Estimated fee (0.1%)
- Margin requirement
- Risk warning for large orders

#### Validation Rules
- Quantity must be > 0
- LIMIT orders require a valid price
- STOP_LIMIT orders require both a price and a stop price
- Stop price must be below current price for SELL, above for BUY
- Missing fields return a descriptive error toast

#### After Placing
- Success toast with order ID
- Order immediately appears in Order History
- Account balance updates in real-time via WebSocket

---

### 📋 Order History
**URL:** `http://localhost:3000/order-history`

Full searchable, filterable history of all orders in the session.

#### Features
- **Live badge** — green pulse when connected to backend WebSocket
- **Order count badge** — flashes green when a new order arrives
- **Summary stats** — Filled / Open / Cancelled counts at a glance
- **Ticking clock** — timestamp updates every second
- **Auto-refresh** — REST polling every 15 seconds as fallback

#### Filter Bar
Filter orders by any combination of:
- Symbol (BTCUSDT, ETHUSDT, etc.)
- Side (BUY / SELL)
- Type (MARKET / LIMIT / STOP_LIMIT)
- Status (FILLED / NEW / CANCELLED)
- Order ID search

#### Export
- **Export CSV** — downloads all filtered orders as a `.csv` file
- **Export JSON** — downloads all filtered orders as a `.json` file

---

### 📡 Live Feed
**URL:** `http://localhost:3000/live-feed`

Real-time backend log stream viewer.

#### Features
- Streams logs directly from the Python backend via WebSocket
- **Filter by level:** ALL · INFO · SUCCESS · WARN · ERROR
- **Pause/Resume** — freeze the feed to read a log line
- **Clear** — wipe all logs from the UI (does not delete server logs)
- Auto-scrolls to latest entry when not paused
- Shows total message count, messages/sec rate, and uptime
- WebSocket connection status indicator

---

## Real-Time Data Streams

The app maintains **4 persistent WebSocket connections** to the backend + **1 direct Binance stream**:

| Stream | Source | Data |
|---|---|---|
| `/ws/prices` | Backend → Binance Public WS | `PRICE_UPDATE` — symbol, price, 24h change, high, low, volume |
| `/ws/orders` | Backend → Binance User Stream | `ORDER_UPDATE` — order fill notifications |
| `/ws/account` | Backend → Binance Account | `ACCOUNT_UPDATE` — wallet balance, available balance, positions |
| `/ws/logs` | Backend | `LOG` — real-time Python log lines |
| `wss://fstream.binance.com` | Direct Binance Futures | `@depth20@100ms` — live order book |

All connections **auto-reconnect** with a 3-second delay on drop.

---

## REST API Reference

The FastAPI backend runs on `http://localhost:8000`. All endpoints return a standard envelope:
```json
{ "success": true, "data": ... }
```

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/status` | Health check — connected, latency, testnet flag, uptime |
| `GET` | `/api/account/balance` | Wallet balance, available balance, positions |
| `GET` | `/api/ticker?symbol=BTCUSDT` | Live ticker price for a symbol |
| `POST` | `/api/orders/place` | Place a new order (see body below) |
| `GET` | `/api/orders/history` | Paginated order history with filters |
| `GET` | `/api/logs?tail=100` | Last N log lines |

### POST `/api/orders/place` — Request Body

```json
{
  "symbol": "BTCUSDT",
  "side": "BUY",
  "type": "MARKET",
  "quantity": 0.001,
  "price": null,
  "stop_price": null
}
```

### GET `/api/orders/history` — Query Parameters

| Param | Type | Description |
|---|---|---|
| `symbol` | string | Filter by symbol |
| `side` | string | BUY or SELL |
| `status` | string | FILLED, NEW, CANCELLED |
| `type` | string | MARKET, LIMIT, STOP |
| `limit` | int | Max results (default 50) |
| `offset` | int | Pagination offset |
| `from` | string | Start time (ISO 8601 or unix ms) |
| `to` | string | End time (ISO 8601 or unix ms) |

---

## WebSocket Channels

Connect via `ws://localhost:8000/ws/{channel}`.

### `/ws/prices`
Send a subscribe message to change the tracked symbol:
```json
{ "action": "subscribe", "symbol": "ETHUSDT" }
```
Receives:
```json
{
  "type": "PRICE_UPDATE",
  "symbol": "BTCUSDT",
  "price": "104700.40",
  "priceChange": "+1200.00",
  "priceChangePercent": "+0.0116",
  "high24h": "106000.00",
  "low24h": "103000.00",
  "volume24h": "15000.00",
  "timestamp": 1750083031000
}
```

### `/ws/account`
Automatically receives on connect and on every balance change:
```json
{
  "type": "ACCOUNT_UPDATE",
  "totalWalletBalance": "10000.00",
  "availableBalance": "9900.00",
  "totalUnrealizedProfit": "25.50",
  "positions": [...],
  "timestamp": 1750083031000
}
```

### `/ws/orders`
Receives when any order changes status:
```json
{
  "type": "ORDER_UPDATE",
  "orderId": 4848543938,
  "symbol": "BTCUSDT",
  "side": "BUY",
  "status": "FILLED",
  "avgPrice": "104698.70",
  "executedQty": "0.001"
}
```

---

## Order Types Supported

| Type | Binance Type | When to Use |
|---|---|---|
| **Market** | `MARKET` | Execute immediately at best available price |
| **Limit** | `LIMIT` | Execute only at your specified price or better |
| **Stop-Limit** | `STOP` | Trigger a limit order when price hits your stop level |

---

## Trading Modes

### 🟢 Live Mode (Real API Keys)
When valid Binance Testnet API keys are set in `.env`:
- Orders are placed **directly on Binance Futures Testnet**
- Real order IDs are returned
- Real account balance is shown
- User Data Stream receives live fill notifications

### 🟡 Paper Trading Mode (No API Keys)
When no keys are provided or keys contain placeholder text:
- All orders are simulated locally in-memory
- Wallet starts at **$10,000.00 USDT**
- Limit and Stop-Limit orders auto-fill when price crosses the trigger level
- Unrealized PnL is calculated from live Binance prices
- Wallet balance updates in real-time with each fill
- **Resets on server restart**

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Alt + D` | Go to Dashboard |
| `Alt + O` | Go to Place Order |
| `Alt + H` | Go to Order History |
| `Alt + L` | Go to Live Feed |

---

## Environment Variables

File: `antigravity/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `BINANCE_API_KEY` | No | — | Binance Futures Testnet API key |
| `BINANCE_API_SECRET` | No | — | Binance Futures Testnet API secret |
| `BINANCE_TESTNET_URL` | No | `https://testnet.binancefuture.com` | Base URL for Binance Testnet |
| `LOG_LEVEL` | No | `INFO` | Python log level (`DEBUG`, `INFO`, `WARNING`, `ERROR`) |
| `LOG_FILE` | No | `logs/bot.log` | Path to the rotating log file |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     BROWSER (React)                      │
│  Dashboard │ PlaceOrder │ OrderHistory │ LiveFeed         │
│                                                           │
│  useTradingSession.ts  ←── Zustand Store (global state)  │
│       │                                                   │
│  4x WebSocket clients + 1x Binance direct depth stream   │
└─────────────┬───────────────────────────────────────────┘
              │  ws://localhost:8000
              │  http://localhost:8000/api
              ▼
┌─────────────────────────────────────────────────────────┐
│              FastAPI Backend (Python)                     │
│                                                           │
│  /api/orders/place       →  bot/orders.py                │
│  /api/account/balance    →  bot/account.py               │
│  /api/ticker             →  Binance REST                 │
│  /api/status             →  health check                 │
│  /ws/prices              →  Binance Futures WS stream    │
│  /ws/orders              →  Binance User Data Stream     │
│  /ws/account             →  on-demand balance fetch      │
│  /ws/logs                →  Python logger broadcaster    │
└─────────────┬───────────────────────────────────────────┘
              │  HTTPS / WSS
              ▼
┌─────────────────────────────────────────────────────────┐
│          Binance Futures Testnet                          │
│     https://testnet.binancefuture.com                    │
│     wss://stream.binancefuture.com                       │
└─────────────────────────────────────────────────────────┘
```

---

## Troubleshooting

### App shows "Disconnected" in top bar
→ Make sure the Python backend is running on port 8000.  
→ Run: `python -m uvicorn api.server:app --port 8000` from the `antigravity/` folder.

### Orders not appearing in Order History
→ Backend REST poll runs every 15 seconds. Wait briefly after placing an order.  
→ Or refresh the page — initial state is fetched on mount.

### Price stuck on "Loading..."
→ The `/ws/prices` WebSocket stream may not have connected yet. Check the Live Feed page for error logs.  
→ Ensure your browser allows WebSocket connections to `localhost:8000`.

### Chart is empty / shows old data
→ Changing the timeframe re-fetches candles from Binance public API.  
→ If Binance public API is rate-limited, wait 30 seconds and switch timeframes again.

### Binance API error: "Signature for this request is not valid"
→ Your system clock may be out of sync. Binance requires timestamps to be within 1000ms of server time.  
→ Sync your system clock and restart the backend.

### Paper Trading mode showing instead of Live
→ Ensure `BINANCE_API_KEY` and `BINANCE_API_SECRET` in `antigravity/.env` do not contain placeholder text like `your_testnet_api`.  
→ Restart the Python server after editing `.env`.

---

## License

MIT License — built for demonstration and educational purposes on Binance Futures **Testnet** only.  
**Do not use real API keys or real funds with this application.**
