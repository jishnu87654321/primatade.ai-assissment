import React, { useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FilterBarProps {
  onFilterChange: (filters: any) => void;
  onReset: () => void;
}

export default function FilterBar({ onFilterChange, onReset }: FilterBarProps) {
  const [filters, setFilters] = useState({
    symbol: '',
    side: 'ALL',
    type: 'ALL',
    status: 'ALL',
    searchOrderId: '',
  });

  const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'XRPUSDT'];
  const sides = ['BUY', 'SELL', 'ALL'];
  const types = ['MARKET', 'LIMIT', 'STOP-LIMIT', 'ALL'];
  const statuses = ['FILLED', 'NEW', 'CANCELLED', 'REJECTED', 'ALL'];

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleReset = () => {
    setFilters({
      symbol: '',
      side: 'ALL',
      type: 'ALL',
      status: 'ALL',
      searchOrderId: '',
    });
    onReset();
  };

  const hasActiveFilters =
    filters.symbol || filters.side !== 'ALL' || filters.type !== 'ALL' || filters.status !== 'ALL' || filters.searchOrderId;

  return (
    <div className="stat-card space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Filters</h3>
        {hasActiveFilters && (
          <button
            onClick={handleReset}
            className="text-xs font-semibold text-accent hover:text-accent/80 transition-colors"
          >
            Reset Filters
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Symbol Filter */}
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-2">Symbol</label>
          <select
            value={filters.symbol}
            onChange={(e) => handleFilterChange('symbol', e.target.value)}
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="">All Symbols</option>
            {symbols.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>
        </div>

        {/* Side Filter */}
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-2">Side</label>
          <div className="flex gap-1">
            {sides.map((s) => (
              <button
                key={s}
                onClick={() => handleFilterChange('side', s)}
                className={cn(
                  'flex-1 px-2 py-2 text-xs font-semibold rounded transition-all',
                  filters.side === s
                    ? s === 'BUY'
                      ? 'bg-accent text-accent-foreground'
                      : s === 'SELL'
                        ? 'bg-red-500 text-white'
                        : 'bg-accent text-accent-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Type Filter */}
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-2">Type</label>
          <select
            value={filters.type}
            onChange={(e) => handleFilterChange('type', e.target.value)}
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-2">Status</label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Search Order ID */}
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-2">Order ID</label>
          <input
            type="text"
            value={filters.searchOrderId}
            onChange={(e) => handleFilterChange('searchOrderId', e.target.value)}
            placeholder="Search..."
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      </div>
    </div>
  );
}
