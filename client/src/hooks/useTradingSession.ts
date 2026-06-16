import { useEffect, useRef, useCallback } from 'react';
import { useTradingStore, Order, LogEntry, ChartCandle } from '../stores/tradingStore';

// ── Constants ──────────────────────────────────────────────────────────────

const TF_MS: Record<string, number> = {
  '1m': 60_000, '5m': 300_000, '15m': 900_000,
  '1h': 3_600_000, '4h': 14_400_000, '1d': 86_400_000,
};
const TF_INTERVAL: Record<string, string> = {
  '1m': '1m', '5m': '5m', '15m': '15m', '1h': '1h', '4h': '4h', '1d': '1d',
};

function bucketTs(ts: number, ms: number) { return Math.floor(ts / ms) * ms; }
function tsLabel(ts: number, tf: string): string {
  const d = new Date(ts);
  if (tf === '1d') return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

// ── Main hook ──────────────────────────────────────────────────────────────

export function useTradingSession() {
  // Pull everything from store at the top — stable selectors
  const setConnection       = useTradingStore((s) => s.setConnection);
  const setBalances         = useTradingStore((s) => s.setBalances);
  const setPositions        = useTradingStore((s) => s.setPositions);
  const setOrders           = useTradingStore((s) => s.setOrders);
  const setLogs             = useTradingStore((s) => s.setLogs);
  const addOrder            = useTradingStore((s) => s.addOrder);
  const updateOrder         = useTradingStore((s) => s.updateOrder);
  const addLog              = useTradingStore((s) => s.addLog);
  const setTickerData       = useTradingStore((s) => s.setTickerData);
  const setChartData        = useTradingStore((s) => s.setChartData);
  const appendOrUpdateCandle = useTradingStore((s) => s.appendOrUpdateCandle);
  const setOrderBook        = useTradingStore((s) => s.setOrderBook);
  const selectedSymbol      = useTradingStore((s) => s.selectedSymbol);
  const selectedTimeframe   = useTradingStore((s) => s.selectedTimeframe);

  // Refs so closures always see latest values
  const symbolRef    = useRef(selectedSymbol);
  const tfRef        = useRef(selectedTimeframe);
  const mountedRef   = useRef(true);

  const priceWsRef   = useRef<WebSocket | null>(null);
  const ordersWsRef  = useRef<WebSocket | null>(null);
  const accountWsRef = useRef<WebSocket | null>(null);
  const logsWsRef    = useRef<WebSocket | null>(null);
  const depthWsRef   = useRef<WebSocket | null>(null);

  useEffect(() => { symbolRef.current = selectedSymbol; }, [selectedSymbol]);
  useEffect(() => { tfRef.current = selectedTimeframe; }, [selectedTimeframe]);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const fetchCandles = useCallback(async (symbol: string, tf: string) => {
    try {
      const interval = TF_INTERVAL[tf] || '1h';
      const limit    = tf === '1d' ? 30 : 100;
      const url = `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
      const res = await fetch(url);
      if (!res.ok || !mountedRef.current) return;
      const raw: any[] = await res.json();
      const candles: ChartCandle[] = raw.map((d) => ({
        ts: Number(d[0]), time: tsLabel(Number(d[0]), tf),
        open: parseFloat(d[1]), high: parseFloat(d[2]),
        low:  parseFloat(d[3]), close: parseFloat(d[4]),
        volume: parseFloat(d[5]),
      }));
      setChartData(candles);
    } catch { /* silently ignore */ }
  }, [setChartData]);

  const openDepthWs = useCallback((symbol: string) => {
    if (depthWsRef.current) {
      depthWsRef.current.onclose = null;
      depthWsRef.current.close();
      depthWsRef.current = null;
    }
    const ws = new WebSocket(`wss://fstream.binance.com/ws/${symbol.toLowerCase()}@depth20@100ms`);
    depthWsRef.current = ws;
    ws.onmessage = (e) => {
      if (!mountedRef.current) return;
      try {
        const d = JSON.parse(e.data);
        setOrderBook({
          bids: (d.b || []).slice(0, 10).map(([p, q]: string[]) => ({ price: parseFloat(p), qty: parseFloat(q) })),
          asks: (d.a || []).slice(0, 10).map(([p, q]: string[]) => ({ price: parseFloat(p), qty: parseFloat(q) })),
          lastUpdated: Date.now(),
        });
      } catch { /* ignore */ }
    };
    ws.onclose = () => {
      if (mountedRef.current) setTimeout(() => openDepthWs(symbolRef.current), 3000);
    };
  }, [setOrderBook]);

  // ── Re-load candles + depth when symbol or timeframe changes ─────────────
  useEffect(() => {
    fetchCandles(selectedSymbol, selectedTimeframe);
    openDepthWs(selectedSymbol);
  }, [selectedSymbol, selectedTimeframe, fetchCandles, openDepthWs]);

  // ── One-time mount: REST init + WS connections ────────────────────────
  useEffect(() => {
    mountedRef.current = true;

    const protocol  = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const wsProto   = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host      = `${window.location.hostname}:8000`;
    const api       = `${protocol}//${host}/api`;
    const wsBase    = `${wsProto}//${host}`;

    // ── REST init ────────────────────────────────────────────────────────
    const init = async () => {
      try {
        const br = await fetch(`${api}/account/balance`);
        if (br.ok) {
          const bd = await br.json();
          setBalances(
            parseFloat(bd.totalWalletBalance   || '10000'),
            parseFloat(bd.availableBalance      || '10000'),
            parseFloat(bd.totalUnrealizedProfit || '0')
          );
          if (bd.positions) setPositions(bd.positions);
        }
      } catch { /* ignore */ }

      try {
        const or = await fetch(`${api}/orders/history?limit=100`);
        if (or.ok) {
          const od = await or.json();
          if (od.success && od.orders) {
            setOrders(od.orders.map((o: any) => ({
              orderId:     String(o.orderId),
              symbol:      o.symbol,
              side:        o.side,
              type:        o.type,
              quantity:    parseFloat(o.origQty  || o.executedQty || '0'),
              price:       o.price     ? parseFloat(o.price)     : undefined,
              stopPrice:   o.stopPrice ? parseFloat(o.stopPrice)  : undefined,
              status:      o.status,
              executedQty: parseFloat(o.executedQty || '0'),
              avgPrice:    parseFloat(o.avgPrice || '0'),
              totalUSDT:   parseFloat(o.origQty  || '0') * parseFloat(o.avgPrice || o.price || '0'),
              fee:         parseFloat(o.origQty  || '0') * parseFloat(o.avgPrice || o.price || '0') * 0.001,
              timestamp:   o.time || o.updateTime || Date.now(),
            })));
          }
        }
      } catch { /* ignore */ }

      try {
        const lr = await fetch(`${api}/logs?tail=100`);
        if (lr.ok) {
          const ld = await lr.json();
          if (ld.success && ld.lines) {
            setLogs(ld.lines.map((l: any, i: number) => ({
              id:        l.id || `init-${i}`,
              level:     (l.level || 'INFO').toUpperCase() as LogEntry['level'],
              message:   l.message || '',
              timestamp: l.timestamp ? new Date(l.timestamp).getTime() : Date.now(),
            })));
          }
        }
      } catch { /* ignore */ }
    };

    // ── Latency polling ──────────────────────────────────────────────────
    const ping = async () => {
      try {
        const t0  = performance.now();
        const res = await fetch(`${api}/status`);
        const ms  = Math.round(performance.now() - t0);
        if (res.ok && mountedRef.current) {
          const d = await res.json();
          setConnection({ connected: d.connected, status: 'CONNECTED', latencyMs: d.latencyMs >= 0 ? d.latencyMs : ms, lastUpdate: Date.now() });
        }
      } catch {
        if (mountedRef.current)
          setConnection({ connected: false, status: 'DISCONNECTED', latencyMs: 0, lastUpdate: Date.now() });
      }
    };

    // ── Price WS ─────────────────────────────────────────────────────────
    const connectPrice = () => {
      if (!mountedRef.current) return;
      const ws = new WebSocket(`${wsBase}/ws/prices`);
      priceWsRef.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ action: 'subscribe', symbol: symbolRef.current }));
      ws.onmessage = (e) => {
        if (!mountedRef.current) return;
        try {
          const d = JSON.parse(e.data);
          if (d.type === 'PRICE_UPDATE') {
            const price = parseFloat(d.price);
            setTickerData({ price, priceChange: d.priceChange, priceChangePercent: d.priceChangePercent, volume24h: d.volume24h, high24h: d.high24h, low24h: d.low24h });

            // Live candle building
            const tf  = tfRef.current;
            const ims = TF_MS[tf] || TF_MS['1h'];
            const ts  = bucketTs(Date.now(), ims);
            const existing = useTradingStore.getState().chartData;
            const last     = existing[existing.length - 1];
            if (last && last.ts === ts) {
              appendOrUpdateCandle({ ...last, high: Math.max(last.high, price), low: Math.min(last.low, price), close: price });
            } else {
              appendOrUpdateCandle({ ts, time: tsLabel(ts, tf), open: last?.close ?? price, high: price, low: price, close: price, volume: 0 });
            }
          }
        } catch { /* ignore */ }
      };
      ws.onclose = () => { if (mountedRef.current) setTimeout(connectPrice, 3000); };
    };

    // ── Orders WS ────────────────────────────────────────────────────────
    const connectOrders = () => {
      if (!mountedRef.current) return;
      const ws = new WebSocket(`${wsBase}/ws/orders`);
      ordersWsRef.current = ws;
      ws.onmessage = (e) => {
        if (!mountedRef.current) return;
        try {
          const d = JSON.parse(e.data);
          if (d.type === 'ORDER_UPDATE') {
            const oid       = String(d.orderId);
            const qty       = parseFloat(d.origQty || d.executedQty || '0');
            const avg       = parseFloat(d.avgPrice || '0');
            const price     = d.price ? parseFloat(d.price) : undefined;
            const total     = qty * (avg || price || 0);
            const exists    = useTradingStore.getState().orders.some((o) => o.orderId === oid);
            if (exists) {
              updateOrder(oid, { status: d.status, executedQty: parseFloat(d.executedQty || '0'), avgPrice: avg, totalUSDT: total, fee: total * 0.001, timestamp: d.transactTime || Date.now() });
            } else {
              addOrder({ orderId: oid, symbol: d.symbol, side: d.side, type: d.orderType, quantity: qty, price, stopPrice: d.stopPrice ? parseFloat(d.stopPrice) : undefined, status: d.status, executedQty: parseFloat(d.executedQty || '0'), avgPrice: avg, totalUSDT: total, fee: total * 0.001, timestamp: d.transactTime || Date.now() });
            }
          }
        } catch { /* ignore */ }
      };
      ws.onclose = () => { if (mountedRef.current) setTimeout(connectOrders, 3000); };
    };

    // ── Account WS ───────────────────────────────────────────────────────
    const connectAccount = () => {
      if (!mountedRef.current) return;
      const ws = new WebSocket(`${wsBase}/ws/account`);
      accountWsRef.current = ws;
      ws.onmessage = (e) => {
        if (!mountedRef.current) return;
        try {
          const d = JSON.parse(e.data);
          if (d.type === 'ACCOUNT_UPDATE') {
            setBalances(parseFloat(d.totalWalletBalance), parseFloat(d.availableBalance), parseFloat(d.totalUnrealizedProfit));
            if (d.positions) setPositions(d.positions);
          }
        } catch { /* ignore */ }
      };
      ws.onclose = () => { if (mountedRef.current) setTimeout(connectAccount, 3000); };
    };

    // ── Logs WS ──────────────────────────────────────────────────────────
    const connectLogs = () => {
      if (!mountedRef.current) return;
      const ws = new WebSocket(`${wsBase}/ws/logs`);
      logsWsRef.current = ws;
      ws.onmessage = (e) => {
        if (!mountedRef.current) return;
        try {
          const d = JSON.parse(e.data);
          if ((d.type === 'LOG' || d.level || d.message) && !useTradingStore.getState().logPaused) {
            addLog({ id: d.id || `log-${Date.now()}-${Math.random()}`, level: (d.level || 'INFO').toUpperCase() as LogEntry['level'], message: d.message || '', timestamp: d.timestamp ? new Date(d.timestamp).getTime() : Date.now() });
          }
        } catch { /* ignore */ }
      };
      ws.onclose = () => { if (mountedRef.current) setTimeout(connectLogs, 3000); };
    };

    // ── Subscribe price WS to new symbol ─────────────────────────────────
    const subscribePriceSymbol = (sym: string) => {
      if (priceWsRef.current?.readyState === WebSocket.OPEN) {
        priceWsRef.current.send(JSON.stringify({ action: 'subscribe', symbol: sym }));
      }
    };

    init().then(() => {
      if (!mountedRef.current) return;
      connectPrice();
      connectOrders();
      connectAccount();
      connectLogs();
      ping();
    });

    const pingInterval   = window.setInterval(ping, 5000);
    // Periodically refresh orders from REST (every 15s)
    const ordersInterval = window.setInterval(async () => {
      if (!mountedRef.current) return;
      try {
        const or = await fetch(`${api}/orders/history?limit=100`);
        if (or.ok) {
          const od = await or.json();
          if (od.success && od.orders) {
            setOrders(od.orders.map((o: any) => ({
              orderId:     String(o.orderId),
              symbol:      o.symbol, side: o.side, type: o.type,
              quantity:    parseFloat(o.origQty  || '0'),
              price:       o.price     ? parseFloat(o.price)    : undefined,
              stopPrice:   o.stopPrice ? parseFloat(o.stopPrice) : undefined,
              status:      o.status,
              executedQty: parseFloat(o.executedQty || '0'),
              avgPrice:    parseFloat(o.avgPrice || '0'),
              totalUSDT:   parseFloat(o.origQty || '0') * parseFloat(o.avgPrice || o.price || '0'),
              fee:         parseFloat(o.origQty || '0') * parseFloat(o.avgPrice || o.price || '0') * 0.001,
              timestamp:   o.time || o.updateTime || Date.now(),
            })));
          }
        }
      } catch { /* ignore */ }
    }, 15_000);

    return () => {
      mountedRef.current = false;
      clearInterval(pingInterval);
      clearInterval(ordersInterval);
      [priceWsRef, ordersWsRef, accountWsRef, logsWsRef, depthWsRef].forEach((r) => {
        if (r.current) { r.current.onclose = null; r.current.close(); r.current = null; }
      });
    };
  // Only run on mount — symbol/tf changes are handled by the effect above
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
