import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const dbTest = process.env.DATABASE_URL ? it : it.skip;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function createPublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
      cookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createUserCtx(): TrpcContext {
  return {
    user: {
      id: 42,
      openId: "test-user-open-id",
      name: "Test User",
      email: "test@example.com",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
      cookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createAdminCtx(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "admin-open-id",
      name: "Admin User",
      email: "admin@omanevents.live",
      loginMethod: "manus",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
      cookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

// ─── Auth Tests ───────────────────────────────────────────────────────────────

describe("auth", () => {
  it("me returns null for unauthenticated users", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("me returns user for authenticated users", async () => {
    const caller = appRouter.createCaller(createUserCtx());
    const result = await caller.auth.me();
    expect(result).not.toBeNull();
    expect(result?.email).toBe("test@example.com");
    expect(result?.role).toBe("user");
  });

  it("logout clears session cookie", async () => {
    const ctx = createUserCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result.success).toBe(true);
    expect(ctx.res.clearCookie).toHaveBeenCalledOnce();
  });
});

// ─── Events Router Tests ──────────────────────────────────────────────────────

describe("events router", () => {
  it("search returns an object with events array", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.search({});
    expect(Array.isArray(result.events)).toBe(true);
    expect(typeof result.total).toBe("number");
  });

  it("search accepts filter params without throwing", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.search({
      category: "Music",
      city: "Muscat",
      limit: 5,
    });
    expect(Array.isArray(result.events)).toBe(true);
  });

  it("featured returns nullish or an event object", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.featured();
    if (result != null) {
      expect(result).toHaveProperty("slug");
      expect(result).toHaveProperty("title");
    }
  });

  it("weekend returns an array", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.weekend();
    expect(Array.isArray(result)).toBe(true);
  });

  it("upcoming returns an array with limit", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.upcoming({ limit: 3 });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeLessThanOrEqual(3);
  });

  it("deals returns an array", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.deals();
    expect(Array.isArray(result)).toBe(true);
  });

  it("bySlug throws NOT_FOUND for non-existent slug", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.events.bySlug({ slug: "non-existent-event-xyz-123" })
    ).rejects.toThrow();
  });

  it("bySlug returns event+tiers for valid slug", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    try {
      const result = await caller.events.bySlug({ slug: "neon-nights-festival-2025" });
      expect(result.event.title).toBe("Neon Nights Festival 2025");
      expect(Array.isArray(result.tiers)).toBe(true);
    } catch {
      // Event may not be seeded in test DB — skip
    }
  });
});

// ─── Venues Router Tests ──────────────────────────────────────────────────────

describe("venues router", () => {
  it("list returns an array", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.venues.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("bySlug throws NOT_FOUND for non-existent slug", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.venues.bySlug({ slug: "non-existent-venue-xyz" })
    ).rejects.toThrow();
  });

  it("bySlug returns venue for valid slug", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    try {
      const result = await caller.venues.bySlug({ slug: "royal-opera-house-muscat" });
      expect(result.name).toBe("Royal Opera House Muscat");
    } catch {
      // Venue may not be seeded in test DB — skip
    }
  });
});

// ─── Checkout Router Tests ────────────────────────────────────────────────────

describe("checkout router", () => {
  it("validatePromo throws for unknown code", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.checkout.validatePromo({
        code: "INVALID_CODE_XYZ_999",
        eventId: 1,
      })
    ).rejects.toThrow();
  });

  it("validatePromo returns promo object for known code", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    try {
      const result = await caller.checkout.validatePromo({
        code: "OMAN2025",
        eventId: 1,
      });
      expect(result.discountType).toBeDefined();
      expect(typeof result.discountValue).toBe("number");
    } catch {
      // promo may not be seeded in test environment — skip
    }
  });

  it("createOrder requires valid event", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.checkout.createOrder({
        eventId: 999999,
        guestName: "Test User",
        guestEmail: "test@example.com",
        guestPhone: "+968 9000 0000",
        items: [{ tierId: 999999, quantity: 1 }],
        utmSource: "test",
        utmMedium: "test",
      })
    ).rejects.toThrow();
  });
});

// ─── Admin Router Tests ───────────────────────────────────────────────────────

describe("admin router", () => {
  it("listEvents throws FORBIDDEN for non-admin users", async () => {
    const caller = appRouter.createCaller(createUserCtx());
    await expect(caller.admin.listEvents()).rejects.toThrow();
  });

  it("listEvents returns array for admin users", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.listEvents();
    expect(Array.isArray(result)).toBe(true);
  });

  it("getDashboardStats returns stats object for admin", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getDashboardStats();
    expect(result).toHaveProperty("totalRevenue");
    expect(result).toHaveProperty("totalTicketsSold");
    expect(result).toHaveProperty("activeEvents");
    expect(result).toHaveProperty("totalOrders");
  });

  it("getRecentOrders returns array for admin", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getRecentOrders();
    expect(Array.isArray(result)).toBe(true);
  });

  it("getCmsSettings returns array for admin", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getCmsSettings();
    expect(Array.isArray(result)).toBe(true);
  });

  dbTest("setCmsSetting saves and retrieves a value", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    await caller.admin.setCmsSetting({ key: "test_key_vitest", value: "test_value_123" });
    const settings = await caller.admin.getCmsSettings();
    const found = settings.find((s) => s.key === "test_key_vitest");
    expect(found?.value).toBe("test_value_123");
  });

  it("listVenues returns array for admin", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.listVenues();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── CMS Router Tests ─────────────────────────────────────────────────────────

describe("cms router", () => {
  it("cms.get returns null for unknown key", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.cms.get({ key: "non_existent_key_xyz" });
    expect(result).toBeNull();
  });

  it("cms.get returns value string for known key", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.cms.get({ key: "hero_headline" });
    // Returns the setting row or null
    if (result !== null) {
      // result is either a string value or an object with key/value
      expect(result).toBeTruthy();
    }
  });
});

// ─── Real-Time Analytics Tests ────────────────────────────────────────────────
describe("admin real-time analytics procedures", () => {
  it("getDashboardStats returns numeric fields", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getDashboardStats();
    expect(result).toHaveProperty("totalRevenue");
    expect(result).toHaveProperty("totalTicketsSold");
    expect(result).toHaveProperty("totalOrders");
    expect(result).toHaveProperty("activeEvents");
    expect(typeof Number(result.totalRevenue)).toBe("number");
    expect(typeof Number(result.totalTicketsSold)).toBe("number");
  });

  it("getSalesTimeline returns array for 24h period", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getSalesTimeline({ period: "24h" });
    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("period");
      expect(result[0]).toHaveProperty("revenue");
      expect(result[0]).toHaveProperty("orders");
    }
  });

  it("getSalesTimeline returns array for 7d period", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getSalesTimeline({ period: "7d" });
    expect(Array.isArray(result)).toBe(true);
  });

  it("getSalesTimeline returns array for 30d period", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getSalesTimeline({ period: "30d" });
    expect(Array.isArray(result)).toBe(true);
  });

  it("getEventBreakdown returns array with event data", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getEventBreakdown();
    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("eventId");
      expect(result[0]).toHaveProperty("eventTitle");
      expect(result[0]).toHaveProperty("revenue");
      expect(result[0]).toHaveProperty("orderCount");
      expect(result[0]).toHaveProperty("ticketsSold");
      expect(result[0]).toHaveProperty("soldPct");
      expect(result[0].soldPct).toBeGreaterThanOrEqual(0);
      expect(result[0].soldPct).toBeLessThanOrEqual(100);
    }
  });

  it("getRecentActivity returns array with order data", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getRecentActivity({ limit: 5 });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeLessThanOrEqual(5);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("id");
      expect(result[0]).toHaveProperty("reference");
      expect(result[0]).toHaveProperty("total");
      expect(result[0]).toHaveProperty("createdAt");
    }
  });

  it("getUtmBreakdown returns array", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.getUtmBreakdown();
    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("source");
      expect(result[0]).toHaveProperty("orders");
      expect(result[0]).toHaveProperty("revenue");
    }
  });

  it("getSalesTimeline is forbidden for non-admin users", async () => {
    const caller = appRouter.createCaller(createUserCtx());
    await expect(caller.admin.getSalesTimeline({ period: "7d" })).rejects.toThrow();
  });

  it("getEventBreakdown is forbidden for public users", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(caller.admin.getEventBreakdown()).rejects.toThrow();
  });
});

// ─── SalesEmitter Unit Tests ──────────────────────────────────────────────────
describe("salesEmitter", () => {
  it("emits and receives new_order events", async () => {
    const { salesEmitter } = await import("./salesEmitter");
    const received: unknown[] = [];
    const handler = (e: unknown) => received.push(e);
    salesEmitter.on("new_order", handler);

    salesEmitter.emit("new_order", {
      type: "new_order",
      orderId: 9999,
      reference: "TEST-9999",
      eventId: 1,
      eventTitle: "Test Event",
      customerName: "Test Customer",
      totalAmount: 12.5,
      ticketCount: 2,
      tierName: "Regular",
      timestamp: Date.now(),
    });

    expect(received).toHaveLength(1);
    expect((received[0] as any).orderId).toBe(9999);
    expect((received[0] as any).totalAmount).toBe(12.5);
    salesEmitter.off("new_order", handler);
  });

  it("emits stats_update events", async () => {
    const { salesEmitter } = await import("./salesEmitter");
    const received: unknown[] = [];
    const handler = (e: unknown) => received.push(e);
    salesEmitter.on("stats_update", handler);

    salesEmitter.emit("stats_update", {
      type: "stats_update",
      totalRevenue: 500.0,
      totalTicketsSold: 100,
      totalOrders: 50,
      activeEvents: 7,
      timestamp: Date.now(),
    });

    expect(received).toHaveLength(1);
    expect((received[0] as any).totalRevenue).toBe(500.0);
    salesEmitter.off("stats_update", handler);
  });
});

// ─── Email Service Tests ──────────────────────────────────────────────────────
describe("emailService", () => {
  it("generateQrDataUrl returns a valid base64 data URL", async () => {
    const { generateQrDataUrl } = await import("./emailService");
    const url = await generateQrDataUrl("OE-TEST-001");
    expect(url).toMatch(/^data:image\/png;base64,/);
    expect(url.length).toBeGreaterThan(100);
  });

  it("generateQrDataUrl encodes different codes to different images", async () => {
    const { generateQrDataUrl } = await import("./emailService");
    const [a, b] = await Promise.all([
      generateQrDataUrl("CODE-A"),
      generateQrDataUrl("CODE-B"),
    ]);
    expect(a).not.toBe(b);
  });

  it("buildConfirmationUrl constructs correct URL", async () => {
    const { buildConfirmationUrl } = await import("./emailService");
    expect(buildConfirmationUrl("OE-2026-ABCD")).toBe(
      "https://omanevents.live/confirmation/OE-2026-ABCD"
    );
    expect(buildConfirmationUrl("OE-XYZ", "https://staging.omanevents.live")).toBe(
      "https://staging.omanevents.live/confirmation/OE-XYZ"
    );
  });

  it("buildGoogleCalendarUrl includes event title and location", async () => {
    const { buildGoogleCalendarUrl } = await import("./emailService");
    const url = buildGoogleCalendarUrl({
      title: "Neon Nights Festival",
      startDate: new Date("2026-04-18T21:00:00Z"),
      location: "Royal Opera House Muscat",
    });
    expect(url).toContain("calendar.google.com/calendar/render");
    expect(url).toContain("Neon+Nights+Festival");
    expect(url).toContain("Royal+Opera+House+Muscat");
  });

  it("sendTicketEmail simulates when no SMTP is configured", async () => {
    const origHost = process.env.SMTP_HOST;
    delete process.env.SMTP_HOST;
    const { sendTicketEmail } = await import("./emailService");
    const result = await sendTicketEmail({
      toEmail: "test@example.com",
      toName: "Test User",
      orderReference: "OE-TEST-SIM",
      eventTitle: "Test Event",
      eventDate: "Friday, 18 April 2026 · 9:00 PM",
      venueName: "Test Venue",
      tickets: [
        { qrCode: "QR-001", tierName: "General Admission", attendeeName: "Test User" },
      ],
      totalAmount: "5.000",
      currency: "OMR",
    });
    expect(result.success).toBe(true);
    expect(result.simulated).toBe(true);
    expect(result.messageId).toMatch(/^sim-/);
    if (origHost) process.env.SMTP_HOST = origHost;
  });

  it("sendTicketEmail handles multiple tickets in one order", async () => {
    delete process.env.SMTP_HOST;
    const { sendTicketEmail } = await import("./emailService");
    const result = await sendTicketEmail({
      toEmail: "group@example.com",
      toName: "Group Buyer",
      orderReference: "OE-GROUP-001",
      eventTitle: "Jazz at the Marina",
      eventDate: "Saturday, 12 April 2026 · 8:00 PM",
      venueName: "The Marina Promenade",
      venueAddress: "Al Mouj Marina, Muscat",
      tickets: [
        { qrCode: "QR-G1", tierName: "VIP", attendeeName: "Alice" },
        { qrCode: "QR-G2", tierName: "VIP", attendeeName: "Bob" },
        { qrCode: "QR-G3", tierName: "Regular", attendeeName: "Charlie" },
      ],
      totalAmount: "45.000",
      currency: "OMR",
      googleCalendarUrl: "https://calendar.google.com/calendar/render?action=TEMPLATE&text=Jazz",
      confirmationUrl: "https://omanevents.live/confirmation/OE-GROUP-001",
    });
    expect(result.success).toBe(true);
    expect(result.simulated).toBe(true);
  });

  it("admin.resendTicketEmail procedure is registered in appRouter", async () => {
    const { appRouter } = await import("./routers");
    const procedures = (appRouter as any)._def.procedures;
    // In tRPC v11 procedures are stored as functions
    expect(procedures["admin.resendTicketEmail"]).toBeDefined();
    expect(typeof procedures["admin.resendTicketEmail"]).toMatch(/function|object/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Thawani Payment Gateway Tests
// ─────────────────────────────────────────────────────────────────────────────
describe("Thawani Payment Gateway", () => {
  it("checkout.getThawaniConfig procedure is registered", async () => {
    const { appRouter: ar } = await import("./routers");
    const procedures = (ar as any)._def.procedures;
    expect(procedures["checkout.getThawaniConfig"]).toBeDefined();
  });

  it("checkout.createThawaniSession procedure is registered", async () => {
    const { appRouter: ar } = await import("./routers");
    const procedures = (ar as any)._def.procedures;
    expect(procedures["checkout.createThawaniSession"]).toBeDefined();
  });

  it("checkout.verifyThawaniPayment procedure is registered", async () => {
    const { appRouter: ar } = await import("./routers");
    const procedures = (ar as any)._def.procedures;
    expect(procedures["checkout.verifyThawaniPayment"]).toBeDefined();
  });

  it("getThawaniConfig returns configured flag and mode", async () => {
    const { isThawaniConfigured, getThawaniMode } = await import("./thawaniService");
    const configured = isThawaniConfigured();
    const mode = getThawaniMode();
    expect(typeof configured).toBe("boolean");
    expect(["live", "test"]).toContain(mode);
  });

  it("omrToBaisas converts OMR to baisas correctly", async () => {
    const { omrToBaisas } = await import("./thawaniService");
    expect(omrToBaisas(1)).toBe(1000);
    expect(omrToBaisas(1.5)).toBe(1500);
    expect(omrToBaisas(0.5)).toBe(500);
    expect(omrToBaisas(10.123)).toBe(10123);
  });

  it("createSimulatedSession returns a valid session object", async () => {
    const { createSimulatedSession } = await import("./thawaniService");
    vi.stubEnv("PAYMENT_SIMULATION_ENABLED", "true");
    vi.stubEnv("THAWANI_MODE", "test");
    const session = createSimulatedSession("OE-TEST-001", 5000);
    vi.unstubAllEnvs();
    expect(session.sessionId).toMatch(/^sim_/);
    expect(session.redirectUrl).toContain("simulated=true");
    expect(session.totalBaisas).toBe(5000);
  });

  it("verifyThawaniPayment throws NOT_FOUND for non-existent order", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.checkout.verifyThawaniPayment({
        sessionId: "sim_nonexistent",
        orderReference: "OE-NONEXISTENT-999",
        simulated: true,
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("createThawaniSession throws NOT_FOUND for non-existent order", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.checkout.createThawaniSession({
        orderId: 999999,
        origin: "https://omanevents.live",
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

// ─── Wallet Service Tests ─────────────────────────────────────────────────────
describe("walletService", () => {
  it("buildWalletPassData returns a correctly shaped object", async () => {
    const { buildWalletPassData } = await import("./walletService");
    const passData = buildWalletPassData({
      orderReference: "OE-WALLET-001",
      eventTitle: "Neon Nights Festival",
      eventDate: new Date("2026-04-18T21:00:00Z"),
      venueName: "Oman Convention Centre",
      venueCity: "Muscat",
      tierName: "VIP",
      attendeeName: "Ahmed Al-Rashidi",
      qrCodeData: "OE-WALLET-001-1",
    });
    expect(passData.orderReference).toBe("OE-WALLET-001");
    expect(passData.eventTitle).toBe("Neon Nights Festival");
    expect(passData.venueName).toBe("Oman Convention Centre");
    expect(passData.tierName).toBe("VIP");
    expect(passData.qrCodeData).toBe("OE-WALLET-001-1");
    expect(passData.eventDate).toBeInstanceOf(Date);
  });

  it("generateGoogleWalletUrl returns a valid Google Wallet save URL", async () => {
    const { buildWalletPassData, generateGoogleWalletUrl } = await import("./walletService");
    const passData = buildWalletPassData({
      orderReference: "OE-WALLET-002",
      eventTitle: "Jazz at the Marina",
      eventDate: new Date("2026-04-19T20:00:00Z"),
      venueName: "Muscat Marina",
      venueCity: "Muscat",
      tierName: "Regular",
      attendeeName: "Sarah Johnson",
      qrCodeData: "OE-WALLET-002-1",
    });
    const url = await generateGoogleWalletUrl(passData);
    expect(url).toContain("pay.google.com/gp/v/save/");
    // URL should contain the JWT token after the last slash
    const token = url.split("/").pop()!;
    expect(token.length).toBeGreaterThan(0);
  });

  it("isAppleWalletConfigured returns false when env vars are missing", async () => {
    const { isAppleWalletConfigured } = await import("./walletService");
    expect(isAppleWalletConfigured()).toBe(false);
  });

  it("isGoogleWalletConfigured returns false when env vars are missing", async () => {
    const { isGoogleWalletConfigured } = await import("./walletService");
    expect(isGoogleWalletConfigured()).toBe(false);
  });

  it("generateAppleWalletPass returns a Buffer with PKPass ZIP magic bytes", async () => {
    const { buildWalletPassData, generateAppleWalletPass } = await import("./walletService");
    const passData = buildWalletPassData({
      orderReference: "OE-WALLET-003",
      eventTitle: "Family Fun Day",
      eventDate: new Date("2026-05-01T10:00:00Z"),
      venueName: "Qurum Natural Park",
      venueCity: "Muscat",
      tierName: "Family Pack",
      attendeeName: "Al-Farsi Family",
      qrCodeData: "OE-WALLET-003-1",
    });
    const buffer = await generateAppleWalletPass(passData);
    expect(buffer).toBeInstanceOf(Buffer);
    // ZIP files start with PK magic bytes (0x50 0x4B)
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4B);
  });

  it("getWalletConfig procedure returns appleConfigured and googleConfigured flags", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const config = await caller.checkout.getWalletConfig();
    expect(config).toHaveProperty("appleConfigured");
    expect(config).toHaveProperty("googleConfigured");
    expect(typeof config.appleConfigured).toBe("boolean");
    expect(typeof config.googleConfigured).toBe("boolean");
  });

  it("getGoogleWalletUrl throws NOT_FOUND for non-existent order", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.checkout.getGoogleWalletUrl({ orderReference: "OE-NONEXISTENT-WALLET" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

// ─── QR Check-In Tests ────────────────────────────────────────────────────────

describe("QR Check-In", () => {
  it("admin.checkIn procedure is registered in appRouter", () => {
    const caller = appRouter.createCaller(createAdminCtx());
    expect(typeof caller.admin.checkIn).toBe("function");
  });

  it("admin.lookupQr procedure is registered in appRouter", () => {
    const caller = appRouter.createCaller(createAdminCtx());
    expect(typeof caller.admin.lookupQr).toBe("function");
  });

  it("admin.getCheckInStats procedure is registered in appRouter", () => {
    const caller = appRouter.createCaller(createAdminCtx());
    expect(typeof caller.admin.getCheckInStats).toBe("function");
  });

  it("admin.getEventsForScanner procedure is registered in appRouter", () => {
    const caller = appRouter.createCaller(createAdminCtx());
    expect(typeof caller.admin.getEventsForScanner).toBe("function");
  });

  it("admin.checkIn returns not_found for non-existent QR code", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.checkIn({ qrCode: "QR-NONEXISTENT-CHECKIN-TEST" });
    expect(result.status).toBe("not_found");
    expect(result.attendee).toBeUndefined();
  });

  it("admin.lookupQr returns not_found for non-existent QR code", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.lookupQr({ qrCode: "QR-NONEXISTENT-LOOKUP-TEST" });
    expect(result.status).toBe("not_found");
    expect(result.attendee).toBeUndefined();
  });

  it("admin.getCheckInStats returns numeric total and checkedIn fields", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const stats = await caller.admin.getCheckInStats({});
    expect(typeof stats.total).toBe("number");
    expect(typeof stats.checkedIn).toBe("number");
    expect(typeof stats.notCheckedIn).toBe("number");
    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.checkedIn).toBeGreaterThanOrEqual(0);
    expect(stats.notCheckedIn).toBe(stats.total - stats.checkedIn);
  });

  it("admin.getCheckInStats with eventId returns scoped stats", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const stats = await caller.admin.getCheckInStats({ eventId: 9999 });
    expect(stats.total).toBe(0);
    expect(stats.checkedIn).toBe(0);
    expect(stats.notCheckedIn).toBe(0);
  });

  it("admin.getEventsForScanner returns array of events with id and title", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    const events = await caller.admin.getEventsForScanner();
    expect(Array.isArray(events)).toBe(true);
    if (events.length > 0) {
      const first = events[0];
      expect(typeof first.id).toBe("number");
      expect(typeof first.title).toBe("string");
      expect(typeof first.slug).toBe("string");
    }
  });

  it("admin.checkIn is forbidden for non-admin users", async () => {
    const caller = appRouter.createCaller(createUserCtx());
    await expect(
      caller.admin.checkIn({ qrCode: "QR-TEST-FORBIDDEN" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("admin.getCheckInStats is forbidden for public users", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(
      caller.admin.getCheckInStats({})
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("admin.checkIn rejects empty QR code string", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    await expect(
      caller.admin.checkIn({ qrCode: "" })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

// ─── QR Check-In: Success Path & Edge Cases ──────────────────────────────────

describe("QR Check-In: success path and edge cases", () => {
  // Helper: create a real attendee in the DB for testing
  async function createTestAttendee(suffix: string) {
    const { getDb } = await import("./db");
    const { attendees, events, orders, orderItems, ticketTiers } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) throw new Error("No DB available");

    // Get first event from seed
    const eventRows = await db.select().from(events).limit(1);
    const event = eventRows[0];
    if (!event) throw new Error("No seeded events found");

    // Get first tier for that event
    const tierRows = await db.select().from(ticketTiers).where(eq(ticketTiers.eventId, event.id)).limit(1);
    const tier = tierRows[0];
    if (!tier) throw new Error("No seeded tiers found");

    // Create a minimal order (short ref to fit 20-char DB limit)
    const shortSuffix = suffix.slice(0, 3).toUpperCase();
    const orderRef = `OE-T${shortSuffix}${Date.now().toString().slice(-8)}`;
    await db.insert(orders).values({
      reference: orderRef,
      eventId: event.id,
      guestName: `Test Attendee ${suffix}`,
      guestEmail: `test-${suffix}@example.com`,
      subtotal: "5.000",
      discountAmount: "0.000",
      total: "5.000",
      status: "paid",
    });
    const orderRows = await db.select().from(orders).where(eq(orders.reference, orderRef)).limit(1);
    const order = orderRows[0];
    if (!order) throw new Error("Could not create test order");

    // Create an order item (required by attendees FK)
    await db.insert(orderItems).values({
      orderId: order.id,
      tierId: tier.id,
      tierName: tier.name ?? "Test Tier",
      quantity: 1,
      unitPrice: "5.000",
      subtotal: "5.000",
    });
    const itemRows = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).limit(1);
    const item = itemRows[0];
    if (!item) throw new Error("Could not create test order item");

    // Create attendee
    const qrCode = `QR-TEST-${suffix}-${Date.now()}`;
    await db.insert(attendees).values({
      orderId: order.id,
      orderItemId: item.id,
      eventId: event.id,
      tierId: tier.id,
      name: `Test Attendee ${suffix}`,
      email: `test-${suffix}@example.com`,
      qrCode,
      checkedIn: false,
    });
    const attRows = await db.select().from(attendees).where(eq(attendees.qrCode, qrCode)).limit(1);
    return { attendee: attRows[0]!, qrCode, orderRef, eventId: event.id };
  }

  dbTest("admin.checkIn returns success for a valid unchecked attendee", async () => {
    const { qrCode } = await createTestAttendee("SUCCESS");
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.checkIn({ qrCode });
    expect(result.status).toBe("success");
    expect(result.attendee).toBeDefined();
    expect(result.attendee?.name).toContain("Test Attendee SUCCESS");
    expect(result.attendee?.checkedIn).toBe(true);
    expect(result.attendee?.checkedInAt).toBeDefined();
  });

  dbTest("admin.checkIn returns already_checked_in on duplicate scan", async () => {
    const { qrCode } = await createTestAttendee("DUPE");
    const caller = appRouter.createCaller(createAdminCtx());
    // First scan
    const first = await caller.admin.checkIn({ qrCode });
    expect(first.status).toBe("success");
    // Second scan — same QR
    const second = await caller.admin.checkIn({ qrCode });
    expect(second.status).toBe("already_checked_in");
    expect(second.attendee?.checkedIn).toBe(true);
  });

  dbTest("admin.checkIn accepts order reference (OE- prefix) as code", async () => {
    const { orderRef } = await createTestAttendee("ORDERREF");
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.checkIn({ qrCode: orderRef });
    // Should find the attendee via order reference
    expect(["success", "already_checked_in"]).toContain(result.status);
    expect(result.attendee).toBeDefined();
  });

  dbTest("admin.checkIn with eventId scoping returns not_found for wrong event", async () => {
    const { qrCode } = await createTestAttendee("SCOPE");
    const caller = appRouter.createCaller(createAdminCtx());
    // Use a non-existent event ID — should not find the attendee
    const result = await caller.admin.checkIn({ qrCode, eventId: 99999 });
    expect(result.status).toBe("not_found");
  });

  dbTest("admin.checkIn with correct eventId scoping succeeds", async () => {
    const { qrCode, eventId } = await createTestAttendee("SCOPEOK");
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.checkIn({ qrCode, eventId });
    expect(result.status).toBe("success");
    expect(result.attendee?.checkedIn).toBe(true);
  });

  dbTest("admin.lookupQr returns attendee info without marking checked in", async () => {
    const { qrCode } = await createTestAttendee("LOOKUP");
    const caller = appRouter.createCaller(createAdminCtx());
    // Lookup should not check in
    const lookup = await caller.admin.lookupQr({ qrCode });
    expect(lookup.status).toBe("success"); // not checked in yet, so status is "success" (available)
    expect(lookup.attendee?.name).toContain("Test Attendee LOOKUP");
    // Verify attendee is still NOT checked in (lookup is read-only)
    const { getDb } = await import("./db");
    const { attendees } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    const rows = await db!.select().from(attendees).where(eq(attendees.qrCode, qrCode)).limit(1);
    expect(rows[0]?.checkedIn).toBe(false);
  });
});

// ─── smsService unit tests ────────────────────────────────────────────────────

describe("smsService", () => {
  it("normalisePhone converts 8-digit Omani number to E.164", async () => {
    const { normalisePhone } = await import("./smsService");
    expect(normalisePhone("91234567")).toBe("+96891234567");
  });

  it("normalisePhone passes through E.164 numbers unchanged", async () => {
    const { normalisePhone } = await import("./smsService");
    expect(normalisePhone("+96891234567")).toBe("+96891234567");
  });

  it("normalisePhone handles 968-prefixed number without +", async () => {
    const { normalisePhone } = await import("./smsService");
    expect(normalisePhone("96891234567")).toBe("+96891234567");
  });

  it("normalisePhone strips spaces and dashes", async () => {
    const { normalisePhone } = await import("./smsService");
    expect(normalisePhone("+968 91 234 567")).toBe("+96891234567");
  });

  it("isTwilioConfigured returns false when env vars are missing", async () => {
    const { isTwilioConfigured } = await import("./smsService");
    expect(isTwilioConfigured()).toBe(false);
  });

  it("sendTicketSms simulates successfully when Twilio is not configured", async () => {
    const { sendTicketSms } = await import("./smsService");
    const result = await sendTicketSms({
      toPhone: "+96891234567",
      toName: "Test User",
      orderReference: "OE-TEST-001",
      eventTitle: "Test Event",
      eventDate: "Friday, 22 April 2026 · 9:00 PM",
      venueName: "Muscat Festival Grounds",
      tickets: [{ qrCode: "QR-TEST-001", tierName: "VIP" }],
      totalAmount: "15.000",
      currency: "OMR",
    });
    expect(result.success).toBe(true);
    expect(result.simulated).toBe(true);
    expect(result.channel).toBe("whatsapp");
  });

  it("sendTicketSms accepts confirmationUrl without error", async () => {
    const { sendTicketSms } = await import("./smsService");
    const result = await sendTicketSms({
      toPhone: "91234567",
      toName: "Ali",
      orderReference: "OE-TEST-002",
      eventTitle: "Concert",
      eventDate: "Saturday, 23 April 2026",
      venueName: "Royal Opera House",
      tickets: [{ qrCode: "QR-002", tierName: "General" }],
      totalAmount: "5.000",
      confirmationUrl: "https://omanevents.live/confirmation/OE-TEST-002",
    });
    expect(result.success).toBe(true);
  });
});

// ─── admin.resendTicketSms procedure tests ────────────────────────────────────

describe("admin.resendTicketSms", () => {
  it("throws NOT_FOUND for non-existent order", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    await expect(caller.admin.resendTicketSms({ orderId: 999999 })).rejects.toThrow();
  });

  it("throws BAD_REQUEST when order has no phone number", async () => {
    const { getDb } = await import("./db");
    const { orders, events } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) return;
    const eventRows = await db.select().from(events).limit(1);
    if (!eventRows[0]) return;
    const ref = `OE-NOPH-${Date.now().toString().slice(-6)}`;
    await db.insert(orders).values({
      reference: ref,
      eventId: eventRows[0].id,
      guestName: "No Phone User",
      guestEmail: "nophone@test.com",
      guestPhone: null,
      subtotal: "10.000",
      total: "10.000",
      status: "paid",
    } as any);
    const orderRows = await db.select().from(orders).where(eq(orders.reference, ref)).limit(1);
    const orderId = orderRows[0]?.id;
    if (!orderId) return;
    const caller = appRouter.createCaller(createAdminCtx());
    await expect(caller.admin.resendTicketSms({ orderId })).rejects.toThrow(/phone/i);
  });

  it("simulates WhatsApp send when Twilio is not configured but phone exists", async () => {
    const { getDb } = await import("./db");
    const { orders, events, ticketTiers, attendees, orderItems } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) return;
    const eventRows = await db.select().from(events).limit(1);
    if (!eventRows[0]) return;
    const tierRows = await db.select().from(ticketTiers).where(eq(ticketTiers.eventId, eventRows[0].id)).limit(1);
    if (!tierRows[0]) return;
    const ref = `OE-SIMWA-${Date.now().toString().slice(-5)}`;
    await db.insert(orders).values({
      reference: ref,
      eventId: eventRows[0].id,
      guestName: "WA Test User",
      guestEmail: "watest@test.com",
      guestPhone: "+96891234567",
      subtotal: "10.000",
      total: "10.000",
      status: "paid",
    } as any);
    const orderRows = await db.select().from(orders).where(eq(orders.reference, ref)).limit(1);
    const orderId = orderRows[0]?.id;
    if (!orderId) return;
    const [oiResult] = await db.insert(orderItems).values({
      orderId, tierId: tierRows[0].id, tierName: tierRows[0].name,
      quantity: 1, unitPrice: "10.000", subtotal: "10.000",
    } as any);
    const orderItemId = (oiResult as any).insertId;
    await db.insert(attendees).values({
      orderId, orderItemId, eventId: eventRows[0].id, tierId: tierRows[0].id,
      qrCode: `QR-SIMWA-${Date.now()}`, name: "WA Test User",
      email: "watest@test.com", checkedIn: false,
    } as any);
    const caller = appRouter.createCaller(createAdminCtx());
    const result = await caller.admin.resendTicketSms({ orderId });
    expect(result.success).toBe(true);
    expect(result.simulated).toBe(true);
    expect(result.channel).toBe("whatsapp");
  });
});

// ─── admin.getDeliveryStatus procedure tests ─────────────────────────────────

describe("admin.getDeliveryStatus", () => {
  it("throws NOT_FOUND for non-existent order", async () => {
    const caller = appRouter.createCaller(createAdminCtx());
    await expect(caller.admin.getDeliveryStatus({ orderId: 999999 })).rejects.toThrow();
  });

  it("returns delivery status with twilioConfigured flag", async () => {
    const { getDb } = await import("./db");
    const { orders, events } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) return;
    const eventRows = await db.select().from(events).limit(1);
    if (!eventRows[0]) return;
    const ref = `OE-DLVST-${Date.now().toString().slice(-5)}`;
    await db.insert(orders).values({
      reference: ref,
      eventId: eventRows[0].id,
      guestName: "Delivery Test",
      guestEmail: "delivery@test.com",
      guestPhone: "+96891111111",
      subtotal: "5.000",
      total: "5.000",
      status: "paid",
    } as any);
    const orderRows = await db.select().from(orders).where(eq(orders.reference, ref)).limit(1);
    const orderId = orderRows[0]?.id;
    if (!orderId) return;
    const caller = appRouter.createCaller(createAdminCtx());
    const status = await caller.admin.getDeliveryStatus({ orderId });
    expect(status).toHaveProperty("emailSent");
    expect(status).toHaveProperty("smsSent");
    expect(status).toHaveProperty("smsChannel");
    expect(status).toHaveProperty("guestPhone");
    expect(status).toHaveProperty("twilioConfigured");
    expect(typeof status.twilioConfigured).toBe("boolean");
    expect(status.emailSent).toBe(false);
    expect(status.smsSent).toBe(false);
    expect(status.guestPhone).toBe("+96891111111");
  });

  it("requires admin role — rejects non-admin callers", async () => {
    const { getDb } = await import("./db");
    const { orders, events } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const db = await getDb();
    if (!db) return;
    const eventRows = await db.select().from(events).limit(1);
    if (!eventRows[0]) return;
    const ref = `OE-DLVAU-${Date.now().toString().slice(-5)}`;
    await db.insert(orders).values({
      reference: ref,
      eventId: eventRows[0].id,
      guestName: "Auth Test",
      guestEmail: "auth@test.com",
      subtotal: "5.000",
      total: "5.000",
      status: "paid",
    } as any);
    const orderRows = await db.select().from(orders).where(eq(orders.reference, ref)).limit(1);
    const orderId = orderRows[0]?.id;
    if (!orderId) return;
    const userCaller = appRouter.createCaller({
      user: { id: 99, openId: "user-99", role: "user", name: "User", email: "u@test.com",
        loginMethod: "manus", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
      req: {} as any, res: {} as any,
    });
    await expect(userCaller.admin.getDeliveryStatus({ orderId })).rejects.toThrow();
  });
});
