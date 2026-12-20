const DEF_ELEMENT_ID_REGEX =
  /<(?:clipPath|mask|filter|linearGradient|radialGradient|pattern)\b[^>]*?\bid="([^"]+)"/g;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Prefixes SVG `<defs>` IDs (and their matching `url(#id)` / `href="#id"` /
 * `xlink:href="#id"` references) so multiple inline console SVGs can stay
 * mounted simultaneously in the DOM without colliding on shared IDs.
 */
export function scopeSvgDefs(
  svgMarkup: string,
  prefix: string,
  preserveIds: readonly string[] = [],
): string {
  const preserved = new Set(preserveIds);
  const ids = new Set<string>();

  for (const match of svgMarkup.matchAll(DEF_ELEMENT_ID_REGEX)) {
    const id = match[1];
    if (id && !preserved.has(id)) {
      ids.add(id);
    }
  }

  if (ids.size === 0) {
    return svgMarkup;
  }

  // Sort longest first to avoid partial prefix mismatches if any regex overlaps.
  const idList = [...ids].sort((a, b) => b.length - a.length);
  const idPattern = idList.map(escapeRegExp).join("|");

  const defAttrRegex = new RegExp(`\\bid="(${idPattern})"`, "g");
  const urlRefRegex = new RegExp(`url\\(#(${idPattern})\\)`, "g");
  const hrefRefRegex = new RegExp(`\\b(xlink:href|href)="#(${idPattern})"`, "g");

  return svgMarkup
    .replace(defAttrRegex, (_m, id: string) => `id="${prefix}${id}"`)
    .replace(urlRefRegex, (_m, id: string) => `url(#${prefix}${id})`)
    .replace(hrefRefRegex, (_m, attr: string, id: string) => `${attr}="#${prefix}${id}"`);
}
