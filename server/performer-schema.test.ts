/**
 * Unit tests for shared/schemas/event.ts
 *
 * Covers PerformerSchema validation and the parseLineup helper, which is the
 * data-boundary guard that prevents React Error #31 (rendering an object as a
 * JSX child) and other shape mismatches.
 */
import { describe, expect, it, vi } from "vitest";
import {
  PerformerSchema,
  LineupSchema,
  parseLineup,
  type Performer,
} from "../shared/schemas/event";

// ─── PerformerSchema ──────────────────────────────────────────────────────────

describe("PerformerSchema", () => {
  it("accepts a valid {name, role} object", () => {
    const result = PerformerSchema.safeParse({ name: "DJ Armin", role: "DJ" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("DJ Armin");
      expect(result.data.role).toBe("DJ");
    }
  });

  it("accepts a name-only object (role is optional)", () => {
    const result = PerformerSchema.safeParse({ name: "Mystery Act" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Mystery Act");
      expect(result.data.role).toBeUndefined();
    }
  });

  it("coerces an empty-string role to undefined", () => {
    const result = PerformerSchema.safeParse({ name: "Silent DJ", role: "" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.role).toBeUndefined();
    }
  });

  it("accepts optional image and bio fields", () => {
    const result = PerformerSchema.safeParse({
      name: "Artist",
      role: "Live",
      image: "https://example.com/artist.jpg",
      bio: "Award-winning performer.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an object with a missing name", () => {
    const result = PerformerSchema.safeParse({ role: "DJ" });
    expect(result.success).toBe(false);
  });

  it("rejects an object with an empty name", () => {
    const result = PerformerSchema.safeParse({ name: "", role: "DJ" });
    expect(result.success).toBe(false);
  });

  it("rejects a plain string (not an object)", () => {
    const result = PerformerSchema.safeParse("DJ Armin");
    expect(result.success).toBe(false);
  });

  it("rejects null", () => {
    const result = PerformerSchema.safeParse(null);
    expect(result.success).toBe(false);
  });

  it("rejects an invalid image URL", () => {
    const result = PerformerSchema.safeParse({
      name: "Artist",
      image: "not-a-url",
    });
    expect(result.success).toBe(false);
  });
});

// ─── LineupSchema ─────────────────────────────────────────────────────────────

describe("LineupSchema", () => {
  it("accepts an empty array", () => {
    const result = LineupSchema.safeParse([]);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toHaveLength(0);
  });

  it("accepts an array of valid performers", () => {
    const raw = [
      { name: "Bass", role: "DJ" },
      { name: "Marhoobi", role: "DJ" },
    ];
    const result = LineupSchema.safeParse(raw);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toHaveLength(2);
  });

  it("rejects an array containing a plain string", () => {
    const result = LineupSchema.safeParse(["DJ Armin"]);
    expect(result.success).toBe(false);
  });
});

// ─── parseLineup ──────────────────────────────────────────────────────────────

describe("parseLineup", () => {
  it("returns validated performers for a well-formed array", () => {
    const raw = [
      { name: "Bass", role: "DJ" },
      { name: "Marhoobi", role: "DJ" },
    ];
    const result = parseLineup(raw, "secret-circle");
    expect(result).toHaveLength(2);
    expect(result[0]?.name).toBe("Bass");
  });

  it("returns an empty array for null input", () => {
    const result = parseLineup(null);
    expect(result).toEqual([]);
  });

  it("returns an empty array for undefined input", () => {
    const result = parseLineup(undefined);
    expect(result).toEqual([]);
  });

  it("returns an empty array for an empty array input", () => {
    const result = parseLineup([]);
    expect(result).toEqual([]);
  });

  it("recovers valid entries and drops invalid ones from a mixed array", () => {
    const raw = [
      { name: "Valid Artist", role: "Live" },
      "plain string — invalid",
      { role: "DJ" }, // missing name
      { name: "", role: "MC" }, // empty name
    ];
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = parseLineup(raw, "mixed-event");
    warnSpy.mockRestore();
    // Only the first entry is valid
    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe("Valid Artist");
  });

  it("logs a warning when the lineup contains invalid entries", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    parseLineup(["bad-string"], "test-event");
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("coerces empty-string roles to undefined in recovered entries", () => {
    const raw = [{ name: "Silent Artist", role: "" }];
    const result = parseLineup(raw, "empty-role-event");
    expect(result).toHaveLength(1);
    expect(result[0]?.role).toBeUndefined();
  });

  it("returns an empty array for a completely non-array input", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = parseLineup({ name: "Not an array" });
    warnSpy.mockRestore();
    expect(result).toEqual([]);
  });
});
