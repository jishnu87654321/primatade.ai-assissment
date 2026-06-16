import React, { useState } from 'react';
import { Eye, EyeOff, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function Settings() {
  const [settings, setSettings] = useState({
    apiUrl: 'ws://localhost:8000',
    apiKey: '••••••••••••••••••••••••••••••••',
    showApiKey: false,
    defaultSymbol: 'BTCUSDT',
    defaultQuantity: '0.1',
    confirmBeforePlace: true,
    logLevel: 'INFO',
    compactMode: false,
    chartType: 'LINE',
    theme: 'dark',
  });

  const [saved, setSaved] = useState(false);

  const handleChange = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    setSaved(true);
    toast.success('Settings saved successfully');
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTestConnection = async () => {
    try {
      toast.loading('Testing connection...');
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));
      toast.success('✓ Connection successful (42ms latency)');
    } catch (error) {
      toast.error('✗ Connection failed');
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground monospace">SETTINGS</h1>
        <p className="text-xs text-muted-foreground mt-2 monospace">
          {new Date().toLocaleString('en-US', { hour12: false })} UTC • Dashboard preferences
        </p>
      </div>

      {/* Settings sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Navigation */}
        <div className="lg:col-span-1">
          <div className="stat-card border border-border/50 space-y-2 sticky top-20">
            {[
              { id: 'api', label: 'API Configuration' },
              { id: 'order', label: 'Default Order Settings' },
              { id: 'logging', label: 'Logging' },
              { id: 'appearance', label: 'Appearance' },
              { id: 'about', label: 'About' },
            ].map((section) => (
              <button
                key={section.id}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-muted transition-colors text-sm font-medium text-foreground monospace"
              >
                {section.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* API Configuration */}
          <div className="stat-card border border-border/50 space-y-4">
            <h3 className="text-lg font-semibold text-foreground monospace">API CONFIGURATION</h3>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2 monospace">
                Testnet Base URL
              </label>
              <input
                type="text"
                value={settings.apiUrl}
                disabled
                className="w-full bg-muted border border-border rounded-lg px-4 py-2 text-sm text-muted-foreground cursor-not-allowed monospace"
              />
              <p className="text-xs text-muted-foreground mt-1 monospace">read-only (configured by admin)</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2 monospace">API Key</label>
              <div className="flex gap-2">
                <input
                  type={settings.showApiKey ? 'text' : 'password'}
                  value={settings.apiKey}
                  disabled
                  className="flex-1 bg-muted border border-border rounded-lg px-4 py-2 text-sm text-muted-foreground cursor-not-allowed monospace"
                />
                <button
                  onClick={() => handleChange('showApiKey', !settings.showApiKey)}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  {settings.showApiKey ? (
                    <EyeOff className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <Eye className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
              </div>
            </div>

            <button
              onClick={handleTestConnection}
              className="w-full px-4 py-2 bg-accent text-accent-foreground rounded-lg hover:bg-accent/90 transition-all font-semibold text-sm monospace"
            >
              Test Connection
            </button>
          </div>

          {/* Default Order Settings */}
          <div className="stat-card border border-border/50 space-y-4">
            <h3 className="text-lg font-semibold text-foreground monospace">DEFAULT ORDER SETTINGS</h3>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2 monospace">
                Default Symbol
              </label>
              <select
                value={settings.defaultSymbol}
                onChange={(e) => handleChange('defaultSymbol', e.target.value)}
                className="w-full bg-input border border-border rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent monospace"
              >
                {['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'XRPUSDT'].map((sym) => (
                  <option key={sym} value={sym}>
                    {sym}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2 monospace">
                Default Quantity
              </label>
              <input
                type="number"
                step="0.0001"
                value={settings.defaultQuantity}
                onChange={(e) => handleChange('defaultQuantity', e.target.value)}
                className="w-full bg-input border border-border rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent monospace"
              />
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.confirmBeforePlace}
                onChange={(e) => handleChange('confirmBeforePlace', e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm text-foreground monospace">Confirm before placing orders</span>
            </label>
          </div>

          {/* Logging */}
          <div className="stat-card border border-border/50 space-y-4">
            <h3 className="text-lg font-semibold text-foreground monospace">LOGGING</h3>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2 monospace">Log Level</label>
              <select
                value={settings.logLevel}
                onChange={(e) => handleChange('logLevel', e.target.value)}
                className="w-full bg-input border border-border rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent monospace"
              >
                {['DEBUG', 'INFO', 'WARN', 'ERROR'].map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <button className="w-full px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-all font-semibold text-sm monospace">
              Download Logs
            </button>
          </div>

          {/* Appearance */}
          <div className="stat-card border border-border/50 space-y-4">
            <h3 className="text-lg font-semibold text-foreground monospace">APPEARANCE</h3>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2 monospace">Chart Type</label>
              <select
                value={settings.chartType}
                onChange={(e) => handleChange('chartType', e.target.value)}
                className="w-full bg-input border border-border rounded-lg px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent monospace"
              >
                {['LINE', 'CANDLESTICK', 'AREA'].map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.compactMode}
                onChange={(e) => handleChange('compactMode', e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm text-foreground monospace">Compact mode</span>
            </label>
          </div>

          {/* About */}
          <div className="stat-card border border-border/50 space-y-4">
            <h3 className="text-lg font-semibold text-foreground monospace">ABOUT</h3>

            <div className="space-y-2 text-sm text-muted-foreground monospace">
              <div>
                <span className="font-semibold text-foreground">FutureBot Trading Dashboard</span>
                <div>v1.0.0</div>
              </div>
              <div>
                <span className="font-semibold text-foreground">Environment</span>
                <div>Binance Futures Testnet</div>
              </div>
              <div>
                <span className="font-semibold text-foreground">Status</span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Connected
                </div>
              </div>
            </div>

            <a
              href="#"
              className="text-accent hover:text-accent/80 transition-colors text-sm font-semibold monospace"
            >
              View on GitHub →
            </a>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            className={`w-full px-4 py-3 rounded-lg font-bold text-lg transition-all monospace ${
              saved
                ? 'bg-green-500 text-white'
                : 'bg-accent text-accent-foreground hover:bg-accent/90'
            }`}
          >
            {saved ? (
              <span className="flex items-center justify-center gap-2">
                <Check className="w-5 h-5" />
                Settings Saved
              </span>
            ) : (
              'Save Settings'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
