import { TRPCError } from "@trpc/server";
import type { Order } from "../drizzle/schema";
import * as db from "./db";
import { isThawaniConfigured, retrieveThawaniSession } from "./thawaniService";
import { assertCheckoutEnabled, assertThawaniAssociation, thawaniEvidence } from "./paymentIntegrity";

export async function confirmThawaniPayment(order: Order, sessionId: string) {
  assertCheckoutEnabled();
  assertThawaniAssociation(order, sessionId);
  if (order.status === "paid" && order.paymentReference === sessionId) {
    return { success: true, alreadyPaid: true, reference: order.reference };
  }
  if (order.status !== "pending") throw new TRPCError({ code: "BAD_REQUEST", message: "Order cannot be confirmed" });
  if (!isThawaniConfigured()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Payment provider is not configured" });
  // No reference fallback: an unrelated session or failed provider request must fail closed.
  const session = await retrieveThawaniSession(sessionId);
  if (session.session_id !== sessionId || session.client_reference_id !== order.reference) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Provider session does not match the order" });
  }
  if (session.payment_status !== "paid") {
    // Do not mutate order state on cancellation: a stale callback must not overwrite payment.
    return { success: false, pending: session.payment_status !== "cancelled", cancelled: session.payment_status === "cancelled", reference: order.reference, alreadyPaid: false };
  }
  const result = await db.confirmVerifiedPayment(order.id, thawaniEvidence(order, sessionId, session));
  return { success: true, alreadyPaid: result.alreadyPaid, reference: order.reference };
}
