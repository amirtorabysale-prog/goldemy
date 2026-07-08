import { useEffect, useRef } from 'react';

interface TradingViewWidgetProps {
  candles?: { time: number; open: number; high: number; low: number; close: number }[];
}

export default function TradingViewWidget({ candles }: TradingViewWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clear previous widget
    containerRef.current.innerHTML = '';

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (typeof (window as any).TradingView === 'undefined') return;

      const widgetContainer = document.createElement('div');
      containerRef.current!.appendChild(widgetContainer);

      new (window as any).TradingView.widget({
        autosize: true,
        symbol: 'OANDA:XAUUSD',
        interval: '15',
        timezone: 'Asia/Tehran',
        theme: 'dark',
        style: '1',
        locale: 'fa_IR',
        toolbar_bg: '#131722',
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_legend: false,
        save_image: false,
        container_id: widgetContainer.id || undefined,
        allow_symbol_change: true,
        backgroundColor: '#131722',
        gridColor: '#1e222d',
      });

      // Fallback: assign a unique id if widget needs it
      widgetContainer.id = 'tradingview_' + Math.random().toString(36).substr(2, 9);
    };

    document.head.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
    />
  );
}