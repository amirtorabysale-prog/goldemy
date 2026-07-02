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

export function useLivePrices(url: string = 'wss://api.goldemy.ir/live-prices'): LivePrices {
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

      console.log(`useLivePrices: Attempting WebSocket connection to ${url}`);
      try {
        ws = new WebSocket(url);

        ws.onopen = () => {
          if (!isMounted) return;
          setIsConnected(true);
          console.log(`useLivePrices: Connected to ${url}`);
          if (simulationInterval) {
            clearInterval(simulationInterval);
            simulationInterval = null;
          }
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const message = JSON.parse(event.data);
            
            // Accept messages of format { type: 'TICK', data: { maznePrice: X, globalGoldSpot: Y, usdIrtPrice: Z } }
            // or direct fields { maznePrice: X, globalGoldSpot: Y, usdIrtPrice: Z }
            const data = message.data || message;
            const { maznePrice, globalGoldSpot: spot, usdIrtPrice: usd } = data;

            if (maznePrice !== undefined) handlePriceUpdate('mazne', Number(maznePrice));
            if (spot !== undefined) handlePriceUpdate('goldSpot', Number(spot));
            if (usd !== undefined) handlePriceUpdate('usd', Number(usd));
          } catch (err) {
            console.log('useLivePrices: Ignored non-JSON or external WS message:', err);
          }
        };

        ws.onerror = (err) => {
          console.log(`useLivePrices: WebSocket connection closed/unreachable on ${url}`);
        };

        ws.onclose = () => {
          if (!isMounted) return;
          setIsConnected(false);
          console.log(`useLivePrices: Connection closed on ${url}. Reconnecting in 5s...`);
          
          // Start simulation immediately so UI remains dynamic during disconnects
          startSimulation();

          reconnectTimeout = setTimeout(() => {
            if (isMounted) connect();
          }, 5000);
        };
      } catch (e) {
        console.log(`useLivePrices: WebSocket initialization failed on ${url}, falling back to local simulation`);
        setIsConnected(false);
        startSimulation();
        reconnectTimeout = setTimeout(() => {
          if (isMounted) connect();
        }, 5000);
      }
    };

    // Establish WebSocket connection
    connect();

    return () => {
      isMounted = false;
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (simulationInterval) clearInterval(simulationInterval);
      
      // Clear any pending timeouts to avoid memory leaks
      Object.values(timeouts.current).forEach(t => {
        if (t) clearTimeout(t as any);
      });
    };
  }, [url]);

  return {
    liveMaznePrice,
    globalGoldSpot,
    usdIrtPrice,
    colors,
    isConnected,
  };
}
