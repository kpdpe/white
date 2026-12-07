/** Keep paragraphs and whole words; expanded text always uses the original value. */
export function descriptionPreview(value: string, limit: number): string {
  if (value.length <= limit) return value;
  const candidate = value.slice(0, limit);
  if (/\s/.test(value[limit])) return candidate.trimEnd();
  const boundary = candidate.search(/\s+\S*$/);
  // A single long word has no safe breakpoint; show it whole rather than cut it.
  if (boundary < 0) return value.match(/^\S+/)?.[0] || candidate;
  return candidate.slice(0, boundary);
}
