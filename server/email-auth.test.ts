import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret-that-is-at-least-32-characters-long";
  process.env.ADMIN_EMAILS = " Owner@OmanEvents.live , ops@omanevents.live";
});

describe("email sign-in helpers", () => {
  it("normalizes emails", async () => {
    const { normalizeEmail } = await import("./emailAuth");
    expect(normalizeEmail("  Someone@Example.COM ")).toBe("someone@example.com");
  });

  it("derives a stable openId that fits the 64-char column", async () => {
    const { openIdForEmail } = await import("./emailAuth");
    const a = openIdForEmail("Someone@Example.com");
    expect(a).toBe(openIdForEmail("someone@example.com "));
    expect(a).toMatch(/^em_[0-9a-f]{40}$/);
    expect(a).not.toBe(openIdForEmail("other@example.com"));
  });
});

describe("session tokens", () => {
  it("round-trips an openId", async () => {
    const { createSessionToken, verifySessionToken } = await import("./_core/session");
    const token = await createSessionToken("em_abc");
    expect(await verifySessionToken(token)).toBe("em_abc");
  });

  it("rejects tampered and missing tokens", async () => {
    const { createSessionToken, verifySessionToken } = await import("./_core/session");
    const token = await createSessionToken("em_abc");
    expect(await verifySessionToken(token.slice(0, -2) + "xx")).toBeNull();
    expect(await verifySessionToken("not-a-jwt")).toBeNull();
    expect(await verifySessionToken(undefined)).toBeNull();
  });
});
