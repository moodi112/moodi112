import { readFileSync, writeFileSync } from "fs";

const filePath = "/home/ubuntu/oman-events/server/routers.ts";
let src = readFileSync(filePath, "utf8");

// 1. Insert searchRouter + recommendationsRouter before tiersRouter
const tiersMarker = "// ─── Tiers Router ─────────────────────────────────────────────────────────────";
const newRouters = `// ─── Search Router ───────────────────────────────────────────────────────────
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
});

`;

if (!src.includes("searchRouter")) {
  src = src.replace(tiersMarker, newRouters + tiersMarker);
  console.log("✅ Inserted searchRouter and recommendationsRouter");
} else {
  console.log("⚠️  searchRouter already exists, skipping insert");
}

// 2. Add search and recommendations to appRouter
const appRouterMarker = "  cms: cmsRouter,\n});";
const appRouterReplacement = `  cms: cmsRouter,
  search: searchRouter,
  recommendations: recommendationsRouter,
});`;

if (!src.includes("search: searchRouter")) {
  src = src.replace(appRouterMarker, appRouterReplacement);
  console.log("✅ Wired searchRouter and recommendationsRouter into appRouter");
} else {
  console.log("⚠️  Already wired, skipping");
}

writeFileSync(filePath, src, "utf8");
console.log("Done.");
