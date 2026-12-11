/**
 * Uploaded images (/api/media/…) are stored at full size — case-study screenshots can be
 * several MB each. `?w=` asks our own media route for a resized WebP copy, which is made once,
 * stored in the database and cached by the CDN for a year. (Not Next's on-demand optimizer:
 * resizing several multi-MB screenshots at the same moment made some of them time out.)
 * Anything else (local previews in the admin, data: URLs, other paths) passes through unchanged.
 */

/** Widths the media route makes. Keep in sync with MEDIA_WIDTHS on the server. */
export const MEDIA_WIDTHS = [160, 320, 480, 640, 828, 1080, 1440, 1920] as const;

const optimizable = (src: string) => /^\/api\/media\/[^/?#]+$/.test(src);

/** One resized URL, rounded up to an allowed width. */
export function mediaUrl(src: string, width: number) {
  if (!optimizable(src)) return src;
  const w = MEDIA_WIDTHS.find((x) => x >= width) ?? MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];
  return `${src}?w=${w}`;
}

/**
 * src / srcSet / sizes for an <img> shown at up to `maxWidth` CSS pixels. The browser picks
 * the smallest file that's sharp on the visitor's screen (1× or 2×).
 */
export function mediaProps(src: string, maxWidth: number, sizes = `${maxWidth}px`) {
  if (!optimizable(src)) return { src };
  const widths = MEDIA_WIDTHS.filter((w) => w >= maxWidth * 0.75 && w <= maxWidth * 2.5);
  return {
    src: mediaUrl(src, maxWidth * 2),
    srcSet: widths.map((w) => `${mediaUrl(src, w)} ${w}w`).join(", "),
    sizes,
  };
}

/** Widths an image shown at up to `maxWidth` will ask for (used to make them ahead of time). */
export function widthsFor(maxWidth: number) {
  const ws = new Set<number>(MEDIA_WIDTHS.filter((w) => w >= maxWidth * 0.75 && w <= maxWidth * 2.5));
  ws.add(MEDIA_WIDTHS.find((x) => x >= maxWidth * 2) ?? MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1]);
  return [...ws];
}
