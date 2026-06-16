import React, { useState, useMemo, useEffect } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import FilterBar from '@/components/FilterBar';
import AdvancedOrdersTable from '@/components/AdvancedOrdersTable';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function OrderHistory() {
  const orders     = useTradingStore((s) => s.orders);
  const connection = useTradingStore((s) => s.connection);

  const [filters, setFilters] = useState({
    symbol: '', side: 'ALL', type: 'ALL', status: 'ALL', searchOrderId: '',
  });

  // Ticking live clock
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Flash "new order" badge when orders length changes
  const [flash, setFlash] = useState(false);
  const prevLen = React.useRef(orders.length);
  useEffect(() => {
    if (orders.length !== prevLen.current) {
      prevLen.current = orders.length;
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 800);
      return () => clearTimeout(t);
    }
  }, [orders.length]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (filters.symbol      && order.symbol   !== filters.symbol)      return false;
      if (filters.side   !== 'ALL' && order.side    !== filters.side)    return false;
      if (filters.type   !== 'ALL' && order.type    !== filters.type)    return false;
      if (filters.status !== 'ALL' && order.status  !== filters.status)  return false;
      if (filters.searchOrderId && !order.orderId.includes(filters.searchOrderId)) return false;
      return true;
    });
  }, [orders, filters]);

  const handleFilterChange = (newFilters: any) => setFilters(newFilters);
  const handleReset = () => setFilters({ symbol: '', side: 'ALL', type: 'ALL', status: 'ALL', searchOrderId: '' });

  const handleExportCSV = () => {
    if (filteredOrders.length === 0) { toast.error('No orders to export'); return; }
    const headers = ['Time','Symbol','Side','Type','Quantity','Avg Price','Total (USDT)','Fee','Status','Order ID'];
    const rows    = filteredOrders.map((o) => [
      new Date(o.timestamp).toLocaleString(), o.symbol, o.side, o.type,
      o.quantity, o.avgPrice, o.totalUSDT, o.fee, o.status, o.orderId,
    ]);
    const csv  = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `orders-${Date.now()}.csv` });
    a.click(); URL.revokeObjectURL(url);
    toast.success('Exported as CSV');
  };

  const handleExportJSON = () => {
    if (filteredOrders.length === 0) { toast.error('No orders to export'); return; }
    const blob = new Blob([JSON.stringify(filteredOrders, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `orders-${Date.now()}.json` });
    a.click(); URL.revokeObjectURL(url);
    toast.success('Exported as JSON');
  };

  const filledCount    = orders.filter((o) => o.status === 'FILLED').length;
  const cancelledCount = orders.filter((o) => ['CANCELLED', 'CANCELED'].includes(o.status)).length;
  const openCount      = orders.filter((o) => o.status === 'NEW').length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground monospace">ORDER HISTORY</h1>
          <div className="flex items-center gap-3">
            {/* Live badge */}
            <div className="flex items-center gap-1.5">
              <span className={cn('w-2 h-2 rounded-full', connection.connected ? 'bg-green-500 animate-pulse' : 'bg-red-500')} />
              <span className={cn('text-xs font-semibold monospace', connection.connected ? 'text-green-400' : 'text-red-400')}>
                {connection.connected ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
            {/* Order count badge — flashes green on new order */}
            <div className={cn(
              'px-3 py-1 rounded text-xs font-bold monospace transition-all duration-300',
              flash ? 'bg-green-500 text-white scale-110' : 'bg-muted text-muted-foreground'
            )}>
              {orders.length} ORDERS
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2 monospace">
          {now.toLocaleString('en-US', { hour12: false })} UTC
          {' '}• {filteredOrders.length} matching • auto-refreshes every 15 s
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card border border-border/50 text-center">
          <div className="text-xs text-muted-foreground monospace mb-1">FILLED</div>
          <div className="text-xl font-bold text-green-400 monospace">{filledCount}</div>
        </div>
        <div className="stat-card border border-border/50 text-center">
          <div className="text-xs text-muted-foreground monospace mb-1">OPEN</div>
          <div className="text-xl font-bold text-accent monospace">{openCount}</div>
        </div>
        <div className="stat-card border border-border/50 text-center">
          <div className="text-xs text-muted-foreground monospace mb-1">CANCELLED</div>
          <div className="text-xl font-bold text-red-400 monospace">{cancelledCount}</div>
        </div>
      </div>

      {/* Filter bar */}
      <FilterBar onFilterChange={handleFilterChange} onReset={handleReset} />

      {/* Orders table */}
      <AdvancedOrdersTable
        orders={filteredOrders}
        onExportCSV={handleExportCSV}
        onExportJSON={handleExportJSON}
      />
    </div>
  );
}
