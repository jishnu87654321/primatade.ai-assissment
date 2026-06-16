import React, { useState, useEffect } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OrderFormProps {
  onSubmit: (orderData: any) => void;
  loading?: boolean;
}

export default function OrderForm({ onSubmit, loading }: OrderFormProps) {
  const { selectedSymbol, setSelectedSymbol, availableBalance, currentPrice } = useTradingStore();

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'STOP-LIMIT'>('MARKET');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [stopPrice, setStopPrice] = useState('');
  const [limitPrice, setLimitPrice] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);

  const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT'];

  const activePrice = orderType === 'MARKET' ? (currentPrice || 65000.0) : parseFloat(price || '0');
  const estimatedTotal = quantity && activePrice ? parseFloat(quantity) * activePrice : 0;
  const estimatedFee = estimatedTotal * 0.001; // 0.1% fee
  const totalWithFee = estimatedTotal + estimatedFee;

  const handleQuickPercentage = (percent: number) => {
    const amount = (availableBalance * percent) / 100;
    const denominator = orderType === 'MARKET' ? (currentPrice || 65000.0) : parseFloat(price || String(currentPrice || 65000.0));
    if (denominator > 0) {
      setQuantity((amount / denominator).toFixed(4));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quantity || (orderType !== 'MARKET' && !price)) {
      return;
    }
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    onSubmit({
      symbol: selectedSymbol,
      side,
      type: orderType,
      quantity: parseFloat(quantity),
      price: orderType !== 'MARKET' ? parseFloat(price) : undefined,
      stopPrice: orderType === 'STOP-LIMIT' ? parseFloat(stopPrice) : undefined,
      limitPrice: orderType === 'STOP-LIMIT' ? parseFloat(limitPrice) : undefined,
    });
    setShowConfirm(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Symbol Field */}
      <div>
        <label className="block text-sm font-semibold text-foreground mb-2">Symbol</label>
        <div className="relative">
          <select
            value={selectedSymbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-foreground appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {symbols.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-3.5 w-5 h-5 text-muted-foreground pointer-events-none" />
        </div>
        <div className="mt-2 flex gap-2">
          {symbols.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => setSelectedSymbol(sym)}
              className={cn(
                'px-2 py-1 text-xs rounded transition-all',
                selectedSymbol === sym
                  ? 'bg-accent text-accent-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Side Toggle */}
      <div>
        <label className="block text-sm font-semibold text-foreground mb-2">Side</label>
        <div className="flex gap-3">
          {(['BUY', 'SELL'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSide(s)}
              className={cn(
                'flex-1 py-3 rounded-lg font-bold transition-all duration-200',
                side === s
                  ? s === 'BUY'
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-red-500 text-white'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {s === 'BUY' ? '↑ BUY' : '↓ SELL'}
            </button>
          ))}
        </div>
      </div>

      {/* Order Type */}
      <div>
        <label className="block text-sm font-semibold text-foreground mb-2">Order Type</label>
        <div className="flex gap-2 bg-muted rounded-lg p-1">
          {(['MARKET', 'LIMIT', 'STOP-LIMIT'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setOrderType(type)}
              className={cn(
                'flex-1 py-2 rounded font-semibold text-sm transition-all',
                orderType === type
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Quantity Field */}
      <div>
        <label className="block text-sm font-semibold text-foreground mb-2">Quantity</label>
        <input
          type="number"
          step="0.0001"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="0.0000"
          className="w-full bg-input border border-border rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="mt-2 flex gap-2">
          {[25, 50, 75, 100].map((percent) => (
            <button
              key={percent}
              type="button"
              onClick={() => handleQuickPercentage(percent)}
              className="flex-1 px-2 py-1 text-xs bg-muted text-muted-foreground rounded hover:bg-muted/80 transition-all"
            >
              {percent}%
            </button>
          ))}
        </div>
         {quantity && (
          <div className="mt-2 text-xs text-muted-foreground">
            ≈ ${(parseFloat(quantity) * (currentPrice || 65000)).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        )}
      </div>

      {/* Price Field (LIMIT / STOP-LIMIT) */}
      {orderType !== 'MARKET' && (
        <div>
          <label className="block text-sm font-semibold text-foreground mb-2">Price</label>
          <div className="flex gap-2">
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="flex-1 bg-input border border-border rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
             <button
              type="button"
              onClick={() => setPrice(currentPrice > 0 ? currentPrice.toFixed(2) : '')}
              className="px-3 py-3 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-all text-xs font-semibold"
            >
              Market
            </button>
          </div>
        </div>
      )}

      {/* Stop-Limit Fields */}
      {orderType === 'STOP-LIMIT' && (
        <div className="space-y-4 p-4 bg-muted/30 rounded-lg border border-border">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-2">
              Stop Price
            </label>
            <input
              type="number"
              step="0.01"
              value={stopPrice}
              onChange={(e) => setStopPrice(e.target.value)}
              placeholder="0.00"
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-2">
              Limit Price
            </label>
            <input
              type="number"
              step="0.01"
              value={limitPrice}
              onChange={(e) => setLimitPrice(e.target.value)}
              placeholder="0.00"
              className="w-full bg-input border border-border rounded-lg px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
        </div>
      )}

      {/* Order Summary */}
      <div className="p-4 bg-muted/30 rounded-lg border border-border space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Quantity × Price</span>
          <span className="monospace text-foreground">
            {quantity && price ? `${parseFloat(quantity).toFixed(4)} × $${parseFloat(price).toFixed(2)}` : '—'}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total USDT</span>
          <span className="monospace text-foreground">${estimatedTotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Est. Fee (0.1%)</span>
          <span className="monospace text-foreground">${estimatedFee.toFixed(2)}</span>
        </div>
        <div className="border-t border-border pt-2 flex justify-between">
          <span className="font-semibold text-foreground">Total with Fee</span>
          <span className="monospace font-bold text-accent">${totalWithFee.toFixed(2)}</span>
        </div>
      </div>

      {/* Warnings */}
      {(!quantity || (orderType !== 'MARKET' && !price)) && (
        <div className="p-3 bg-warning-amber/20 border border-warning-amber rounded-lg text-xs text-warning-amber font-semibold">
          ⚠ Please fill in all required fields
        </div>
      )}

      {/* Confirmation Panel */}
      {showConfirm && (
        <div className="p-4 bg-accent/10 border border-accent rounded-lg space-y-3">
          <div className="text-sm font-semibold text-foreground">Confirm Order</div>
          <div className="text-xs text-muted-foreground space-y-1">
            <div>
              {side} {quantity} {selectedSymbol} @ ${price || 'market'}
            </div>
            <div className="font-semibold text-accent">Total: ${totalWithFee.toFixed(2)}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              className="flex-1 px-3 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-all text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className={cn(
                'flex-1 px-3 py-2 rounded-lg transition-all text-sm font-semibold',
                side === 'BUY'
                  ? 'bg-accent text-accent-foreground hover:bg-accent/90'
                  : 'bg-red-500 text-white hover:bg-red-600'
              )}
            >
              Confirm
            </button>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || !quantity || (orderType !== 'MARKET' && !price) || showConfirm}
        className={cn(
          'w-full py-3 rounded-lg font-bold text-lg transition-all duration-200',
          side === 'BUY'
            ? 'bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50'
            : 'bg-red-500 text-white hover:bg-red-600 disabled:opacity-50',
          loading && 'opacity-75 cursor-not-allowed'
        )}
      >
        {loading ? 'Placing Order...' : side === 'BUY' ? 'Place BUY Order →' : 'Place SELL Order →'}
      </button>
    </form>
  );
}
