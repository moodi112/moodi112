import { describe, it, expect } from "vitest";
import webpush from "web-push";

describe("VAPID keys", () => {
  it("VAPID_PUBLIC_KEY is set and valid base64url", () => {
    const pub = process.env.VAPID_PUBLIC_KEY ?? "";
    expect(pub.length).toBeGreaterThan(80);
    // base64url chars only
    expect(pub).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("VAPID_PRIVATE_KEY is set and valid base64url", () => {
    const priv = process.env.VAPID_PRIVATE_KEY ?? "";
    expect(priv.length).toBeGreaterThan(20);
    expect(priv).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("web-push setVapidDetails does not throw", () => {
    expect(() => {
      webpush.setVapidDetails(
        "mailto:admin@omanevents.live",
        process.env.VAPID_PUBLIC_KEY ?? "",
        process.env.VAPID_PRIVATE_KEY ?? ""
      );
    }).not.toThrow();
  });
});
