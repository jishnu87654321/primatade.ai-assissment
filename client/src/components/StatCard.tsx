import React, { useEffect, useState } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  delta?: number;
  deltaLabel?: string;
  trend?: 'up' | 'down' | 'neutral';
  format?: 'number' | 'currency' | 'percent';
  sparklineData?: number[];
}

export default function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  deltaLabel,
  trend = 'neutral',
  format = 'number',
  sparklineData,
}: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (displayValue !== value) {
      setIsAnimating(true);
      const timer = setTimeout(() => {
        setDisplayValue(value);
        setIsAnimating(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [value, displayValue]);

  const formatValue = (val: number | string) => {
    if (typeof val === 'string') return val;
    if (format === 'currency') return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (format === 'percent') return `${val.toFixed(1)}%`;
    return val.toLocaleString();
  };

  const deltaColor =
    trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-muted-foreground';

  const deltaIcon = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';

  return (
    <div className="stat-card group border border-border/50">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground monospace">
            {label}
          </div>
          <div className={cn('mt-2 text-3xl font-bold monospace text-foreground', isAnimating && 'count-animate')}>
            {formatValue(displayValue)}
          </div>
          {delta !== undefined && (
            <div className={cn('mt-1 text-xs font-semibold flex items-center gap-1 monospace', deltaColor)}>
              <span>{deltaIcon}</span>
              <span>{deltaLabel || `${delta > 0 ? '+' : ''}${delta.toFixed(2)}%`}</span>
            </div>
          )}
        </div>
        <div className="p-2 bg-accent/10 rounded">
          <Icon className="w-4 h-4 text-accent flex-shrink-0" />
        </div>
      </div>

      {/* Sparkline placeholder */}
      {sparklineData && (
        <div className="mt-3 h-8 bg-muted/30 rounded opacity-50">
          {/* Sparkline would be rendered here */}
        </div>
      )}
    </div>
  );
}
