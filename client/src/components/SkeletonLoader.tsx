import React from 'react';
import { cn } from '@/lib/utils';

interface SkeletonLoaderProps {
  className?: string;
  count?: number;
}

export default function SkeletonLoader({ className, count = 1 }: SkeletonLoaderProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn('skeleton rounded', className)} />
      ))}
    </>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="stat-card space-y-3">
      <div className="flex justify-between">
        <SkeletonLoader className="h-4 w-24" />
        <SkeletonLoader className="h-6 w-6 rounded-lg" />
      </div>
      <SkeletonLoader className="h-8 w-32" />
      <SkeletonLoader className="h-4 w-20" />
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="stat-card space-y-4">
      <SkeletonLoader className="h-6 w-32" />
      <SkeletonLoader className="h-64 w-full" />
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonLoader key={i} className="h-8 w-12 flex-1" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <div className="flex gap-4 py-3 border-b border-border">
      {Array.from({ length: 8 }).map((_, i) => (
        <SkeletonLoader key={i} className="h-4 flex-1" />
      ))}
    </div>
  );
}
