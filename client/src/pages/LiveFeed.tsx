import React, { useState, useEffect } from 'react';
import { useTradingStore } from '@/stores/tradingStore';
import { Pause, Play, Trash2, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function LiveFeed() {
  const { logs, logPaused, setLogPaused, clearLogs, connection } = useTradingStore();
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'>('ALL');
  const [scrollRef, setScrollRef] = React.useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!logPaused && scrollRef) {
      scrollRef.scrollTop = scrollRef.scrollHeight;
    }
  }, [logs, logPaused, scrollRef]);

  const filteredLogs =
    selectedFilter === 'ALL' ? logs : logs.filter((log) => log.level === selectedFilter);

  const getLogColor = (level: string) => {
    switch (level) {
      case 'SUCCESS':
        return 'text-green-400';
      case 'ERROR':
        return 'text-red-400';
      case 'WARN':
        return 'text-warning-amber';
      case 'INFO':
      default:
        return 'text-muted-foreground';
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  // Calculate stats
  const stats = {
    total: logs.length,
    messagesPerSec: logs.length > 0 ? (logs.length / 60).toFixed(1) : '0.0',
    uptime: connection.connected ? 'Active' : 'Offline',
  };

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground monospace">LIVE FEED</h1>
        <p className="text-xs text-muted-foreground mt-2 monospace">
          {new Date().toLocaleString('en-US', { hour12: false })} UTC • WebSocket event stream
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card border border-border/50">
          <div className="text-xs text-muted-foreground monospace">TOTAL MESSAGES</div>
          <div className="monospace text-2xl font-bold text-accent mt-2">{stats.total}</div>
        </div>
        <div className="stat-card border border-border/50">
          <div className="text-xs text-muted-foreground monospace">MESSAGES/SEC</div>
          <div className="monospace text-2xl font-bold text-accent mt-2">{stats.messagesPerSec}</div>
        </div>
        <div className="stat-card border border-border/50">
          <div className="text-xs text-muted-foreground monospace">UPTIME</div>
          <div className="monospace text-2xl font-bold text-accent mt-2">{stats.uptime}</div>
        </div>
      </div>

      {/* Controls */}
      <div className="stat-card border border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLogPaused(!logPaused)}
            className="p-2 hover:bg-muted rounded transition-colors"
            title={logPaused ? 'Resume' : 'Pause'}
          >
            {logPaused ? (
              <Play className="w-5 h-5 text-accent" />
            ) : (
              <Pause className="w-5 h-5 text-muted-foreground" />
            )}
          </button>
          <button
            onClick={clearLogs}
            className="p-2 hover:bg-muted rounded transition-colors"
            title="Clear logs"
          >
            <Trash2 className="w-5 h-5 text-muted-foreground hover:text-red-400" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          {(['ALL', 'INFO', 'SUCCESS', 'WARN', 'ERROR'] as const).map((level) => (
            <button
              key={level}
              onClick={() => setSelectedFilter(level)}
              className={cn(
                'px-3 py-1 text-xs font-semibold rounded transition-all',
                selectedFilter === level
                  ? 'bg-accent text-accent-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Log feed */}
      <div className="stat-card border border-border/50">
        <div
          ref={setScrollRef}
          className="h-96 overflow-y-auto space-y-1 font-mono text-xs bg-muted/30 rounded p-4"
        >
          {filteredLogs.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground monospace">
              — no logs matching filter
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className={cn('flex gap-2', getLogColor(log.level))}>
                <span className="text-muted-foreground flex-shrink-0">[{formatTime(log.timestamp)}]</span>
                <span className="flex-shrink-0 font-semibold uppercase w-8">{log.level}</span>
                <span className="flex-1 break-words text-muted-foreground">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Info */}
      <div className="stat-card border border-border/50">
        <h3 className="text-sm font-semibold text-foreground monospace">WEBSOCKET CONNECTION</h3>
        <div className="space-y-2 text-xs text-muted-foreground monospace mt-3">
          <div className="flex items-center gap-2">
            <div className={cn('w-2 h-2 rounded-full', connection.connected ? 'bg-green-500' : 'bg-red-500')} />
            <span>ws://{window.location.hostname}:8000/ws/logs</span>
          </div>
          <div className="flex items-center gap-2">
            <span>PRICE_UPDATE • ORDER_UPDATE • LOG • ACCOUNT_UPDATE</span>
          </div>
          <div className="flex items-center gap-2">
            <span>Status: {connection.status} (Latency: {connection.latencyMs}ms)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
