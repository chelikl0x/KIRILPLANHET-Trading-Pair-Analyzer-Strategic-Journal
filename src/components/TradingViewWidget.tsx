import React, { useEffect, useRef, useState } from 'react';

interface TradingViewWidgetProps {
  symbol: string; // e.g., "FX_IDC:EURUSD" or "BINANCE:BTCUSDT"
}

export const TradingViewChart: React.FC<TradingViewWidgetProps> = ({ symbol }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    // Check if script is already present
    const existingScript = document.getElementById('tradingview-widget-script');
    if (existingScript) {
      setScriptLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.id = 'tradingview-widget-script';
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => setScriptLoaded(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!scriptLoaded || !containerRef.current) return;

    // Clear previous charts contents if any
    containerRef.current.innerHTML = '';
    const chartId = `tv-chart-${Math.random().toString(36).substring(2, 9)}`;
    const innerDiv = document.createElement('div');
    innerDiv.id = chartId;
    innerDiv.style.height = '100%';
    innerDiv.style.width = '100%';
    containerRef.current.appendChild(innerDiv);

    // Initialize widget
    if (window.TradingView) {
      try {
        new window.TradingView.widget({
          autosize: true,
          symbol: symbol,
          interval: '60',
          timezone: 'Etc/UTC',
          theme: 'dark',
          style: '1',
          locale: 'en',
          enable_publishing: false,
          hide_side_toolbar: false,
          allow_symbol_change: false,
          container_id: chartId,
          studies: [
            'RSI@tv-basicstudies',
            'MASimple@tv-basicstudies', // Moving Average
          ],
        });
      } catch (widgetError) {
        console.log('[Safe Fallback]: TradingView widget construction bypassed/handled.', widgetError);
      }
    }
  }, [scriptLoaded, symbol]);

  return (
    <div className="w-full h-[550px] bg-background-panel rounded-lg overflow-hidden border border-border-grid shadow-2xl relative">
      <div className="absolute top-3 left-4 z-10 flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-bullish animate-pulse"></span>
        <span className="font-mono text-xs text-text-muted">TradingView Live Feed • {symbol}</span>
      </div>
      <div ref={containerRef} className="w-full h-full" id="tradingview-chart-container" />
    </div>
  );
};

export const TradingViewTechnicalGauge: React.FC<TradingViewWidgetProps> = ({ symbol }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.innerHTML = '';
    
    // Create new widget elements
    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    containerRef.current.appendChild(widgetDiv);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      interval: '1h',
      width: '100%',
      isTransparent: true,
      height: '100%',
      symbol: symbol,
      showIntervalTabs: true,
      displayMode: 'single',
      locale: 'en',
      theme: 'dark',
    });

    containerRef.current.appendChild(script);
  }, [symbol]);

  return (
    <div className="w-full h-[380px] bg-background-panel rounded-lg p-4 border border-border-grid flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-border-grid pb-2 mb-2">
        <span className="text-sm font-semibold text-text-main">Технічне Резюме</span>
        <span className="text-[10px] font-mono text-text-muted">1H INTERVAL</span>
      </div>
      <div className="flex-1 w-full min-h-[300px] overflow-hidden" ref={containerRef} />
    </div>
  );
};

// Declare global types
declare global {
  interface Window {
    TradingView: any;
  }
}
