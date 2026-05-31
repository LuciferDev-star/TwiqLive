import { useCallback, useEffect, useRef, useState } from "react";
import { getLiveOiWsBase } from "../services/liveOi/config";
import { toChartTimeUtc } from "../utils/chartTime";

export function useLiveOiWebSocket({ apiInterval, enabled, onMessage }) {
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    if (!enabled) return;

    const url = `${getLiveOiWsBase()}/ws/nifty?interval=${encodeURIComponent(apiInterval)}`;
    const ws = new WebSocket(url);

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.candle) {
          data.candle = {
            ...data.candle,
            time: toChartTimeUtc(data.candle.time, apiInterval),
          };
        }
        onMessageRef.current(data);
      } catch {
        /* ignore */
      }
    };

    wsRef.current = ws;
  }, [apiInterval, enabled]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [connect]);

  return { connected, reconnect: connect };
}
