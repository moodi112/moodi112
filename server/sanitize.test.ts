/**
 * sanitize.test.ts
 *
 * Unit tests for server/sanitize.ts (sanitizeDescription) and
 * shared/stripHtml.ts (stripHtml).
 *
 * Covers:
 *  - Empty / null / undefined inputs
 *  - Plain text pass-through
 *  - Allowed Tiptap tags preserved
 *  - Disallowed tags stripped
 *  - XSS vectors neutralised
 *  - Link attribute enforcement (target, rel, scheme)
 *  - text-align style preserved; other styles stripped
 *  - HTML entity decoding in stripHtml
 *  - Truncation at word boundary in stripHtml
 */

import { describe, it, expect } from "vitest";
import { sanitizeDescription } from "./sanitize";
import { stripHtml } from "../shared/stripHtml";

// ─── sanitizeDescription ──────────────────────────────────────────────────────

describe("sanitizeDescription", () => {
  // ── Null / empty inputs ────────────────────────────────────────────────────
  it("returns empty string for null", () => {
    expect(sanitizeDescription(null)).toBe("");
  });

  it("returns empty string for undefined", () => {
    expect(sanitizeDescription(undefined)).toBe("");
  });

  it("returns empty string for empty string", () => {
    expect(sanitizeDescription("")).toBe("");
  });

  // ── Plain text ─────────────────────────────────────────────────────────────
  it("passes plain text through unchanged", () => {
    const result = sanitizeDescription("<p>Hello world</p>");
    expect(result).toContain("Hello world");
  });

  // ── Allowed tags preserved ─────────────────────────────────────────────────
  it("preserves <strong>", () => {
    expect(sanitizeDescription("<p><strong>Bold</strong></p>")).toContain("<strong>Bold</strong>");
  });

  it("preserves <em>", () => {
    expect(sanitizeDescription("<p><em>Italic</em></p>")).toContain("<em>Italic</em>");
  });

  it("preserves <h2>", () => {
    expect(sanitizeDescription("<h2>Heading</h2>")).toContain("<h2>Heading</h2>");
  });

  it("preserves <h3>", () => {
    expect(sanitizeDescription("<h3>Subheading</h3>")).toContain("<h3>Subheading</h3>");
  });

  it("preserves <ul> and <li>", () => {
    const html = "<ul><li>Item 1</li><li>Item 2</li></ul>";
    const result = sanitizeDescription(html);
    expect(result).toContain("<ul>");
    expect(result).toContain("<li>Item 1</li>");
  });

  it("preserves <ol>", () => {
    const html = "<ol><li>First</li></ol>";
    expect(sanitizeDescription(html)).toContain("<ol>");
  });

  it("preserves <blockquote>", () => {
    expect(sanitizeDescription("<blockquote><p>Quote</p></blockquote>")).toContain("<blockquote>");
  });

  it("preserves <hr>", () => {
    expect(sanitizeDescription("<p>Above</p><hr><p>Below</p>")).toContain("<hr");
  });

  // ── Disallowed tags stripped ───────────────────────────────────────────────
  it("strips <script> tags and content", () => {
    const result = sanitizeDescription('<p>Safe</p><script>alert("xss")</script>');
    expect(result).not.toContain("<script");
    expect(result).not.toContain("alert");
  });

  it("strips <style> tags", () => {
    const result = sanitizeDescription("<style>body{color:red}</style><p>Text</p>");
    expect(result).not.toContain("<style");
    expect(result).not.toContain("color:red");
  });

  it("strips <iframe>", () => {
    const result = sanitizeDescription('<iframe src="https://evil.com"></iframe>');
    expect(result).not.toContain("<iframe");
  });

  it("strips <img>", () => {
    const result = sanitizeDescription('<p>Text</p><img src="x" onerror="alert(1)">');
    expect(result).not.toContain("<img");
    expect(result).not.toContain("onerror");
  });

  it("strips <div>", () => {
    const result = sanitizeDescription("<div>Wrapped</div>");
    expect(result).not.toContain("<div");
    expect(result).toContain("Wrapped");
  });

  it("strips <span>", () => {
    const result = sanitizeDescription("<span>Inline</span>");
    expect(result).not.toContain("<span");
    expect(result).toContain("Inline");
  });

  // ── XSS vectors ───────────────────────────────────────────────────────────
  it("strips onerror event attribute", () => {
    const result = sanitizeDescription('<p onerror="alert(1)">Text</p>');
    expect(result).not.toContain("onerror");
  });

  it("strips onclick event attribute", () => {
    const result = sanitizeDescription('<p onclick="evil()">Click</p>');
    expect(result).not.toContain("onclick");
  });

  it("strips javascript: href", () => {
    const result = sanitizeDescription('<a href="javascript:alert(1)">Click</a>');
    expect(result).not.toContain("javascript:");
  });

  it("strips data: href", () => {
    const result = sanitizeDescription('<a href="data:text/html,<script>alert(1)</script>">Click</a>');
    expect(result).not.toContain("data:");
  });

  it("strips vbscript: href", () => {
    const result = sanitizeDescription('<a href="vbscript:msgbox(1)">Click</a>');
    expect(result).not.toContain("vbscript:");
  });

  // ── Link attribute enforcement ─────────────────────────────────────────────
  it("adds target=_blank and rel=noopener to links", () => {
    const result = sanitizeDescription('<a href="https://example.com">Link</a>');
    expect(result).toContain('target="_blank"');
    expect(result).toContain('rel="noopener noreferrer"');
  });

  it("allows http and https hrefs", () => {
    const result = sanitizeDescription('<a href="https://oman.gov.om">Gov</a>');
    expect(result).toContain("https://oman.gov.om");
  });

  it("allows mailto hrefs", () => {
    const result = sanitizeDescription('<a href="mailto:info@example.com">Email</a>');
    expect(result).toContain("mailto:info@example.com");
  });

  // ── text-align style preserved ─────────────────────────────────────────────
  it("preserves text-align style on <p>", () => {
    const result = sanitizeDescription('<p style="text-align: center;">Centered</p>');
    expect(result).toContain("text-align");
    expect(result).toContain("center");
  });

  it("strips non-text-align styles", () => {
    const result = sanitizeDescription('<p style="color: red; font-size: 20px;">Styled</p>');
    expect(result).not.toContain("color");
    expect(result).not.toContain("font-size");
  });
});

// ─── stripHtml ────────────────────────────────────────────────────────────────

describe("stripHtml", () => {
  // ── Null / empty inputs ────────────────────────────────────────────────────
  it("returns empty string for null", () => {
    expect(stripHtml(null)).toBe("");
  });

  it("returns empty string for undefined", () => {
    expect(stripHtml(undefined)).toBe("");
  });

  it("returns empty string for empty string", () => {
    expect(stripHtml("")).toBe("");
  });

  // ── Plain text ─────────────────────────────────────────────────────────────
  it("returns plain text unchanged", () => {
    expect(stripHtml("Hello world")).toBe("Hello world");
  });

  // ── Tag stripping ──────────────────────────────────────────────────────────
  it("strips simple HTML tags", () => {
    expect(stripHtml("<p>Hello <strong>world</strong></p>")).toBe("Hello world");
  });

  it("strips nested tags", () => {
    expect(stripHtml("<ul><li>Item 1</li><li>Item 2</li></ul>")).toContain("Item 1");
  });

  it("strips self-closing tags", () => {
    expect(stripHtml("<p>Line 1</p><hr /><p>Line 2</p>")).toContain("Line 1");
    expect(stripHtml("<p>Line 1</p><hr /><p>Line 2</p>")).toContain("Line 2");
  });

  // ── Entity decoding ────────────────────────────────────────────────────────
  it("decodes &amp;", () => {
    expect(stripHtml("<p>Rock &amp; Roll</p>")).toBe("Rock & Roll");
  });

  it("decodes &lt; and &gt;", () => {
    expect(stripHtml("<p>a &lt; b &gt; c</p>")).toBe("a < b > c");
  });

  it("decodes &quot;", () => {
    expect(stripHtml("<p>Say &quot;hello&quot;</p>")).toBe('Say "hello"');
  });

  it("decodes &#39;", () => {
    expect(stripHtml("<p>It&#39;s fine</p>")).toBe("It's fine");
  });

  it("decodes &nbsp; to space", () => {
    const result = stripHtml("<p>Hello&nbsp;World</p>");
    expect(result).toBe("Hello World");
  });

  // ── Whitespace collapsing ──────────────────────────────────────────────────
  it("collapses multiple spaces", () => {
    expect(stripHtml("<p>Hello   World</p>")).toBe("Hello World");
  });

  it("trims leading and trailing whitespace", () => {
    expect(stripHtml("  <p>Hello</p>  ")).toBe("Hello");
  });

  // ── Truncation ────────────────────────────────────────────────────────────
  it("truncates at maxLength with ellipsis", () => {
    const long = "<p>" + "word ".repeat(50) + "</p>";
    const result = stripHtml(long, 30);
    expect(result.length).toBeLessThanOrEqual(35); // some slack for word boundary
    expect(result.endsWith("…")).toBe(true);
  });

  it("does not truncate when under maxLength", () => {
    const result = stripHtml("<p>Short text</p>", 100);
    expect(result).toBe("Short text");
    expect(result.endsWith("…")).toBe(false);
  });

  it("truncates at word boundary when possible", () => {
    // "Hello beautiful world" stripped = "Hello beautiful world" (21 chars)
    // maxLength=17 → lastIndexOf(" ", 17) = 5 ("Hello"), which is > 17*0.8=13.6? No, 5 < 13.6
    // so it falls back to hard cut at 17: "Hello beautiful w…" — test the word-boundary path
    // Use a length where the last space is within 80% of maxLength
    const result = stripHtml("<p>Hello beautiful world</p>", 20);
    // lastIndexOf(" ", 20) = 15 (before "world"), 15 > 20*0.8=16? No, 15 < 16
    // Try maxLength=19: lastIndexOf(" ", 19) = 15, 15 > 19*0.8=15.2? No
    // Try maxLength=18: lastIndexOf(" ", 18) = 15, 15 > 18*0.8=14.4? Yes → cut at 15 = "Hello beautiful…"
    const result2 = stripHtml("<p>Hello beautiful world</p>", 18);
    expect(result2).toBe("Hello beautiful…");
    // Verify the result does not contain a partial word before the ellipsis
    expect(result2.replace("…", "").trim().split(" ").every((w) => w.length > 0)).toBe(true);
  });
});
