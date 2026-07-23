import { useEffect } from 'react';
import { useLodestarStore } from '../store/useLodestarStore';

export const useShips = () => {
  const updateVessel = useLodestarStore((state) => state.updateVessel);
  const activeLayers = useLodestarStore((state) => state.activeLayers);
  const setWebSocketConnected = useLodestarStore((state) => state.setWebSocketConnected);

  useEffect(() => {
    if (!activeLayers.ais) return;

    console.log('[useShips] Connecting to /api/vessels SSE stream...');
    let eventSource: EventSource;

    try {
      eventSource = new EventSource('/api/vessels');

      eventSource.onopen = () => {
        console.log('[useShips] SSE connection to /api/vessels opened successfully');
        setWebSocketConnected(true);
      };

      eventSource.addEventListener('vessel', (event: MessageEvent) => {
        try {
          const vessel = JSON.parse(event.data);
          updateVessel(vessel);
        } catch (error) {
          console.error('[useShips] Error parsing vessel SSE payload:', error);
        }
      });

      eventSource.onerror = (error) => {
        console.error('[useShips] SSE connection error:', error);
        setWebSocketConnected(false);
      };
    } catch (err) {
      console.error('[useShips] Failed to establish EventSource connection:', err);
      setWebSocketConnected(false);
    }

    return () => {
      if (eventSource) {
        console.log('[useShips] Closing SSE connection to /api/vessels');
        eventSource.close();
      }
      setWebSocketConnected(false);
    };
  }, [activeLayers.ais, updateVessel, setWebSocketConnected]);
};
