import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createConnection, type Connection } from "mysql2/promise";
import { readFile, readdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import type * as Database from "./db";
import type { PaymentEvidence } from "./paymentIntegrity";

// Deliberately opt-in and localhost-only. Never connect to the production DB.
const testUrl = process.env.PAYMENT_TEST_DATABASE_URL;
const suite = testUrl ? describe : describe.skip;
suite("payment transactions on isolated MySQL", () => {
  let admin: Connection;
  let db: typeof Database;
  let databaseName: string;
  beforeAll(async () => {
    const url = new URL(testUrl!);
    if (!["127.0.0.1", "localhost"].includes(url.hostname) || !url.pathname.startsWith("/omanevents_payment_test")) {
      throw new Error("Payment DB tests require a localhost omanevents_payment_test database URL");
    }
    admin = await createConnection(testUrl!);
    databaseName = `omanevents_payment_test_${randomBytes(6).toString("hex")}`;
    await admin.query(`CREATE DATABASE \`${databaseName}\``);
    await admin.query(`USE \`${databaseName}\``);
    // Reuse the repository's DDL, then supply existing schema fields whose
    // migrations predate this patch but are missing from the tracked history.
    for (const file of (await readdir("drizzle")).filter(f => /^\d+.*\.sql$/.test(f)).sort()) {
      for (const statement of (await readFile(`drizzle/${file}`, "utf8")).split("--> statement-breakpoint")) {
        if (statement.trim()) await admin.query(statement);
      }
    }
    await admin.query("ALTER TABLE events ADD avg_rating DECIMAL(3,1), ADD review_count INT DEFAULT 0");
    url.pathname = `/${databaseName}`;
    vi.stubEnv("DATABASE_URL", url.toString());
    vi.stubEnv("CHECKOUT_ENABLED", "true");
    vi.stubEnv("CHECKOUT_EVENT_IDS", "9,10");
    vi.resetModules();
    db = await import("./db");
  }, 60000);
  beforeEach(async () => {
    await admin.query("SET FOREIGN_KEY_CHECKS=0");
    for (const table of ["attendees", "order_items", "orders", "ticket_tiers", "events", "promo_codes", "paypal_orders"]) {
      await admin.query(`TRUNCATE TABLE \`${table}\``);
    }
    await admin.query("SET FOREIGN_KEY_CHECKS=1");
    await admin.query("INSERT INTO events (id,slug,title,date,total_capacity,status) VALUES (9,'payment-test','Payment test',DATE_ADD(NOW(), INTERVAL 2 DAY),10,'upcoming'),(10,'other-event','Other event',DATE_ADD(NOW(), INTERVAL 2 DAY),10,'upcoming')");
    await admin.query("INSERT INTO ticket_tiers (id,event_id,name,price,total_inventory,max_per_order) VALUES (1,9,'Standard',10,10,10),(2,10,'Other',10,10,10)");
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => {
    const conn = db && await db.getDb();
    if (conn) await conn.$client.end();
    if (admin) {
      if (databaseName) await admin.query(`DROP DATABASE IF EXISTS \`${databaseName}\``);
      await admin.end();
    }
    vi.unstubAllEnvs();
  });
  const input = () => ({ eventId: 9, guestName: "Test Guest", guestEmail: "test@example.invalid", guestPhone: "90000000", items: [{ tierId: 1, quantity: 1 }] });
  async function makeOrder() {
    const created = await db.createCheckoutOrder(input());
    await db.bindPaymentSession(created.orderId, "thawani", async () => ({ sessionId: `S-${created.orderId}` }));
    const evidence: PaymentEvidence = { provider: "thawani", sessionId: `S-${created.orderId}`, orderReference: created.reference,
      amount: 10000, currency: "OMR", paymentReference: `S-${created.orderId}` };
    return { created, evidence };
  }
  async function counts() {
    const [rows] = await admin.query("SELECT (SELECT sold_count FROM ticket_tiers WHERE id=1) AS tierSold, (SELECT tickets_sold FROM events WHERE id=9) AS eventSold, (SELECT COUNT(*) FROM orders WHERE status='paid') AS paid");
    return (rows as { tierSold: number; eventSold: number; paid: number }[])[0];
  }
  it("confirms once under concurrent repeated callbacks", async () => {
    const { created, evidence } = await makeOrder();
    const results = await Promise.all(Array.from({ length: 6 }, () => db.confirmVerifiedPayment(created.orderId, evidence)));
    expect(results.filter(r => !r.alreadyPaid)).toHaveLength(1);
    expect(await counts()).toEqual({ tierSold: 1, eventSold: 1, paid: 1 });
  });
  it("prevents overselling when two orders compete for the final ticket", async () => {
    await admin.query("UPDATE ticket_tiers SET total_inventory=1 WHERE id=1");
    const first = await makeOrder(); const second = await makeOrder();
    const results = await Promise.allSettled([db.confirmVerifiedPayment(first.created.orderId, first.evidence), db.confirmVerifiedPayment(second.created.orderId, second.evidence)]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(await counts()).toEqual({ tierSold: 1, eventSold: 1, paid: 1 });
  });
  it("rolls all inventory back if confirmation fails after a tier update", async () => {
    const { created, evidence } = await makeOrder();
    await admin.query("UPDATE events SET total_capacity=0 WHERE id=9");
    await expect(db.confirmVerifiedPayment(created.orderId, evidence)).rejects.toThrow();
    expect(await counts()).toEqual({ tierSold: 0, eventSold: 0, paid: 0 });
  });
  it("rejects cross-event, inactive, unpublished, duplicate and unavailable tickets without partial orders", async () => {
    await expect(db.createCheckoutOrder({ ...input(), items: [{ tierId: 2, quantity: 1 }] })).rejects.toThrow();
    await expect(db.createCheckoutOrder({ ...input(), items: [{ tierId: 1, quantity: 1 }, { tierId: 1, quantity: 1 }] })).rejects.toThrow();
    await admin.query("UPDATE ticket_tiers SET is_active=0 WHERE id=1");
    await expect(db.createCheckoutOrder(input())).rejects.toThrow();
    await admin.query("UPDATE ticket_tiers SET is_active=1 WHERE id=1");
    await admin.query("UPDATE events SET status='draft' WHERE id=9");
    await expect(db.createCheckoutOrder(input())).rejects.toThrow();
    await admin.query("UPDATE events SET status='upcoming' WHERE id=9");
    await admin.query("UPDATE ticket_tiers SET sold_count=10 WHERE id=1");
    await expect(db.createCheckoutOrder(input())).rejects.toThrow();
    const [rows] = await admin.query("SELECT COUNT(*) AS count FROM orders");
    expect((rows as {count:number}[])[0].count).toBe(0);
  });
  it("binds one session across concurrent session-creation requests", async () => {
    const created = await db.createCheckoutOrder(input());
    const create = vi.fn(async () => ({ sessionId: "S-unique" }));
    const results = await Promise.allSettled([db.bindPaymentSession(created.orderId, "thawani", create), db.bindPaymentSession(created.orderId, "thawani", create)]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(create).toHaveBeenCalledTimes(1);
  });
  it("does not hold event or tier locks while waiting for provider session creation", async () => {
    const created = await db.createCheckoutOrder(input());
    let started!: () => void;
    let release!: () => void;
    const providerStarted = new Promise<void>(resolve => { started = resolve; });
    const providerGate = new Promise<void>(resolve => { release = resolve; });
    const binding = db.bindPaymentSession(created.orderId, "thawani", async (_order, signal) => {
      expect(signal).toBeInstanceOf(AbortSignal);
      started();
      await providerGate;
      return { sessionId: "S-lock-test" };
    });
    await providerStarted;
    try {
      const updates = Promise.all([
        admin.query("UPDATE events SET title='Updated during provider request' WHERE id=9"),
        admin.query("UPDATE ticket_tiers SET total_inventory=9 WHERE id=1"),
      ]);
      const completedWithoutWaiting = await Promise.race([
        updates.then(() => true),
        new Promise<boolean>(resolve => setTimeout(() => resolve(false), 2000)),
      ]);
      expect(completedWithoutWaiting).toBe(true);
    } finally {
      release();
    }
    await binding;
  });
  it("rejects mismatched persisted evidence and preserves pending inventory", async () => {
    const { created, evidence } = await makeOrder();
    await expect(db.confirmVerifiedPayment(created.orderId, { ...evidence, sessionId: "S-other" })).rejects.toThrow();
    await expect(db.confirmVerifiedPayment(created.orderId, { ...evidence, amount: 1 })).rejects.toThrow();
    expect(await counts()).toEqual({ tierSold: 0, eventSold: 0, paid: 0 });
  });
  it("rejects unpaid QR admission and admits only after verified confirmation", async () => {
    const { created, evidence } = await makeOrder();
    const [attendee] = await db.getAttendeesByOrder(created.orderId);
    expect((await db.lookupAttendeeByQr(attendee.qrCode)).status).toBe("not_found");
    expect((await db.checkInAttendeeByQr(attendee.qrCode, 9)).status).toBe("not_found");
    await db.confirmVerifiedPayment(created.orderId, evidence);
    expect((await db.lookupAttendeeByQr(attendee.qrCode)).status).toBe("success");
    expect((await db.checkInAttendeeByQr(attendee.qrCode, 9)).status).toBe("success");
  });
  it("creates a complete legitimate discounted order atomically", async () => {
    await admin.query("INSERT INTO promo_codes (code,discount_type,discount_value) VALUES ('SAVE','percent',20)");
    const order = await db.createCheckoutOrder({ ...input(), promoCode: "SAVE" });
    expect(order).toMatchObject({ subtotal: 10, discountAmount: 2, total: 8 });
    expect(await db.getOrderItems(order.orderId)).toHaveLength(1);
    expect(await db.getAttendeesByOrder(order.orderId)).toHaveLength(1);
    await db.bindPaymentSession(order.orderId, "thawani", async () => ({ sessionId: "S-discount" }));
    const evidence: PaymentEvidence = { provider: "thawani", sessionId: "S-discount", paymentReference: "S-discount", orderReference: order.reference, amount: 8000, currency: "OMR" };
    await db.confirmVerifiedPayment(order.orderId, evidence);
    await db.confirmVerifiedPayment(order.orderId, evidence);
    const [rows] = await admin.query("SELECT used_count FROM promo_codes WHERE code='SAVE'");
    expect((rows as {used_count:number}[])[0].used_count).toBe(1);
    expect(await counts()).toEqual({ tierSold: 1, eventSold: 1, paid: 1 });
  });
  it("allows only one paid order to redeem the final promo use", async () => {
    await admin.query("INSERT INTO promo_codes (code,discount_type,discount_value,max_uses) VALUES ('ONCE','percent',20,1)");
    const first = await db.createCheckoutOrder({ ...input(), promoCode: "ONCE" });
    const second = await db.createCheckoutOrder({ ...input(), promoCode: "ONCE" });
    await db.bindPaymentSession(first.orderId, "thawani", async () => ({ sessionId: "S-promo-1" }));
    await db.bindPaymentSession(second.orderId, "thawani", async () => ({ sessionId: "S-promo-2" }));
    const evidence = (order: typeof first, sessionId: string): PaymentEvidence => ({
      provider: "thawani", sessionId, paymentReference: sessionId, orderReference: order.reference, amount: 8000, currency: "OMR",
    });
    const results = await Promise.allSettled([
      db.confirmVerifiedPayment(first.orderId, evidence(first, "S-promo-1")),
      db.confirmVerifiedPayment(second.orderId, evidence(second, "S-promo-2")),
    ]);
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
    const [rows] = await admin.query("SELECT used_count FROM promo_codes WHERE code='ONCE'");
    expect((rows as { used_count: number }[])[0].used_count).toBe(1);
    expect(await counts()).toEqual({ tierSold: 1, eventSold: 1, paid: 1 });
  });
});
