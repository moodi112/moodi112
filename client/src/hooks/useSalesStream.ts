import { useCallback, useEffect, useRef, useState } from "react";

export type LiveSaleEvent = {
  type: "new_order";
  orderId: number;
  reference: string;
  eventTitle: string;
  eventId: number;
  customerName: string;
  totalAmount: number;
  ticketCount: number;
  tierName: string;
  timestamp: number;
};

export type LiveStatsEvent = {
  type: "stats_update";
  totalRevenue: number;
  totalTicketsSold: number;
  totalOrders: number;
  activeEvents: number;
  timestamp: number;
};

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

export type UseSalesStreamReturn = {
  status: ConnectionStatus;
  latestSale: LiveSaleEvent | null;
  liveStats: LiveStatsEvent | null;
  activityFeed: LiveSaleEvent[];
  reconnect: () => void;
};

const MAX_FEED_ITEMS = 50;
const RECONNECT_DELAY_MS = 5000;

export function useSalesStream(): UseSalesStreamReturn {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [latestSale, setLatestSale] = useState<LiveSaleEvent | null>(null);
  const [liveStats, setLiveStats] = useState<LiveStatsEvent | null>(null);
  const [activityFeed, setActivityFeed] = useState<LiveSaleEvent[]>([]);
  const esRef = useRef<EventSource | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const connect = useCallback(() => {
    if (!mountedRef.current) return;

    // Close any existing connection
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    setStatus("connecting");

    const es = new EventSource("/api/sales-stream", { withCredentials: true });
    esRef.current = es;

    es.addEventListener("connected", () => {
      if (mountedRef.current) setStatus("connected");
    });

    es.addEventListener("new_order", (e: MessageEvent) => {
      if (!mountedRef.current) return;
      try {
        const data: LiveSaleEvent = JSON.parse(e.data);
        setLatestSale(data);
        setActivityFeed(prev => [data, ...prev].slice(0, MAX_FEED_ITEMS));
      } catch {
        // ignore parse errors
      }
    });

    es.addEventListener("stats_update", (e: MessageEvent) => {
      if (!mountedRef.current) return;
      try {
        const data: LiveStatsEvent = JSON.parse(e.data);
        setLiveStats(data);
      } catch {
        // ignore parse errors
      }
    });

    es.onerror = () => {
      if (!mountedRef.current) return;
      setStatus("disconnected");
      es.close();
      esRef.current = null;
      // Auto-reconnect after delay
      reconnectTimer.current = setTimeout(() => {
        if (mountedRef.current) connect();
      }, RECONNECT_DELAY_MS);
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    connect();
    return () => {
      mountedRef.current = false;
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
      }
    };
  }, [connect]);

  return {
    status,
    latestSale,
    liveStats,
    activityFeed,
    reconnect: connect,
  };
}
