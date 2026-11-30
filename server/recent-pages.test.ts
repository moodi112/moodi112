import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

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

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("recent page router coverage", () => {
  it("contact.submit returns the created submission id", async () => {
    const insertSpy = vi.spyOn(db, "insertContactSubmission").mockResolvedValueOnce(1234);
    const caller = appRouter.createCaller(createPublicCtx());

    const result = await caller.contact.submit({
      name: "Test Contact",
      email: "contact@example.com",
      message: "Need help with tickets",
    });

    expect(result).toEqual({ success: true, id: 1234 });
    expect(insertSpy).toHaveBeenCalledWith({
      name: "Test Contact",
      email: "contact@example.com",
      message: "Need help with tickets",
    });
  });

  it("contact.submit rejects invalid input before touching the DB", async () => {
    const insertSpy = vi.spyOn(db, "insertContactSubmission");
    const caller = appRouter.createCaller(createPublicCtx());

    await expect(
      caller.contact.submit({
        name: "Test Contact",
        email: "not-an-email",
        message: "Need help with tickets",
      })
    ).rejects.toThrow();

    expect(insertSpy).not.toHaveBeenCalled();
  });

  it("events.bySlug parses JSON-backed fields and exposes venueSlug", async () => {
    vi.spyOn(db, "getEventBySlug").mockResolvedValueOnce({
      id: 77,
      slug: "json-backed-event",
      title: "JSON Backed Event",
      category: "Music",
      venueId: 9,
      galleryUrls: '["hero.jpg"]',
      artistLineup: '[{"name":"DJ Test"}]',
      schedule: '[{"time":"20:00","label":"Doors"}]',
      faqs: '[{"question":"What time?","answer":"8 PM"}]',
      whatToExpect: '["Lights"]',
      tags: '["festival","music"]',
    } as any);
    vi.spyOn(db, "getTiersByEvent").mockResolvedValueOnce([] as any);
    vi.spyOn(db, "getRelatedEvents").mockResolvedValueOnce([] as any);
    vi.spyOn(db, "getVenueById").mockResolvedValueOnce({ slug: "royal-opera-house-muscat" } as any);

    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.events.bySlug({ slug: "json-backed-event" });

    expect(result.event.galleryUrls).toEqual(["hero.jpg"]);
    expect(result.event.schedule).toEqual([{ time: "20:00", label: "Doors" }]);
    expect(result.event.faqs).toEqual([{ question: "What time?", answer: "8 PM" }]);
    expect(result.event.whatToExpect).toEqual(["Lights"]);
    expect(result.event.tags).toEqual(["festival", "music"]);
    expect(Array.isArray(result.event.artistLineup)).toBe(true);
    expect(result.event.venueSlug).toBe("royal-opera-house-muscat");
  });
});
