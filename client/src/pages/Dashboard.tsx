import React, { useState, useEffect } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import StatCard from '@/components/StatCard';
import PriceChart from '@/components/PriceChart';
import OrderBook from '@/components/OrderBook';
import OrdersTable from '@/components/OrdersTable';
import LogFeed from '@/components/LogFeed';
import { TrendingUp, DollarSign, Zap, Target } from 'lucide-react';

export default function Dashboard() {
  const {
    orders,
    positions,
    walletBalance,
    availableBalance,
    totalUnrealizedProfit,
    logs,
    logPaused,
    setLogPaused,
    clearLogs,
  } = useTradingStore();

  // Ticking timestamp
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Live stats
  const openPositionsCount = positions.filter(
    (p) => Math.abs(parseFloat(String(p.positionAmt))) > 1e-8
  ).length;

  const portfolioPnL = walletBalance + totalUnrealizedProfit - 10_000.0;

  const startOfDay    = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const ordersTodayCount = orders.filter((o) => o.timestamp >= startOfDay.getTime()).length;

  const winRate = React.useMemo(() => {
    const fills = orders.filter((o) => o.status === 'FILLED');
    if (fills.length === 0) return 0;
    const sells = fills.filter((o) => o.side === 'SELL');
    if (sells.length === 0) return 100;
    let wins = 0;
    sells.forEach((s) => {
      const buys = fills.filter((b) => b.side === 'BUY' && b.symbol === s.symbol);
      if (buys.length > 0) {
        const avgBuy = buys.reduce((sum, b) => sum + b.avgPrice, 0) / buys.length;
        if (s.avgPrice > avgBuy) wins++;
      } else {
        wins++;
      }
    });
    return Math.round((wins / sells.length) * 100);
  }, [orders]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground monospace">DASHBOARD</h1>
        <p className="text-xs text-muted-foreground mt-2 monospace">
          {now.toLocaleString('en-US', { hour12: false })} UTC • Real-time metrics
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Open Positions" value={openPositionsCount} trend={openPositionsCount > 0 ? 'up' : 'neutral'} format="number" />
        <StatCard icon={DollarSign} label="Total PnL" value={portfolioPnL} delta={portfolioPnL > 0 ? 2.5 : portfolioPnL < 0 ? -1.2 : 0} trend={portfolioPnL > 0 ? 'up' : portfolioPnL < 0 ? 'down' : 'neutral'} format="currency" />
        <StatCard icon={Zap} label="Orders Today" value={ordersTodayCount} trend={ordersTodayCount > 0 ? 'up' : 'neutral'} format="number" />
        <StatCard icon={Target} label="Win Rate" value={winRate} trend={winRate >= 50 ? 'up' : 'down'} format="percent" />
      </div>

      {/* Chart + Order Book side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <PriceChart />
        </div>
        <div className="lg:col-span-1">
          <OrderBook />
        </div>
      </div>

      {/* Orders table + log feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <OrdersTable orders={orders.slice(0, 10)} />
        </div>
        <div className="lg:col-span-1">
          <LogFeed
            logs={logs.slice(0, 20)}
            paused={logPaused}
            onPausedChange={setLogPaused}
            onClear={clearLogs}
          />
        </div>
      </div>
    </div>
  );
}
