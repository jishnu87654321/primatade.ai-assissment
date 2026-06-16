import React, { useMemo } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import { cn } from '@/lib/utils';

export default function OrderBook() {
  const { orderBook, currentPrice, prevPrice } = useTradingStore();

  const { asks, bids } = orderBook;

  const priceUp = currentPrice >= prevPrice;

  // Find max qty for depth bar sizing
  const maxQty = useMemo(() => {
    const allQtys = [...asks, ...bids].map((l) => l.qty);
    return Math.max(...allQtys, 1);
  }, [asks, bids]);

  const isEmpty = asks.length === 0 && bids.length === 0;

  return (
    <div className="stat-card h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-foreground monospace">ORDER BOOK</h3>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs text-green-400 monospace">LIVE</span>
        </div>
      </div>

      {isEmpty ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs monospace animate-pulse">
          Connecting to depth stream...
        </div>
      ) : (
        <div className="flex-1 flex flex-col text-xs monospace min-h-0">
          {/* Column headers */}
          <div className="flex justify-between text-muted-foreground mb-1 px-1">
            <span>Price (USDT)</span>
            <span>Size</span>
          </div>

          {/* Asks (sell orders) — red, reversed so lowest ask is closest to mid */}
          <div className="flex flex-col gap-px mb-1">
            {[...asks].reverse().map((level, i) => (
              <div key={`ask-${i}`} className="relative flex justify-between px-1 py-[2px] group">
                {/* Depth bar */}
                <div
                  className="absolute right-0 top-0 h-full bg-red-500/10 transition-all duration-200"
                  style={{ width: `${(level.qty / maxQty) * 100}%` }}
                />
                <span className="relative z-10 text-red-400">
                  {level.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="relative z-10 text-muted-foreground">
                  {level.qty.toFixed(3)}
                </span>
              </div>
            ))}
          </div>

          {/* Mid price */}
          <div
            className={cn(
              'flex items-center justify-center py-1.5 my-1 rounded text-sm font-bold monospace transition-colors duration-300',
              priceUp ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'
            )}
          >
            {currentPrice > 0
              ? `$${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : '—'}
            <span className="ml-1 text-xs">{priceUp ? '▲' : '▼'}</span>
          </div>

          {/* Bids (buy orders) — green */}
          <div className="flex flex-col gap-px">
            {bids.map((level, i) => (
              <div key={`bid-${i}`} className="relative flex justify-between px-1 py-[2px]">
                <div
                  className="absolute right-0 top-0 h-full bg-green-500/10 transition-all duration-200"
                  style={{ width: `${(level.qty / maxQty) * 100}%` }}
                />
                <span className="relative z-10 text-green-400">
                  {level.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="relative z-10 text-muted-foreground">
                  {level.qty.toFixed(3)}
                </span>
              </div>
            ))}
          </div>

          {/* Spread */}
          {asks.length > 0 && bids.length > 0 && (
            <div className="mt-2 pt-2 border-t border-border flex justify-between text-muted-foreground text-xs">
              <span>Spread</span>
              <span className="monospace">
                ${(asks[0].price - bids[0].price).toFixed(2)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
