/**
 * walletPassRoute.ts
 * Express route handler for Apple Wallet .pkpass binary download.
 * Registered at GET /api/wallet/apple/:orderReference
 *
 * Cannot be a tRPC procedure because it must return binary (application/vnd.apple.pkpass)
 * with the correct Content-Disposition header, not JSON.
 */

import type { Request, Response } from "express";
import * as db from "./db";
import { generateAppleWalletPass, buildWalletPassData } from "./walletService";

export async function appleWalletPassHandler(req: Request, res: Response): Promise<void> {
  const { orderReference } = req.params;

  if (!orderReference) {
    res.status(400).json({ error: "Order reference required" });
    return;
  }

  try {
    const order = await db.getOrderByReference(orderReference);
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    // Only allow pass download for paid orders
    if (order.status !== "paid") {
      res.status(403).json({ error: "Pass only available for confirmed orders" });
      return;
    }

    const event = await db.getEventById(order.eventId);
    const venue = event?.venueId ? await db.getVenueById(event.venueId) : null;
    const items = await db.getOrderItems(order.id);

    const passData = buildWalletPassData({
      orderReference: order.reference,
      eventTitle: event?.title ?? "Event",
      eventDate: event?.date ? new Date(event.date) : new Date(),
      venueName: venue?.name ?? event?.venueName ?? "Venue TBC",
      venueCity: venue?.city ?? "Muscat",
      venueAddress: venue?.address ?? event?.venueAddress ?? undefined,
      tierName: items[0]?.tierName ?? "General Admission",
      attendeeName: order.guestName ?? "Guest",
      qrCodeData: `${order.reference}-1`,
      heroImageUrl: event?.imageUrl ?? undefined,
    });

    const passBuffer = await generateAppleWalletPass(passData);

    const filename = `oman-events-${order.reference}.pkpass`;

    res.set({
      "Content-Type": "application/vnd.apple.pkpass",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": passBuffer.length,
      "Cache-Control": "no-cache, no-store, must-revalidate",
    });

    res.send(passBuffer);
  } catch (err) {
    console.error("[walletPassRoute] Error generating Apple Wallet pass:", err);
    res.status(500).json({ error: "Failed to generate pass" });
  }
}
