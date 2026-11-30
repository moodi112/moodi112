/**
 * stripHtml
 *
 * Strips all HTML tags from a string and decodes common HTML entities,
 * returning clean plain text. Safe to use in both server and client code.
 *
 * @param html  Raw HTML string (e.g. from Tiptap editor output)
 * @param maxLength  Optional max character length; appends "…" if truncated
 */
export function stripHtml(html: string | null | undefined, maxLength?: number): string {
  if (!html) return "";

  // Remove all HTML tags
  let text = html
    .replace(/<[^>]*>/g, " ")       // replace tags with a space
    .replace(/&nbsp;/g, " ")        // non-breaking space
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")           // collapse whitespace
    .trim();

  if (maxLength && text.length > maxLength) {
    // Truncate at word boundary when possible
    const cut = text.lastIndexOf(" ", maxLength);
    text = (cut > maxLength * 0.8 ? text.slice(0, cut) : text.slice(0, maxLength)) + "…";
  }

  return text;
}
