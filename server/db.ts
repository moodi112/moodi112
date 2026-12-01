import { and, asc, between, desc, eq, gte, ilike, inArray, isNull, like, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  Attendee,
  CmsSetting,
  Event,
  InsertOrder,
  InsertUser,
  InsertPushBroadcast,
  InsertInvestorEnquiry,
  InvestorEnquiry,
  InsertOrganizerEnquiry,
  OrganizerEnquiry,
  InsertNotification,
  Notification,
  Order,
  OrderItem,
  PaypalOrder,
  PromoCode,
  PushBroadcast,
  TicketTier,
  Venue,
  attendees,
  cmsSettings,
  events,
  orderItems,
  orders,
  paypalOrders,
  promoCodes,
  pushBroadcasts,
  investorEnquiries,
  organizerEnquiries,
  notifications,
  notificationRecipients,
  NotificationRecipient,
  InsertNotificationRecipient,
  ticketTiers,
  users,
  venues,
  waitlistEntries,
  WaitlistEntry,
  InsertWaitlistEntry,
  contactSubmissions,
  InsertContactSubmission,
  ContactSubmission,
} from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Venues ───────────────────────────────────────────────────────────────────
export async function getVenues(city?: string): Promise<Venue[]> {
  const db = await getDb();
  if (!db) return [];
  if (city) {
    return db.select().from(venues)
      .where(and(eq(venues.isActive, true), eq(venues.city, city)))
      .orderBy(desc(venues.capacity));
  }
  return db.select().from(venues)
    .where(eq(venues.isActive, true))
    .orderBy(desc(venues.capacity));
}

export async function getVenueBySlug(slug: string): Promise<Venue | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(venues).where(eq(venues.slug, slug)).limit(1);
  return result[0];
}

// ─── Events ───────────────────────────────────────────────────────────────────
export interface EventSearchParams {
  query?: string;
  category?: string;
  city?: string;
  venueId?: number;
  dateFrom?: Date;
  dateTo?: Date;
  minPrice?: number;
  maxPrice?: number;
  language?: string;
  sort?: "soonest" | "popular" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
  status?: string;
}

export async function searchEvents(params: EventSearchParams): Promise<{ events: Event[]; total: number }> {
  const db = await getDb();
  if (!db) return { events: [], total: 0 };
  const {
    query, category, city, venueId, dateFrom, dateTo,
    minPrice, maxPrice, language, sort = "soonest",
    page = 1, limit = 12, status,
  } = params;

  const conditions = [];
  if (status) {
    conditions.push(eq(events.status, status as any));
  } else {
    conditions.push(or(eq(events.status, "upcoming"), eq(events.status, "live")));
  }
  if (query) {
    const q = `%${query}%`;
    conditions.push(or(
      like(events.title, q), like(events.titleAr, q),
      like(events.venueName, q), like(events.venueNameAr, q), like(events.city, q),
    ));
  }
  if (category) {
    // Older rows store categories double-encoded (a JSON string holding an
    // array); unwrap those before matching. Also match the primary category.
    conditions.push(or(
      eq(events.category, category),
      sql`JSON_CONTAINS(
        CASE WHEN JSON_TYPE(${events.categories}) = 'STRING'
             THEN CAST(JSON_UNQUOTE(${events.categories}) AS JSON)
             ELSE ${events.categories} END,
        JSON_ARRAY(${category}))`,
    ));
  }
  if (city) conditions.push(eq(events.city, city));
  if (venueId) conditions.push(eq(events.venueId, venueId));
  if (dateFrom) conditions.push(gte(events.date, dateFrom));
  if (dateTo) conditions.push(lte(events.date, dateTo));
  if (minPrice !== undefined) conditions.push(gte(events.priceFrom, String(minPrice)));
  if (maxPrice !== undefined) conditions.push(lte(events.priceFrom, String(maxPrice)));
  if (language && language !== "both") conditions.push(or(eq(events.language, language as any), eq(events.language, "both")));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const orderBy = sort === "popular"
    ? desc(events.ticketsSold)
    : sort === "price_asc"
    ? asc(events.priceFrom)
    : sort === "price_desc"
    ? desc(events.priceFrom)
    : asc(events.date);

  const offset = (page - 1) * limit;
  const [rows, countResult] = await Promise.all([
    db.select().from(events).where(where).orderBy(orderBy).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(events).where(where),
  ]);
  return { events: rows, total: Number(countResult[0]?.count ?? 0) };
}

export async function getEventBySlug(slug: string): Promise<Event | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(events).where(eq(events.slug, slug)).limit(1);
  return result[0];
}

export async function getEventById(id: number): Promise<Event | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(events).where(eq(events.id, id)).limit(1);
  return result[0];
}

export async function getFeaturedEvent(): Promise<Event | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(events)
    .where(and(eq(events.isFeatured, true), or(eq(events.status, "upcoming"), eq(events.status, "live"))))
    .orderBy(asc(events.date)).limit(1);
  return result[0];
}

export async function getWeekendEvents(): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysUntilFriday = (5 - dayOfWeek + 7) % 7;
  const friday = new Date(now);
  friday.setDate(now.getDate() + daysUntilFriday);
  friday.setHours(0, 0, 0, 0);
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);
  sunday.setHours(23, 59, 59, 999);
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, friday),
      lte(events.date, sunday)
    ))
    .orderBy(asc(events.date)).limit(6);
}

export async function getUpcomingEvents(limit = 8): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(or(eq(events.status, "upcoming"), eq(events.status, "live")), gte(events.date, new Date())))
    .orderBy(asc(events.date)).limit(limit);
}

export async function getDealEvents(): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(eq(events.isDeal, true), or(eq(events.status, "upcoming"), eq(events.status, "live"))))
    .orderBy(asc(events.date)).limit(6);
}

export async function getRelatedEvents(eventId: number, category: string, limit = 3): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(
      sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY(${category}))`,
      sql`${events.id} != ${eventId}`,
      or(eq(events.status, "upcoming"), eq(events.status, "live"))
    ))
    .orderBy(asc(events.date)).limit(limit);
}

export async function getEventsByVenue(venueId: number): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(eq(events.venueId, venueId), or(eq(events.status, "upcoming"), eq(events.status, "live"))))
    .orderBy(asc(events.date));
}

export async function getAllEventsAdmin(): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events).orderBy(desc(events.createdAt));
}

export async function createEvent(data: Partial<Event>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(events).values(data as any);
  return (result[0] as any).insertId;
}

export async function updateEvent(id: number, data: Partial<Event>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(events).set(data as any).where(eq(events.id, id));
}

export async function deleteEvent(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(events).set({ status: "cancelled" }).where(eq(events.id, id));
}

// ─── Ticket Tiers ─────────────────────────────────────────────────────────────
export async function getTiersByEvent(eventId: number): Promise<TicketTier[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(ticketTiers)
    .where(and(eq(ticketTiers.eventId, eventId), eq(ticketTiers.isActive, true)))
    .orderBy(asc(ticketTiers.sortOrder));
}

export async function getTierById(id: number): Promise<TicketTier | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(ticketTiers).where(eq(ticketTiers.id, id)).limit(1);
  return result[0];
}

export async function createTier(data: Partial<TicketTier>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(ticketTiers).values(data as any);
  return (result[0] as any).insertId;
}

export async function updateTier(id: number, data: Partial<TicketTier>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(ticketTiers).set(data as any).where(eq(ticketTiers.id, id));
}

export async function deleteTiersByEvent(eventId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(ticketTiers).where(eq(ticketTiers.eventId, eventId));
}

// ─── Promo Codes ──────────────────────────────────────────────────────────────
export async function validatePromoCode(code: string, eventId: number): Promise<PromoCode | null> {
  const db = await getDb();
  if (!db) return null;
  const now = new Date();
  const result = await db.select().from(promoCodes)
    .where(and(
      eq(promoCodes.code, code.toUpperCase()),
      eq(promoCodes.isActive, true),
      or(eq(promoCodes.eventId, eventId), sql`${promoCodes.eventId} IS NULL`),
    ))
    .limit(1);
  const promo = result[0];
  if (!promo) return null;
  if (promo.validFrom && new Date(promo.validFrom) > now) return null;
  if (promo.validUntil && new Date(promo.validUntil) < now) return null;
  if (promo.maxUses !== null && promo.usedCount !== null && promo.usedCount >= promo.maxUses) return null;
  return promo;
}

export async function getPromosByEvent(eventId: number): Promise<PromoCode[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(promoCodes).where(eq(promoCodes.eventId, eventId));
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export async function createOrder(data: InsertOrder): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(orders).values(data);
  return (result[0] as any).insertId;
}

export async function createOrderItem(data: Partial<OrderItem>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(orderItems).values(data as any);
  return (result[0] as any).insertId;
}

export async function createAttendee(data: Partial<Attendee>): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(attendees).values(data as any);
  return (result[0] as any).insertId;
}

export async function getOrderByReference(reference: string): Promise<Order | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.reference, reference)).limit(1);
  return result[0];
}

export async function getOrderItems(orderId: number): Promise<OrderItem[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export async function getAttendeesByOrder(orderId: number): Promise<Attendee[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(attendees).where(eq(attendees.orderId, orderId));
}

export async function updateOrderStatus(id: number, status: Order["status"], paymentRef?: string): Promise<void> {
  if (status === "paid") throw new Error("Paid status requires verified transactional confirmation");
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const updateData: Partial<Order> = { status };
  if (paymentRef) updateData.paymentReference = paymentRef;
  await db.update(orders).set(updateData as any).where(eq(orders.id, id));
}

export async function incrementTierSoldCount(tierId: number, qty: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(ticketTiers)
    .set({ soldCount: sql`sold_count + ${qty}` })
    .where(eq(ticketTiers.id, tierId));
}

export async function incrementEventTicketsSold(eventId: number, qty: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(events)
    .set({ ticketsSold: sql`tickets_sold + ${qty}` })
    .where(eq(events.id, eventId));
}

export async function incrementPromoUsage(promoId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(promoCodes)
    .set({ usedCount: sql`used_count + 1` })
    .where(eq(promoCodes.id, promoId));
}

// ─── Admin Analytics ──────────────────────────────────────────────────────────
export async function getEventAnalytics(eventId: number) {
  const db = await getDb();
  if (!db) return null;
  const [revenueResult, ordersResult, utmResult, promoResult] = await Promise.all([
    db.select({
      total: sql<number>`COALESCE(SUM(total), 0)`,
      count: sql<number>`COUNT(*)`,
    }).from(orders).where(and(eq(orders.eventId, eventId), eq(orders.status, "paid"))),
    db.select({
      status: orders.status,
      count: sql<number>`COUNT(*)`,
    }).from(orders).where(eq(orders.eventId, eventId))
      .groupBy(orders.status),
    db.select({
      source: orders.utmSource,
      medium: orders.utmMedium,
      campaign: orders.utmCampaign,
      count: sql<number>`COUNT(*)`,
    }).from(orders).where(and(eq(orders.eventId, eventId), eq(orders.status, "paid")))
      .groupBy(orders.utmSource, orders.utmMedium, orders.utmCampaign)
      .orderBy(desc(sql`COUNT(*)`)).limit(10),
    db.select({
      code: orders.promoCode,
      count: sql<number>`COUNT(*)`,
      revenue: sql<number>`SUM(total)`,
    }).from(orders).where(and(eq(orders.eventId, eventId), eq(orders.status, "paid"), sql`${orders.promoCode} IS NOT NULL`))
      .groupBy(orders.promoCode).orderBy(desc(sql`COUNT(*)`)).limit(10),
  ]);
  return {
    revenue: Number(revenueResult[0]?.total ?? 0),
    paidOrders: Number(revenueResult[0]?.count ?? 0),
    ordersByStatus: ordersResult,
    utmSources: utmResult,
    topPromoCodes: promoResult,
  };
}

export async function getAttendeesByEvent(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: attendees.id,
    name: attendees.name,
    email: attendees.email,
    qrCode: attendees.qrCode,
    checkedIn: attendees.checkedIn,
    checkedInAt: attendees.checkedInAt,
    tierName: ticketTiers.name,
    orderRef: orders.reference,
    orderId: attendees.orderId,
    emailSent: orders.emailSent,
    smsSent: orders.smsSent,
    smsChannel: orders.smsChannel,
    guestPhone: orders.guestPhone,
    createdAt: attendees.createdAt,
  }).from(attendees)
    .leftJoin(ticketTiers, eq(attendees.tierId, ticketTiers.id))
    .leftJoin(orders, eq(attendees.orderId, orders.id))
    .where(eq(attendees.eventId, eventId))
    .orderBy(asc(attendees.createdAt));
}

export type CheckInResult = {
  status: "success" | "already_checked_in" | "not_found";
  attendee?: {
    id: number;
    name: string | null;
    email: string | null;
    qrCode: string;
    checkedIn: boolean;
    checkedInAt: Date | null;
    tierName?: string;
    eventTitle?: string;
    orderReference?: string;
  };
};

export async function checkInAttendeeByQr(code: string, eventId?: number): Promise<CheckInResult> {
  const db = await getDb();
  if (!db) return { status: "not_found" };

  // Build base query — join orders so we can also match by order reference
  const baseQuery = db
    .select({
      attendee: attendees,
      tierName: ticketTiers.name,
      eventTitle: events.title,
      orderRef: orders.reference,
    })
    .from(attendees)
    .leftJoin(ticketTiers, eq(attendees.tierId, ticketTiers.id))
    .leftJoin(events, eq(attendees.eventId, events.id))
    .leftJoin(orders, eq(attendees.orderId, orders.id));

  // Match by QR code OR order reference (case-insensitive prefix OE-)
  const isOrderRef = /^OE-/i.test(code);
  const whereClause = isOrderRef
    ? (eventId ? and(eq(orders.reference, code), eq(attendees.eventId, eventId)) : eq(orders.reference, code))
    : (eventId ? and(eq(attendees.qrCode, code), eq(attendees.eventId, eventId)) : eq(attendees.qrCode, code));

  const rows = await baseQuery.where(and(whereClause, eq(orders.status, "paid"))).limit(1);
  const row = rows[0];
  if (!row) return { status: "not_found" };
  const att = row.attendee;
  if (att.checkedIn) {
    return {
      status: "already_checked_in",
      attendee: {
        id: att.id, name: att.name, email: att.email, qrCode: att.qrCode,
        checkedIn: true, checkedInAt: att.checkedInAt,
        tierName: row.tierName ?? undefined,
        eventTitle: row.eventTitle ?? undefined,
        orderReference: row.orderRef ?? undefined,
      },
    };
  }
  await db.update(attendees).set({ checkedIn: true, checkedInAt: new Date() }).where(eq(attendees.id, att.id));
  return {
    status: "success",
    attendee: {
      id: att.id, name: att.name, email: att.email, qrCode: att.qrCode,
      checkedIn: true, checkedInAt: new Date(),
      tierName: row.tierName ?? undefined,
      eventTitle: row.eventTitle ?? undefined,
      orderReference: row.orderRef ?? undefined,
    },
  };
}

export async function lookupAttendeeByQr(qrCode: string): Promise<CheckInResult> {
  const db = await getDb();
  if (!db) return { status: "not_found" };
  const rows = await db
    .select({
      attendee: attendees,
      tierName: ticketTiers.name,
      eventTitle: events.title,
      orderRef: orders.reference,
    })
    .from(attendees)
    .leftJoin(ticketTiers, eq(attendees.tierId, ticketTiers.id))
    .leftJoin(events, eq(attendees.eventId, events.id))
    .leftJoin(orders, eq(attendees.orderId, orders.id))
    .where(and(eq(attendees.qrCode, qrCode), eq(orders.status, "paid")))
    .limit(1);
  const row = rows[0];
  if (!row) return { status: "not_found" };
  const att = row.attendee;
  return {
    status: att.checkedIn ? "already_checked_in" : "success",
    attendee: {
      id: att.id, name: att.name, email: att.email, qrCode: att.qrCode,
      checkedIn: att.checkedIn ?? false, checkedInAt: att.checkedInAt,
      tierName: row.tierName ?? undefined,
      eventTitle: row.eventTitle ?? undefined,
      orderReference: row.orderRef ?? undefined,
    },
  };
}

export async function getCheckInStats(eventId?: number): Promise<{ total: number; checkedIn: number; notCheckedIn: number }> {
  const db = await getDb();
  if (!db) return { total: 0, checkedIn: 0, notCheckedIn: 0 };
  const rows = eventId
    ? await db.select({ checkedIn: attendees.checkedIn }).from(attendees).where(eq(attendees.eventId, eventId))
    : await db.select({ checkedIn: attendees.checkedIn }).from(attendees);
  const total = rows.length;
  const checkedInCount = rows.filter(r => r.checkedIn).length;
  return { total, checkedIn: checkedInCount, notCheckedIn: total - checkedInCount };
}

// Legacy boolean wrapper kept for backward compatibility
export async function checkInAttendee(qrCode: string): Promise<boolean> {
  const result = await checkInAttendeeByQr(qrCode);
  return result.status === "success";
}

// ─── CMS Settings ─────────────────────────────────────────────────────────────
export async function getCmsSetting(key: string): Promise<any> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(cmsSettings).where(eq(cmsSettings.key, key)).limit(1);
  return result[0]?.value ?? null;
}

export async function setCmsSetting(key: string, value: any): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(cmsSettings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}

export async function getAllCmsSettings(): Promise<CmsSetting[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(cmsSettings);
}

export async function getOrderById(id: number): Promise<Order | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result[0];
}

export async function updateOrderEmailSent(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(orders)
    .set({ emailSent: true, emailSentAt: new Date() } as any)
    .where(eq(orders.id, id));
}

export async function updateOrderSmsSent(
  id: number,
  channel: "whatsapp" | "sms"
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(orders)
    .set({ smsSent: true, smsSentAt: new Date(), smsChannel: channel } as any)
    .where(eq(orders.id, id));
}

export async function getOrderDeliveryStatus(
  id: number
): Promise<{ emailSent: boolean; smsSent: boolean; smsChannel: string | null; guestPhone: string | null } | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db
    .select({
      emailSent: orders.emailSent,
      smsSent: orders.smsSent,
      smsChannel: orders.smsChannel,
      guestPhone: orders.guestPhone,
    })
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  if (!rows[0]) return undefined;
  const r = rows[0];
  return {
    emailSent: r.emailSent ?? false,
    smsSent: r.smsSent ?? false,
    smsChannel: r.smsChannel ?? null,
    guestPhone: r.guestPhone ?? null,
  };
}

export async function getVenueById(id: number): Promise<Venue | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(venues).where(eq(venues.id, id)).limit(1);
  return result[0];
}

export async function updateOrderThawaniSession(orderId: number, sessionId: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(orders).set({ thawaniSessionId: sessionId } as any).where(eq(orders.id, orderId));
}

// ─── Autocomplete & Recommendations ──────────────────────────────────────────

export interface AutocompleteSuggestion {
  type: "event" | "artist" | "venue" | "city" | "category" | "date";
  label: string;
  labelAr?: string;
  slug?: string;
  imageUrl?: string;
  meta?: string;
}

const CITIES_EN = ["Muscat", "Salalah", "Sohar", "Nizwa", "Sur", "Duqm", "Khasab", "Ibri"];
const CITIES_AR = ["مسقط", "صلالة", "صحار", "نزوى", "صور", "الدقم", "خصب", "عبري"];
const CATEGORIES_EN = ["Music", "Nightlife", "Family", "Comedy", "Food & Drink", "Cultural", "Sports", "Festival", "Arts"];
const CATEGORIES_AR = ["موسيقى", "حياة ليلية", "عائلي", "كوميديا", "طعام وشراب", "ثقافي", "رياضة", "مهرجان", "فنون"];

export async function getAutocompleteSuggestions(
  query: string,
  limit = 10
): Promise<AutocompleteSuggestion[]> {
  const db = await getDb();
  const q = query.trim().toLowerCase();
  if (!q || q.length < 1) return [];

  const suggestions: AutocompleteSuggestion[] = [];

  // 1. Events — match title, titleAr, venueName, artistLineup
  if (db) {
    const eventRows = await db.select({
      id: events.id,
      title: events.title,
      titleAr: events.titleAr,
      slug: events.slug,
      imageUrl: events.imageUrl,
      date: events.date,
      city: events.city,
      category: events.category,
      artistLineup: events.artistLineup,
    }).from(events)
      .where(and(
        or(eq(events.status, "upcoming"), eq(events.status, "live")),
        or(
          like(events.title, `%${query}%`),
          like(events.titleAr, `%${query}%`),
          like(events.venueName, `%${query}%`),
          like(events.artistLineup, `%${query}%`),
          like(events.tags, `%${query}%`)
        )
      ))
      .orderBy(desc(events.ticketsSold))
      .limit(5);

    for (const e of eventRows) {
      suggestions.push({
        type: "event",
        label: e.title,
        labelAr: e.titleAr ?? undefined,
        slug: e.slug,
        imageUrl: e.imageUrl ?? undefined,
        meta: e.city,
      });
    }

    // 2. Venues — match name, nameAr, city
    const venueRows = await db.select({
      id: venues.id,
      name: venues.name,
      nameAr: venues.nameAr,
      slug: venues.slug,
      imageUrl: venues.imageUrl,
      city: venues.city,
    }).from(venues)
      .where(and(
        eq(venues.isActive, true),
        or(
          like(venues.name, `%${query}%`),
          like(venues.nameAr, `%${query}%`),
          like(venues.city, `%${query}%`)
        )
      ))
      .limit(3);

    for (const v of venueRows) {
      suggestions.push({
        type: "venue",
        label: v.name,
        labelAr: v.nameAr ?? undefined,
        slug: v.slug,
        imageUrl: v.imageUrl ?? undefined,
        meta: v.city,
      });
    }
  }

  // 3. Cities — match static list
  for (let i = 0; i < CITIES_EN.length; i++) {
    if (
      CITIES_EN[i].toLowerCase().includes(q) ||
      CITIES_AR[i].includes(query)
    ) {
      suggestions.push({
        type: "city",
        label: CITIES_EN[i],
        labelAr: CITIES_AR[i],
      });
    }
  }

  // 4. Categories — match static list
  for (let i = 0; i < CATEGORIES_EN.length; i++) {
    if (
      CATEGORIES_EN[i].toLowerCase().includes(q) ||
      CATEGORIES_AR[i].includes(query)
    ) {
      suggestions.push({
        type: "category",
        label: CATEGORIES_EN[i],
        labelAr: CATEGORIES_AR[i],
      });
    }
  }

  // Deduplicate by label+type and return top N
  const seen = new Set<string>();
  const deduped: AutocompleteSuggestion[] = [];
  for (const s of suggestions) {
    const key = `${s.type}:${s.label}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(s);
    }
  }
  return deduped.slice(0, limit);
}

// ─── Trending events (most tickets sold, upcoming) ────────────────────────────
export async function getTrendingEvents(limit = 6): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, new Date())
    ))
    .orderBy(desc(events.ticketsSold))
    .limit(limit);
}

// ─── Personalized recommendations (based on user's past orders) ───────────────
export async function getPersonalizedEvents(userId: number, limit = 6): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];

  // Get categories and cities from user's past paid orders
  const pastOrders = await db.select({
    eventId: orders.eventId,
  }).from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.status, "paid")))
    .limit(20);

  if (pastOrders.length === 0) return getTrendingEvents(limit);

  const pastEventIds = pastOrders.map((o) => o.eventId).filter(Boolean) as number[];

  // Get categories/cities from those events
  const pastEvents = await db.select({
    category: events.category,
    city: events.city,
  }).from(events)
    .where(sql`${events.id} IN (${sql.join(pastEventIds.map((id) => sql`${id}`), sql`, `)})`)
    .limit(20);

  const categories = Array.from(new Set(pastEvents.map((e) => e.category).filter(Boolean)));
  const cities = Array.from(new Set(pastEvents.map((e) => e.city).filter(Boolean)));

  if (categories.length === 0) return getTrendingEvents(limit);

  const catConditions = categories.map((c) => sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY(${c}))`);
  const cityConditions = cities.map((c) => eq(events.city, c!));

  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, new Date()),
      sql`${events.id} NOT IN (${sql.join(pastEventIds.map((id) => sql`${id}`), sql`, `)})`,
      or(
        catConditions.length > 0 ? or(...catConditions) : sql`1=0`,
        cityConditions.length > 0 ? or(...cityConditions) : sql`1=0`
      )
    ))
    .orderBy(desc(events.ticketsSold))
    .limit(limit);
}

// ─── Festival events ──────────────────────────────────────────────────────────
export async function getFestivalEvents(limit = 6): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, new Date()),
      or(
        sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY('Festival'))`,
        sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY('Cultural'))`,
        like(events.title, "%Festival%"),
        like(events.title, "%Fest%"),
        like(events.tags, "%festival%"),
        like(events.tags, "%vision 2040%")
      )
    ))
    .orderBy(asc(events.date))
    .limit(limit);
}

// ─── This weekend in a city ───────────────────────────────────────────────────
export async function getWeekendEventsByCity(city = "Muscat", limit = 6): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const dayOfWeek = now.getDay();
  const daysUntilFriday = (5 - dayOfWeek + 7) % 7;
  const friday = new Date(now);
  friday.setDate(now.getDate() + daysUntilFriday);
  friday.setHours(0, 0, 0, 0);
  const sunday = new Date(friday);
  sunday.setDate(friday.getDate() + 2);
  sunday.setHours(23, 59, 59, 999);
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      eq(events.city, city),
      gte(events.date, friday),
      lte(events.date, sunday)
    ))
    .orderBy(asc(events.date))
    .limit(limit);
}

// ─── Similar events (same category OR same venue, exclude current) ────────────
export async function getSimilarEvents(
  eventId: number,
  category: string,
  venueId: number | null,
  limit = 4
): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const conditions = [
    sql`${events.id} != ${eventId}`,
    or(eq(events.status, "upcoming"), eq(events.status, "live")),
    gte(events.date, new Date()),
  ];
  const matchConditions = [sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY(${category}))`];
  if (venueId) matchConditions.push(eq(events.venueId, venueId));
  conditions.push(or(...matchConditions));
  return db.select().from(events)
    .where(and(...conditions))
    .orderBy(desc(events.ticketsSold))
    .limit(limit);
}

// ─── Popular this month ───────────────────────────────────────────────────────
export async function getPopularThisMonth(limit = 6): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59);
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, monthStart),
      lte(events.date, monthEnd)
    ))
    .orderBy(desc(events.ticketsSold))
    .limit(limit);
}

// ─── Related searches (popular categories + cities) ───────────────────────────
export async function getRelatedSearchTerms(query: string): Promise<string[]> {
  const db = await getDb();
  if (!db) return [];
  const q = query.trim().toLowerCase();

  // Find events matching the query and extract their categories and cities
  const rows = await db.select({
    category: events.category,
    city: events.city,
  }).from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      or(like(events.title, `%${query}%`), like(events.tags, `%${query}%`))
    ))
    .limit(20);

  const termsSet = new Set<string>();
  for (const r of rows) {
    if (r.category) termsSet.add(r.category);
    if (r.city) termsSet.add(r.city);
  }

  // Also add popular static terms related to query
  const popularTerms = ["Muscat Concerts", "Salalah Festival", "Vision 2040", "Family Events", "Nightlife Oman", "Cultural Shows"];
  for (const t of popularTerms) {
    if (t.toLowerCase().includes(q) || q.includes(t.toLowerCase().split(" ")[0].toLowerCase())) {
      termsSet.add(t);
    }
  }

  return Array.from(termsSet).slice(0, 8);
}

// ─── Highlighted Events This Week ─────────────────────────────────────────────
export async function getHighlightedThisWeek(limit = 8): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const weekEnd = new Date(now);
  weekEnd.setDate(now.getDate() + 7);
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, now),
      lte(events.date, weekEnd)
    ))
    .orderBy(desc(events.ticketsSold), asc(events.date))
    .limit(limit);
}

// ─── Highlighted Events This Month ────────────────────────────────────────────
export async function getHighlightedThisMonth(limit = 8): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const now = new Date();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return db.select().from(events)
    .where(and(
      or(eq(events.status, "upcoming"), eq(events.status, "live")),
      gte(events.date, now),
      lte(events.date, monthEnd)
    ))
    .orderBy(desc(events.ticketsSold), asc(events.date))
    .limit(limit);
}

// ─── Filter-Based Recommendations ─────────────────────────────────────────────
export async function getFilterBasedEvents(
  category?: string | null,
  city?: string | null,
  excludeIds: number[] = [],
  limit = 6
): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const conditions = [or(eq(events.status, "upcoming"), eq(events.status, "live"))];
  if (category) conditions.push(sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY(${category}))`);
  if (city) conditions.push(eq(events.city, city));
  const rows = await db.select().from(events)
    .where(and(...conditions))
    .orderBy(desc(events.ticketsSold), asc(events.date))
    .limit(limit + excludeIds.length);
  return rows.filter(e => !excludeIds.includes(e.id)).slice(0, limit);
}

// ─── Related Festivals ─────────────────────────────────────────────────────────
export async function getRelatedFestivals(
  excludeEventId: number,
  city?: string | null,
  limit = 4
): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  const conditions = [
    or(eq(events.status, "upcoming"), eq(events.status, "live")),
    sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY('Festival'))`,
  ];
  const rows = await db.select().from(events)
    .where(and(...conditions))
    .orderBy(desc(events.ticketsSold), asc(events.date))
    .limit(limit + 1);
  return rows.filter(e => e.id !== excludeEventId).slice(0, limit);
}

// ─── My Tickets (user order history) ──────────────────────────────────────────
export interface MyOrderItem {
  tierId: number;
  tierName: string | null;
  quantity: number;
  unitPrice: string;
  subtotal: string;
}

export interface MyAttendee {
  id: number;
  qrCode: string;
  name: string | null;
  email: string | null;
  checkedIn: boolean;
  tierName: string | null;
}

export interface MyOrder {
  id: number;
  reference: string;
  eventId: number;
  eventTitle: string;
  eventTitleAr: string | null;
  eventSlug: string;
  eventDate: Date;
  eventEndDate: Date | null;
  eventImageUrl: string | null;
  venueName: string | null;
  venueCity: string | null;
  subtotal: string;
  discountAmount: string;
  total: string;
  currency: string;
  status: "pending" | "paid" | "cancelled" | "refunded";
  paymentMethod: string | null;
  emailSent: boolean;
  reminderEnabled: boolean;
  scheduleCronTaskUid: string | null;
  createdAt: Date;
  items: MyOrderItem[];
  attendees: MyAttendee[];
}

export async function getMyOrders(userId: number): Promise<MyOrder[]> {
  const db = await getDb();
  if (!db) return [];

  const rows = await db
    .select({
      orderId: orders.id,
      reference: orders.reference,
      eventId: orders.eventId,
      eventTitle: events.title,
      eventTitleAr: events.titleAr,
      eventSlug: events.slug,
      eventDate: events.date,
      eventEndDate: events.endDate,
      eventImageUrl: events.imageUrl,
      venueName: venues.name,
      venueCity: venues.city,
      subtotal: orders.subtotal,
      discountAmount: orders.discountAmount,
      total: orders.total,
      currency: orders.currency,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      emailSent: orders.emailSent,
      reminderEnabled: orders.reminderEnabled,
      scheduleCronTaskUid: orders.scheduleCronTaskUid,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(events, eq(orders.eventId, events.id))
    .leftJoin(venues, eq(events.venueId, venues.id))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));

  if (rows.length === 0) return [];

  const orderIds = rows.map((r) => r.orderId);
  const idList = sql`(${sql.join(orderIds.map((id) => sql`${id}`), sql`, `)})`;

  const items = await db
    .select()
    .from(orderItems)
    .where(sql`${orderItems.orderId} IN ${idList}`);

  const attendeeRows = await db
    .select({
      id: attendees.id,
      orderId: attendees.orderId,
      qrCode: attendees.qrCode,
      name: attendees.name,
      email: attendees.email,
      checkedIn: attendees.checkedIn,
      tierName: ticketTiers.name,
    })
    .from(attendees)
    .leftJoin(ticketTiers, eq(attendees.tierId, ticketTiers.id))
    .where(sql`${attendees.orderId} IN ${idList}`);

  const itemsByOrder = new Map<number, MyOrderItem[]>();
  for (const item of items) {
    if (!itemsByOrder.has(item.orderId)) itemsByOrder.set(item.orderId, []);
    itemsByOrder.get(item.orderId)!.push({
      tierId: item.tierId,
      tierName: item.tierName ?? null,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    });
  }

  const attendeesByOrder = new Map<number, MyAttendee[]>();
  for (const a of attendeeRows) {
    if (!attendeesByOrder.has(a.orderId)) attendeesByOrder.set(a.orderId, []);
    attendeesByOrder.get(a.orderId)!.push({
      id: a.id,
      qrCode: a.qrCode,
      name: a.name ?? null,
      email: a.email ?? null,
      checkedIn: a.checkedIn ?? false,
      tierName: a.tierName ?? null,
    });
  }

  return rows.map((r) => ({
    id: r.orderId,
    reference: r.reference,
    eventId: r.eventId,
    eventTitle: r.eventTitle,
    eventTitleAr: r.eventTitleAr ?? null,
    eventSlug: r.eventSlug,
    eventDate: r.eventDate,
    eventEndDate: r.eventEndDate ?? null,
    eventImageUrl: r.eventImageUrl ?? null,
    venueName: r.venueName ?? null,
    venueCity: r.venueCity ?? null,
    subtotal: r.subtotal,
    discountAmount: r.discountAmount ?? "0",
    total: r.total,
    currency: r.currency ?? "OMR",
    status: (r.status ?? "pending") as MyOrder["status"],
    paymentMethod: r.paymentMethod ?? null,
    emailSent: r.emailSent ?? false,
    reminderEnabled: r.reminderEnabled ?? false,
    scheduleCronTaskUid: r.scheduleCronTaskUid ?? null,
    createdAt: r.createdAt,
    items: itemsByOrder.get(r.orderId) ?? [],
    attendees: attendeesByOrder.get(r.orderId) ?? [],
  }));
}

// ─── Push Broadcast History ───────────────────────────────────────────────────

export async function insertPushBroadcast(
  data: InsertPushBroadcast
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(pushBroadcasts).values(data);
  return (result[0] as any).insertId as number;
}

export async function listPushBroadcasts(
  limit = 50,
  offset = 0
): Promise<PushBroadcast[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(pushBroadcasts)
    .orderBy(desc(pushBroadcasts.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function countPushBroadcasts(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(pushBroadcasts);
  return Number(rows[0]?.count ?? 0);
}

// ─── Investor Enquiries ────────────────────────────────────────────────────────
export async function insertInvestorEnquiry(
  data: InsertInvestorEnquiry
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(investorEnquiries).values(data);
  return (result[0] as any).insertId as number;
}

export async function listInvestorEnquiries(
  limit = 50,
  offset = 0
): Promise<InvestorEnquiry[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(investorEnquiries)
    .orderBy(desc(investorEnquiries.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function countInvestorEnquiries(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(investorEnquiries);
  return Number(rows[0]?.count ?? 0);
}
// ─── In-App Notifications ─────────────────────────────────────────────────────
// ─── Notification helpers (broadcast + recipients model) ─────────────────────

/** Create a notification row and fan out recipients. Returns the new notification id. */
export async function createNotificationBroadcast(
  data: InsertNotification,
  recipientUserIds: number[]
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(notifications).values({
    ...data,
    sentAt: new Date(),
  });
  const notifId = (result[0] as any).insertId as number;
  if (recipientUserIds.length > 0) {
    await db.insert(notificationRecipients).values(
      recipientUserIds.map((userId) => ({ notificationId: notifId, userId }))
    );
  }
  return notifId;
}

/** Get notifications for a user via the recipients join, with read state. */
export async function getNotificationsForUser(
  userId: number,
  limit = 30,
  offset = 0
): Promise<Array<Notification & { isRead: boolean }>> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: notifications.id,
      title: notifications.title,
      message: notifications.message,
      type: notifications.type,
      linkUrl: notifications.linkUrl,
      eventId: notifications.eventId,
      orderId: notifications.orderId,
      createdByAdminId: notifications.createdByAdminId,
      createdAt: notifications.createdAt,
      sentAt: notifications.sentAt,
      isRead: sql<boolean>`CASE WHEN ${notificationRecipients.readAt} IS NOT NULL THEN TRUE ELSE FALSE END`,
    })
    .from(notificationRecipients)
    .innerJoin(notifications, eq(notificationRecipients.notificationId, notifications.id))
    .where(eq(notificationRecipients.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);
  return rows.map((r) => ({ ...r, isRead: Boolean(r.isRead) }));
}

export async function getUnreadNotificationCount(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(notificationRecipients)
    .where(and(eq(notificationRecipients.userId, userId), isNull(notificationRecipients.readAt)));
  return Number(rows[0]?.count ?? 0);
}

export async function markNotificationRead(notificationId: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notificationRecipients)
    .set({ readAt: new Date() })
    .where(and(
      eq(notificationRecipients.notificationId, notificationId),
      eq(notificationRecipients.userId, userId),
      isNull(notificationRecipients.readAt)
    ));
}

export async function markAllNotificationsRead(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(notificationRecipients)
    .set({ readAt: new Date() })
    .where(and(eq(notificationRecipients.userId, userId), isNull(notificationRecipients.readAt)));
}

/** Get all sent notifications with recipient count (for admin history). */
export async function listSentNotifications(
  limit = 50,
  offset = 0
): Promise<Array<Notification & { recipientCount: number }>> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: notifications.id,
      title: notifications.title,
      message: notifications.message,
      type: notifications.type,
      linkUrl: notifications.linkUrl,
      eventId: notifications.eventId,
      orderId: notifications.orderId,
      createdByAdminId: notifications.createdByAdminId,
      createdAt: notifications.createdAt,
      sentAt: notifications.sentAt,
      recipientCount: sql<number>`count(${notificationRecipients.id})`,
    })
    .from(notifications)
    .leftJoin(notificationRecipients, eq(notificationRecipients.notificationId, notifications.id))
    .groupBy(notifications.id)
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);
  return rows.map((r) => ({ ...r, recipientCount: Number(r.recipientCount) }));
}

/** Legacy compat: broadcast to all users (used by old broadcastInApp procedure). */
export async function insertNotificationsForAllUsers(
  data: InsertNotification
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const allUsers = await db.select({ id: users.id }).from(users);
  if (allUsers.length === 0) return 0;
  return createNotificationBroadcast(data, allUsers.map((u) => u.id));
}

// ─── Organizer Enquiries ──────────────────────────────────────────────────────
export async function insertOrganizerEnquiry(
  data: InsertOrganizerEnquiry
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(organizerEnquiries).values(data);
  return (result[0] as any).insertId as number;
}
export async function listOrganizerEnquiries(
  limit = 50,
  offset = 0
): Promise<OrganizerEnquiry[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(organizerEnquiries)
    .orderBy(desc(organizerEnquiries.createdAt))
    .limit(limit)
    .offset(offset);
}
export async function countOrganizerEnquiries(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(organizerEnquiries);
  return Number(rows[0]?.count ?? 0);
}
export async function updateOrganizerEnquiryStatus(
  id: number,
  status: OrganizerEnquiry["status"]
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(organizerEnquiries)
    .set({ status })
    .where(eq(organizerEnquiries.id, id));
}

// ─── PayPal Orders ────────────────────────────────────────────────────────────
export async function createPaypalOrder(data: {
  orderId: number;
  paypalOrderId: string;
  amount: number;
  currency?: string;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(paypalOrders).values({
    orderId: data.orderId,
    paypalOrderId: data.paypalOrderId,
    amount: String(data.amount),
    currency: data.currency ?? "USD",
    status: "created",
  } as any);
  return (result[0] as any).insertId;
}

export async function getPaypalOrderByPaypalId(paypalOrderId: string): Promise<PaypalOrder | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(paypalOrders)
    .where(eq(paypalOrders.paypalOrderId, paypalOrderId))
    .limit(1);
  return result[0];
}

export async function updatePaypalOrderStatus(
  paypalOrderId: string,
  status: PaypalOrder["status"],
  captureId?: string
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const updateData: Record<string, unknown> = { status };
  if (captureId) updateData.captureId = captureId;
  if (status === "captured") updateData.capturedAt = new Date();
  await db
    .update(paypalOrders)
    .set(updateData as any)
    .where(eq(paypalOrders.paypalOrderId, paypalOrderId));
}

// ── PayPal Admin ─────────────────────────────────────────────────────────────
export async function getPayPalOrdersAdmin(opts?: {
  status?: PaypalOrder["status"];
  paypalOrderId?: string;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return { rows: [], total: 0 };
  const { status, paypalOrderId, limit = 50, offset = 0 } = opts ?? {};
  const conditions: ReturnType<typeof eq>[] = [];
  if (status) conditions.push(eq(paypalOrders.status, status));
  if (paypalOrderId) conditions.push(eq(paypalOrders.paypalOrderId, paypalOrderId));

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id: paypalOrders.id,
        orderId: paypalOrders.orderId,
        paypalOrderId: paypalOrders.paypalOrderId,
        status: paypalOrders.status,
        amount: paypalOrders.amount,
        currency: paypalOrders.currency,
        captureId: paypalOrders.captureId,
        createdAt: paypalOrders.createdAt,
        capturedAt: paypalOrders.capturedAt,
        orderReference: orders.reference,
        orderTotal: orders.total,
        orderStatus: orders.status,
        guestName: orders.guestName,
        guestEmail: orders.guestEmail,
        eventTitle: events.title,
      })
      .from(paypalOrders)
      .leftJoin(orders, eq(paypalOrders.orderId, orders.id))
      .leftJoin(events, eq(orders.eventId, events.id))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(paypalOrders.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(paypalOrders)
      .where(conditions.length ? and(...conditions) : undefined),
  ]);

  return { rows, total: Number(countRows[0]?.count ?? 0) };
}

// ─── Category event counts ────────────────────────────────────────────────────
/**
 * Returns a map of { [categorySlug]: count } for all upcoming/live events.
 * Uses JSON_CONTAINS to match both the legacy `category` column and the
 * multi-category `categories` JSON array column.
 */
export async function getCategoryEventCounts(
  categoryList: string[]
): Promise<Record<string, number>> {
  if (categoryList.length === 0) return {};
  const db = await getDb();
  if (!db) return {};

  const now = new Date();
  const results: Record<string, number> = {};

  await Promise.all(
    categoryList.map(async (cat) => {
      const rows = await db
        .select({ count: sql<number>`count(*)` })
        .from(events)
        .where(
          and(
            gte(events.date, now),
            or(eq(events.status, "upcoming"), eq(events.status, "live")),
            sql`JSON_CONTAINS(COALESCE(${events.categories}, JSON_ARRAY(${events.category})), JSON_ARRAY(${cat}))`
          )
        );
      results[cat] = Number(rows[0]?.count ?? 0);
    })
  );

  return results;
}

// ─── Happening Tonight (same calendar day, any timezone offset ±4h) ──────────
/**
 * Returns upcoming/live events whose start date falls on today's calendar date
 * in the Asia/Muscat timezone (UTC+4). Uses a ±4-hour window around midnight
 * to stay server-timezone-agnostic.
 */
export async function getTonightEvents(limit = 6): Promise<Event[]> {
  const db = await getDb();
  if (!db) return [];
  // Compute today's start and end in Muscat time (UTC+4)
  const now = new Date();
  const muscatOffset = 4 * 60 * 60 * 1000; // +4h in ms
  const muscatNow = new Date(now.getTime() + muscatOffset);
  const dayStart = new Date(
    Date.UTC(muscatNow.getUTCFullYear(), muscatNow.getUTCMonth(), muscatNow.getUTCDate(), 0, 0, 0) - muscatOffset
  );
  const dayEnd = new Date(
    Date.UTC(muscatNow.getUTCFullYear(), muscatNow.getUTCMonth(), muscatNow.getUTCDate(), 23, 59, 59) - muscatOffset
  );
  return db
    .select()
    .from(events)
    .where(
      and(
        or(eq(events.status, "upcoming"), eq(events.status, "live")),
        gte(events.date, dayStart),
        lte(events.date, dayEnd)
      )
    )
    .orderBy(asc(events.date))
    .limit(limit);
}

// ─── Waitlist ───────────────────────────────────────────────────────────
export async function joinWaitlist(data: { eventId: number; tierId?: number; email: string; name?: string; phone?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const existing = await db
    .select({ id: waitlistEntries.id })
    .from(waitlistEntries)
    .where(
      and(
        eq(waitlistEntries.eventId, data.eventId),
        eq(waitlistEntries.email, data.email),
        data.tierId ? eq(waitlistEntries.tierId, data.tierId) : isNull(waitlistEntries.tierId)
      )
    )
    .limit(1);
  if (existing.length > 0) return { alreadyJoined: true, id: existing[0].id };
  const [result] = await db.insert(waitlistEntries).values({
    eventId: data.eventId,
    tierId: data.tierId ?? null,
    email: data.email,
    name: data.name ?? null,
    phone: data.phone ?? null,
  });
  return { alreadyJoined: false, id: (result as any).insertId };
}

export async function getWaitlistCount(eventId: number, tierId?: number) {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(waitlistEntries)
    .where(
      and(
        eq(waitlistEntries.eventId, eventId),
        tierId ? eq(waitlistEntries.tierId, tierId) : undefined
      )
    );
  return Number(rows[0]?.count ?? 0);
}

export async function getWaitlistEntries(eventId: number): Promise<WaitlistEntry[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(waitlistEntries)
    .where(eq(waitlistEntries.eventId, eventId))
    .orderBy(asc(waitlistEntries.createdAt));
}

export async function markWaitlistNotified(ids: number[]) {
  if (ids.length === 0) return;
  const db = await getDb();
  if (!db) return;
  await db
    .update(waitlistEntries)
    .set({ notifiedAt: new Date() })
    .where(inArray(waitlistEntries.id, ids));
}

// ─── Contact Submissions ──────────────────────────────────────────────────────
export async function insertContactSubmission(
  data: InsertContactSubmission
): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(contactSubmissions).values(data);
  return (result[0] as any).insertId as number;
}

// Payment state and inventory must commit together. These transactions require
// transactional MySQL tables (InnoDB); never fall back to independent updates.
export type CheckoutInput = {
  eventId: number; guestName: string; guestEmail: string; guestPhone: string;
  items: { tierId: number; quantity: number }[]; promoCode?: string;
  utmSource?: string; utmMedium?: string; utmCampaign?: string; utmContent?: string;
};
export async function createCheckoutOrder(input: CheckoutInput, userId?: number) {
  const { assertCheckoutEnabled, assertEventOnSale, assertTierOnSale } = await import("./paymentIntegrity");
  const { TRPCError } = await import("@trpc/server");
  const { nanoid } = await import("nanoid");
  assertCheckoutEnabled();
  if (!input.items.length || new Set(input.items.map(i => i.tierId)).size !== input.items.length) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Select distinct ticket tiers" });
  }
  const conn = await getDb();
  if (!conn) throw new Error("DB not available");
  return conn.transaction(async tx => {
    const [event] = await tx.select().from(events).where(eq(events.id, input.eventId)).for("update");
    assertEventOnSale(event);
    const resolved = [];
    let subtotalBaisas = 0;
    // Stable lock order also serializes competing confirmations for the event.
    for (const item of [...input.items].sort((a, b) => a.tierId - b.tierId)) {
      const [tier] = await tx.select().from(ticketTiers).where(eq(ticketTiers.id, item.tierId)).for("update");
      assertTierOnSale(tier, input.eventId, item.quantity);
      const unitBaisas = Math.round(Number(tier.price) * 1000);
      subtotalBaisas += unitBaisas * item.quantity;
      resolved.push({ ...item, tierName: tier.name, unitPrice: (unitBaisas / 1000).toFixed(3), subtotal: (unitBaisas * item.quantity / 1000).toFixed(3) });
    }
    const qty = resolved.reduce((sum, item) => sum + item.quantity, 0);
    if (event.totalCapacity !== null && (event.ticketsSold ?? 0) + qty > event.totalCapacity) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Event capacity exceeded" });
    }
    let discountBaisas = 0;
    let promo: PromoCode | undefined;
    if (input.promoCode) {
      [promo] = await tx.select().from(promoCodes).where(eq(promoCodes.code, input.promoCode.toUpperCase())).for("update");
      const now = new Date();
      if (!promo || !promo.isActive || (promo.eventId !== null && promo.eventId !== event.id) ||
          (promo.validFrom && promo.validFrom > now) || (promo.validUntil && promo.validUntil < now) ||
          (promo.maxUses !== null && (promo.usedCount ?? 0) >= promo.maxUses) ||
          !Number.isFinite(Number(promo.discountValue)) || Number(promo.discountValue) < 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid or expired promo code" });
      }
      discountBaisas = Math.min(subtotalBaisas, promo.discountType === "percent"
        ? Math.round(subtotalBaisas * Number(promo.discountValue) / 100)
        : Math.round(Number(promo.discountValue) * 1000));
    }
    const totalBaisas = subtotalBaisas - discountBaisas;
    // Free orders need a separate issuance workflow; they cannot claim payment.
    if (!Number.isSafeInteger(totalBaisas) || totalBaisas < 100 || totalBaisas > 9999999999) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Unsupported checkout total" });
    }
    const reference = `OE-${nanoid(8).toUpperCase()}`;
    const [insert] = await tx.insert(orders).values({
      reference, eventId: event.id, userId, guestName: input.guestName, guestEmail: input.guestEmail,
      guestPhone: input.guestPhone, status: "pending", currency: "OMR", promoCodeId: promo?.id,
      promoCode: promo?.code, subtotal: (subtotalBaisas / 1000).toFixed(3),
      discountAmount: (discountBaisas / 1000).toFixed(3), total: (totalBaisas / 1000).toFixed(3),
      utmSource: input.utmSource, utmMedium: input.utmMedium, utmCampaign: input.utmCampaign, utmContent: input.utmContent,
    });
    const orderId = insert.insertId;
    for (const item of resolved) {
      const [insertItem] = await tx.insert(orderItems).values({ orderId, ...item });
      for (let i = 0; i < item.quantity; i++) {
        await tx.insert(attendees).values({ orderId, orderItemId: insertItem.insertId, eventId: event.id,
          tierId: item.tierId, qrCode: `QR-${nanoid(16).toUpperCase()}`, name: input.guestName, email: input.guestEmail });
      }
    }
    return { orderId, reference, total: totalBaisas / 1000, subtotal: subtotalBaisas / 1000, discountAmount: discountBaisas / 1000 };
  });
}

export async function bindPaymentSession<T extends { sessionId: string; amount?: number }>(
  orderId: number, provider: "thawani" | "paypal", create: (order: Order, signal: AbortSignal) => Promise<T>
): Promise<T> {
  const { assertCheckoutEnabled, assertEventOnSale, assertTierOnSale } = await import("./paymentIntegrity");
  const { TRPCError } = await import("@trpc/server");
  assertCheckoutEnabled();
  const conn = await getDb();
  if (!conn) throw new Error("DB not available");
  return conn.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order || order.status !== "pending" || order.paymentMethod || order.thawaniSessionId) {
      throw new TRPCError({ code: "CONFLICT", message: "Order already has a payment attempt or is not pending" });
    }
    // Legacy PayPal rows must not allow a second provider to be bound.
    const existing = await tx.select().from(paypalOrders).where(eq(paypalOrders.orderId, orderId));
    if (existing.length) throw new TRPCError({ code: "CONFLICT", message: "Order already has a PayPal attempt" });
    const [event] = await tx.select().from(events).where(eq(events.id, order.eventId));
    assertEventOnSale(event);
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    if (!items.length) throw new Error("Order has no tickets");
    for (const item of items.sort((a, b) => a.tierId - b.tierId)) {
      const [tier] = await tx.select().from(ticketTiers).where(eq(ticketTiers.id, item.tierId));
      assertTierOnSale(tier, order.eventId, item.quantity);
    }
    const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
    if (event.totalCapacity !== null && (event.ticketsSold ?? 0) + quantity > event.totalCapacity) {
      throw new TRPCError({ code: "CONFLICT", message: "Event capacity exceeded" });
    }
    const result = await create(order, AbortSignal.timeout(15_000));
    if (!result.sessionId || result.sessionId.startsWith("sim_")) throw new Error("Invalid provider session");
    if (provider === "paypal") {
      if (!Number.isFinite(result.amount) || result.amount! <= 0) throw new Error("Invalid provider amount");
      await tx.insert(paypalOrders).values({ orderId, paypalOrderId: result.sessionId, amount: String(result.amount), currency: "USD", status: "created" });
    }
    await tx.update(orders).set({ paymentMethod: provider, ...(provider === "thawani" ? { thawaniSessionId: result.sessionId } : {}) }).where(eq(orders.id, orderId));
    return result;
  });
}

export async function confirmVerifiedPayment(orderId: number, evidence: import("./paymentIntegrity").PaymentEvidence) {
  const { assertCheckoutEnabled, assertEventOnSale, assertTierOnSale, assertThawaniAssociation, assertPaypalAssociation } = await import("./paymentIntegrity");
  const { TRPCError } = await import("@trpc/server");
  assertCheckoutEnabled();
  const conn = await getDb();
  if (!conn) throw new Error("DB not available");
  return conn.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order || evidence.orderReference !== order.reference) throw new Error("Order evidence mismatch");
    if (evidence.provider === "thawani") {
      assertThawaniAssociation(order, evidence.sessionId);
      if (evidence.amount !== Math.round(Number(order.total) * 1000) || evidence.currency !== "OMR" || evidence.paymentReference !== evidence.sessionId) throw new Error("Payment amount mismatch");
    } else {
      const [payment] = await tx.select().from(paypalOrders).where(eq(paypalOrders.paypalOrderId, evidence.sessionId)).for("update");
      assertPaypalAssociation(order, payment, evidence.sessionId);
      if (evidence.amount !== Math.round(Number(payment.amount) * 100) || evidence.currency !== payment.currency || !evidence.paymentReference.startsWith("paypal:")) throw new Error("Payment amount mismatch");
    }
    if (order.status === "paid" && order.paymentReference === evidence.paymentReference) return { alreadyPaid: true };
    if (order.status !== "pending") throw new TRPCError({ code: "CONFLICT", message: "Order cannot be confirmed" });
    let promo: PromoCode | undefined;
    if (order.promoCodeId) {
      [promo] = await tx.select().from(promoCodes).where(eq(promoCodes.id, order.promoCodeId)).for("update");
      if (!promo || (promo.maxUses !== null && (promo.usedCount ?? 0) >= promo.maxUses)) {
        throw new TRPCError({ code: "CONFLICT", message: "Promo code limit reached; payment requires reconciliation" });
      }
    }
    const [event] = await tx.select().from(events).where(eq(events.id, order.eventId)).for("update");
    assertEventOnSale(event);
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    if (!items.length) throw new Error("Order has no tickets");
    const quantities = new Map<number, number>();
    for (const item of items) quantities.set(item.tierId, (quantities.get(item.tierId) ?? 0) + item.quantity);
    let totalQuantity = 0;
    for (const [tierId, quantity] of Array.from(quantities.entries()).sort((a, b) => a[0] - b[0])) {
      const [tier] = await tx.select().from(ticketTiers).where(eq(ticketTiers.id, tierId)).for("update");
      assertTierOnSale(tier, event.id, quantity);
      await tx.update(ticketTiers).set({ soldCount: sql`COALESCE(${ticketTiers.soldCount}, 0) + ${quantity}` }).where(eq(ticketTiers.id, tierId));
      totalQuantity += quantity;
    }
    if (event.totalCapacity !== null && (event.ticketsSold ?? 0) + totalQuantity > event.totalCapacity) throw new TRPCError({ code: "CONFLICT", message: "Event capacity exceeded; payment requires reconciliation" });
    await tx.update(events).set({ ticketsSold: sql`COALESCE(${events.ticketsSold}, 0) + ${totalQuantity}` }).where(eq(events.id, event.id));
    if (promo) {
      await tx.update(promoCodes).set({ usedCount: sql`COALESCE(${promoCodes.usedCount}, 0) + 1` }).where(eq(promoCodes.id, promo.id));
    }
    if (evidence.provider === "paypal") {
      await tx.update(paypalOrders).set({ status: "captured", captureId: evidence.paymentReference.slice(7), capturedAt: new Date() }).where(eq(paypalOrders.paypalOrderId, evidence.sessionId));
    }
    await tx.update(orders).set({ status: "paid", paymentMethod: evidence.provider, paymentReference: evidence.paymentReference }).where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
    return { alreadyPaid: false };
  });
}
