import { afterEach, describe, expect, it, vi } from "vitest";
import { capturePayPalOrder, createPayPalOrder } from "./paypalService";
import { createSimulatedSession, createThawaniSession } from "./thawaniService";

const response = (data: unknown) => ({ ok: true, json: async () => data } as Response);
const completed = { id: "PP-1", status: "COMPLETED", purchase_units: [{ reference_id: "OE-TEST", payments: { captures: [
  { id: "CAP-1", status: "COMPLETED", amount: { value: "26.00", currency_code: "USD" } },
] } }] };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("provider transport and isolated simulation", () => {
  it("retrieves an existing completed PayPal capture without capturing again", async () => {
    vi.stubEnv("PAYPAL_CLIENT_ID", "test-client"); vi.stubEnv("PAYPAL_CLIENT_SECRET", "test-secret");
    const fetch = vi.fn().mockResolvedValueOnce(response({ access_token: "test-token" })).mockResolvedValueOnce(response(completed));
    vi.stubGlobal("fetch", fetch);
    expect(await capturePayPalOrder("PP-1")).toMatchObject({ captureId: "CAP-1", paypalOrderId: "PP-1", orderReference: "OE-TEST", amountUsd: 26, currency: "USD", orderStatus: "COMPLETED" });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][1].method).toBeUndefined();
  });
  it("uses a stable idempotency key when a capture is required", async () => {
    vi.stubEnv("PAYPAL_CLIENT_ID", "test-client"); vi.stubEnv("PAYPAL_CLIENT_SECRET", "test-secret");
    const fetch = vi.fn().mockResolvedValueOnce(response({ access_token: "test-token" })).mockResolvedValueOnce(response({ ...completed, status: "APPROVED" })).mockResolvedValueOnce(response(completed));
    vi.stubGlobal("fetch", fetch);
    await capturePayPalOrder("PP-1");
    expect(fetch.mock.calls[2][1]).toMatchObject({ method: "POST" });
    expect((fetch.mock.calls[2][1].headers as Headers).get("PayPal-Request-Id")).toBe("oe-capture-PP-1");
    expect((fetch.mock.calls[2][1].headers as Headers).get("Prefer")).toBe("return=representation");
  });
  it("passes the bounded request signal to PayPal creation requests", async () => {
    vi.stubEnv("PAYPAL_CLIENT_ID", "test-client"); vi.stubEnv("PAYPAL_CLIENT_SECRET", "test-secret");
    const fetch = vi.fn().mockResolvedValueOnce(response({ access_token: "test-token" })).mockResolvedValueOnce(response({
      id: "PP-1", links: [{ rel: "payer-action", href: "https://paypal.example/approve" }],
    }));
    vi.stubGlobal("fetch", fetch);
    const signal = AbortSignal.timeout(10_000);
    await createPayPalOrder({ reference: "OE-TEST", totalOmr: 10, eventTitle: "Test", returnUrl: "https://example.test/ok", cancelUrl: "https://example.test/cancel" }, signal);
    expect(fetch.mock.calls[0][1].signal).toBe(signal);
    expect(fetch.mock.calls[1][1].signal).toBe(signal);
  });
  it("passes the bounded request signal to Thawani session creation", async () => {
    vi.stubEnv("THAWANI_SECRET_KEY", "test-secret"); vi.stubEnv("THAWANI_PUBLISHABLE_KEY", "test-publishable");
    const fetch = vi.fn().mockResolvedValue(response({ success: true, data: { session_id: "S-1" } }));
    vi.stubGlobal("fetch", fetch);
    const signal = AbortSignal.timeout(10_000);
    await createThawaniSession({ clientReferenceId: "OE-TEST", products: [{ name: "Tickets", quantity: 1, unit_amount: 10000 }],
      successUrl: "https://example.test/ok", cancelUrl: "https://example.test/cancel" }, signal);
    expect(fetch.mock.calls[0][1].signal).toBe(signal);
  });
  it("rejects an unexpected provider order in a completed response", async () => {
    vi.stubEnv("PAYPAL_CLIENT_ID", "test-client"); vi.stubEnv("PAYPAL_CLIENT_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ access_token: "test-token" })).mockResolvedValueOnce(response({ ...completed, id: "PP-OTHER" })));
    await expect(capturePayPalOrder("PP-1")).rejects.toThrow();
  });
  it.each([
    { node: "production", enabled: "true", mode: "test", vercel: "preview" },
    { node: "development", enabled: "true", mode: "test", vercel: "preview" },
    { node: "test", enabled: "", mode: "test", vercel: "preview" },
    { node: "test", enabled: "true", mode: "live", vercel: "preview" },
    { node: "test", enabled: "true", mode: "test", vercel: "production" },
  ])("refuses simulation outside explicitly authorised isolated tests: %j", settings => {
    vi.stubEnv("NODE_ENV", settings.node); vi.stubEnv("PAYMENT_SIMULATION_ENABLED", settings.enabled);
    vi.stubEnv("THAWANI_MODE", settings.mode); vi.stubEnv("VERCEL_ENV", settings.vercel);
    expect(() => createSimulatedSession("OE-TEST", 10000)).toThrow();
  });
});
