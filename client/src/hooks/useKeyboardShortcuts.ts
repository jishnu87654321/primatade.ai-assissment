import { useEffect } from 'react';
import { useLocation } from 'wouter';

export function useKeyboardShortcuts() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K: Open command palette (future feature)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // TODO: Implement command palette
      }

      // Cmd/Ctrl + 1: Go to Dashboard
      if ((e.metaKey || e.ctrlKey) && e.key === '1') {
        e.preventDefault();
        setLocation('/');
      }

      // Cmd/Ctrl + 2: Go to Place Order
      if ((e.metaKey || e.ctrlKey) && e.key === '2') {
        e.preventDefault();
        setLocation('/place-order');
      }

      // Cmd/Ctrl + 3: Go to Order History
      if ((e.metaKey || e.ctrlKey) && e.key === '3') {
        e.preventDefault();
        setLocation('/order-history');
      }

      // Cmd/Ctrl + 4: Go to Live Feed
      if ((e.metaKey || e.ctrlKey) && e.key === '4') {
        e.preventDefault();
        setLocation('/live-feed');
      }

      // Cmd/Ctrl + ?: Show keyboard shortcuts help
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === '?') {
        e.preventDefault();
        // TODO: Show shortcuts modal
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setLocation]);
}
