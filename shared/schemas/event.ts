/**
 * shared/schemas/event.ts
 *
 * Canonical Zod schemas for event-related data structures shared between
 * the server (tRPC procedures) and the client (EventDetail, EventJsonLd,
 * admin forms).
 *
 * Using these schemas as the single source of truth prevents React Error #31
 * (rendering an object as a JSX child) and any other shape mismatches that
 * arise when the database stores a different format than the UI expects.
 *
 * Schema hierarchy
 * ─────────────────
 *  Sub-schemas (JSON columns)
 *    PerformerSchema       → artistLineup[]
 *    ScheduleItemSchema    → schedule[]
 *    WhatToExpectSchema    → whatToExpect[]
 *    FaqSchema             → faqs[]
 *
 *  Top-level schemas
 *    CreateEventSchema     → input for events.create tRPC procedure
 *    UpdateEventSchema     → input for events.update tRPC procedure (all fields optional)
 *    TicketTierSchema      → input for ticketTiers.create / ticketTiers.update
 *    UpdateTicketTierSchema
 */
import { z } from "zod";

// ─── Enums (mirror drizzle/schema.ts mysqlEnum values) ───────────────────────

export const EventStatusEnum = z.enum([
  "draft",
  "upcoming",
  "live",
  "sold_out",
  "cancelled",
  "past",
]);
export type EventStatus = z.infer<typeof EventStatusEnum>;

export const EventLanguageEnum = z.enum(["en", "ar", "both"]);
export type EventLanguage = z.infer<typeof EventLanguageEnum>;

// ─── Performer ────────────────────────────────────────────────────────────────

export const PerformerSchema = z.object({
  /** Display name of the performer (required). */
  name: z.string().min(1, "Performer name is required"),
  /**
   * Role label, e.g. "DJ", "Live", "Comedian", "MC".
   * Optional — empty string is coerced to undefined for cleaner rendering.
   */
  role: z
    .string()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  /** Optional profile image URL. */
  image: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  /** Optional short biography. */
  bio: z.string().max(1000, "Bio must be 1000 characters or fewer").optional(),
});

export type Performer = z.infer<typeof PerformerSchema>;

// ─── Lineup ───────────────────────────────────────────────────────────────────

export const LineupSchema = z.array(PerformerSchema);
export type Lineup = z.infer<typeof LineupSchema>;

/**
 * parseLineup
 *
 * Safely parses raw lineup data (from JSON column or API response) into a
 * validated Performer[]. Invalid entries are dropped and a warning is logged;
 * the function never throws and always returns an array safe for rendering.
 *
 * @param raw  - The raw value from the database or API (any shape).
 * @param slug - Optional event slug used in log messages for traceability.
 */
export function parseLineup(raw: unknown, slug?: string): Performer[] {
  const result = LineupSchema.safeParse(raw ?? []);
  if (!result.success) {
    const label = slug ? `event "${slug}"` : "unknown event";
    console.warn(
      `[parseLineup] Invalid lineup data for ${label}:`,
      result.error.format()
    );
    // Attempt element-wise recovery: keep entries that individually pass
    if (Array.isArray(raw)) {
      const recovered: Performer[] = [];
      for (const entry of raw) {
        const single = PerformerSchema.safeParse(entry);
        if (single.success) {
          recovered.push(single.data);
        } else {
          console.warn(`[parseLineup] Dropping invalid entry:`, entry);
        }
      }
      return recovered;
    }
    return [];
  }
  return result.data;
}

// ─── Schedule Item ────────────────────────────────────────────────────────────

export const ScheduleItemSchema = z.object({
  /** Time label, e.g. "8:00 PM" or "20:00". */
  time: z.string().min(1, "Time is required"),
  /** English act/segment name. */
  act: z.string().min(1, "Act name is required"),
  /** Arabic act/segment name (optional). */
  actAr: z.string().optional(),
});

export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export const ScheduleSchema = z.array(ScheduleItemSchema);

// ─── What To Expect ───────────────────────────────────────────────────────────

export const WhatToExpectSchema = z.object({
  en: z.string().min(1, "English description is required"),
  ar: z.string().min(1, "Arabic description is required"),
});

export type WhatToExpect = z.infer<typeof WhatToExpectSchema>;
export const WhatToExpectListSchema = z.array(WhatToExpectSchema);

// ─── FAQ ──────────────────────────────────────────────────────────────────────

export const FaqSchema = z.object({
  q: z.string().min(1, "Question is required"),
  a: z.string().min(1, "Answer is required"),
  qAr: z.string().optional(),
  aAr: z.string().optional(),
});

export type Faq = z.infer<typeof FaqSchema>;
export const FaqListSchema = z.array(FaqSchema);

// ─── Create Event ─────────────────────────────────────────────────────────────

/**
 * Input schema for creating a new event.
 * Maps 1-to-1 with the `events` MySQL table columns, excluding auto-generated
 * fields (`id`, `createdAt`, `updatedAt`, `ticketsSold`).
 */
export const CreateEventSchema = z.object({
  // ── Identity ──────────────────────────────────────────────────────────────
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .max(255)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),

  // ── Title & copy ──────────────────────────────────────────────────────────
  title: z.string().min(2, "Title is required").max(255),
  titleAr: z.string().max(255).optional(),
  tagline: z.string().max(500).optional(),
  taglineAr: z.string().max(500).optional(),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),

  // ── Classification ────────────────────────────────────────────────────────
  category: z.string().min(1, "Category is required").max(100).default("Music"),
  categories: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  language: EventLanguageEnum.default("both"),
  status: EventStatusEnum.default("upcoming"),

  // ── Location ──────────────────────────────────────────────────────────────
  city: z.string().min(1, "City is required").max(100).default("Muscat"),
  venueId: z.number().int().positive().optional(),
  venueName: z.string().max(255).optional(),
  venueNameAr: z.string().max(255).optional(),
  venueAddress: z.string().max(500).optional(),
  venueLat: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v !== undefined && v !== "" ? String(v) : undefined)),
  venueLng: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v !== undefined && v !== "" ? String(v) : undefined)),

  // ── Dates ─────────────────────────────────────────────────────────────────
  date: z.coerce.date({ message: "Event date is required" }),
  endDate: z.coerce.date().optional(),
  doorsOpen: z.string().max(20).optional(),

  // ── Media ─────────────────────────────────────────────────────────────────
  imageUrl: z.string().url("Must be a valid URL").max(500).optional().or(z.literal("")),
  videoUrl: z.string().url("Must be a valid URL").max(500).optional().or(z.literal("")),
  galleryUrls: z.array(z.string().url()).optional(),

  // ── Rich content (JSON columns) ───────────────────────────────────────────
  artistLineup: LineupSchema.optional(),
  schedule: ScheduleSchema.optional(),
  whatToExpect: WhatToExpectListSchema.optional(),
  faqs: FaqListSchema.optional(),

  // ── Policies ──────────────────────────────────────────────────────────────
  dressCode: z.string().max(255).optional(),
  dressCodeAr: z.string().max(255).optional(),
  agePolicy: z.string().max(255).optional(),
  agePolicyAr: z.string().max(255).optional(),
  refundPolicy: z.string().optional(),
  refundPolicyAr: z.string().optional(),

  // ── Organiser ─────────────────────────────────────────────────────────────
  organizerName: z.string().max(255).optional(),
  organizerContact: z.string().max(255).optional(),
  organizerVerified: z.boolean().default(false),

  // ── Pricing & capacity ────────────────────────────────────────────────────
  priceFrom: z
    .union([z.string(), z.number()])
    .default("0")
    .transform((v) => String(v)),
  currency: z.string().max(10).default("OMR"),
  totalCapacity: z.number().int().positive().optional(),

  // ── Flags ─────────────────────────────────────────────────────────────────
  isFeatured: z.boolean().default(false),
  isWeekendPick: z.boolean().default(false),
  isDeal: z.boolean().default(false),
  dealLabel: z.string().max(100).optional(),
  isSustainable: z.boolean().default(false),

  // ── SEO ───────────────────────────────────────────────────────────────────
  metaTitle: z.string().max(255).optional(),
  metaDescription: z.string().max(500).optional(),
}).refine(
  (data) => !data.endDate || data.endDate >= data.date,
  { message: "End date must be on or after the event start date", path: ["endDate"] }
);

export type CreateEventInput = z.infer<typeof CreateEventSchema>;

// ─── Update Event ─────────────────────────────────────────────────────────────

/**
 * Input schema for updating an existing event.
 * All fields are optional (partial update). The `id` is required to identify
 * the record; `slug` uniqueness is enforced at the procedure level.
 */
export const UpdateEventSchema = CreateEventSchema.partial().extend({
  id: z.number().int().positive("Event ID is required"),
});

export type UpdateEventInput = z.infer<typeof UpdateEventSchema>;

// ─── Ticket Tier ─────────────────────────────────────────────────────────────

/**
 * Input schema for creating a ticket tier linked to an event.
 */
export const TicketTierSchema = z.object({
  eventId: z.number().int().positive("Event ID is required"),

  name: z.string().min(1, "Tier name is required").max(100),
  nameAr: z.string().max(100).optional(),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),

  price: z
    .union([z.string(), z.number()])
    .default("0")
    .transform((v) => String(v)),
  currency: z.string().max(10).default("OMR"),

  totalInventory: z.number().int().min(1, "Inventory must be at least 1").default(100),
  maxPerOrder: z.number().int().min(1).max(100).default(10),
  minPerOrder: z.number().int().min(1).default(1),

  saleStartsAt: z.coerce.date().optional(),
  saleEndsAt: z.coerce.date().optional(),
  countdownEndsAt: z.coerce.date().optional(),
  sellingFastThreshold: z.number().int().min(0).default(20),

  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
}).refine(
  (data) => !data.saleEndsAt || !data.saleStartsAt || data.saleEndsAt >= data.saleStartsAt,
  { message: "Sale end date must be on or after sale start date", path: ["saleEndsAt"] }
).refine(
  (data) => data.minPerOrder <= data.maxPerOrder,
  { message: "Minimum per order must not exceed maximum per order", path: ["minPerOrder"] }
);

export type TicketTierInput = z.infer<typeof TicketTierSchema>;

/**
 * Input schema for updating an existing ticket tier.
 * All fields are optional except `id`.
 */
export const UpdateTicketTierSchema = TicketTierSchema
  .omit({ eventId: true })
  .partial()
  .extend({
    id: z.number().int().positive("Tier ID is required"),
  });

export type UpdateTicketTierInput = z.infer<typeof UpdateTicketTierSchema>;
