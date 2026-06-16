import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import TopStatusBar from '../components/TopStatusBar';
import { useTradingSession } from '../hooks/useTradingSession';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [expanded, setExpanded] = useState(true);
  useTradingSession();

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar expanded={expanded} onToggle={() => setExpanded(!expanded)} />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <TopStatusBar />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

