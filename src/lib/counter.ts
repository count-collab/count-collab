/**
 * Converts a counter title to a URL-safe slug.
 *
 * Examples:
 *   "My Awesome Counter" → "my-awesome-counter"
 *   "Hello World!!!" → "hello-world"
 *   "  spaced  out  " → "spaced-out"
 */
export function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize("NFD")
      // Strip combining diacritical marks (accents)
      .replace(/[\u0300-\u036f]/g, "")
      // Replace non-alphanumeric characters with hyphens
      .replace(/[^a-z0-9]+/g, "-")
      // Collapse multiple hyphens
      .replace(/-{2,}/g, "-")
      // Trim leading/trailing hyphens
      .replace(/^-|-$/g, "")
      // Truncate to 80 characters (break at last hyphen if possible)
      .slice(0, 80)
      .replace(/-$/, "")
  );
}

export function counterUrl(id: string, title: string): string {
  const slug = slugify(title);
  if (!slug) return `/c/${id}`;
  return `/c/${id}/${slug}`;
}

/** Approximate width of a rendered count in em, for sizing long numbers to fit. */
export function countWidthEm(count: number): number {
  const digits = String(Math.abs(count)).length;
  const separators = Math.floor((digits - 1) / 3);
  const digitEm = 0.68;
  return (digits + separators / 2) * digitEm + (count < 0 ? 0.5 : 0);
}
