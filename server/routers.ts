import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { parseLineup } from "@shared/schemas/event";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { createSessionToken, SESSION_TTL_MS } from "./_core/session";
import { LoginError, requestLoginCode, verifyLoginCode } from "./emailAuth";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { assertCheckoutEnabled, assertPaypalAssociation, paypalEvidence } from "./paymentIntegrity";
import { assertCheckoutOwner, assertGuestCheckoutConfigured, grantCheckoutAccess, checkoutOrigin } from "./checkoutAccess";
import { confirmThawaniPayment } from "./paymentConfirmation";
import { salesEmitter } from "./salesEmitter";
import { sendTicketEmail, buildConfirmationUrl, buildGoogleCalendarUrl } from "./emailService";
import { sendTicketSms, isTwilioConfigured } from "./smsService";
import { sanitizeDescription } from "./sanitize";
import {
  createThawaniSession,
  isThawaniConfigured,
  getThawaniMode,
  omrToBaisas,
} from "./thawaniService";
import {
  createPayPalOrder,
  capturePayPalOrder,
  isPayPalConfigured,
  omrToUsd,
} from "./paypalService";
import {
  generateAppleWalletPass,
  generateGoogleWalletUrl,
  buildWalletPassData,
  isAppleWalletConfigured,
  isGoogleWalletConfigured,
} from "./walletService";
import {
  upsertPushSubscription,
  deletePushSubscription,
  getPushSubscription,
  broadcastPushNotification,
  getPushSubscriberCount,
  type PushSubscriptionPayload,
} from "./pushService";

// ─── Admin guard ──────────────────────────────────────────────────────────────
const adminGuard = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  return next({ ctx });
});

// ─── Venues Router ────────────────────────────────────────────────────────────
const venuesRouter = router({
  list: publicProcedure
    .input(z.object({ city: z.string().optional() }).optional())
    .query(({ input }) => db.getVenues(input?.city)),

  bySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const venue = await db.getVenueBySlug(input.slug);
      if (!venue) throw new TRPCError({ code: "NOT_FOUND" });
      const upcomingEvents = await db.getEventsByVenue(venue.id);
      // Parse amenities if stored as JSON string
      const parseJsonField = <T>(val: unknown, fallback: T): T => {
        if (Array.isArray(val) || (val !== null && typeof val === 'object')) return val as T;
        if (typeof val === 'string') { try { return JSON.parse(val) as T; } catch { return fallback; } }
        return fallback;
      };
      return { venue: { ...venue, amenities: parseJsonField<string[]>(venue.amenities, []) }, upcomingEvents };
    }),
});

// ─── Events Router ────────────────────────────────────────────────────────────
const eventsRouter = router({
  search: publicProcedure
    .input(z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      city: z.string().optional(),
      venueId: z.number().optional(),
      dateFrom: z.date().optional(),
      dateTo: z.date().optional(),
      minPrice: z.number().optional(),
      maxPrice: z.number().optional(),
      language: z.string().optional(),
      sort: z.enum(["soonest", "popular", "price_asc", "price_desc"]).optional(),
      page: z.number().default(1),
      limit: z.number().default(12),
    }))
    .query(({ input }) => db.searchEvents(input)),

  featured: publicProcedure.query(() => db.getFeaturedEvent()),
  tonight: publicProcedure
    .input(z.object({ limit: z.number().default(6) }).optional())
    .query(({ input }) => db.getTonightEvents(input?.limit ?? 6)),
  weekend: publicProcedure.query(() => db.getWeekendEvents()),
  upcoming: publicProcedure.input(z.object({ limit: z.number().default(8) }).optional()).query(({ input }) => db.getUpcomingEvents(input?.limit)),
  deals: publicProcedure.query(() => db.getDealEvents()),

  bySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const event = await db.getEventBySlug(input.slug);
      if (!event) throw new TRPCError({ code: "NOT_FOUND" });
      const [tiers, related, venueData] = await Promise.all([
        db.getTiersByEvent(event.id),
        db.getRelatedEvents(event.id, event.category),
        event.venueId ? db.getVenueById(event.venueId) : Promise.resolve(null),
      ]);
      // Parse JSON string fields that may have been stored as strings by the seed script
      const parseJsonField = <T>(val: unknown, fallback: T): T => {
        if (Array.isArray(val) || (val !== null && typeof val === 'object')) return val as T;
        if (typeof val === 'string') {
          try { return JSON.parse(val) as T; } catch { return fallback; }
        }
        return fallback;
      };
      const parsedEvent = {
        ...event,
        // Sanitize on read as well as write: rows inserted by scripts bypass the admin form.
        description: event.description ? sanitizeDescription(event.description) : event.description,
        descriptionAr: event.descriptionAr ? sanitizeDescription(event.descriptionAr) : event.descriptionAr,
        galleryUrls: parseJsonField<string[]>(event.galleryUrls, []),
        artistLineup: parseLineup(parseJsonField<unknown[]>(event.artistLineup, []), event.slug),
        schedule: parseJsonField<any[]>(event.schedule, []),
        faqs: parseJsonField<any[]>(event.faqs, []),
        whatToExpect: parseJsonField<any[]>(event.whatToExpect, []),
        tags: parseJsonField<string[]>(event.tags, []),
      };
      return { event: { ...parsedEvent, venueSlug: venueData?.slug ?? null }, tiers, related };
    }),

  related: publicProcedure
    .input(z.object({ eventId: z.number(), category: z.string(), limit: z.number().default(3) }))
    .query(({ input }) => db.getRelatedEvents(input.eventId, input.category, input.limit)),

  categories: publicProcedure.query(async () => {
    return ["Music", "Nightlife", "Family", "Sports", "Arts", "Food & Drink", "Comedy", "Cultural", "Cultural Heritage", "Festival", "Corporate", "Fintech & Innovation"];
  }),

  cities: publicProcedure.query(async () => {
    return ["Muscat", "Salalah", "Sohar", "Nizwa", "Sur", "Duqm", "Khasab"];
  }),

  categoryCounts: publicProcedure
    .input(z.object({ categories: z.array(z.string()) }))
    .query(({ input }) => db.getCategoryEventCounts(input.categories)),

  // ─── Waitlist ───────────────────────────────────────────────────────────
  joinWaitlist: publicProcedure
    .input(z.object({
      eventId: z.number(),
      tierId: z.number().optional(),
      email: z.string().email(),
      name: z.string().optional(),
      phone: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const result = await db.joinWaitlist(input);
      return result;
    }),

  waitlistCount: publicProcedure
    .input(z.object({ eventId: z.number(), tierId: z.number().optional() }))
    .query(async ({ input }) => {
      const count = await db.getWaitlistCount(input.eventId, input.tierId);
      return { count };
    }),
});

// ─── Search Router ───────────────────────────────────────────────────────────
const searchRouter = router({
  autocomplete: publicProcedure
    .input(z.object({ query: z.string(), limit: z.number().default(10) }))
    .query(({ input }) => db.getAutocompleteSuggestions(input.query, input.limit)),
});

// ─── Recommendations Router ───────────────────────────────────────────────────
const recommendationsRouter = router({
  trending: publicProcedure
    .input(z.object({ limit: z.number().default(6) }).optional())
    .query(({ input }) => db.getTrendingEvents(input?.limit ?? 6)),

  forYou: protectedProcedure
    .input(z.object({ limit: z.number().default(6) }).optional())
    .query(({ ctx, input }) => db.getPersonalizedEvents(ctx.user.id, input?.limit ?? 6)),

  festivals: publicProcedure
    .input(z.object({ limit: z.number().default(6) }).optional())
    .query(({ input }) => db.getFestivalEvents(input?.limit ?? 6)),

  thisWeekendByCity: publicProcedure
    .input(z.object({ city: z.string().default("Muscat"), limit: z.number().default(6) }).optional())
    .query(({ input }) => db.getWeekendEventsByCity(input?.city ?? "Muscat", input?.limit ?? 6)),

  similar: publicProcedure
    .input(z.object({ eventId: z.number(), category: z.string(), venueId: z.number().nullable().optional(), limit: z.number().default(4) }))
    .query(({ input }) => db.getSimilarEvents(input.eventId, input.category, input.venueId ?? null, input.limit)),

  popularThisMonth: publicProcedure
    .input(z.object({ limit: z.number().default(6) }).optional())
    .query(({ input }) => db.getPopularThisMonth(input?.limit ?? 6)),

  relatedSearches: publicProcedure
    .input(z.object({ query: z.string() }))
    .query(({ input }) => db.getRelatedSearchTerms(input.query)),

  highlightedThisWeek: publicProcedure
    .input(z.object({ limit: z.number().default(8) }).optional())
    .query(({ input }) => db.getHighlightedThisWeek(input?.limit ?? 8)),

  highlightedThisMonth: publicProcedure
    .input(z.object({ limit: z.number().default(8) }).optional())
    .query(({ input }) => db.getHighlightedThisMonth(input?.limit ?? 8)),

  filterBased: publicProcedure
    .input(z.object({
      category: z.string().nullable().optional(),
      city: z.string().nullable().optional(),
      excludeIds: z.array(z.number()).default([]),
      limit: z.number().default(6),
    }))
    .query(({ input }) => db.getFilterBasedEvents(input.category, input.city, input.excludeIds, input.limit)),

  relatedFestivals: publicProcedure
    .input(z.object({
      excludeEventId: z.number(),
      city: z.string().nullable().optional(),
      limit: z.number().default(4),
    }))
    .query(({ input }) => db.getRelatedFestivals(input.excludeEventId, input.city, input.limit)),
});

// ─── Tiers Router ─────────────────────────────────────────────────────────────
const tiersRouter = router({
  byEvent: publicProcedure
    .input(z.object({ eventId: z.number() }))
    .query(({ input }) => db.getTiersByEvent(input.eventId)),
});

// ─── Checkout Router ──────────────────────────────────────────────────────────
const checkoutRouter = router({
  validatePromo: publicProcedure
    .input(z.object({ code: z.string(), eventId: z.number() }))
    .mutation(async ({ input }) => {
      const promo = await db.validatePromoCode(input.code, input.eventId);
      if (!promo) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid or expired promo code" });
      return {
        id: promo.id,
        code: promo.code,
        discountType: promo.discountType,
        discountValue: Number(promo.discountValue),
      };
    }),

  createOrder: publicProcedure
    .input(z.object({
      eventId: z.number().int().positive(),
      guestName: z.string().min(2),
      guestEmail: z.string().email(),
      guestPhone: z.string().min(7),
      items: z.array(z.object({ tierId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) })).min(1).max(20),
      promoCode: z.string().optional(),
      utmSource: z.string().optional(),
      utmMedium: z.string().optional(),
      utmCampaign: z.string().optional(),
      utmContent: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      assertCheckoutEnabled();
      assertGuestCheckoutConfigured(ctx);
      const result = await db.createCheckoutOrder(input, ctx.user?.id);
      grantCheckoutAccess(ctx, result.orderId, result.reference);
      return result;
    }),

  confirmPayment: publicProcedure
    .input(z.object({
      orderId: z.number(),
      paymentMethod: z.string(),
      paymentReference: z.string().optional(),
    }))
    .mutation(() => {
      throw new TRPCError({ code: "FORBIDDEN", message: "Direct payment confirmation is disabled; provider verification is required" });
    }),
  getByReference: publicProcedure
    .input(z.object({ reference: z.string() }))
    .query(async ({ input }) => {
      const order = await db.getOrderByReference(input.reference);
      if (!order) throw new TRPCError({ code: "NOT_FOUND" });
      const [items, attendeeList, event] = await Promise.all([
        db.getOrderItems(order.id),
        db.getAttendeesByOrder(order.id),
        db.getEventById(order.eventId),
      ]);
      return { order, items, attendees: attendeeList, event };
    }),

  // ─── Thawani: Get config ──────────────────────────────────────────────────
  getThawaniConfig: publicProcedure.query(() => ({
    configured: isThawaniConfigured(),
    mode: getThawaniMode(),
  })),

  // ─── Thawani: Create hosted checkout session ──────────────────────────────
  createThawaniSession: publicProcedure
    .input(z.object({
      orderId: z.number(),
      origin: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      const order = await db.getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      assertCheckoutEnabled();
      assertCheckoutOwner(ctx, order);
      const origin = checkoutOrigin(input.origin);
      if (!isThawaniConfigured()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Payment provider is not configured" });
      const result = await db.bindPaymentSession(order.id, "thawani", async (currentOrder, signal) => {
        const totalBaisas = omrToBaisas(currentOrder.total);
        return createThawaniSession({
          clientReferenceId: currentOrder.reference,
          // Charge the authoritative discounted total, in integer baisas.
          products: [{ name: "OmanEvents tickets", quantity: 1, unit_amount: totalBaisas }],
          successUrl: `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}&ref=${currentOrder.reference}`,
          cancelUrl: `${origin}/payment/cancel?ref=${currentOrder.reference}`,
          metadata: { order_reference: currentOrder.reference }, expireInMinutes: 60,
        }, signal);
      });
      return { ...result, mode: getThawaniMode(), configured: true };
    }),

  // ─── Thawani: Verify payment after redirect ───────────────────────────────
  verifyThawaniPayment: publicProcedure
    .input(z.object({
      sessionId: z.string(),
      orderReference: z.string(),
      simulated: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const order = await db.getOrderByReference(input.orderReference);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      assertCheckoutOwner(ctx, order);
      if (input.simulated) throw new TRPCError({ code: "FORBIDDEN", message: "Simulated payment confirmations are disabled" });
      const result = await confirmThawaniPayment(order, input.sessionId);
      if (!result.success || result.alreadyPaid) return result;
      const items = await db.getOrderItems(order.id);
      try { await db.setCmsSetting("thawani_last_verified_at", new Date().toISOString()); } catch {}

      // Broadcast real-time
      try {
        const eventData = await db.getEventById(order.eventId);
        salesEmitter.broadcastSale({
          type: "new_order",
          orderId: order.id,
          reference: order.reference,
          eventTitle: eventData?.title ?? "Unknown Event",
          eventId: order.eventId,
          customerName: order.guestName ?? "Guest",
          totalAmount: Number(order.total),
          ticketCount: items.reduce((s, i) => s + i.quantity, 0),
          tierName: items[0]?.tierName ?? "Ticket",
          timestamp: Date.now(),
        });
      } catch (emitErr) { console.warn("[salesEmitter]", emitErr); }

      // Send email
      try {
        const freshOrder = await db.getOrderById(order.id);
        if (freshOrder?.guestEmail && !freshOrder.emailSent) {
          const [itemsForEmail, attendeesForEmail, eventForEmail] = await Promise.all([
            db.getOrderItems(order.id),
            db.getAttendeesByOrder(order.id),
            db.getEventById(order.eventId),
          ]);
          const venueForEmail = eventForEmail?.venueId ? await db.getVenueById(eventForEmail.venueId) : undefined;
          const tierNameMap: Record<number, string> = {};
          for (const item of itemsForEmail) { if (item.tierId && item.tierName) tierNameMap[item.tierId] = item.tierName; }
          const ticketEntries = attendeesForEmail.length > 0
            ? attendeesForEmail.map(att => ({ qrCode: att.qrCode, tierName: tierNameMap[att.tierId] ?? "General Admission", attendeeName: att.name ?? undefined }))
            : itemsForEmail.flatMap(item => Array.from({ length: item.quantity }, (_, q) => ({ qrCode: `${freshOrder.reference}-${item.tierId}-${q + 1}`, tierName: item.tierName ?? "General Admission" })));
          const startDate = eventForEmail?.date ? new Date(eventForEmail.date) : new Date();
          const emailResult = await sendTicketEmail({
            toEmail: freshOrder.guestEmail,
            toName: freshOrder.guestName ?? "Guest",
            orderReference: freshOrder.reference,
            eventTitle: eventForEmail?.title ?? "Your Event",
            eventDate: startDate.toLocaleDateString("en-OM", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
            doorsOpen: eventForEmail?.doorsOpen ?? undefined,
            venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
            venueAddress: venueForEmail?.address ?? eventForEmail?.venueAddress ?? undefined,
            venueMapUrl: venueForEmail?.lat && venueForEmail?.lng ? `https://www.google.com/maps?q=${venueForEmail.lat},${venueForEmail.lng}` : undefined,
            eventImageUrl: eventForEmail?.imageUrl ?? undefined,
            tickets: ticketEntries,
            totalAmount: Number(freshOrder.total).toFixed(3),
            currency: "OMR",
            googleCalendarUrl: eventForEmail ? buildGoogleCalendarUrl({ title: eventForEmail.title, startDate, location: venueForEmail?.name ?? eventForEmail.venueAddress ?? "" }) : undefined,
            appleWalletUrl: `https://omanevents.live/api/wallet/apple/${freshOrder.reference}`,
            googleWalletUrl: await (async () => {
              try {
                const passData = buildWalletPassData({
                  orderReference: freshOrder.reference,
                  eventTitle: eventForEmail?.title ?? "Event",
                  eventDate: startDate,
                  venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
                  venueCity: venueForEmail?.city ?? "Muscat",
                  venueAddress: venueForEmail?.address ?? eventForEmail?.venueAddress ?? undefined,
                  tierName: ticketEntries[0]?.tierName ?? "General Admission",
                  attendeeName: freshOrder.guestName ?? "Guest",
                  qrCodeData: ticketEntries[0]?.qrCode ?? freshOrder.reference,
                  heroImageUrl: eventForEmail?.imageUrl ?? undefined,
                });
                return await generateGoogleWalletUrl(passData);
              } catch { return undefined; }
            })(),
            confirmationUrl: buildConfirmationUrl(freshOrder.reference, "https://omanevents.live"),
          });
          if (emailResult.success) {
            await db.updateOrderEmailSent(order.id);
          } else {
            // ── SMS/WhatsApp fallback ────────────────────────────────────────
            const phone = freshOrder.guestPhone;
            if (phone && isTwilioConfigured()) {
              try {
                const smsResult = await sendTicketSms({
                  toPhone: phone,
                  toName: freshOrder.guestName ?? "Guest",
                  orderReference: freshOrder.reference,
                  eventTitle: eventForEmail?.title ?? "Your Event",
                  eventDate: startDate.toLocaleDateString("en-OM", {
                    weekday: "long", year: "numeric", month: "long",
                    day: "numeric", hour: "2-digit", minute: "2-digit",
                  }),
                  venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
                  tickets: ticketEntries,
                  totalAmount: Number(freshOrder.total).toFixed(3),
                  currency: "OMR",
                  confirmationUrl: buildConfirmationUrl(freshOrder.reference, "https://omanevents.live"),
                });
                if (smsResult.success && smsResult.channel) {
                  await db.updateOrderSmsSent(order.id, smsResult.channel);
                  console.log(`[SMS] Fallback ${smsResult.channel} sent for order ${order.id}`);
                }
              } catch (smsErr) {
                console.error("[SMS] Fallback failed:", smsErr);
              }
            }
          }
        }
      } catch (emailErr) { console.error("[Email]", emailErr); }

      return { success: true, alreadyPaid: false, reference: order.reference };
    }),

  // ─── Wallet Passes ────────────────────────────────────────────────────────
  getWalletConfig: publicProcedure.query(() => ({
    appleConfigured: isAppleWalletConfigured(),
    googleConfigured: isGoogleWalletConfigured(),
  })),

  getGoogleWalletUrl: publicProcedure
    .input(z.object({ orderReference: z.string() }))
    .query(async ({ input }) => {
      const order = await db.getOrderByReference(input.orderReference);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      if (order.status !== "paid") throw new TRPCError({ code: "FORBIDDEN", message: "Wallet passes require a paid order" });
      const event = await db.getEventById(order.eventId);
      const venue = event?.venueId ? await db.getVenueById(event.venueId) : null;
      const items = await db.getOrderItems(order.id);
      const passData = buildWalletPassData({
        orderReference: order.reference,
        eventTitle: event?.title ?? "Event",
        eventDate: event?.date ? new Date(event.date) : new Date(),
        venueName: venue?.name ?? event?.venueName ?? "Venue TBC",
        venueCity: venue?.city ?? "Muscat",
        venueAddress: venue?.address ?? event?.venueAddress ?? undefined,
        tierName: items[0]?.tierName ?? "General Admission",
        attendeeName: order.guestName ?? "Guest",
        qrCodeData: `${order.reference}-1`,
        heroImageUrl: event?.imageUrl ?? undefined,
      });
            return { url: await generateGoogleWalletUrl(passData) };
    }),

  // ─── PayPal: Create order ─────────────────────────────────────────────────
  createPayPalOrder: publicProcedure
    .input(z.object({
      orderId: z.number(),
      origin: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      const order = await db.getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      assertCheckoutEnabled();
      assertCheckoutOwner(ctx, order);
      const origin = checkoutOrigin(input.origin);
      if (!isPayPalConfigured()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Payment provider is not configured" });
      const result = await db.bindPaymentSession(order.id, "paypal", async (currentOrder, signal) => {
        const created = await createPayPalOrder({ reference: currentOrder.reference, totalOmr: Number(currentOrder.total),
          eventTitle: "Event tickets", returnUrl: `${origin}/payment/paypal-success?ref=${currentOrder.reference}`,
          cancelUrl: `${origin}/payment/cancel?ref=${currentOrder.reference}` }, signal);
        return { ...created, sessionId: created.paypalOrderId, amount: created.amountUsd };
      });
      return { paypalOrderId: result.paypalOrderId, approveUrl: result.approveUrl, amountUsd: result.amountUsd, configured: true };
    }),

  // ─── PayPal: Capture after buyer approval ─────────────────────────────────
  capturePayPalOrder: publicProcedure
    .input(z.object({
      paypalOrderId: z.string(),
      orderReference: z.string(),
    }))
    .mutation(async ({ input, ctx }) => {
      const order = await db.getOrderByReference(input.orderReference);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      assertCheckoutEnabled();
      assertCheckoutOwner(ctx, order);
      const payment = await db.getPaypalOrderByPaypalId(input.paypalOrderId);
      assertPaypalAssociation(order, payment, input.paypalOrderId);
      if (order.status === "paid" && payment?.captureId && order.paymentReference === `paypal:${payment.captureId}`) {
        return { success: true, alreadyPaid: true, reference: order.reference };
      }
      if (order.status !== "pending") throw new TRPCError({ code: "BAD_REQUEST", message: "Order cannot be confirmed" });
      if (!isPayPalConfigured()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Payment provider is not configured" });
      const capture = await capturePayPalOrder(input.paypalOrderId);
      const result = await db.confirmVerifiedPayment(order.id, paypalEvidence(order, payment!, capture));
      if (result.alreadyPaid) return { success: true, alreadyPaid: true, reference: order.reference };
      // Send ticket email
      try {
        const fullOrder = await db.getOrderById(order.id);
        if (fullOrder && fullOrder.guestEmail && !fullOrder.emailSent) {
          const [itemsForEmail, attendeesForEmail, eventForEmail] = await Promise.all([
            db.getOrderItems(order.id),
            db.getAttendeesByOrder(order.id),
            db.getEventById(order.eventId),
          ]);
          const venueForEmail = eventForEmail?.venueId ? await db.getVenueById(eventForEmail.venueId) : undefined;
          const ticketEntries = attendeesForEmail.map((a) => ({
            qrCode: a.qrCode,
            tierName: itemsForEmail.find((it) => it.tierId === a.tierId)?.tierName ?? "Ticket",
            attendeeName: a.name ?? fullOrder.guestName ?? "Guest",
          }));
          const startDate = eventForEmail?.date ? new Date(eventForEmail.date) : new Date();
          await sendTicketEmail({
            toEmail: fullOrder.guestEmail,
            toName: fullOrder.guestName ?? "Guest",
            eventTitle: eventForEmail?.title ?? "Event",
            eventDate: startDate.toLocaleDateString("en-OM", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
            venueName: eventForEmail?.venueName ?? venueForEmail?.name ?? "Venue TBA",
            venueAddress: eventForEmail?.venueAddress ?? venueForEmail?.address ?? "",
            eventImageUrl: eventForEmail?.imageUrl ?? undefined,
            orderReference: fullOrder.reference,
            totalAmount: Number(fullOrder.total).toFixed(3),
            currency: fullOrder.currency ?? "OMR",
            tickets: ticketEntries,
            confirmationUrl: buildConfirmationUrl(fullOrder.reference, "https://omanevents.live"),
            googleCalendarUrl: eventForEmail ? buildGoogleCalendarUrl({
              title: eventForEmail.title,
              startDate,
              endDate: eventForEmail.endDate ? new Date(eventForEmail.endDate) : undefined,
              location: eventForEmail.venueAddress ?? venueForEmail?.address ?? "",
            }) : undefined,
          });
          await db.updateOrderEmailSent(order.id);
        }
      } catch (emailErr) {
        console.warn("[PayPal] Email send failed:", emailErr);
      }
      return { success: true, alreadyPaid: false, reference: order.reference };
    }),

  // ─── Waitlist ─────────────────────────────────────────────────────────────
  joinWaitlist: publicProcedure
    .input(z.object({
      eventId: z.number(),
      tierId: z.number().optional(),
      email: z.string().email(),
      name: z.string().optional(),
      phone: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const result = await db.joinWaitlist(input);
      return result;
    }),

  waitlistCount: publicProcedure
    .input(z.object({ eventId: z.number(), tierId: z.number().optional() }))
    .query(async ({ input }) => {
      const count = await db.getWaitlistCount(input.eventId, input.tierId);
      return { count };
    }),
});
// ─── Admin Router ─────────────────────────────────────────────────────────────
const adminRouter = router({
  // Events CRUD
  listEvents: adminGuard.query(() => db.getAllEventsAdmin()),

  checkSlugAvailable: adminGuard
    .input(z.object({
      slug: z.string().min(1),
      excludeId: z.number().int().positive().optional(),
    }))
    .query(async ({ input }) => {
      const existing = await db.getEventBySlug(input.slug);
      if (!existing) return { available: true };
      if (input.excludeId && existing.id === input.excludeId) return { available: true };
      return { available: false };
    }),

  getEvent: adminGuard
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const event = await db.getEventById(input.id);
      if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
      const tiers = await db.getTiersByEvent(input.id);
      return { ...event, tiers };
    }),

  createEvent: adminGuard
    .input(z.object({
      slug: z.string(),
      title: z.string(),
      titleAr: z.string().optional(),
      tagline: z.string().optional(),
      taglineAr: z.string().optional(),
      description: z.string().optional(),
      descriptionAr: z.string().optional(),
      category: z.string().optional(),
      categories: z.array(z.string()).min(1).optional(),
      city: z.string(),
      venueId: z.number().optional(),
      venueName: z.string().optional(),
      venueNameAr: z.string().optional(),
      venueAddress: z.string().optional(),
      venueLat: z.string().optional(),
      venueLng: z.string().optional(),
      date: z.date(),
      endDate: z.date().optional(),
      doorsOpen: z.string().optional(),
      imageUrl: z.string().optional(),
      videoUrl: z.string().optional(),
      galleryUrls: z.array(z.string()).optional(),
      artistLineup: z.array(z.object({ name: z.string(), role: z.string().default("") })).optional(),
      schedule: z.array(z.object({ time: z.string(), act: z.string(), actAr: z.string().optional() })).optional(),
      whatToExpect: z.array(z.object({ en: z.string(), ar: z.string() })).optional(),
      dressCode: z.string().optional(),
      dressCodeAr: z.string().optional(),
      agePolicy: z.string().optional(),
      agePolicyAr: z.string().optional(),
      faqs: z.array(z.object({ q: z.string(), a: z.string(), qAr: z.string().optional(), aAr: z.string().optional() })).optional(),
      refundPolicy: z.string().optional(),
      refundPolicyAr: z.string().optional(),
      organizerName: z.string().optional(),
      organizerContact: z.string().optional(),
      organizerVerified: z.boolean().optional(),
      totalCapacity: z.number().optional(),
      isFeatured: z.boolean().optional(),
      isWeekendPick: z.boolean().optional(),
      isDeal: z.boolean().optional(),
      dealLabel: z.string().optional(),
      isSustainable: z.boolean().optional(),
      status: z.enum(["draft", "upcoming", "live", "sold_out", "cancelled", "past"]).optional(),
      language: z.enum(["en", "ar", "both"]).optional(),
      tags: z.array(z.string()).optional(),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
      tiers: z.array(z.object({
        name: z.string(),
        nameAr: z.string().optional(),
        description: z.string().optional(),
        descriptionAr: z.string().optional(),
        price: z.number(),
        totalInventory: z.number(),
        maxPerOrder: z.number().optional(),
        saleEndsAt: z.date().optional(),
        countdownEndsAt: z.date().optional(),
        sellingFastThreshold: z.number().optional(),
        sortOrder: z.number().optional(),
      })).optional(),
    }))
    .mutation(async ({ input }) => {
      const { tiers, categories, category, ...eventData } = input;
      // Sanitize rich-text HTML fields before persisting
      if (eventData.description) eventData.description = sanitizeDescription(eventData.description);
      if (eventData.descriptionAr) eventData.descriptionAr = sanitizeDescription(eventData.descriptionAr);
      // Derive primary category from categories array for backward compat
      const primaryCategory = (categories && categories.length > 0) ? categories[0] : (category ?? "Music");
      const priceFrom = tiers && tiers.length > 0 ? Math.min(...tiers.map(t => t.price)) : 0;
      const eventId = await db.createEvent({ ...eventData, category: primaryCategory, categories: categories ?? [primaryCategory], priceFrom: String(priceFrom) } as any);
      if (tiers) {
        for (const tier of tiers) {
          await db.createTier({ ...tier, eventId, price: String(tier.price) } as any);
        }
      }
      // Broadcast push notification to all subscribers when event is published (not draft)
      if (eventData.status && eventData.status !== "draft") {
        const eventTitle = (eventData as any).titleEn ?? (eventData as any).title ?? "New Event";
        const eventCity = (eventData as any).city ?? "Muscat";
        broadcastPushNotification(
          {
            title: `🎉 New Event: ${eventTitle}`,
            body: `Now live in ${eventCity} — grab your tickets before they sell out!`,
            url: `/events/${(eventData as any).slug ?? ""}`,
          }
        ).catch(() => { /* non-blocking */ });
      }
      return { eventId };
    }),

  updateEvent: adminGuard
    .input(z.object({
      id: z.number(),
      data: z.record(z.string(), z.any()),
    }))
    .mutation(async ({ input }) => {
      const patchData = { ...input.data };
      // Sanitize rich-text HTML fields before persisting
      if (typeof patchData.description === "string") patchData.description = sanitizeDescription(patchData.description);
      if (typeof patchData.descriptionAr === "string") patchData.descriptionAr = sanitizeDescription(patchData.descriptionAr);
      // Keep category in sync with categories array for backward compat
      if (Array.isArray(patchData.categories) && patchData.categories.length > 0) {
        patchData.category = patchData.categories[0];
      }
      await db.updateEvent(input.id, patchData);
      return { success: true };
    }),

  deleteEvent: adminGuard
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteEvent(input.id);
      return { success: true };
    }),

  // Tier management
  updateTier: adminGuard
    .input(z.object({ id: z.number(), data: z.record(z.string(), z.any()) }))
    .mutation(async ({ input }) => {
      await db.updateTier(input.id, input.data);
      return { success: true };
    }),

  // Promo codes
  getPromos: adminGuard
    .input(z.object({ eventId: z.number() }))
    .query(({ input }) => db.getPromosByEvent(input.eventId)),

  createPromo: adminGuard
    .input(z.object({
      eventId: z.number().optional(),
      code: z.string(),
      discountType: z.enum(["percent", "fixed"]),
      discountValue: z.number(),
      maxUses: z.number().optional(),
      validFrom: z.date().optional(),
      validUntil: z.date().optional(),
    }))
    .mutation(async ({ input }) => {
      const db2 = await db.getDb();
      if (!db2) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const { promoCodes: pc } = await import("../drizzle/schema");
      await db2.insert(pc).values({ ...input, code: input.code.toUpperCase(), discountValue: String(input.discountValue) } as any);
      return { success: true };
    }),

  // Analytics
  analytics: adminGuard
    .input(z.object({ eventId: z.number() }))
    .query(({ input }) => db.getEventAnalytics(input.eventId)),

  attendees: adminGuard
    .input(z.object({ eventId: z.number() }))
    .query(({ input }) => db.getAttendeesByEvent(input.eventId)),

  // Venues management
  listVenues: adminGuard.query(() => db.getVenues()),

  createVenue: adminGuard
    .input(z.object({
      slug: z.string(),
      name: z.string(),
      nameAr: z.string().optional(),
      description: z.string().optional(),
      descriptionAr: z.string().optional(),
      city: z.string(),
      address: z.string().optional(),
      addressAr: z.string().optional(),
      lat: z.string().optional(),
      lng: z.string().optional(),
      imageUrl: z.string().optional(),
      capacity: z.number().optional(),
      amenities: z.array(z.string()).optional(),
      parkingInfo: z.string().optional(),
      parkingInfoAr: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db2 = await db.getDb();
      if (!db2) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const { venues: v } = await import("../drizzle/schema");
      await db2.insert(v).values(input as any);
      return { success: true };
    }),

  // Dashboard stats
  getDashboardStats: adminGuard.query(async () => {
    const dbConn = await db.getDb();
    if (!dbConn) return { totalRevenue: 0, totalTicketsSold: 0, activeEvents: 0, totalOrders: 0 };
    const { orders: ordersT, events: eventsT } = await import("../drizzle/schema");
    const { sql: sqlFn, eq: eqFn } = await import("drizzle-orm");
    const [revResult, ticketsResult, activeResult, ordersResult] = await Promise.all([
      dbConn.select({ total: sqlFn<number>`COALESCE(SUM(total), 0)` }).from(ordersT).where(eqFn(ordersT.status, "paid")),
      dbConn.select({ count: sqlFn<number>`COALESCE(SUM(tickets_sold), 0)` }).from(eventsT),
      dbConn.select({ count: sqlFn<number>`COUNT(*)` }).from(eventsT).where(eqFn(eventsT.status, "upcoming")),
      dbConn.select({ count: sqlFn<number>`COUNT(*)` }).from(ordersT),
    ]);
    return {
      totalRevenue: Number(revResult[0]?.total ?? 0),
      totalTicketsSold: Number(ticketsResult[0]?.count ?? 0),
      activeEvents: Number(activeResult[0]?.count ?? 0),
      totalOrders: Number(ordersResult[0]?.count ?? 0),
    };
  }),

  getRecentOrders: adminGuard.query(async () => {
    const dbConn = await db.getDb();
    if (!dbConn) return [];
    const { orders: ordersT, events: eventsT } = await import("../drizzle/schema");
    const { desc: descFn, eq: eqFn } = await import("drizzle-orm");
    return dbConn.select({
      id: ordersT.id,
      reference: ordersT.reference,
      guestName: ordersT.guestName,
      guestEmail: ordersT.guestEmail,
      total: ordersT.total,
      status: ordersT.status,
      createdAt: ordersT.createdAt,
      eventTitle: eventsT.title,
    }).from(ordersT)
      .leftJoin(eventsT, eqFn(ordersT.eventId, eventsT.id))
      .orderBy(descFn(ordersT.createdAt))
      .limit(20);
  }),

  // CMS
  getCmsSettings: adminGuard.query(() => db.getAllCmsSettings()),

  setCmsSetting: adminGuard
    .input(z.object({ key: z.string(), value: z.any() }))
    .mutation(async ({ input }) => {
      await db.setCmsSetting(input.key, input.value);
      return { success: true };
    }),

  // ── Real-time analytics procedures ──────────────────────────────────────
  getSalesTimeline: adminGuard
    .input(z.object({ period: z.enum(["24h", "7d", "30d"]).default("7d") }))
    .query(async ({ input }) => {
      const dbConn = await db.getDb();
      if (!dbConn) return [];
      const { orders: ordersT } = await import("../drizzle/schema");
      const { sql: sqlFn, gte: gteFn, eq: eqFn } = await import("drizzle-orm");
      const now = new Date();
      let since: Date;
      let groupFormat: string;
      if (input.period === "24h") {
        since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        groupFormat = "%Y-%m-%d %H:00";
      } else if (input.period === "7d") {
        since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        groupFormat = "%Y-%m-%d";
      } else {
        since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        groupFormat = "%Y-%m-%d";
      }
      const rows = await dbConn
        .select({
          period: sqlFn<string>`DATE_FORMAT(created_at, ${groupFormat})`,
          revenue: sqlFn<number>`COALESCE(SUM(CASE WHEN status='paid' THEN total ELSE 0 END), 0)`,
          orders: sqlFn<number>`COUNT(*)`,
          tickets: sqlFn<number>`COALESCE(SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END), 0)`,
        })
        .from(ordersT)
        .where(gteFn(ordersT.createdAt, since))
        .groupBy(sqlFn`DATE_FORMAT(created_at, ${groupFormat})`)
        .orderBy(sqlFn`DATE_FORMAT(created_at, ${groupFormat})`);
      return rows.map(r => ({
        period: r.period,
        revenue: Number(r.revenue),
        orders: Number(r.orders),
        tickets: Number(r.tickets),
      }));
    }),

  getEventBreakdown: adminGuard.query(async () => {
    const dbConn = await db.getDb();
    if (!dbConn) return [];
    const { orders: ordersT, events: eventsT } = await import("../drizzle/schema");
    const { sql: sqlFn, eq: eqFn } = await import("drizzle-orm");
    const rows = await dbConn
      .select({
        eventId: eventsT.id,
        eventTitle: eventsT.title,
        totalCapacity: eventsT.totalCapacity,
        ticketsSold: eventsT.ticketsSold,
        revenue: sqlFn<number>`COALESCE(SUM(CASE WHEN ${ordersT.status}='paid' THEN ${ordersT.total} ELSE 0 END), 0)`,
        orderCount: sqlFn<number>`COUNT(DISTINCT ${ordersT.id})`,
      })
      .from(eventsT)
      .leftJoin(ordersT, eqFn(ordersT.eventId, eventsT.id))
      .groupBy(eventsT.id, eventsT.title, eventsT.totalCapacity, eventsT.ticketsSold)
      .orderBy(sqlFn`COALESCE(SUM(CASE WHEN ${ordersT.status}='paid' THEN ${ordersT.total} ELSE 0 END), 0) DESC`);
    return rows.map(r => ({
      eventId: r.eventId,
      eventTitle: r.eventTitle,
      totalCapacity: r.totalCapacity ?? 0,
      ticketsSold: r.ticketsSold ?? 0,
      revenue: Number(r.revenue),
      orderCount: Number(r.orderCount),
      soldPct: r.totalCapacity ? Math.round(((r.ticketsSold ?? 0) / r.totalCapacity) * 100) : 0,
    }));
  }),

  getRecentActivity: adminGuard
    .input(z.object({ limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ input }) => {
      const dbConn = await db.getDb();
      if (!dbConn) return [];
      const { orders: ordersT, events: eventsT } = await import("../drizzle/schema");
      const { desc: descFn, eq: eqFn } = await import("drizzle-orm");
      const rows = await dbConn
        .select({
          id: ordersT.id,
          reference: ordersT.reference,
          guestName: ordersT.guestName,
          total: ordersT.total,
          status: ordersT.status,
          createdAt: ordersT.createdAt,
          eventTitle: eventsT.title,
          eventId: eventsT.id,
        })
        .from(ordersT)
        .leftJoin(eventsT, eqFn(ordersT.eventId, eventsT.id))
        .orderBy(descFn(ordersT.createdAt))
        .limit(input.limit);
      return rows.map(r => ({
        ...r,
        total: Number(r.total),
      }));
    }),

  getUtmBreakdown: adminGuard.query(async () => {
    const dbConn = await db.getDb();
    if (!dbConn) return [];
    const { orders: ordersT } = await import("../drizzle/schema");
    const { sql: sqlFn, eq: eqFn, isNotNull } = await import("drizzle-orm");
    const rows = await dbConn
      .select({
        source: ordersT.utmSource,
        medium: ordersT.utmMedium,
        campaign: ordersT.utmCampaign,
        orders: sqlFn<number>`COUNT(*)`,
        revenue: sqlFn<number>`COALESCE(SUM(CASE WHEN status='paid' THEN total ELSE 0 END), 0)`,
      })
      .from(ordersT)
      .where(isNotNull(ordersT.utmSource))
      .groupBy(ordersT.utmSource, ordersT.utmMedium, ordersT.utmCampaign)
      .orderBy(sqlFn`COUNT(*) DESC`)
      .limit(20);
    return rows.map(r => ({
      source: r.source ?? "direct",
      medium: r.medium ?? "",
      campaign: r.campaign ?? "",
      orders: Number(r.orders),
      revenue: Number(r.revenue),
    }));
  }),

  // ─── Resend ticket email ──────────────────────────────────────────────────
  resendTicketEmail: adminGuard
    .input(z.object({ orderId: z.number() }))
    .mutation(async ({ input }) => {
      const order = await db.getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      if (!order.guestEmail) throw new TRPCError({ code: "BAD_REQUEST", message: "Order has no email address" });
      if (order.status !== "paid") throw new TRPCError({ code: "BAD_REQUEST", message: "Order is not paid" });

      const [itemsForEmail, attendeesForEmail, eventForEmail] = await Promise.all([
        db.getOrderItems(input.orderId),
        db.getAttendeesByOrder(input.orderId),
        db.getEventById(order.eventId),
      ]);
      const venueForEmail = eventForEmail?.venueId
        ? await db.getVenueById(eventForEmail.venueId)
        : undefined;

      const tierNameMap: Record<number, string> = {};
      for (const item of itemsForEmail) {
        if (item.tierId && item.tierName) tierNameMap[item.tierId] = item.tierName;
      }

      const ticketEntries: Array<{ qrCode: string; tierName: string; attendeeName?: string }> = [];
      if (attendeesForEmail.length > 0) {
        for (const att of attendeesForEmail) {
          ticketEntries.push({
            qrCode: att.qrCode,
            tierName: tierNameMap[att.tierId] ?? "General Admission",
            attendeeName: att.name ?? undefined,
          });
        }
      } else {
        for (const item of itemsForEmail) {
          for (let q = 0; q < item.quantity; q++) {
            ticketEntries.push({
              qrCode: `${order.reference}-${item.tierId}-${q + 1}`,
              tierName: item.tierName ?? "General Admission",
            });
          }
        }
      }

      const startDate = eventForEmail?.date ? new Date(eventForEmail.date) : new Date();
      const googleCalUrl = eventForEmail
        ? buildGoogleCalendarUrl({
            title: eventForEmail.title,
            startDate,
            location: venueForEmail?.name ?? eventForEmail.venueAddress ?? "",
          })
        : undefined;

      const result = await sendTicketEmail({
        toEmail: order.guestEmail,
        toName: order.guestName ?? "Guest",
        orderReference: order.reference,
        eventTitle: eventForEmail?.title ?? "Your Event",
        eventDate: startDate.toLocaleDateString("en-OM", {
          weekday: "long", year: "numeric", month: "long",
          day: "numeric", hour: "2-digit", minute: "2-digit",
        }),
        doorsOpen: eventForEmail?.doorsOpen ?? undefined,
        venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
        venueAddress: venueForEmail?.address ?? eventForEmail?.venueAddress ?? undefined,
        venueMapUrl: venueForEmail?.lat && venueForEmail?.lng
          ? `https://www.google.com/maps?q=${venueForEmail.lat},${venueForEmail.lng}`
          : undefined,
        eventImageUrl: eventForEmail?.imageUrl ?? undefined,
        tickets: ticketEntries,
        totalAmount: Number(order.total).toFixed(3),
        currency: "OMR",
        googleCalendarUrl: googleCalUrl,
        confirmationUrl: buildConfirmationUrl(order.reference, "https://omanevents.live"),
      });

      if (result.success) {
        await db.updateOrderEmailSent(input.orderId);
        return { success: true, simulated: result.simulated ?? false };
      }
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.error ?? "Email send failed" });
    }),

  // ─── Resend ticket via WhatsApp / SMS ────────────────────────────────────────
  resendTicketSms: adminGuard
    .input(z.object({ orderId: z.number() }))
    .mutation(async ({ input }) => {
      const order = await db.getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      if (!order.guestPhone) throw new TRPCError({ code: "BAD_REQUEST", message: "Order has no phone number" });
      if (order.status !== "paid") throw new TRPCError({ code: "BAD_REQUEST", message: "Order is not paid" });

      const [itemsForSms, attendeesForSms, eventForSms] = await Promise.all([
        db.getOrderItems(input.orderId),
        db.getAttendeesByOrder(input.orderId),
        db.getEventById(order.eventId),
      ]);
      const venueForSms = eventForSms?.venueId ? await db.getVenueById(eventForSms.venueId) : undefined;

      const tierNameMap: Record<number, string> = {};
      for (const item of itemsForSms) {
        if (item.tierId && item.tierName) tierNameMap[item.tierId] = item.tierName;
      }
      const ticketEntries = attendeesForSms.length > 0
        ? attendeesForSms.map(att => ({
            qrCode: att.qrCode,
            tierName: tierNameMap[att.tierId] ?? "General Admission",
            attendeeName: att.name ?? undefined,
          }))
        : itemsForSms.flatMap(item =>
            Array.from({ length: item.quantity }, (_, q) => ({
              qrCode: `${order.reference}-${item.tierId}-${q + 1}`,
              tierName: item.tierName ?? "General Admission",
            }))
          );

      const startDate = eventForSms?.date ? new Date(eventForSms.date) : new Date();
      const result = await sendTicketSms({
        toPhone: order.guestPhone,
        toName: order.guestName ?? "Guest",
        orderReference: order.reference,
        eventTitle: eventForSms?.title ?? "Your Event",
        eventDate: startDate.toLocaleDateString("en-OM", {
          weekday: "long", year: "numeric", month: "long",
          day: "numeric", hour: "2-digit", minute: "2-digit",
        }),
        venueName: venueForSms?.name ?? eventForSms?.venueName ?? "Venue TBC",
        tickets: ticketEntries,
        totalAmount: Number(order.total).toFixed(3),
        currency: "OMR",
        confirmationUrl: buildConfirmationUrl(order.reference, "https://omanevents.live"),
      });

      if (result.success && result.channel) {
        await db.updateOrderSmsSent(input.orderId, result.channel);
        return { success: true, channel: result.channel, simulated: result.simulated ?? false };
      }
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.error ?? "SMS send failed" });
    }),

  // ─── Delivery status for an order ──────────────────────────────────────────────────
  getDeliveryStatus: adminGuard
    .input(z.object({ orderId: z.number() }))
    .query(async ({ input }) => {
      const status = await db.getOrderDeliveryStatus(input.orderId);
      if (!status) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      return {
        ...status,
        twilioConfigured: isTwilioConfigured(),
      };
    }),

  // ─── Check-In Procedures ──────────────────────────────────────────────────
  checkIn: adminGuard
    .input(z.object({ qrCode: z.string().min(1), eventId: z.number().optional() }))
    .mutation(async ({ input }) => {
      return db.checkInAttendeeByQr(input.qrCode, input.eventId);
    }),

  lookupQr: adminGuard
    .input(z.object({ qrCode: z.string().min(1), eventId: z.number().optional() }))
    .query(async ({ input }) => {
      return db.lookupAttendeeByQr(input.qrCode);
    }),

  getCheckInStats: adminGuard
    .input(z.object({ eventId: z.number().optional() }))
    .query(async ({ input }) => {
      return db.getCheckInStats(input.eventId);
    }),

  getEventsForScanner: adminGuard.query(async () => {
    const allEvents = await db.getAllEventsAdmin();
    return allEvents.map(e => ({ id: e.id, title: e.title, slug: e.slug, date: e.date }));
  }),

  // ─── Push broadcast ─────────────────────────────────────────────────────────
  /** Get subscriber count (total or scoped to buyers of a specific event) */
  getPushStats: adminGuard
    .input(z.object({ eventId: z.number().optional() }))
    .query(async ({ input }) => {
      const count = await getPushSubscriberCount(input.eventId);
      return { subscriberCount: count };
    }),

  /** Broadcast a push notification to all subscribers (or event buyers) */
  broadcastPush: adminGuard
    .input(
      z.object({
        eventId: z.number().optional(),
        eventTitle: z.string().optional(),
        audience: z.enum(["all", "ticket_holders"]).default("all"),
        title: z.string().min(1).max(100),
        body: z.string().min(1).max(300),
        url: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await broadcastPushNotification(
        {
          title: input.title,
          body: input.body,
          url: input.url ?? "/events",
          icon: "/favicon.svg",
          badge: "/favicon.svg",
          tag: `broadcast-${Date.now()}`,
        },
        input.eventId
      );
      // Record broadcast in history
      await db.insertPushBroadcast({
        eventId: input.eventId ?? null,
        eventTitle: input.eventTitle ?? null,
        audience: input.audience,
        title: input.title,
        body: input.body,
        sentCount: result.sent,
        failedCount: result.failed,
        staleCount: result.staleRemoved,
      });
      return result;
    }),

  /** Broadcast an in-app notification to all users */
  broadcastInApp: adminGuard
    .input(z.object({
      title: z.string().min(1).max(150),
      body: z.string().min(1).max(500),
      type: z.enum(["info", "success", "warning", "urgent", "promotion"]).default("info"),
      url: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const count = await db.insertNotificationsForAllUsers({
        title: input.title,
        message: input.body,
        type: input.type,
        linkUrl: input.url ?? null,
      });
      return { success: true, sentTo: count };
    }),
  /** List past push broadcasts for audit log */
  getBroadcastHistory: adminGuard
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const [rows, total] = await Promise.all([
        db.listPushBroadcasts(input.limit, input.offset),
        db.countPushBroadcasts(),
      ]);
      return { rows, total };
    }),
  // ─── PayPal Orders ──────────────────────────────────────────────────────────
  getPayPalOrders: adminGuard
    .input(
      z.object({
        status: z.enum(["created", "approved", "captured", "failed", "cancelled"]).optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      return db.getPayPalOrdersAdmin({
        status: input.status,
        limit: input.limit,
        offset: input.offset,
      });
    }),
  // ─── PayPal Order Detail ──────────────────────────────────────────────────────────
  getPayPalOrderDetail: adminGuard
    .input(z.object({ paypalOrderId: z.string() }))
    .query(async ({ input }) => {
      // Get the paypal_order row joined with the linked order
      const paypalRows = await db.getPayPalOrdersAdmin({ paypalOrderId: input.paypalOrderId, limit: 1, offset: 0 });
      if (!paypalRows.rows.length) throw new TRPCError({ code: "NOT_FOUND", message: "PayPal order not found" });
      const paypalRow = paypalRows.rows[0];
      if (!paypalRow.orderId) return { paypalRow, orderItems: [], attendees: [] };
      const [items, atts] = await Promise.all([
        db.getOrderItems(paypalRow.orderId),
        db.getAttendeesByOrder(paypalRow.orderId),
      ]);
      return { paypalRow, orderItems: items, attendees: atts };
    }),

  // ─── Bulk Date Shift ─────────────────────────────────────────────────────────
  /** Preview: returns how many events would be affected and their titles */
  previewBulkShift: adminGuard
    .input(z.object({
      days: z.number().int().min(1).max(365),
      statusFilter: z.enum(["all", "upcoming", "past"]).default("all"),
    }))
    .query(async ({ input }) => {
      const rows = await db.getAllEventsAdmin();
      const filtered = input.statusFilter === "all"
        ? rows
        : rows.filter(e => e.status === input.statusFilter);
      return {
        count: filtered.length,
        preview: filtered.slice(0, 10).map(e => ({
          id: e.id,
          title: e.title,
          currentDate: e.date,
          newDate: new Date(new Date(e.date).getTime() + input.days * 86400000),
        })),
      };
    }),

  /** Execute: shift all matching event dates forward by N days */
  executeBulkShift: adminGuard
    .input(z.object({
      days: z.number().int().min(1).max(365),
      statusFilter: z.enum(["all", "upcoming", "past"]).default("all"),
      confirm: z.literal(true),
    }))
    .mutation(async ({ input }) => {
      const rows = await db.getAllEventsAdmin();
      const filtered = input.statusFilter === "all"
        ? rows
        : rows.filter(e => e.status === input.statusFilter);
      const msShift = input.days * 86400000;
      let updated = 0;
      for (const ev of filtered) {
        const newDate = new Date(new Date(ev.date).getTime() + msShift);
        const newEndDate = ev.endDate ? new Date(new Date(ev.endDate).getTime() + msShift) : undefined;
        await db.updateEvent(ev.id, {
          date: newDate,
          ...(newEndDate ? { endDate: newEndDate } : {}),
          status: "upcoming",
        });
        updated++;
      }
      return { updated };
    }),

  // ─── Payment Health Check ─────────────────────────────────────────────────
  paymentHealth: adminGuard.query(async () => {
    const thawaniMode = getThawaniMode();
    const thawaniConfigured = isThawaniConfigured();
    const paypalConfigured = isPayPalConfigured();
    const webhookSecretSet = Boolean(process.env.THAWANI_WEBHOOK_SECRET);
    const secretKeySet = Boolean(process.env.THAWANI_SECRET_KEY);
    const publishableKeySet = Boolean(process.env.THAWANI_PUBLISHABLE_KEY);

    let lastVerifiedAt: string | null = null;
    try {
      const raw = await db.getCmsSetting("thawani_last_verified_at");
      if (raw) lastVerifiedAt = String(raw);
    } catch {}

    // Determine overall health
    const healthy = thawaniConfigured && (thawaniMode === "live" || thawaniMode === "test");

    return {
      thawaniMode,
      thawaniConfigured,
      secretKeySet,
      publishableKeySet,
      webhookSecretSet,
      paypalConfigured,
      lastVerifiedAt,
      healthy,
    };
  }),

  // ─── Pending Order Reconciliation ────────────────────────────────────────
  /**
   * Returns orders with status='pending' that were created more than 30 minutes ago.
   * These are candidates for manual re-verification via Thawani's API.
   */
  getPendingOrders: adminGuard.query(async () => {
    const dbConn = await db.getDb();
    if (!dbConn) return [];
    const { orders: ordersT, events: eventsT } = await import("../drizzle/schema");
    const { eq, and, lt, sql } = await import("drizzle-orm");
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    return dbConn
      .select({
        id: ordersT.id,
        reference: ordersT.reference,
        guestName: ordersT.guestName,
        guestEmail: ordersT.guestEmail,
        total: ordersT.total,
        createdAt: ordersT.createdAt,
        eventTitle: eventsT.title,
        thawaniSessionId: ordersT.thawaniSessionId,
      })
      .from(ordersT)
      .leftJoin(eventsT, eq(ordersT.eventId, eventsT.id))
      .where(and(eq(ordersT.status, "pending"), lt(ordersT.createdAt, thirtyMinutesAgo)))
      .orderBy(sql`${ordersT.createdAt} DESC`);
  }),

  /**
   * Re-checks a single pending order against Thawani's API.
   * Safety guards:
   *   1. Idempotency — returns early if order is already paid/cancelled/refunded.
   *   2. No double-inventory — soldCount incremented only on first confirmation.
   *   3. No double-send — email/SMS skipped if emailSent=true.
   *   4. Provider evidence is bound to the persisted session, reference and amount.
   */
  recheckThawaniOrder: adminGuard
    .input(z.object({ orderId: z.number() }))
    .mutation(async ({ input }) => {
      const order = await db.getOrderById(input.orderId);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });

      assertCheckoutEnabled();
      if (!order.thawaniSessionId) return { confirmed: false, paymentStatus: "no_session_id" as const };
      const result = await confirmThawaniPayment(order, order.thawaniSessionId);
      const paymentStatus = result.success ? "paid" : result.cancelled ? "cancelled" : "unpaid";
      if (!result.success || result.alreadyPaid) {
        return { confirmed: result.success, paymentStatus, alreadyTerminal: result.alreadyPaid };
      }

      // ── Guard 3: No double-send — skip email if already sent ─────────────────
      try {
        const freshOrder = await db.getOrderById(order.id);
        if (freshOrder?.guestEmail && !freshOrder.emailSent) {
          const [itemsForEmail, attendeesForEmail, eventForEmail] = await Promise.all([
            db.getOrderItems(order.id),
            db.getAttendeesByOrder(order.id),
            db.getEventById(order.eventId),
          ]);
          const venueForEmail = eventForEmail?.venueId ? await db.getVenueById(eventForEmail.venueId) : undefined;
          const tierNameMap: Record<number, string> = {};
          for (const item of itemsForEmail) { if (item.tierId && item.tierName) tierNameMap[item.tierId] = item.tierName; }
          const ticketEntries = attendeesForEmail.length > 0
            ? attendeesForEmail.map(att => ({ qrCode: att.qrCode, tierName: tierNameMap[att.tierId] ?? "General Admission", attendeeName: att.name ?? undefined }))
            : itemsForEmail.flatMap(item => Array.from({ length: item.quantity }, (_, q) => ({ qrCode: `${freshOrder.reference}-${item.tierId}-${q + 1}`, tierName: item.tierName ?? "General Admission" })));
          const startDate = eventForEmail?.date ? new Date(eventForEmail.date) : new Date();
          const emailResult = await sendTicketEmail({
            toEmail: freshOrder.guestEmail,
            toName: freshOrder.guestName ?? "Guest",
            orderReference: freshOrder.reference,
            eventTitle: eventForEmail?.title ?? "Your Event",
            eventDate: startDate.toLocaleDateString("en-OM", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
            doorsOpen: eventForEmail?.doorsOpen ?? undefined,
            venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
            venueAddress: venueForEmail?.address ?? eventForEmail?.venueAddress ?? undefined,
            venueMapUrl: venueForEmail?.lat && venueForEmail?.lng ? `https://www.google.com/maps?q=${venueForEmail.lat},${venueForEmail.lng}` : undefined,
            eventImageUrl: eventForEmail?.imageUrl ?? undefined,
            tickets: ticketEntries,
            totalAmount: Number(freshOrder.total).toFixed(3),
            currency: "OMR",
            googleCalendarUrl: eventForEmail ? buildGoogleCalendarUrl({ title: eventForEmail.title, startDate, location: venueForEmail?.name ?? eventForEmail.venueAddress ?? "" }) : undefined,
            appleWalletUrl: `https://omanevents.live/api/wallet/apple/${freshOrder.reference}`,
            googleWalletUrl: await (async () => {
              try {
                const passData = buildWalletPassData({
                  orderReference: freshOrder.reference,
                  eventTitle: eventForEmail?.title ?? "Event",
                  eventDate: startDate,
                  venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
                  venueCity: venueForEmail?.city ?? "Muscat",
                  venueAddress: venueForEmail?.address ?? eventForEmail?.venueAddress ?? undefined,
                  tierName: ticketEntries[0]?.tierName ?? "General Admission",
                  attendeeName: freshOrder.guestName ?? "Guest",
                  qrCodeData: ticketEntries[0]?.qrCode ?? freshOrder.reference,
                  heroImageUrl: eventForEmail?.imageUrl ?? undefined,
                });
                return await generateGoogleWalletUrl(passData);
              } catch { return undefined; }
            })(),
            confirmationUrl: buildConfirmationUrl(freshOrder.reference, "https://omanevents.live"),
          });
          if (emailResult.success) {
            await db.updateOrderEmailSent(order.id);
            console.log(`[recheckThawaniOrder] orderId=${order.id} ticket email sent to ${freshOrder.guestEmail}`);
          } else {
            console.warn(`[recheckThawaniOrder] orderId=${order.id} email failed — attempting SMS/WhatsApp fallback`);
            const phone = freshOrder.guestPhone;
            if (phone && isTwilioConfigured()) {
              try {
                const smsResult = await sendTicketSms({
                  toPhone: phone,
                  toName: freshOrder.guestName ?? "Guest",
                  orderReference: freshOrder.reference,
                  eventTitle: eventForEmail?.title ?? "Your Event",
                  eventDate: startDate.toLocaleDateString("en-OM", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }),
                  venueName: venueForEmail?.name ?? eventForEmail?.venueName ?? "Venue TBC",
                  tickets: ticketEntries,
                  totalAmount: Number(freshOrder.total).toFixed(3),
                  currency: "OMR",
                  confirmationUrl: buildConfirmationUrl(freshOrder.reference, "https://omanevents.live"),
                });
                if (smsResult.success && smsResult.channel) {
                  await db.updateOrderSmsSent(order.id, smsResult.channel);
                  console.log(`[recheckThawaniOrder] orderId=${order.id} fallback ${smsResult.channel} sent`);
                }
              } catch (smsErr) { console.error(`[recheckThawaniOrder] orderId=${order.id} SMS fallback failed:`, smsErr); }
            }
          }
        } else if (freshOrder?.emailSent) {
          console.log(`[recheckThawaniOrder] orderId=${order.id} email already sent — skipping (no double-send)`);
        }
      } catch (emailErr) { console.error(`[recheckThawaniOrder] orderId=${order.id} email block error:`, emailErr); }

      // ── Update last-verified timestamp ───────────────────────────────────────
      try { await db.setCmsSetting("thawani_last_verified_at", new Date().toISOString()); } catch {}

      return { confirmed: true, paymentStatus };
    }),

  /** Create a targeted notification broadcast with audience selector */
  createNotificationBroadcast: adminGuard
    .input(z.object({
      title: z.string().min(1).max(150),
      message: z.string().min(1).max(1000),
      type: z.enum(["info", "success", "warning", "urgent", "promotion"]).default("info"),
      linkUrl: z.string().url().optional().or(z.literal("")),
      eventId: z.number().optional(),
      audience: z.enum(["all", "event_buyers", "vip"]).default("all"),
    }))
    .mutation(async ({ ctx, input }) => {
      const drizzleDb = await db.getDb();
      if (!drizzleDb) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });
      let recipientIds: number[] = [];
      if (input.audience === "all") {
        const { users } = await import("../drizzle/schema");
        const allUsers = await drizzleDb.select({ id: users.id }).from(users);
        recipientIds = allUsers.map((u) => u.id);
      } else if (input.audience === "event_buyers" && input.eventId) {
        const { orders } = await import("../drizzle/schema");
        const { eq, isNotNull } = await import("drizzle-orm");
        const buyers = await drizzleDb
          .select({ userId: orders.userId })
          .from(orders)
          .where(eq(orders.eventId, input.eventId))
          .then((rows) => rows.filter((r) => r.userId != null));
        recipientIds = Array.from(new Set(buyers.map((b) => b.userId as number)));
      } else if (input.audience === "vip") {
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const vips = await drizzleDb.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
        recipientIds = vips.map((u) => u.id);
      }
      const notifId = await db.createNotificationBroadcast(
        {
          title: input.title,
          message: input.message,
          type: input.type,
          linkUrl: input.linkUrl || null,
          eventId: input.eventId ?? null,
          createdByAdminId: ctx.user.id,
        },
        recipientIds
      );
      console.log(`[createNotificationBroadcast] admin=${ctx.user.id} notifId=${notifId} audience=${input.audience} recipients=${recipientIds.length}`);
      return { success: true, notifId, recipientCount: recipientIds.length };
    }),

  /** List sent notifications with recipient count for admin history */
  getSentNotifications: adminGuard
    .input(z.object({ limit: z.number().min(1).max(100).default(50), offset: z.number().min(0).default(0) }).optional())
    .query(async ({ input }) => {
      const limit = input?.limit ?? 50;
      const offset = input?.offset ?? 0;
      const items = await db.listSentNotifications(limit, offset);
      return { items };
    }),
});
// ─── CMS Public Routerr ────────────────────────────────────────────────────────
const cmsRouter = router({
  get: publicProcedure
    .input(z.object({ key: z.string() }))
    .query(({ input }) => db.getCmsSetting(input.key)),
});

// ─── Push Notifications Router ─────────────────────────────────────────────
const pushRouter = router({
  /** Subscribe this user to browser push notifications */
  subscribe: protectedProcedure
    .input(z.object({
      endpoint: z.string().url(),
      p256dh: z.string(),
      auth: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      await upsertPushSubscription(ctx.user.id, {
        endpoint: input.endpoint,
        keys: { p256dh: input.p256dh, auth: input.auth },
      });
      return { success: true };
    }),

  /** Unsubscribe this user from browser push notifications */
  unsubscribe: protectedProcedure
    .mutation(async ({ ctx }) => {
      await deletePushSubscription(ctx.user.id);
      return { success: true };
    }),

  /** Get current push subscription status for this user */
  status: protectedProcedure
    .query(async ({ ctx }) => {
      const sub = await getPushSubscription(ctx.user.id);
      return { subscribed: !!sub, endpoint: sub?.endpoint ?? null };
    }),
});

// ─── Orders Router (user-facing) ────────────────────────────────────────────
const ordersRouter = router({
  myTickets: protectedProcedure.query(({ ctx }) =>
    db.getMyOrders(ctx.user.id)
  ),
  toggleReminder: protectedProcedure
    .input(z.object({ orderId: z.number(), enable: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const dbConn = await (await import("./db")).getDb();
      if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      // Verify ownership
      const { orders: ordersTable } = await import("../drizzle/schema");
      const { eq, and } = await import("drizzle-orm");
      const rows = await dbConn
        .select({
          id: ordersTable.id,
          reference: ordersTable.reference,
          status: ordersTable.status,
          eventDate: (await import("../drizzle/schema")).events.date,
          eventTitle: (await import("../drizzle/schema")).events.title,
        })
        .from(ordersTable)
        .innerJoin((await import("../drizzle/schema")).events, eq(ordersTable.eventId, (await import("../drizzle/schema")).events.id))
        .where(and(eq(ordersTable.id, input.orderId), eq(ordersTable.userId, ctx.user.id)))
        .limit(1);

      const order = rows[0];
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      if (order.status !== "paid") throw new TRPCError({ code: "BAD_REQUEST", message: "Only paid orders can have reminders" });

      // The scheduler (server/jobs/reminders.ts) sends reminders for enabled,
      // paid orders ~24 h before the event; reminderSentAt prevents repeats.
      await dbConn.update(ordersTable)
        .set({ reminderEnabled: input.enable, reminderSentAt: null })
        .where(eq(ordersTable.id, order.id));

      return { enabled: input.enable };
    }),
});

// ─── Investors Router ───────────────────────────────────────────────────────
const investorsRouter = router({
  submitEnquiry: publicProcedure
    .input(z.object({
      name: z.string().min(2).max(255),
      email: z.string().email().max(255),
      organisation: z.string().max(255).optional(),
      interestArea: z.enum(["general", "partnership", "fintech", "other"]).default("general"),
      message: z.string().max(2000).optional(),
    }))
    .mutation(async ({ input }) => {
      const id = await db.insertInvestorEnquiry({
        name: input.name,
        email: input.email,
        organisation: input.organisation ?? null,
        interestArea: input.interestArea,
        message: input.message ?? null,
      });
      try {
        const { notifyOwner } = await import("./_core/notification");
        await notifyOwner({
          title: `New Investor Enquiry from ${input.name}`,
          content: `Organisation: ${input.organisation ?? "N/A"}\nInterest Area: ${input.interestArea}\nEmail: ${input.email}\n\n${input.message ?? ""}`,
        });
      } catch { /* non-critical */ }
      return { success: true, id };
    }),

  getEnquiries: adminGuard
    .input(z.object({ limit: z.number().min(1).max(100).default(50), offset: z.number().min(0).default(0) }).optional())
    .query(async ({ input }) => {
      const limit = input?.limit ?? 50;
      const offset = input?.offset ?? 0;
      const [enquiries, total] = await Promise.all([
        db.listInvestorEnquiries(limit, offset),
        db.countInvestorEnquiries(),
      ]);
      return { enquiries, total };
    }),
});

// ─── Organizers Router ──────────────────────────────────────────────────────
const organizersRouter = router({
  submitEnquiry: publicProcedure
    .input(z.object({
      name: z.string().min(2).max(255),
      email: z.string().email().max(255),
      phone: z.string().max(50).optional(),
      company: z.string().max(255).optional(),
      eventType: z.enum(["nightlife", "concerts", "family", "corporate", "sports", "cultural", "other"]).default("other"),
      expectedAttendees: z.string().max(50).optional(),
      message: z.string().max(2000).optional(),
    }))
    .mutation(async ({ input }) => {
      const id = await db.insertOrganizerEnquiry({
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        company: input.company ?? null,
        eventType: input.eventType,
        expectedAttendees: input.expectedAttendees ?? null,
        message: input.message ?? null,
      });
      try {
        const { notifyOwner } = await import("./_core/notification");
        await notifyOwner({
          title: `New Organizer Enquiry from ${input.name}`,
          content: `Company: ${input.company ?? "N/A"}\nEvent Type: ${input.eventType}\nExpected Attendees: ${input.expectedAttendees ?? "N/A"}\nEmail: ${input.email}\nPhone: ${input.phone ?? "N/A"}\n\n${input.message ?? ""}`,
        });
      } catch { /* non-critical */ }
      return { success: true, id };
    }),
  getEnquiries: adminGuard
    .input(z.object({ limit: z.number().min(1).max(100).default(50), offset: z.number().min(0).default(0) }).optional())
    .query(async ({ input }) => {
      const limit = input?.limit ?? 50;
      const offset = input?.offset ?? 0;
      const [enquiries, total] = await Promise.all([
        db.listOrganizerEnquiries(limit, offset),
        db.countOrganizerEnquiries(),
      ]);
      return { enquiries, total };
    }),
  updateStatus: adminGuard
    .input(z.object({ id: z.number(), status: z.enum(["new", "contacted", "onboarded", "declined"]) }))
    .mutation(async ({ input }) => {
      await db.updateOrganizerEnquiryStatus(input.id, input.status);
      return { success: true };
    }),
});

// ─── Notifications Router (in-app) ─────────────────────────────────────────
const notificationsRouter = router({
  /** Get paginated in-app notifications for the current user */
  getAll: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(30), offset: z.number().min(0).default(0) }).optional())
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 30;
      const offset = input?.offset ?? 0;
      const items = await db.getNotificationsForUser(ctx.user.id, limit, offset);
      return { items };
    }),
  /** Get unread notification count for the bell badge */
  unreadCount: protectedProcedure
    .query(async ({ ctx }) => {
      const count = await db.getUnreadNotificationCount(ctx.user.id);
      return { count };
    }),
  /** Mark a single notification as read */
  markRead: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.markNotificationRead(input.id, ctx.user.id);
      return { success: true };
    }),
  /** Mark all notifications as read */
  markAllRead: protectedProcedure
    .mutation(async ({ ctx }) => {
      await db.markAllNotificationsRead(ctx.user.id);
      return { success: true };
    }),
  /** Alias: listMine — same as getAll, explicit name for Sprint 15 */
  listMine: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).default(30), offset: z.number().min(0).default(0) }).optional())
    .query(async ({ ctx, input }) => {
      const limit = input?.limit ?? 30;
      const offset = input?.offset ?? 0;
      const items = await db.getNotificationsForUser(ctx.user.id, limit, offset);
      return { items };
    }),
});
// ─── Media Router ──────────────────────────────────────────────────────────────
const mediaRouter = router({
  submitApplication: publicProcedure
    .input(z.object({
      name: z.string().min(2).max(255),
      email: z.string().email().max(255),
      outlet: z.string().min(2).max(255),
      outletType: z.enum(["newspaper","magazine","tv","radio","online","podcast","influencer","other"]).default("online"),
      website: z.string().url().optional().or(z.literal("")),
      socialHandle: z.string().max(255).optional(),
      coverageType: z.enum(["review","interview","photography","videography","live_coverage","feature","other"]).default("review"),
      eventInterest: z.string().max(1000).optional(),
      message: z.string().max(2000).optional(),
    }))
    .mutation(async ({ input }) => {
      const drizzleDb = await db.getDb();
      const { mediaAccreditations } = await import("../drizzle/schema");
      if (!drizzleDb) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await drizzleDb.insert(mediaAccreditations).values({
        name: input.name,
        email: input.email,
        outlet: input.outlet,
        outletType: input.outletType,
        website: input.website || null,
        socialHandle: input.socialHandle || null,
        coverageType: input.coverageType,
        eventInterest: input.eventInterest || null,
        message: input.message || null,
      });
      try {
        const { notifyOwner } = await import("./_core/notification");
        await notifyOwner({
          title: `New Media Accreditation from ${input.name} (${input.outlet})`,
          content: `Type: ${input.outletType}\nCoverage: ${input.coverageType}\nEmail: ${input.email}\nWebsite: ${input.website ?? "N/A"}\n\n${input.message ?? ""}`,
        });
      } catch { /* non-critical */ }
      return { success: true };
    }),

  getApplications: adminGuard
    .query(async () => {
      const drizzleDb = await db.getDb();
      const { mediaAccreditations } = await import("../drizzle/schema");
      const { desc } = await import("drizzle-orm");
      if (!drizzleDb) return [];
      return drizzleDb.select().from(mediaAccreditations).orderBy(desc(mediaAccreditations.createdAt)).limit(100);
    }),
});

// ─── Sponsors Router ──────────────────────────────────────────────────────────
const sponsorsRouter = router({
  enquire: publicProcedure
    .input(z.object({
      name: z.string().min(2).max(255),
      email: z.string().email().max(255),
      company: z.string().min(2).max(255),
      phone: z.string().max(50).optional(),
      packageInterest: z.enum(["title","gold","silver","bronze","custom"]).default("gold"),
      budget: z.string().max(100).optional(),
      targetAudience: z.string().max(1000).optional(),
      message: z.string().max(2000).optional(),
    }))
    .mutation(async ({ input }) => {
      const drizzleDb = await db.getDb();
      const { sponsorEnquiries } = await import("../drizzle/schema");
      if (!drizzleDb) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      await drizzleDb.insert(sponsorEnquiries).values({
        name: input.name,
        email: input.email,
        company: input.company,
        phone: input.phone || null,
        packageInterest: input.packageInterest,
        budget: input.budget || null,
        targetAudience: input.targetAudience || null,
        message: input.message || null,
      });
      try {
        const { notifyOwner } = await import("./_core/notification");
        await notifyOwner({
          title: `New Sponsor Enquiry from ${input.company} (${input.name})`,
          content: `Package: ${input.packageInterest}\nBudget: ${input.budget ?? "N/A"}\nEmail: ${input.email}\n\n${input.message ?? ""}`,
        });
      } catch { /* non-critical */ }
      return { success: true };
    }),

  getEnquiries: adminGuard
    .query(async () => {
      const drizzleDb = await db.getDb();
      const { sponsorEnquiries } = await import("../drizzle/schema");
      const { desc } = await import("drizzle-orm");
      if (!drizzleDb) return [];
      return drizzleDb.select().from(sponsorEnquiries).orderBy(desc(sponsorEnquiries.createdAt)).limit(100);
    }),
});

// ─── Contact Router ───────────────────────────────────────────────────────────
const contactRouter = router({
  submit: publicProcedure
    .input(z.object({
      name: z.string().min(1).max(255),
      email: z.string().email().max(255),
      message: z.string().min(1).max(2000),
    }))
    .mutation(async ({ input }) => {
      const id = await db.insertContactSubmission({
        name: input.name,
        email: input.email,
        message: input.message,
      });
      return { success: true, id };
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    requestCode: publicProcedure
      .input(z.object({
        email: z.string().trim().email().max(320),
        lang: z.enum(["en", "ar"]).default("en"),
      }))
      .mutation(async ({ input }) => {
        try {
          await requestLoginCode(input.email, input.lang);
        } catch (err) {
          if (err instanceof LoginError) {
            throw new TRPCError({
              code: err.reason === "rate_limited" ? "TOO_MANY_REQUESTS" : "INTERNAL_SERVER_ERROR",
              message: err.message,
            });
          }
          throw err;
        }
        return { success: true } as const;
      }),
    verifyCode: publicProcedure
      .input(z.object({
        email: z.string().trim().email().max(320),
        code: z.string().trim().min(6).max(12),
      }))
      .mutation(async ({ ctx, input }) => {
        let user;
        try {
          user = await verifyLoginCode(input.email, input.code);
        } catch (err) {
          if (err instanceof LoginError) {
            throw new TRPCError({
              code: err.reason === "invalid_code" ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR",
              message: err.message,
            });
          }
          throw err;
        }
        const token = await createSessionToken(user.openId);
        ctx.res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(ctx.req), maxAge: SESSION_TTL_MS });
        return user;
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  venues: venuesRouter,
  events: eventsRouter,
  tiers: tiersRouter,
  checkout: checkoutRouter,
  admin: adminRouter,
  cms: cmsRouter,
  search: searchRouter,
  recommendations: recommendationsRouter,
  orders: ordersRouter,
  push: pushRouter,
  investors: investorsRouter,
  organizers: organizersRouter,
  notifications: notificationsRouter,
  media: mediaRouter,
  sponsors: sponsorsRouter,
  contact: contactRouter,
});

export type AppRouter = typeof appRouter;
