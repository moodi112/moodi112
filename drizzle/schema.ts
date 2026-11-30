import {
  boolean,
  customType,
  decimal,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * JSON column that tolerates double-encoded values. Older seed scripts stored
 * arrays as JSON strings (e.g. "[\"Music\"]"), which the driver returns as
 * a string; decode until we reach the real value.
 */
const tolerantJson = <T>(name: string) =>
  customType<{ data: T; driverData: unknown }>({
    dataType: () => "json",
    toDriver: value => JSON.stringify(value),
    fromDriver: value => {
      let v = value;
      for (let i = 0; i < 3 && typeof v === "string"; i++) {
        try {
          v = JSON.parse(v);
        } catch {
          break;
        }
      }
      return v as T;
    },
  })(name);

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Venues ───────────────────────────────────────────────────────────────────
export const venues = mysqlTable("venues", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  nameAr: varchar("name_ar", { length: 255 }),
  description: text("description"),
  descriptionAr: text("description_ar"),
  city: varchar("city", { length: 100 }).notNull().default("Muscat"),
  address: varchar("address", { length: 500 }),
  addressAr: varchar("address_ar", { length: 500 }),
  lat: decimal("lat", { precision: 10, scale: 7 }),
  lng: decimal("lng", { precision: 10, scale: 7 }),
  imageUrl: varchar("image_url", { length: 500 }),
  capacity: int("capacity"),
  amenities: tolerantJson<string[]>("amenities"),
  parkingInfo: text("parking_info"),
  parkingInfoAr: text("parking_info_ar"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Venue = typeof venues.$inferSelect;
export type InsertVenue = typeof venues.$inferInsert;

// ─── Events ───────────────────────────────────────────────────────────────────
export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  titleAr: varchar("title_ar", { length: 255 }),
  tagline: varchar("tagline", { length: 500 }),
  taglineAr: varchar("tagline_ar", { length: 500 }),
  description: text("description"),
  descriptionAr: text("description_ar"),
  category: varchar("category", { length: 100 }).notNull().default("Music"),
  city: varchar("city", { length: 100 }).notNull().default("Muscat"),
  venueId: int("venue_id").references(() => venues.id),
  venueName: varchar("venue_name", { length: 255 }),
  venueNameAr: varchar("venue_name_ar", { length: 255 }),
  venueAddress: varchar("venue_address", { length: 500 }),
  venueLat: decimal("venue_lat", { precision: 10, scale: 7 }),
  venueLng: decimal("venue_lng", { precision: 10, scale: 7 }),
  date: timestamp("date").notNull(),
  endDate: timestamp("end_date"),
  doorsOpen: varchar("doors_open", { length: 20 }),
  imageUrl: varchar("image_url", { length: 500 }),
  videoUrl: varchar("video_url", { length: 500 }),
  galleryUrls: tolerantJson<string[]>("gallery_urls"),
  artistLineup: tolerantJson<{ name: string; role: string }[]>("artist_lineup"),
  schedule: tolerantJson<{ time: string; act: string; actAr?: string }[]>("schedule"),
  whatToExpect: tolerantJson<{ en: string; ar: string }[]>("what_to_expect"),
  dressCode: varchar("dress_code", { length: 255 }),
  dressCodeAr: varchar("dress_code_ar", { length: 255 }),
  agePolicy: varchar("age_policy", { length: 255 }),
  agePolicyAr: varchar("age_policy_ar", { length: 255 }),
  faqs: tolerantJson<{ q: string; a: string; qAr?: string; aAr?: string }[]>("faqs"),
  refundPolicy: text("refund_policy"),
  refundPolicyAr: text("refund_policy_ar"),
  organizerName: varchar("organizer_name", { length: 255 }),
  organizerContact: varchar("organizer_contact", { length: 255 }),
  organizerVerified: boolean("organizer_verified").default(false),
  priceFrom: decimal("price_from", { precision: 10, scale: 3 }).default("0"),
  currency: varchar("currency", { length: 10 }).default("OMR"),
  totalCapacity: int("total_capacity"),
  ticketsSold: int("tickets_sold").default(0),
  isFeatured: boolean("is_featured").default(false),
  isWeekendPick: boolean("is_weekend_pick").default(false),
  isDeal: boolean("is_deal").default(false),
  dealLabel: varchar("deal_label", { length: 100 }),
  isSustainable: boolean("is_sustainable").default(false),
  status: mysqlEnum("status", ["draft", "upcoming", "live", "sold_out", "cancelled", "past"]).default("upcoming"),
  language: mysqlEnum("language", ["en", "ar", "both"]).default("both"),
  categories: tolerantJson<string[]>("categories"),
  tags: tolerantJson<string[]>("tags"),
  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: varchar("meta_description", { length: 500 }),
  avgRating: decimal("avg_rating", { precision: 3, scale: 1 }),
  reviewCount: int("review_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

// ─── Ticket Tiers ─────────────────────────────────────────────────────────────
export const ticketTiers = mysqlTable("ticket_tiers", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("event_id").notNull().references(() => events.id),
  name: varchar("name", { length: 100 }).notNull(),
  nameAr: varchar("name_ar", { length: 100 }),
  description: text("description"),
  descriptionAr: text("description_ar"),
  price: decimal("price", { precision: 10, scale: 3 }).notNull().default("0"),
  currency: varchar("currency", { length: 10 }).default("OMR"),
  totalInventory: int("total_inventory").notNull().default(100),
  soldCount: int("sold_count").default(0),
  maxPerOrder: int("max_per_order").default(10),
  minPerOrder: int("min_per_order").default(1),
  saleStartsAt: timestamp("sale_starts_at"),
  saleEndsAt: timestamp("sale_ends_at"),
  countdownEndsAt: timestamp("countdown_ends_at"),
  sellingFastThreshold: int("selling_fast_threshold").default(20),
  isActive: boolean("is_active").default(true),
  sortOrder: int("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type TicketTier = typeof ticketTiers.$inferSelect;
export type InsertTicketTier = typeof ticketTiers.$inferInsert;

// ─── Promo Codes ──────────────────────────────────────────────────────────────
export const promoCodes = mysqlTable("promo_codes", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("event_id").references(() => events.id),
  code: varchar("code", { length: 50 }).notNull().unique(),
  discountType: mysqlEnum("discount_type", ["percent", "fixed"]).notNull().default("percent"),
  discountValue: decimal("discount_value", { precision: 10, scale: 3 }).notNull(),
  maxUses: int("max_uses"),
  usedCount: int("used_count").default(0),
  validFrom: timestamp("valid_from"),
  validUntil: timestamp("valid_until"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type PromoCode = typeof promoCodes.$inferSelect;

// ─── Orders ───────────────────────────────────────────────────────────────────
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 20 }).notNull().unique(),
  eventId: int("event_id").notNull().references(() => events.id),
  userId: int("user_id").references(() => users.id),
  // Guest checkout fields
  guestName: varchar("guest_name", { length: 255 }),
  guestEmail: varchar("guest_email", { length: 320 }),
  guestPhone: varchar("guest_phone", { length: 50 }),
  promoCodeId: int("promo_code_id").references(() => promoCodes.id),
  promoCode: varchar("promo_code", { length: 50 }),
  subtotal: decimal("subtotal", { precision: 10, scale: 3 }).notNull(),
  discountAmount: decimal("discount_amount", { precision: 10, scale: 3 }).default("0"),
  total: decimal("total", { precision: 10, scale: 3 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("OMR"),
  status: mysqlEnum("status", ["pending", "paid", "cancelled", "refunded"]).default("pending"),
  paymentMethod: varchar("payment_method", { length: 50 }),
  paymentReference: varchar("payment_reference", { length: 255 }),
  utmSource: varchar("utm_source", { length: 100 }),
  utmMedium: varchar("utm_medium", { length: 100 }),
  utmCampaign: varchar("utm_campaign", { length: 100 }),
  utmContent: varchar("utm_content", { length: 100 }),
  thawaniSessionId: varchar("thawani_session_id", { length: 255 }),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  smsSent: boolean("sms_sent").default(false),
  smsSentAt: timestamp("sms_sent_at"),
  /** "whatsapp" | "sms" — which channel was used */
  smsChannel: varchar("sms_channel", { length: 20 }),
  /** Whether the user has enabled 24-hour pre-event reminder */
  reminderEnabled: boolean("reminder_enabled").default(false),
  /** Legacy: Manus Heartbeat task UID (unused; kept so old data imports cleanly) */
  scheduleCronTaskUid: varchar("schedule_cron_task_uid", { length: 65 }),
  /** When the 24-hour reminder was sent (null = not yet). */
  reminderSentAt: timestamp("reminder_sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

// ─── Order Items ──────────────────────────────────────────────────────────────
export const orderItems = mysqlTable("order_items", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id").notNull().references(() => orders.id),
  tierId: int("tier_id").notNull().references(() => ticketTiers.id),
  tierName: varchar("tier_name", { length: 100 }),
  quantity: int("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 3 }).notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 3 }).notNull(),
});

export type OrderItem = typeof orderItems.$inferSelect;

// ─── Attendees / Tickets ──────────────────────────────────────────────────────
export const attendees = mysqlTable("attendees", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id").notNull().references(() => orders.id),
  orderItemId: int("order_item_id").notNull().references(() => orderItems.id),
  eventId: int("event_id").notNull().references(() => events.id),
  tierId: int("tier_id").notNull().references(() => ticketTiers.id),
  qrCode: varchar("qr_code", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  checkedIn: boolean("checked_in").default(false),
  checkedInAt: timestamp("checked_in_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Attendee = typeof attendees.$inferSelect;

// ─── CMS Settings ─────────────────────────────────────────────────────────────
export const cmsSettings = mysqlTable("cms_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: json("value"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type CmsSetting = typeof cmsSettings.$inferSelect;

// ─── Push Subscriptions ───────────────────────────────────────────────────────
export const pushSubscriptions = mysqlTable("push_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: varchar("endpoint", { length: 2048 }).notNull(),
  p256dh: varchar("p256dh", { length: 512 }).notNull(),
  auth: varchar("auth", { length: 256 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type PushSubscription = typeof pushSubscriptions.$inferSelect;

// ─── Push Broadcasts ────────────────────────────────────────────────────────────────────────────────
export const pushBroadcasts = mysqlTable("push_broadcasts", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("event_id"),
  eventTitle: varchar("event_title", { length: 255 }),
  audience: mysqlEnum("audience", ["all", "ticket_holders"]).notNull().default("all"),
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body").notNull(),
  sentCount: int("sent_count").notNull().default(0),
  failedCount: int("failed_count").notNull().default(0),
  staleCount: int("stale_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type PushBroadcast = typeof pushBroadcasts.$inferSelect;
export type InsertPushBroadcast = typeof pushBroadcasts.$inferInsert;

// ─── Investor Enquiries ────────────────────────────────────────────────────────
export const investorEnquiries = mysqlTable("investor_enquiries", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  organisation: varchar("organisation", { length: 255 }),
  interestArea: mysqlEnum("interest_area", ["general", "partnership", "fintech", "other"]).notNull().default("general"),
  message: text("message"),
  status: mysqlEnum("status", ["new", "reviewed", "replied"]).notNull().default("new"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type InvestorEnquiry = typeof investorEnquiries.$inferSelect;
export type InsertInvestorEnquiry = typeof investorEnquiries.$inferInsert;

// ─── Organizer Enquiries ──────────────────────────────────────────────────────
export const organizerEnquiries = mysqlTable("organizer_enquiries", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  company: varchar("company", { length: 255 }),
  eventType: mysqlEnum("event_type", ["nightlife", "concerts", "family", "corporate", "sports", "cultural", "other"]).notNull().default("other"),
  expectedAttendees: varchar("expected_attendees", { length: 50 }),
  message: text("message"),
  status: mysqlEnum("status", ["new", "contacted", "onboarded", "declined"]).notNull().default("new"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type OrganizerEnquiry = typeof organizerEnquiries.$inferSelect;
export type InsertOrganizerEnquiry = typeof organizerEnquiries.$inferInsert;

// ─── PayPal Orders ────────────────────────────────────────────────────────────
export const paypalOrders = mysqlTable("paypal_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id").notNull(),
  paypalOrderId: varchar("paypal_order_id", { length: 64 }).notNull().unique(),
  status: mysqlEnum("status", ["created", "approved", "captured", "failed", "cancelled"]).notNull().default("created"),
  amount: decimal("amount", { precision: 10, scale: 3 }).notNull(),
  currency: varchar("currency", { length: 8 }).notNull().default("USD"),
  captureId: varchar("capture_id", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  capturedAt: timestamp("captured_at"),
});
export type PaypalOrder = typeof paypalOrders.$inferSelect;
export type InsertPaypalOrder = typeof paypalOrders.$inferInsert;

// ─── Event Waitlist ───────────────────────────────────────────────────────────
export const waitlistEntries = mysqlTable("waitlist_entries", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  tierId: int("tier_id").references(() => ticketTiers.id, { onDelete: "set null" }),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }),
  phone: varchar("phone", { length: 32 }),
  notifiedAt: timestamp("notified_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type WaitlistEntry = typeof waitlistEntries.$inferSelect;
export type InsertWaitlistEntry = typeof waitlistEntries.$inferInsert;

// ─── Media Accreditations ─────────────────────────────────────────────────────
export const mediaAccreditations = mysqlTable("media_accreditations", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  outlet: varchar("outlet", { length: 255 }).notNull(),
  outletType: mysqlEnum("outlet_type", ["newspaper", "magazine", "tv", "radio", "online", "podcast", "influencer", "other"]).notNull().default("online"),
  website: varchar("website", { length: 500 }),
  socialHandle: varchar("social_handle", { length: 255 }),
  coverageType: mysqlEnum("coverage_type", ["review", "interview", "photography", "videography", "live_coverage", "feature", "other"]).notNull().default("review"),
  eventInterest: text("event_interest"),
  message: text("message"),
  status: mysqlEnum("status", ["pending", "approved", "declined"]).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type MediaAccreditation = typeof mediaAccreditations.$inferSelect;
export type InsertMediaAccreditation = typeof mediaAccreditations.$inferInsert;

// ─── Sponsor Enquiries ────────────────────────────────────────────────────────
export const sponsorEnquiries = mysqlTable("sponsor_enquiries", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  company: varchar("company", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  packageInterest: mysqlEnum("package_interest", ["title", "gold", "silver", "bronze", "custom"]).notNull().default("gold"),
  budget: varchar("budget", { length: 100 }),
  targetAudience: text("target_audience"),
  message: text("message"),
  status: mysqlEnum("status", ["new", "contacted", "negotiating", "signed", "declined"]).notNull().default("new"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type SponsorEnquiry = typeof sponsorEnquiries.$inferSelect;
export type InsertSponsorEnquiry = typeof sponsorEnquiries.$inferInsert;

// ─── Notifications ────────────────────────────────────────────────────────────
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: mysqlEnum("type", ["info", "success", "warning", "urgent", "promotion"]).notNull().default("info"),
  linkUrl: varchar("link_url", { length: 500 }),
  eventId: int("event_id").references(() => events.id, { onDelete: "set null" }),
  orderId: int("order_id"),
  createdByAdminId: int("created_by_admin_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  sentAt: timestamp("sent_at"),
});
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// ─── Notification Recipients ──────────────────────────────────────────────────
export const notificationRecipients = mysqlTable("notification_recipients", {
  id: int("id").autoincrement().primaryKey(),
  notificationId: int("notification_id").notNull().references(() => notifications.id, { onDelete: "cascade" }),
  userId: int("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  readAt: timestamp("read_at"),
  deliveredAt: timestamp("delivered_at").defaultNow(),
});
export type NotificationRecipient = typeof notificationRecipients.$inferSelect;
export type InsertNotificationRecipient = typeof notificationRecipients.$inferInsert;

// ─── Contact Submissions ──────────────────────────────────────────────────────
export const contactSubmissions = mysqlTable("contact_submissions", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  message: text("message").notNull(),
  status: mysqlEnum("status", ["new", "reviewed", "replied"]).notNull().default("new"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type ContactSubmission = typeof contactSubmissions.$inferSelect;
export type InsertContactSubmission = typeof contactSubmissions.$inferInsert;

// ─── Email sign-in codes ──────────────────────────────────────────────────────
// One row per one-time code sent by email. Only a hash of the code is stored.
export const loginCodes = mysqlTable(
  "login_codes",
  {
    id: int("id").autoincrement().primaryKey(),
    email: varchar("email", { length: 320 }).notNull(),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    attempts: int("attempts").default(0).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    consumedAt: timestamp("consumed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("login_codes_email_idx").on(t.email, t.createdAt)],
);

export type LoginCode = typeof loginCodes.$inferSelect;
