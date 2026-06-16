import React, { useEffect, useRef } from 'react';
import { LogEntry } from '@/stores/tradingStore';
import { Pause, Play, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LogFeedProps {
  logs: LogEntry[];
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  onClear: () => void;
}

export default function LogFeed({ logs, paused, onPausedChange, onClear }: LogFeedProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!paused && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, paused]);

  const getLogColor = (level: LogEntry['level']) => {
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

  if (logs.length === 0) {
    return (
      <div className="stat-card flex flex-col items-center justify-center py-12">
        <div className="text-4xl mb-2">📡</div>
        <h3 className="text-lg font-semibold text-foreground">No logs yet</h3>
        <p className="text-sm text-muted-foreground mt-1">API activity will appear here</p>
      </div>
    );
  }

  return (
    <div className="stat-card flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-border">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Live API Log</h3>
          <p className="text-xs text-muted-foreground">
            {logs.length} log{logs.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onPausedChange(!paused)}
            className="p-2 hover:bg-muted rounded transition-colors"
            title={paused ? 'Resume' : 'Pause'}
          >
            {paused ? (
              <Play className="w-4 h-4 text-accent" />
            ) : (
              <Pause className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
          <button
            onClick={onClear}
            className="p-2 hover:bg-muted rounded transition-colors"
            title="Clear logs"
          >
            <Trash2 className="w-4 h-4 text-muted-foreground hover:text-red-400" />
          </button>
        </div>
      </div>

      {/* Log entries */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-1 font-mono text-xs bg-muted/30 rounded p-3"
      >
        {logs.map((log) => (
          <div key={log.id} className={cn('flex gap-2', getLogColor(log.level))}>
            <span className="text-muted-foreground flex-shrink-0">[{formatTime(log.timestamp)}]</span>
            <span className="flex-shrink-0 font-semibold uppercase">{log.level}</span>
            <span className="flex-1 break-words text-muted-foreground">{log.message}</span>
          </div>
        ))}
      </div>

      {/* Pause indicator */}
      {paused && (
        <div className="mt-2 text-xs text-warning-amber bg-warning-amber/10 rounded px-2 py-1">
          ⏸ Scrolling paused
        </div>
      )}
    </div>
  );
}
