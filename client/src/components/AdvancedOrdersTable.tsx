import React, { useState, useMemo } from 'react';
import { Order } from '@/stores/tradingStore';
import { ChevronDown, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AdvancedOrdersTableProps {
  orders: Order[];
  onExportCSV?: () => void;
  onExportJSON?: () => void;
}

type SortField = 'time' | 'symbol' | 'side' | 'type' | 'quantity' | 'price' | 'status';
type SortDirection = 'asc' | 'desc';

export default function AdvancedOrdersTable({
  orders,
  onExportCSV,
  onExportJSON,
}: AdvancedOrdersTableProps) {
  const [sortField, setSortField] = useState<SortField>('time');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const sortedOrders = useMemo(() => {
    const sorted = [...orders].sort((a, b) => {
      let aVal: any = a[sortField as keyof Order];
      let bVal: any = b[sortField as keyof Order];

      if (sortField === 'time') {
        aVal = a.timestamp;
        bVal = b.timestamp;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [orders, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const getSideBadgeClass = (side: 'BUY' | 'SELL') =>
    side === 'BUY' ? 'order-badge-buy' : 'order-badge-sell';

  const getStatusBadgeClass = (status: Order['status']) => {
    switch (status) {
      case 'FILLED':
        return 'status-filled';
      case 'NEW':
        return 'status-new';
      case 'CANCELLED':
        return 'status-cancelled';
      case 'REJECTED':
        return 'status-rejected';
      default:
        return 'status-new';
    }
  };

  const SortHeader = ({ field, label }: { field: SortField; label: string }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center gap-1 hover:text-foreground transition-colors"
    >
      {label}
      {sortField === field && (
        <ChevronDown
          className={cn('w-4 h-4 transition-transform', sortDirection === 'asc' && 'rotate-180')}
        />
      )}
    </button>
  );

  return (
    <div className="stat-card space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Order History</h3>
          <p className="text-xs text-muted-foreground">
            Showing {sortedOrders.length} order{sortedOrders.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {onExportCSV && (
            <button
              onClick={onExportCSV}
              className="flex items-center gap-2 px-3 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-all text-sm font-semibold"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
          )}
          {onExportJSON && (
            <button
              onClick={onExportJSON}
              className="flex items-center gap-2 px-3 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-all text-sm font-semibold"
            >
              <Download className="w-4 h-4" />
              JSON
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {sortedOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="text-4xl mb-2">📋</div>
          <h3 className="text-lg font-semibold text-foreground">No orders found</h3>
          <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="time" label="Time (UTC)" />
                </th>
                <th className="text-left py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="symbol" label="Symbol" />
                </th>
                <th className="text-left py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="side" label="Side" />
                </th>
                <th className="text-left py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="type" label="Type" />
                </th>
                <th className="text-right py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="quantity" label="Qty" />
                </th>
                <th className="text-right py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="price" label="Avg Price" />
                </th>
                <th className="text-right py-3 px-3 text-xs font-semibold text-muted-foreground">
                  Total (USDT)
                </th>
                <th className="text-right py-3 px-3 text-xs font-semibold text-muted-foreground">
                  Fee
                </th>
                <th className="text-left py-3 px-3 text-xs font-semibold text-muted-foreground">
                  <SortHeader field="status" label="Status" />
                </th>
                <th className="text-left py-3 px-3 text-xs font-semibold text-muted-foreground">
                  Order ID
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedOrders.map((order) => (
                <React.Fragment key={order.orderId}>
                  <tr
                    onClick={() =>
                      setExpandedOrderId(
                        expandedOrderId === order.orderId ? null : order.orderId
                      )
                    }
                    className="border-b border-border hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-3 text-xs text-muted-foreground monospace">
                      {formatTime(order.timestamp)}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-foreground">
                      {order.symbol}
                    </td>
                    <td className="py-3 px-3">
                      <span className={cn('order-badge', getSideBadgeClass(order.side))}>
                        {order.side}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-foreground">{order.type}</td>
                    <td className="py-3 px-3 text-xs text-right monospace text-foreground">
                      {order.quantity.toFixed(4)}
                    </td>
                    <td className="py-3 px-3 text-xs text-right monospace text-foreground">
                      ${order.avgPrice.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-xs text-right monospace text-foreground">
                      ${order.totalUSDT.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-xs text-right monospace text-muted-foreground">
                      ${order.fee.toFixed(4)}
                    </td>
                    <td className="py-3 px-3">
                      <span className={cn('status-badge', getStatusBadgeClass(order.status))}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs monospace text-muted-foreground truncate max-w-xs">
                      {order.orderId}
                    </td>
                  </tr>
                  {expandedOrderId === order.orderId && (
                    <tr className="border-b border-border bg-muted/20">
                      <td colSpan={10} className="py-4 px-3">
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-foreground mb-2">
                            Raw API Response
                          </div>
                          <pre className="bg-muted/50 rounded p-3 text-xs text-muted-foreground overflow-x-auto monospace">
                            {JSON.stringify(order, null, 2)}
                          </pre>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
