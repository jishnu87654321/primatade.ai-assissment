import React, { useState, useEffect } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';

interface OrderPreviewProps {
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT' | 'STOP-LIMIT';
  quantity: string;
  price: string;
  stopPrice?: string;
  limitPrice?: string;
}

export default function OrderPreview({
  side,
  orderType,
  quantity,
  price,
  stopPrice,
  limitPrice,
}: OrderPreviewProps) {
  const { selectedSymbol } = useTradingStore();
  const [sparklineData, setSparklineData] = useState<any[]>([]);
  const [currentPrice, setCurrentPrice] = useState(45230.5);

  useEffect(() => {
    // Generate sparkline data
    const data = Array.from({ length: 20 }, (_, i) => ({
      time: i,
      price: 45000 + Math.random() * 500,
    }));
    setSparklineData(data);

    // Simulate price updates
    const interval = setInterval(() => {
      setCurrentPrice((prev) => prev + (Math.random() - 0.5) * 50);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const estimatedTotal = quantity && price ? parseFloat(quantity) * parseFloat(price) : 0;

  return (
    <div className="stat-card sticky top-20 space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-foreground">Order Preview</h3>
        <p className="text-xs text-muted-foreground">Real-time order details</p>
      </div>

      {/* Order Type Badge */}
      <div className="flex gap-2">
        <div
          className={cn(
            'px-3 py-1 rounded-full text-xs font-bold',
            side === 'BUY'
              ? 'bg-accent/20 text-accent'
              : 'bg-red-500/20 text-red-400'
          )}
        >
          {side}
        </div>
        <div className="px-3 py-1 rounded-full text-xs font-bold bg-muted text-muted-foreground">
          {orderType}
        </div>
      </div>

      {/* Order Details */}
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Symbol</span>
          <span className="monospace font-semibold text-foreground">{selectedSymbol}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Quantity</span>
          <span className="monospace font-semibold text-foreground">
            {quantity || '—'} {selectedSymbol.replace('USDT', '')}
          </span>
        </div>
        {orderType !== 'MARKET' && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Price</span>
            <span className="monospace font-semibold text-foreground">${price || '—'}</span>
          </div>
        )}
        {orderType === 'STOP-LIMIT' && (
          <>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Stop Price</span>
              <span className="monospace font-semibold text-foreground">${stopPrice || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Limit Price</span>
              <span className="monospace font-semibold text-foreground">${limitPrice || '—'}</span>
            </div>
          </>
        )}
        <div className="border-t border-border pt-2 flex justify-between">
          <span className="text-muted-foreground">Estimated Total</span>
          <span className="monospace font-bold text-accent">${estimatedTotal.toFixed(2)}</span>
        </div>
      </div>

      {/* Mini Chart */}
      <div className="h-24 -mx-4 -mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sparklineData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1F1F2E" />
            <XAxis dataKey="time" hide />
            <YAxis hide domain={['dataMin - 50', 'dataMax + 50']} />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#00D4AA"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Current Price */}
      <div className="p-3 bg-muted/30 rounded-lg">
        <div className="text-xs text-muted-foreground mb-1">Current Price</div>
        <div className="monospace text-lg font-bold text-accent">
          ${currentPrice.toFixed(2)}
        </div>
      </div>

      {/* Info */}
      <div className="text-xs text-muted-foreground bg-muted/20 rounded-lg p-2">
        💡 Review your order details above before confirming. All orders are subject to market conditions.
      </div>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
