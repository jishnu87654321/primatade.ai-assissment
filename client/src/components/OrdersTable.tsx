import React from 'react';
import { Order } from '@/stores/tradingStore';
import { cn } from '@/lib/utils';

interface OrdersTableProps {
  orders: Order[];
  loading?: boolean;
}

export default function OrdersTable({ orders, loading }: OrdersTableProps) {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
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

  if (orders.length === 0) {
    return (
      <div className="stat-card flex flex-col items-center justify-center py-12">
        <div className="text-4xl mb-2">📋</div>
        <h3 className="text-lg font-semibold text-foreground">No orders yet</h3>
        <p className="text-sm text-muted-foreground mt-1">Place your first order to get started</p>
      </div>
    );
  }

  return (
    <div className="stat-card overflow-hidden">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-foreground">Recent Orders</h3>
        <p className="text-xs text-muted-foreground">
          Showing {orders.length} order{orders.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground">
                Time
              </th>
              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground">
                Symbol
              </th>
              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground">
                Side
              </th>
              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground">
                Type
              </th>
              <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">
                Qty
              </th>
              <th className="text-right py-2 px-3 text-xs font-semibold text-muted-foreground">
                Price
              </th>
              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground">
                Status
              </th>
              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground">
                Order ID
              </th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr
                key={order.orderId}
                className="border-b border-border hover:bg-muted/50 transition-colors"
              >
                <td className="py-2 px-3 text-xs text-muted-foreground monospace">
                  {formatTime(order.timestamp)}
                </td>
                <td className="py-2 px-3 text-xs font-semibold text-foreground">{order.symbol}</td>
                <td className="py-2 px-3">
                  <span className={cn('order-badge', getSideBadgeClass(order.side))}>
                    {order.side}
                  </span>
                </td>
                <td className="py-2 px-3 text-xs text-foreground">{order.type}</td>
                <td className="py-2 px-3 text-xs text-right monospace text-foreground">
                  {order.quantity.toFixed(4)}
                </td>
                <td className="py-2 px-3 text-xs text-right monospace text-foreground">
                  ${order.avgPrice.toFixed(2)}
                </td>
                <td className="py-2 px-3">
                  <span className={cn('status-badge', getStatusBadgeClass(order.status))}>
                    {order.status}
                  </span>
                </td>
                <td className="py-2 px-3 text-xs monospace text-muted-foreground truncate max-w-xs">
                  {order.orderId}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
