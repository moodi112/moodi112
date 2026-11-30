import { EventEmitter } from "events";

export type SaleEvent = {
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

export type StatsUpdateEvent = {
  type: "stats_update";
  totalRevenue: number;
  totalTicketsSold: number;
  totalOrders: number;
  activeEvents: number;
  timestamp: number;
};

export type RealtimeEvent = SaleEvent | StatsUpdateEvent;

class SalesEventEmitter extends EventEmitter {
  private static instance: SalesEventEmitter;

  private constructor() {
    super();
    this.setMaxListeners(200); // allow many SSE clients
  }

  static getInstance(): SalesEventEmitter {
    if (!SalesEventEmitter.instance) {
      SalesEventEmitter.instance = new SalesEventEmitter();
    }
    return SalesEventEmitter.instance;
  }

  broadcastSale(event: SaleEvent) {
    this.emit("sale", event);
    this.emit("any", event);
  }

  broadcastStatsUpdate(event: StatsUpdateEvent) {
    this.emit("stats", event);
    this.emit("any", event);
  }
}

export const salesEmitter = SalesEventEmitter.getInstance();
