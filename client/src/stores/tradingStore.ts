import { create } from 'zustand';

export interface Order {
  orderId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  type: 'MARKET' | 'LIMIT' | 'STOP-LIMIT' | 'STOP_LIMIT' | string;
  quantity: number;
  price?: number;
  stopPrice?: number;
  limitPrice?: number;
  status: 'NEW' | 'FILLED' | 'CANCELLED' | 'CANCELED' | 'REJECTED' | string;
  executedQty: number;
  avgPrice: number;
  totalUSDT: number;
  fee: number;
  timestamp: number;
}

export interface Position {
  symbol: string;
  positionAmt: string | number;
  entryPrice: string | number;
  unrealizedProfit: string | number;
  leverage: string | number;
  positionSide?: string;
  margin?: string | number;
}

export interface LogEntry {
  id: string;
  level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR';
  message: string;
  timestamp: number;
}

export interface ConnectionStatus {
  connected: boolean;
  status: 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';
  latencyMs: number;
  lastUpdate: number;
}

export interface ChartCandle {
  time: string;        // HH:MM label
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ts: number;          // unix ms — used for dedup & sort
}

export interface OrderBookLevel {
  price: number;
  qty: number;
}

export interface OrderBook {
  asks: OrderBookLevel[];  // sorted ascending
  bids: OrderBookLevel[];  // sorted descending
  lastUpdated: number;
}

export interface TradingState {
  // Connection
  connection: ConnectionStatus;
  setConnection: (connection: Partial<ConnectionStatus>) => void;

  // Orders
  orders: Order[];
  addOrder: (order: Order) => void;
  updateOrder: (orderId: string, updates: Partial<Order>) => void;
  setOrders: (orders: Order[]) => void;

  // Positions
  positions: Position[];
  setPositions: (positions: Position[]) => void;

  // Balances
  walletBalance: number;
  availableBalance: number;
  totalUnrealizedProfit: number;
  setBalances: (wallet: number, available: number, unrealized: number) => void;

  // Ticker / Prices
  currentPrice: number;
  prevPrice: number;           // for flash effect detection
  priceChange: string;
  priceChangePercent: string;
  volume24h: string;
  high24h: string;
  low24h: string;
  setTickerData: (data: {
    price: number;
    priceChange?: string;
    priceChangePercent?: string;
    volume24h?: string;
    high24h?: string;
    low24h?: string;
  }) => void;

  // Chart candles (real-time OHLCV)
  chartData: ChartCandle[];
  selectedTimeframe: string;
  setChartData: (candles: ChartCandle[]) => void;
  appendOrUpdateCandle: (candle: ChartCandle) => void;
  setSelectedTimeframe: (tf: string) => void;

  // Order book (depth)
  orderBook: OrderBook;
  setOrderBook: (book: OrderBook) => void;

  // Metrics
  totalPnL: number;
  setTotalPnL: (pnl: number) => void;
  winRate: number;
  setWinRate: (rate: number) => void;

  // Logs
  logs: LogEntry[];
  addLog: (log: LogEntry) => void;
  setLogs: (logs: LogEntry[]) => void;
  clearLogs: () => void;

  // UI State
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  logPaused: boolean;
  setLogPaused: (paused: boolean) => void;
}

export const useTradingStore = create<TradingState>((set) => ({
  connection: {
    connected: false,
    status: 'DISCONNECTED',
    latencyMs: 0,
    lastUpdate: Date.now(),
  },
  setConnection: (updates: Partial<ConnectionStatus>) =>
    set((state: TradingState) => ({
      connection: { ...state.connection, ...updates },
    })),

  orders: [],
  addOrder: (order: Order) =>
    set((state: TradingState) => {
      if (state.orders.some((o) => String(o.orderId) === String(order.orderId))) {
        return {};
      }
      return { orders: [order, ...state.orders] };
    }),
  updateOrder: (orderId: string, updates: Partial<Order>) =>
    set((state: TradingState) => ({
      orders: state.orders.map((o: Order) =>
        o.orderId === orderId ? { ...o, ...updates } : o
      ),
    })),
  setOrders: (orders: Order[]) => set({ orders }),

  positions: [],
  setPositions: (positions: Position[]) => set({ positions }),

  walletBalance: 10000.0,
  availableBalance: 10000.0,
  totalUnrealizedProfit: 0.0,
  setBalances: (walletBalance: number, availableBalance: number, totalUnrealizedProfit: number) =>
    set({ walletBalance, availableBalance, totalUnrealizedProfit }),

  currentPrice: 0.0,
  prevPrice: 0.0,
  priceChange: '0.00',
  priceChangePercent: '0.00%',
  volume24h: '0.00',
  high24h: '0.00',
  low24h: '0.00',
  setTickerData: (data) =>
    set((state: TradingState) => ({
      prevPrice: state.currentPrice,
      currentPrice: data.price,
      priceChange: data.priceChange ?? state.priceChange,
      priceChangePercent: data.priceChangePercent ?? state.priceChangePercent,
      volume24h: data.volume24h ?? state.volume24h,
      high24h: data.high24h ?? state.high24h,
      low24h: data.low24h ?? state.low24h,
    })),

  // Chart
  chartData: [],
  selectedTimeframe: '1h',
  setChartData: (chartData) => set({ chartData }),
  appendOrUpdateCandle: (candle: ChartCandle) =>
    set((state: TradingState) => {
      const arr = [...state.chartData];
      const idx = arr.findIndex((c) => c.ts === candle.ts);
      if (idx >= 0) {
        arr[idx] = candle; // update current candle in place
      } else {
        arr.push(candle);
        // Keep last 200 candles
        if (arr.length > 200) arr.shift();
      }
      return { chartData: arr };
    }),
  setSelectedTimeframe: (tf) => set({ selectedTimeframe: tf }),

  // Order book
  orderBook: { asks: [], bids: [], lastUpdated: 0 },
  setOrderBook: (orderBook) => set({ orderBook }),

  totalPnL: 0,
  setTotalPnL: (pnl: number) => set({ totalPnL: pnl }),

  winRate: 0,
  setWinRate: (rate: number) => set({ winRate: rate }),

  logs: [],
  addLog: (log: LogEntry) =>
    set((state: TradingState) => ({
      logs: [log, ...state.logs].slice(0, 1000),
    })),
  setLogs: (logs: LogEntry[]) => set({ logs }),
  clearLogs: () => set({ logs: [] }),

  selectedSymbol: 'BTCUSDT',
  setSelectedSymbol: (symbol: string) => set({ selectedSymbol: symbol }),

  logPaused: false,
  setLogPaused: (paused: boolean) => set({ logPaused: paused }),
}));
