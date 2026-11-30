import type { Request, Response } from "express";
import { authenticateRequest } from "./_core/session";
import { salesEmitter, type RealtimeEvent } from "./salesEmitter";

/**
 * Server-Sent Events endpoint for real-time sales dashboard.
 * Route: GET /api/sales-stream
 * Requires admin authentication via session cookie.
 */
export async function salesStreamHandler(req: Request, res: Response) {
  // Authenticate the request
  let user: { role: string } | null = null;
  try {
    user = await authenticateRequest(req);
  } catch {
    user = null;
  }

  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // disable nginx buffering
  res.flushHeaders();

  // Send initial heartbeat
  const sendEvent = (eventType: string, data: unknown) => {
    res.write(`event: ${eventType}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    // flush if available (compression middleware)
    if (typeof (res as any).flush === "function") {
      (res as any).flush();
    }
  };

  sendEvent("connected", { message: "Real-time sales stream connected", timestamp: Date.now() });

  // Listen to all sales events
  const onAny = (event: RealtimeEvent) => {
    if (event.type === "new_order") {
      sendEvent("new_order", event);
    } else if (event.type === "stats_update") {
      sendEvent("stats_update", event);
    }
  };

  salesEmitter.on("any", onAny);

  // Heartbeat every 25 seconds to keep connection alive
  const heartbeat = setInterval(() => {
    res.write(`: heartbeat\n\n`);
    if (typeof (res as any).flush === "function") {
      (res as any).flush();
    }
  }, 25000);

  // Cleanup on disconnect
  req.on("close", () => {
    clearInterval(heartbeat);
    salesEmitter.off("any", onAny);
  });
}
