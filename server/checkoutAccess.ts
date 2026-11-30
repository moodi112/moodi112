import { createHmac, timingSafeEqual } from "node:crypto";
import { parse } from "cookie";
import { TRPCError } from "@trpc/server";
import type { Order } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

const lifetime = 2 * 60 * 60 * 1000;
function secret() {
  const key = process.env.JWT_SECRET ?? "";
  if (Buffer.byteLength(key) < 32) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Secure guest checkout is not configured" });
  return key;
}
export function assertGuestCheckoutConfigured(ctx: TrpcContext) {
  if (!ctx.user) secret();
}
function sign(id: number, reference: string, expiry: string) {
  return createHmac("sha256", secret()).update(`checkout:${id}:${reference}:${expiry}`).digest("hex");
}
export function grantCheckoutAccess(ctx: TrpcContext, orderId: number, reference: string) {
  if (ctx.user) return;
  const expiry = String(Date.now() + lifetime);
  ctx.res.cookie(`oe_checkout_${orderId}`, `${expiry}.${sign(orderId, reference, expiry)}`, {
    httpOnly: true, secure: ctx.req.protocol === "https" || process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/api/trpc", maxAge: lifetime,
  });
}
export function assertCheckoutOwner(ctx: TrpcContext, order: Order) {
  if (order.userId !== null && ctx.user?.id === order.userId) return;
  // Logged-in orders cannot be claimed with a guest capability.
  if (order.userId === null) {
    const token = parse(ctx.req.headers.cookie ?? "")[`oe_checkout_${order.id}`] ?? "";
    const [expiry, signature, extra] = token.split(".");
    if (!extra && /^\d+$/.test(expiry ?? "") && /^[a-f0-9]{64}$/.test(signature ?? "") && Number(expiry) > Date.now()) {
      const expected = sign(order.id, order.reference, expiry);
      if (timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return;
    }
  }
  throw new TRPCError({ code: "FORBIDDEN", message: "Checkout ownership required" });
}

export function checkoutOrigin(input: string) {
  const configured = process.env.CHECKOUT_ORIGIN ?? "https://omanevents.live";
  const allowed = new URL(configured);
  if (allowed.protocol !== "https:" && !(process.env.NODE_ENV === "test" && allowed.hostname === "localhost")) {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Invalid checkout origin configuration" });
  }
  if (input !== allowed.origin) throw new TRPCError({ code: "BAD_REQUEST", message: "Unapproved checkout origin" });
  return allowed.origin;
}
