import React from 'react';
import { useLocation } from 'wouter';
import {
  LayoutDashboard,
  Plus,
  History,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  expanded: boolean;
  onToggle: () => void;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
  { icon: Plus, label: 'Place Order', href: '/place-order' },
  { icon: History, label: 'Order History', href: '/order-history' },
  { icon: Activity, label: 'Live Feed', href: '/live-feed' },
];

export default function Sidebar({ expanded, onToggle }: SidebarProps) {
  const [location] = useLocation();

  return (
    <aside
      className={cn(
        'flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-300',
        expanded ? 'w-56' : 'w-16'
      )}
    >
      {/* Logo */}
      <div className="flex items-center justify-center h-16 border-b border-sidebar-border">
        <button
          onClick={onToggle}
          className="p-2 hover:bg-sidebar-accent/10 rounded-lg transition-colors"
          aria-label="Toggle sidebar"
        >
          <TrendingUp className="w-6 h-6 text-sidebar-accent" />
        </button>
        {expanded && (
          <span className="ml-3 font-bold text-sidebar-foreground whitespace-nowrap">
            FutureBot
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2">
        <ul className="space-y-2">
          {navItems.map(({ icon: Icon, label, href }) => {
            const isActive = location === href;
            return (
              <li key={href}>
                <a
                  href={href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg transition-all',
                    'hover:bg-sidebar-accent/10',
                    isActive
                      ? 'bg-sidebar-accent/20 border-l-2 border-sidebar-accent text-sidebar-accent'
                      : 'text-sidebar-foreground'
                  )}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {expanded && <span className="text-sm font-medium">{label}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Testnet Badge */}
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center gap-2 px-2 py-2 bg-warning-amber/20 rounded-lg">
          <div className="w-2 h-2 bg-warning-amber rounded-full pulse-amber" />
          {expanded && (
            <span className="text-xs font-semibold text-warning-amber">TESTNET</span>
          )}
        </div>
      </div>
    </aside>
  );
}
