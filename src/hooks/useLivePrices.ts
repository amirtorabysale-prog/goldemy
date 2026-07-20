/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';

export interface LivePrices {
  liveMaznePrice: number;
  globalGoldSpot: number;
  usdIrtPrice: number;
  colors: {
    mazne: string;
    goldSpot: string;
    usd: string;
  };
  isConnected: boolean;
}

export function useLivePrices(): LivePrices {
  const [liveMaznePrice, setLiveMaznePrice] = useState<number>(14250000);
  const [globalGoldSpot, setGlobalGoldSpot] = useState<number>(2340.0);
  const [usdIrtPrice, setUsdIrtPrice] = useState<number>(59000);

  const [colors, setColors] = useState({
    mazne: '#ffffff',
    goldSpot: '#ffffff',
    usd: '#ffffff',
  });

  const prevPrices = useRef({
    mazne: 14250000,
    goldSpot: 2340.0,
    usd: 59000,
  });

  const timeouts = useRef<{
    mazne?: NodeJS.Timeout;
    goldSpot?: NodeJS.Timeout;
    usd?: NodeJS.Timeout;
  }>({});

  const [isConnected, setIsConnected] = useState<boolean>(false);
  
  // 🚀 حل مشکل ۲ Railway: نگهداری تعداد تلاش‌ها برای الگوریتم بک‌آف تصاعدی
  const reconnectAttempts = useRef<number>(0); 

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let simulationInterval: NodeJS.Timeout | null = null;
    let isMounted = true;

    const handlePriceUpdate = (key: 'mazne' | 'goldSpot' | 'usd', newPrice: number) => {
      const prevVal = prevPrices.current[key];
      
      // Update states
      if (key === 'mazne') setLiveMaznePrice(newPrice);
      if (key === 'goldSpot') setGlobalGoldSpot(newPrice);
      if (key === 'usd') setUsdIrtPrice(newPrice);

      // Determine color shift based on price difference
      let color = '#ffffff';
      if (newPrice > prevVal) {
        color = '#00ff88'; // Flash Green
      } else if (newPrice < prevVal) {
        color = '#ef5350'; // Flash Red
      }

      if (color !== '#ffffff') {
        setColors(prev => ({ ...prev, [key]: color }));

        // Clear existing timeout for resetting this specific color
        if (timeouts.current[key]) {
          clearTimeout(timeouts.current[key]);
        }

        // Reset text color back to white (#ffffff) after 800ms
        timeouts.current[key] = setTimeout(() => {
          if (isMounted) {
            setColors(prev => ({ ...prev, [key]: '#ffffff' }));
          }
        }, 800);
      }

      // Store current price in ref for next comparison
      prevPrices.current[key] = newPrice;
    };

    const startSimulation = () => {
      if (simulationInterval) return;
      
      console.log('useLivePrices: Starting local high-frequency live price simulation...');
      simulationInterval = setInterval(() => {
        if (!isMounted) return;

        // Generate high-frequency random walk prices
        const mazneChange = (Math.random() - 0.5) * 6000;
        const spotChange = (Math.random() - 0.5) * 0.5;
        const usdChange = (Math.random() - 0.5) * 30;

        const nextMazne = Math.round(prevPrices.current.mazne + mazneChange);
        const nextSpot = Math.round((prevPrices.current.goldSpot + spotChange) * 100) / 100;
        const nextUsd = Math.round(prevPrices.current.usd + usdChange);

        handlePriceUpdate('mazne', nextMazne);
        handlePriceUpdate('goldSpot', nextSpot);
        handlePriceUpdate('usd', nextUsd);
      }, 1000); // 1-second update intervals
    };

    const connect = () => {
      if (ws) {
        try {
          ws.close();
        } catch (e) {}
      }

      // داینامیک کردن آدرس برای اتصال به سرور Railway یا Localhost
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      console.log(`useLivePrices: Attempting WebSocket connection to ${wsUrl}`);
      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          if (!isMounted) return;
          setIsConnected(true);
          reconnectAttempts.current = 0; // 🚀 اتصال موفق بود، ریست کردن شمارنده ریکانکت
          console.log(`useLivePrices: Connected to ${wsUrl}`);
          if (simulationInterval) {
            clearInterval(simulationInterval);
            simulationInterval = null;
          }
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const message = JSON.parse(event.data);
            
            const data = message.data || message;
            // پشتیبانی از ساختار دیتای سرور شما (tick)
            const tickData = data.tick ? data.tick : data;
            const { maznePrice, globalGoldSpot: spot, usdIrtPrice: usd } = tickData;

            if (maznePrice !== undefined) handlePriceUpdate('mazne', Number(maznePrice));
            if (spot !== undefined) handlePriceUpdate('goldSpot', Number(spot));
            if (usd !== undefined) handlePriceUpdate('usd', Number(usd));
          } catch (err) {
            console.log('useLivePrices: Ignored non-JSON or external WS message:', err);
          }
        };

        ws.onerror = (err) => {
          console.log(`useLivePrices: WebSocket connection closed/unreachable on ${wsUrl}`);
        };

        ws.onclose = () => {
          if (!isMounted) return;
          setIsConnected(false);
          
          startSimulation();

          // 🚀 حل مشکل ۲ Railway: الگوریتم Exponential Backoff (تاخیر از ۵ تا ۶۰ ثانیه)
          const backoffTime = Math.min(5000 * Math.pow(2, reconnectAttempts.current), 60000);
          console.log(`useLivePrices: Connection closed. Reconnecting in ${backoffTime / 1000}s...`);
          
          reconnectAttempts.current += 1;

          reconnectTimeout = setTimeout(() => {
            if (isMounted) connect();
          }, backoffTime);
        };
      } catch (e) {
        console.log(`useLivePrices: WebSocket initialization failed, falling back to local simulation`);
        setIsConnected(false);
        startSimulation();
        
        // 🚀 اعمال بک‌آف در صورت خطای اولیه
        const backoffTime = Math.min(5000 * Math.pow(2, reconnectAttempts.current), 60000);
        reconnectAttempts.current += 1;
        
        reconnectTimeout = setTimeout(() => {
          if (isMounted) connect();
        }, backoffTime);
      }
    };

    connect();

    return () => {
      isMounted = false;
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (simulationInterval) clearInterval(simulationInterval);
      
      Object.values(timeouts.current).forEach(t => {
        if (t) clearTimeout(t as any);
      });
    };
  }, []);

  return {
    liveMaznePrice,
    globalGoldSpot,
    usdIrtPrice,
    colors,
    isConnected,
  };
}