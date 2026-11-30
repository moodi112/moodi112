import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Event, Order, PaypalOrder, TicketTier } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import type { ThawaniSessionData } from "./thawaniService";
import { appRouter } from "./routers";
import * as db from "./db";
import * as thawani from "./thawaniService";
import * as paypal from "./paypalService";
import { assertCheckoutEnabled, assertEventOnSale, assertTierOnSale } from "./paymentIntegrity";
import { assertCheckoutOwner, grantCheckoutAccess, checkoutOrigin } from "./checkoutAccess";

vi.mock("./db", async original => ({
  ...await original<typeof import("./db")>(),
  getOrderById: vi.fn(), getOrderByReference: vi.fn(), getPaypalOrderByPaypalId: vi.fn(),
  confirmVerifiedPayment: vi.fn(), bindPaymentSession: vi.fn(), createCheckoutOrder: vi.fn(),
  getOrderItems: vi.fn(async () => []), getEventById: vi.fn(), setCmsSetting: vi.fn(),
  updateOrderStatus: vi.fn(), incrementTierSoldCount: vi.fn(), incrementEventTicketsSold: vi.fn(),
}));
vi.mock("./thawaniService", async original => ({
  ...await original<typeof import("./thawaniService")>(),
  isThawaniConfigured: vi.fn(() => true), retrieveThawaniSession: vi.fn(), createThawaniSession: vi.fn(),
}));
vi.mock("./paypalService", async original => ({
  ...await original<typeof import("./paypalService")>(),
  isPayPalConfigured: vi.fn(() => true), capturePayPalOrder: vi.fn(), createPayPalOrder: vi.fn(),
}));
vi.mock("./emailService", () => ({ sendTicketEmail: vi.fn(), buildConfirmationUrl: vi.fn(), buildGoogleCalendarUrl: vi.fn() }));
vi.mock("./salesEmitter", () => ({ salesEmitter: { broadcastSale: vi.fn() } }));

let order: Order;
function ctx(userId: number | null = 42, role = "user"): TrpcContext {
  return { user: userId === null ? null : { id: userId, role }, req: { protocol: "https", headers: {} }, res: { cookie: vi.fn() } } as unknown as TrpcContext;
}
const caller = () => appRouter.createCaller(ctx());
const session = (overrides: Partial<ThawaniSessionData> = {}) => ({
  session_id: "session-1", client_reference_id: "OE-TEST", total_amount: 10000,
  currency: "OMR", mode: "payment", payment_status: "paid", ...overrides,
} as ThawaniSessionData);
const verify = (overrides = {}) => caller().checkout.verifyThawaniPayment({ sessionId: "session-1", orderReference: "OE-TEST", ...overrides });
const payment = () => ({ orderId: 1, paypalOrderId: "PP-1", currency: "USD", amount: "26.000", captureId: null } as PaypalOrder);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CHECKOUT_ENABLED", "true");
  vi.stubEnv("CHECKOUT_EVENT_IDS", "9");
  vi.stubEnv("JWT_SECRET", "isolated-test-secret-that-is-over-32-bytes");
  order = { id: 1, reference: "OE-TEST", userId: 42, eventId: 9, status: "pending", total: "10.000", currency: "OMR",
    paymentMethod: "thawani", thawaniSessionId: "session-1", paymentReference: null, guestEmail: null } as Order;
  vi.mocked(db.getOrderByReference).mockImplementation(async () => order);
  vi.mocked(db.getOrderById).mockImplementation(async () => order);
  vi.mocked(thawani.isThawaniConfigured).mockReturnValue(true);
  vi.mocked(thawani.retrieveThawaniSession).mockResolvedValue(session());
  vi.mocked(paypal.isPayPalConfigured).mockReturnValue(true);
  vi.mocked(db.confirmVerifiedPayment).mockImplementation(async (_id, evidence) => {
    order = { ...order, status: "paid", paymentReference: evidence.paymentReference };
    return { alreadyPaid: false };
  });
});
afterEach(() => vi.unstubAllEnvs());

describe("payment confirmation boundary", () => {
  it("rejects forged direct confirmations without touching payment or inventory", async () => {
    await expect(caller().checkout.confirmPayment({ orderId: 1, paymentMethod: "card", paymentReference: "forged" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
    expect(db.updateOrderStatus).not.toHaveBeenCalled();
    expect(db.incrementTierSoldCount).not.toHaveBeenCalled();
  });
  it("rejects client simulation flags", async () => {
    await expect(verify({ simulated: true })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(thawani.retrieveThawaniSession).not.toHaveBeenCalled();
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("rejects persisted simulated sessions even without the flag", async () => {
    order.thawaniSessionId = "sim_123";
    await expect(verify({ sessionId: "sim_123" })).rejects.toThrow();
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("fails closed when the provider is unconfigured", async () => {
    vi.mocked(thawani.isThawaniConfigured).mockReturnValue(false);
    await expect(verify()).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("does not fall back to a different session after a provider failure", async () => {
    vi.mocked(thawani.retrieveThawaniSession).mockRejectedValue(new Error("provider unavailable"));
    await expect(verify()).rejects.toThrow("provider unavailable");
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("rejects another order's supplied session before fetching it", async () => {
    await expect(verify({ sessionId: "session-other" })).rejects.toThrow();
    expect(thawani.retrieveThawaniSession).not.toHaveBeenCalled();
  });
  it.each([
    { session_id: "other-session" }, { client_reference_id: "OE-OTHER" },
    { total_amount: 1 }, { total_amount: NaN }, { currency: "USD" }, { mode: "subscription" },
  ])("rejects mismatched provider evidence %j", async mismatch => {
    vi.mocked(thawani.retrieveThawaniSession).mockResolvedValue(session(mismatch));
    await expect(verify()).rejects.toThrow();
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it.each(["unpaid", "cancelled"] as const)("does not mutate status or inventory for %s evidence", async status => {
    vi.mocked(thawani.retrieveThawaniSession).mockResolvedValue(session({ payment_status: status }));
    expect((await verify()).success).toBe(false);
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
    expect(db.updateOrderStatus).not.toHaveBeenCalled();
  });
  it.each(["cancelled", "refunded"] as const)("does not resurrect a %s order", async status => {
    order.status = status;
    await expect(verify()).rejects.toThrow();
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("confirms a legitimate provider payment once across callback retries", async () => {
    expect(await verify()).toMatchObject({ success: true, alreadyPaid: false });
    expect(await verify()).toMatchObject({ success: true, alreadyPaid: true });
    expect(db.confirmVerifiedPayment).toHaveBeenCalledTimes(1);
    expect(db.confirmVerifiedPayment).toHaveBeenCalledWith(1, {
      provider: "thawani", sessionId: "session-1", orderReference: "OE-TEST", amount: 10000, currency: "OMR", paymentReference: "session-1",
    });
    expect(thawani.retrieveThawaniSession).toHaveBeenCalledTimes(1);
  });
  it("applies the same provider checks to admin reconciliation", async () => {
    vi.mocked(thawani.retrieveThawaniSession).mockResolvedValue(session({ total_amount: 5 }));
    await expect(appRouter.createCaller(ctx(1, "admin")).admin.recheckThawaniOrder({ orderId: 1 })).rejects.toThrow();
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("does not allow an unrelated signed-in user or anonymous caller to pay an order", async () => {
    for (const userId of [99, null]) {
      await expect(appRouter.createCaller(ctx(userId)).checkout.createThawaniSession({ orderId: 1, origin: "https://omanevents.live" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    expect(db.bindPaymentSession).not.toHaveBeenCalled();
  });
  it("charges the discounted order total rather than item subtotals", async () => {
    order.total = "8.000";
    vi.mocked(db.bindPaymentSession).mockImplementation(async (_id, _provider, create) => create(order, new AbortController().signal));
    vi.mocked(thawani.createThawaniSession).mockResolvedValue({ sessionId: "new-session", redirectUrl: "https://uatcheckout.thawani.om/pay/new-session", totalBaisas: 8000 });
    await caller().checkout.createThawaniSession({ orderId: 1, origin: "https://omanevents.live" });
    expect(thawani.createThawaniSession).toHaveBeenCalledWith(expect.objectContaining({ products: [{ name: "OmanEvents tickets", quantity: 1, unit_amount: 8000 }] }), expect.any(AbortSignal));
  });
  it("does not issue a Google Wallet ticket for a pending order", async () => {
    await expect(caller().checkout.getGoogleWalletUrl({ orderReference: order.reference })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("blocks checkout while HOLD is in effect", async () => {
    vi.stubEnv("CHECKOUT_ENABLED", "");
    expect(() => assertCheckoutEnabled()).toThrow("Checkout is on hold");
    await expect(verify()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
});

describe("PayPal association and evidence", () => {
  beforeEach(() => {
    order.paymentMethod = "paypal"; order.thawaniSessionId = null;
    vi.mocked(db.getPaypalOrderByPaypalId).mockResolvedValue(payment());
    vi.mocked(paypal.capturePayPalOrder).mockResolvedValue({ captureId: "CAP-1", status: "COMPLETED", amountUsd: 26,
      currency: "USD", paypalOrderId: "PP-1", orderReference: "OE-TEST", orderStatus: "COMPLETED" });
  });
  const capture = () => caller().checkout.capturePayPalOrder({ paypalOrderId: "PP-1", orderReference: "OE-TEST" });
  it("rejects another order's PayPal session before capturing", async () => {
    vi.mocked(db.getPaypalOrderByPaypalId).mockResolvedValue({ ...payment(), orderId: 99 });
    await expect(capture()).rejects.toThrow();
    expect(paypal.capturePayPalOrder).not.toHaveBeenCalled();
  });
  it.each([{ amountUsd: 0.01 }, { currency: "EUR" }, { orderReference: "OE-OTHER" }, { status: "PENDING" }, { orderStatus: "APPROVED" }, { paypalOrderId: "PP-OTHER" }])("rejects mismatched captures %j", async mismatch => {
    const valid = await paypal.capturePayPalOrder("PP-1");
    vi.mocked(paypal.capturePayPalOrder).mockResolvedValue({ ...valid, ...mismatch });
    await expect(capture()).rejects.toThrow();
    expect(db.confirmVerifiedPayment).not.toHaveBeenCalled();
  });
  it("accepts a legitimate completed capture", async () => {
    expect((await capture()).success).toBe(true);
    expect(db.confirmVerifiedPayment).toHaveBeenCalledWith(1, expect.objectContaining({ paymentReference: "paypal:CAP-1", amount: 2600 }));
  });
});

describe("publication, tier and guest ownership guards", () => {
  const event = (status: Event["status"]) => ({ id: 9, status, currency: "OMR", date: new Date(Date.now() + 86400000), endDate: null } as Event);
  const tier = (overrides: Partial<TicketTier> = {}) => ({ eventId: 9, isActive: true, price: "10.000", currency: "OMR", totalInventory: 10, soldCount: 0, ...overrides } as TicketTier);
  it.each(["draft", "cancelled", "past", "sold_out", null] as const)("rejects event status %s", status => {
    expect(() => assertEventOnSale(event(status))).toThrow();
  });
  it.each([{ isActive: false }, { eventId: 100 }, { saleStartsAt: new Date(Date.now() + 86400000) }, { saleEndsAt: new Date(0) }, { soldCount: 10 }])("rejects unavailable tiers %j", overrides => {
    expect(() => assertTierOnSale(tier(overrides), 9, 1)).toThrow();
  });
  it("rejects a published event without separate sales approval", () => {
    expect(() => assertEventOnSale({ ...event("upcoming"), id: 100 })).toThrow();
  });
  it("accepts a published event and its available active tier", () => {
    expect(() => assertEventOnSale(event("upcoming"))).not.toThrow();
    expect(() => assertTierOnSale(tier(), 9, 2)).not.toThrow();
  });
  it("uses a four-hour sales window when an event has no end date", () => {
    const withoutEnd = (date: Date) => ({ ...event("live"), date, endDate: null } as Event);
    expect(() => assertEventOnSale(withoutEnd(new Date(Date.now() - 3 * 60 * 60 * 1000)))).not.toThrow();
    expect(() => assertEventOnSale(withoutEnd(new Date(Date.now() - 5 * 60 * 60 * 1000)))).toThrow();
  });
  it("requires a signed, order-specific guest cookie", () => {
    order.userId = null;
    const guest = ctx(null);
    expect(() => assertCheckoutOwner(guest, order)).toThrow();
    grantCheckoutAccess(guest, order.id, order.reference);
    const [name, value, options] = vi.mocked(guest.res.cookie).mock.calls[0] as unknown as [string, string, import("express").CookieOptions];
    expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/api/trpc" });
    guest.req.headers.cookie = `${name}=${value}`;
    expect(() => assertCheckoutOwner(guest, order)).not.toThrow();
    expect(() => assertCheckoutOwner(guest, { ...order, reference: "OE-OTHER" })).toThrow();
    guest.req.headers.cookie = `${name}=${value}bad`;
    expect(() => assertCheckoutOwner(guest, order)).toThrow();
  });
  it("refuses attacker-controlled redirect origins", () => {
    expect(() => checkoutOrigin("https://attacker.example")).toThrow();
    expect(checkoutOrigin("https://omanevents.live")).toBe("https://omanevents.live");
  });
  it("rejects fractional and empty ticket selections at the API boundary", async () => {
    for (const items of [[], [{ tierId: 1, quantity: 1.5 }]]) {
      await expect(caller().checkout.createOrder({ eventId: 9, guestName: "Test Guest", guestEmail: "test@example.com", guestPhone: "90000000", items })).rejects.toThrow();
    }
    expect(db.createCheckoutOrder).not.toHaveBeenCalled();
  });
});
