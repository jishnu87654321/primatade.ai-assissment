import React, { useState } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import OrderForm from '@/components/OrderForm';
import OrderPreview from '@/components/OrderPreview';
import { toast } from 'sonner';

export default function PlaceOrder() {
  const { addOrder } = useTradingStore();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    side: 'BUY' as const,
    orderType: 'MARKET' as const,
    quantity: '',
    price: '',
    stopPrice: '',
    limitPrice: '',
  });

  const handleSubmit = async (orderData: any) => {
    setLoading(true);
    try {
      const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
      const host = `${window.location.hostname}:8000`;

      const payload = {
        symbol: orderData.symbol,
        side: orderData.side,
        type: orderData.type,
        quantity: orderData.quantity,
        price: orderData.price || null,
        stop_price: orderData.stopPrice || null,
      };

      const res = await fetch(`${protocol}//${host}/api/orders/place`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const errorMsg = data.error?.message || data.message || 'Failed to place order';
        throw new Error(errorMsg);
      }

      addOrder({
        orderId: data.orderId,
        symbol: data.symbol,
        side: data.side,
        type: data.type,
        quantity: parseFloat(data.origQty || data.executedQty || '0'),
        price: data.price ? parseFloat(data.price) : undefined,
        stopPrice: data.stopPrice ? parseFloat(data.stopPrice) : undefined,
        status: data.status,
        executedQty: parseFloat(data.executedQty || '0'),
        avgPrice: parseFloat(data.avgPrice || '0'),
        totalUSDT: parseFloat(data.origQty || '0') * parseFloat(data.avgPrice || data.price || '0'),
        fee: parseFloat(data.origQty || '0') * parseFloat(data.avgPrice || data.price || '0') * 0.001,
        timestamp: data.transactTime || Date.now(),
      });

      toast.success(`${orderData.side} order placed successfully!`);
      setFormData({
        side: 'BUY',
        orderType: 'MARKET',
        quantity: '',
        price: '',
        stopPrice: '',
        limitPrice: '',
      });
    } catch (error: any) {
      toast.error(error.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground monospace">PLACE ORDER</h1>
        <p className="text-xs text-muted-foreground mt-2 monospace">
          {new Date().toLocaleString('en-US', { hour12: false })} UTC • Market, limit, and stop-limit orders
        </p>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Order form (60%) */}
        <div className="lg:col-span-2">
          <div className="stat-card border border-border/50">
            <OrderForm onSubmit={handleSubmit} loading={loading} />
          </div>
        </div>

        {/* Right column: Order preview (40%) */}
        <div className="lg:col-span-1">
          <OrderPreview
            side={formData.side}
            orderType={formData.orderType}
            quantity={formData.quantity}
            price={formData.price}
            stopPrice={formData.stopPrice}
            limitPrice={formData.limitPrice}
          />
        </div>
      </div>
    </div>
  );
}
