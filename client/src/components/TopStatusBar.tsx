import React, { useState, useEffect, useRef } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TopStatusBar() {
  const connection         = useTradingStore((s) => s.connection);
  const selectedSymbol     = useTradingStore((s) => s.selectedSymbol);
  const currentPrice       = useTradingStore((s) => s.currentPrice);
  const prevPrice          = useTradingStore((s) => s.prevPrice);
  const priceChange        = useTradingStore((s) => s.priceChange);
  const priceChangePercent = useTradingStore((s) => s.priceChangePercent);

  const [utcTime, setUtcTime]     = useState(() => new Date().toISOString());
  const [flashClass, setFlashClass] = useState('');
  const prevRef = useRef(currentPrice);

  // Tick clock every second
  useEffect(() => {
    const t = setInterval(() => setUtcTime(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  // Flash green/red on price change
  useEffect(() => {
    if (currentPrice === 0 || currentPrice === prevRef.current) return;
    const up = currentPrice >= prevRef.current;
    prevRef.current = currentPrice;
    setFlashClass(up ? 'text-green-400' : 'text-red-400');
    const t = setTimeout(() => setFlashClass(''), 600);
    return () => clearTimeout(t);
  }, [currentPrice]);

  const isPriceUp = parseFloat(priceChange) >= 0;

  const connColor = connection.status === 'CONNECTED'
    ? 'bg-green-500'
    : connection.status === 'RECONNECTING'
      ? 'bg-yellow-400 animate-pulse'
      : 'bg-red-500';

  const connLabel = connection.status === 'CONNECTED'
    ? 'Connected'
    : connection.status === 'RECONNECTING'
      ? 'Reconnecting'
      : 'Disconnected';

  return (
    <div className="w-full h-14 bg-card border-b border-border flex items-center justify-between px-6 z-40">
      {/* Left: Symbol & Price */}
      <div className="flex items-center gap-4">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">{selectedSymbol}</div>
          <div className="flex items-baseline gap-2">
            <span className={cn(
              'monospace text-lg font-semibold transition-colors duration-500',
              flashClass || 'text-foreground'
            )}>
              {currentPrice > 0
                ? `$${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : 'Loading...'}
            </span>
            {currentPrice > 0 && priceChangePercent && (
              <span className={cn('monospace text-xs font-semibold', isPriceUp ? 'text-green-400' : 'text-red-400')}>
                {isPriceUp ? '▲' : '▼'} {priceChangePercent}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Center: WS Connection */}
      <div className="flex items-center gap-2">
        <div className={cn('w-2 h-2 rounded-full', connColor)} />
        <span className="text-sm font-medium text-foreground">{connLabel}</span>
      </div>

      {/* Right: Latency + Time + Testnet badge */}
      <div className="flex items-center gap-6 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Activity className="w-4 h-4" />
          <span className="monospace">~{connection.latencyMs}ms</span>
        </div>
        <div className="monospace text-muted-foreground">
          {utcTime.split('T')[1].split('.')[0]} UTC
        </div>
        <div className="px-2 py-1 bg-muted rounded text-muted-foreground font-semibold">
          TESTNET
        </div>
      </div>
    </div>
  );
}
