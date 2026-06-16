import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '@/lib/utils';
import { useTradingStore } from '@/stores/tradingStore';

const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1d'];

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT'];

export default function PriceChart() {
  const {
    chartData,
    selectedTimeframe,
    setSelectedTimeframe,
    selectedSymbol,
    setSelectedSymbol,
    currentPrice,
    priceChangePercent,
    high24h,
    low24h,
    volume24h,
  } = useTradingStore();

  const [showVolume, setShowVolume] = useState(false);

  const isPriceUp = parseFloat(priceChangePercent) >= 0;
  const lineColor = isPriceUp ? '#00D4AA' : '#f87171';
  const gradientId = isPriceUp ? 'gradUp' : 'gradDown';
  const gradColorStart = isPriceUp ? '#00D4AA' : '#f87171';

  // Thin the X axis ticks to avoid crowding
  const tickEvery = Math.max(1, Math.floor(chartData.length / 8));
  const xTicks = chartData
    .filter((_, i) => i % tickEvery === 0)
    .map((c) => c.time);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const d = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded p-3 text-xs shadow-xl">
          <div className="text-muted-foreground mb-1">{d.time}</div>
          <div className="monospace text-foreground space-y-0.5">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">O</span>
              <span>${d.open?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-green-400">H</span>
              <span>${d.high?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-red-400">L</span>
              <span>${d.low?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className={isPriceUp ? 'text-green-400' : 'text-red-400'}>C</span>
              <span className="font-bold">${d.close?.toFixed(2)}</span>
            </div>
            {d.volume > 0 && (
              <div className="flex justify-between gap-4 pt-1 border-t border-border mt-1">
                <span className="text-muted-foreground">Vol</span>
                <span>{(d.volume / 1_000_000).toFixed(3)}M</span>
              </div>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="stat-card">
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        {/* Symbol selector */}
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {SYMBOLS.map((sym) => (
              <button
                key={sym}
                onClick={() => setSelectedSymbol(sym)}
                className={cn(
                  'px-2 py-1 text-xs font-semibold rounded transition-all',
                  selectedSymbol === sym
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                )}
              >
                {sym.replace('USDT', '')}
              </button>
            ))}
          </div>

          {/* Live price badge */}
          {currentPrice > 0 && (
            <div className="flex items-baseline gap-2">
              <span className="monospace text-lg font-bold text-foreground">
                ${currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className={cn('text-xs font-semibold monospace', isPriceUp ? 'text-green-400' : 'text-red-400')}>
                {priceChangePercent}
              </span>
            </div>
          )}
        </div>

        {/* Timeframe selector */}
        <div className="flex gap-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setSelectedTimeframe(tf)}
              className={cn(
                'px-2 py-1 text-xs font-semibold rounded transition-all',
                selectedTimeframe === tf
                  ? 'bg-accent text-accent-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* ── 24h stats row ── */}
      {currentPrice > 0 && (
        <div className="flex gap-6 mb-3 text-xs monospace text-muted-foreground">
          <span>H: <span className="text-green-400">${parseFloat(high24h || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
          <span>L: <span className="text-red-400">${parseFloat(low24h || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
          <span>Vol: <span className="text-foreground">{(parseFloat(volume24h || '0') / 1_000_000).toFixed(1)}M</span></span>
          {/* Live candle indicator */}
          <span className="flex items-center gap-1 ml-auto">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
            <span className="text-green-400">LIVE</span>
          </span>
        </div>
      )}

      {/* ── Chart ── */}
      <div className="h-64 -mx-4 -mb-4">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center text-muted-foreground text-sm monospace">
            <span className="animate-pulse">Loading chart data...</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={gradColorStart} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={gradColorStart} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F1F2E" vertical={false} />
              <XAxis
                dataKey="time"
                tick={{ fill: '#9CA3AF', fontSize: 10 }}
                stroke="transparent"
                ticks={xTicks}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: '#9CA3AF', fontSize: 10 }}
                stroke="transparent"
                domain={['dataMin - 50', 'dataMax + 50']}
                tickFormatter={(v) =>
                  v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v.toFixed(1)
                }
                width={55}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="close"
                stroke={lineColor}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 4, strokeWidth: 0, fill: lineColor }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="mt-4 flex items-center justify-between">
        <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showVolume}
            onChange={(e) => setShowVolume(e.target.checked)}
            className="w-3.5 h-3.5"
          />
          <span className="text-muted-foreground">Show Volume</span>
        </label>
        <span className="text-xs text-muted-foreground monospace">
          {chartData.length} candles • {selectedTimeframe} • {selectedSymbol}
        </span>
      </div>
    </div>
  );
}
