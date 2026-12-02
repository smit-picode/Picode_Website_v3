/**
 * Uploaded images (/api/media/…) are stored at full size — case-study screenshots can be
 * several MB each. These helpers route them through Next.js's image optimizer, which resizes
 * them to the width actually needed and serves WebP/AVIF, cached after the first request.
 * Anything else (local previews in the admin, data: URLs, other paths) passes through unchanged.
 */

/** Widths the optimizer accepts (Next.js defaults: deviceSizes + imageSizes). */
const WIDTHS = [256, 384, 640, 750, 828, 1080, 1200, 1920, 2048] as const;

const optimizable = (src: string) => src.startsWith("/api/media/");

/** One resized URL, rounded up to an allowed width. */
export function mediaUrl(src: string, width: number, quality = 75) {
  if (!optimizable(src)) return src;
  const w = WIDTHS.find((x) => x >= width) ?? WIDTHS[WIDTHS.length - 1];
  return `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=${quality}`;
}

/**
 * src / srcSet / sizes for an <img> shown at up to `maxWidth` CSS pixels. The browser picks
 * the smallest file that's sharp on the visitor's screen (1× or 2×).
 */
export function mediaProps(src: string, maxWidth: number, sizes = `${maxWidth}px`, quality?: number) {
  if (!optimizable(src)) return { src };
  const widths = WIDTHS.filter((w) => w >= maxWidth * 0.75 && w <= maxWidth * 2.5);
  return {
    src: mediaUrl(src, maxWidth * 2, quality),
    srcSet: widths.map((w) => `${mediaUrl(src, w, quality)} ${w}w`).join(", "),
    sizes,
  };
}
