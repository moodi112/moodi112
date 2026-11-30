/**
 * sanitize.ts
 *
 * Server-side HTML sanitizer for rich-text fields (event descriptions).
 * Uses sanitize-html with a strict allowlist that matches exactly what
 * the Tiptap editor can produce, so no unsafe tags or attributes survive.
 *
 * Allowed elements:
 *   Block:  p, h2, h3, ul, ol, li, blockquote, hr
 *   Inline: strong, em, a, br
 *
 * Allowed attributes:
 *   a:           href (http/https/mailto only), target, rel
 *   p/h2/h3/li:  style (text-align only, from Tiptap TextAlign extension)
 *   All others:  none
 *
 * Usage:
 *   import { sanitizeDescription } from "./sanitize";
 *   const clean = sanitizeDescription(rawHtml);
 */
import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  // Block
  "p", "h2", "h3",
  "ul", "ol", "li",
  "blockquote",
  "hr", "br",
  // Inline
  "strong", "em", "a",
];

const TEXT_ALIGN_STYLE = /^text-align:\s*(left|center|right|justify)\s*;?$/i;

export function sanitizeDescription(html: string | null | undefined): string {
  if (!html) return "";

  const clean = sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      // Allow text-align style only (from Tiptap TextAlign extension)
      p: ["style"],
      h2: ["style"],
      h3: ["style"],
      li: ["style"],
    },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|center|right|justify)$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    // Force safe link attributes
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        target: "_blank",
        rel: "noopener noreferrer",
      }),
    },
    // Strip comments and scripts
    allowedScriptDomains: [],
    allowVulnerableTags: false,
    // Discard empty tags that sanitize-html might leave behind
    exclusiveFilter: (frame) => {
      // Remove completely empty non-void elements
      const voids = new Set(["hr", "br"]);
      return !voids.has(frame.tag) && !frame.text.trim() && !frame.mediaChildren.length;
    },
  });

  return clean;
}
