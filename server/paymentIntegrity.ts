import { TRPCError } from "@trpc/server";
import type { Event, Order, TicketTier, PaypalOrder } from "../drizzle/schema";
import type { ThawaniSessionData } from "./thawaniService";
import type { CaptureResult } from "./paypalService";

// Fail closed: this patch does not authorise commercial activation.
export function assertCheckoutEnabled() {
  if (process.env.CHECKOUT_ENABLED !== "true") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Checkout is on hold" });
  }
}

export function assertEventOnSale(event: Event | undefined) {
  const approvedIds = (process.env.CHECKOUT_EVENT_IDS ?? "").split(",").map(id => id.trim());
  const salesEnd = event?.endDate ?? (event && new Date(event.date.getTime() + 4 * 60 * 60 * 1000));
  if (!event || !approvedIds.includes(String(event.id)) || !["upcoming", "live"].includes(event.status ?? "") ||
      event.currency !== "OMR" || !salesEnd || salesEnd.getTime() <= Date.now()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Event is not available for public sales" });
  }
}

export function assertTierOnSale(tier: TicketTier | undefined, eventId: number, quantity: number) {
  const now = Date.now();
  if (!tier || tier.eventId !== eventId || tier.isActive !== true || tier.currency !== "OMR" ||
      !Number.isInteger(quantity) || quantity <= 0 || quantity > 20 || quantity < (tier.minPerOrder ?? 1) || quantity > (tier.maxPerOrder ?? 20) ||
      (tier.saleStartsAt && tier.saleStartsAt.getTime() > now) ||
      (tier.saleEndsAt && tier.saleEndsAt.getTime() <= now) ||
      !Number.isFinite(Number(tier.price)) || Number(tier.price) < 0 ||
      tier.totalInventory - (tier.soldCount ?? 0) < quantity) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Ticket tier is not available for this event and quantity" });
  }
}

export type PaymentEvidence = {
  provider: "thawani" | "paypal";
  sessionId: string;
  orderReference: string;
  amount: number; // baisas for Thawani, cents for PayPal
  currency: string;
  paymentReference: string;
};

export function assertThawaniAssociation(order: Order, sessionId: string) {
  if (!sessionId || sessionId.startsWith("sim_") || order.thawaniSessionId !== sessionId ||
      (order.paymentMethod !== null && order.paymentMethod !== "thawani")) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Payment session does not belong to this order" });
  }
}

export function thawaniEvidence(order: Order, sessionId: string, session: ThawaniSessionData): PaymentEvidence {
  assertThawaniAssociation(order, sessionId);
  const expected = Math.round(Number(order.total) * 1000);
  if (session.session_id !== sessionId || session.client_reference_id !== order.reference ||
      session.currency !== "OMR" || order.currency !== "OMR" || session.mode !== "payment" ||
      !Number.isSafeInteger(session.total_amount) || session.total_amount !== expected || expected <= 0 ||
      session.payment_status !== "paid") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Provider payment evidence does not match the order" });
  }
  return { provider: "thawani", sessionId, orderReference: order.reference, amount: expected,
    currency: "OMR", paymentReference: sessionId };
}

export function assertPaypalAssociation(order: Order, payment: PaypalOrder | undefined, sessionId: string) {
  if (!payment || payment.orderId !== order.id || payment.paypalOrderId !== sessionId ||
      order.thawaniSessionId || (order.paymentMethod !== null && order.paymentMethod !== "paypal")) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "PayPal session does not belong to this order" });
  }
}

export function paypalEvidence(order: Order, payment: PaypalOrder, capture: CaptureResult): PaymentEvidence {
  assertPaypalAssociation(order, payment, capture.paypalOrderId);
  const expected = Math.round(Number(payment.amount) * 100);
  if (capture.status !== "COMPLETED" || capture.orderStatus !== "COMPLETED" || !capture.captureId ||
      capture.orderReference !== order.reference || capture.currency !== "USD" || payment.currency !== "USD" ||
      !Number.isSafeInteger(expected) || expected <= 0 || !Number.isFinite(capture.amountUsd) ||
      Math.round(capture.amountUsd * 100) !== expected) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "PayPal payment evidence does not match the order" });
  }
  return { provider: "paypal", sessionId: payment.paypalOrderId, orderReference: order.reference,
    amount: expected, currency: "USD", paymentReference: `paypal:${capture.captureId}` };
}
