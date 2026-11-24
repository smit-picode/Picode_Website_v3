"use client";

import { captionText, frameOf, slugify, type SocialPost } from "@/lib/content/social";

/**
 * Browser-only export. The panorama is mounted off-screen at full size inside a one-slide window;
 * each slide is captured by shifting the panorama left by i·(slide width), so neighbouring PNGs share
 * exact pixels at their edges.
 */

export type ExportTarget = { viewport: HTMLElement; panorama: HTMLElement };
export type Progress = (done: number, total: number) => void;

const pad2 = (n: number) => String(n).padStart(2, "0");
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

async function ready(node: HTMLElement) {
  await document.fonts.ready;
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(imgs.map((img) => (img.complete ? img.decode().catch(() => undefined) : new Promise((r) => ((img.onload = r), (img.onerror = r))))));
  await frame();
}

async function captureAll(
  post: Pick<SocialPost, "ratio">,
  t: ExportTarget,
  indexes: number[],
  opts: { pixelRatio: number; type: "png" | "jpeg" },
  onProgress?: Progress,
): Promise<Blob[]> {
  const { toBlob, getFontEmbedCSS } = await import("html-to-image");
  await ready(t.viewport);
  const fontEmbedCSS = await getFontEmbedCSS(t.viewport);
  const { w: SLIDE_W, h: SLIDE_H } = frameOf(post.ratio);
  const out: Blob[] = [];
  const original = t.panorama.style.marginLeft;
  try {
    for (const [k, i] of indexes.entries()) {
      onProgress?.(k + 1, indexes.length);
      t.panorama.style.marginLeft = `${-i * SLIDE_W}px`;
      await frame();
      const blob = await toBlob(t.viewport, {
        width: SLIDE_W,
        height: SLIDE_H,
        canvasWidth: SLIDE_W,
        canvasHeight: SLIDE_H,
        pixelRatio: opts.pixelRatio,
        fontEmbedCSS,
        type: opts.type === "jpeg" ? "image/jpeg" : "image/png",
        quality: 0.92,
      });
      if (!blob) throw new Error(`Slide ${i + 1} could not be rendered.`);
      out.push(blob);
    }
  } finally {
    t.panorama.style.marginLeft = original;
  }
  return out;
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** `<slug>.zip` with 01-<slug>.png … NN-<slug>.png and caption.txt. */
export async function downloadZip(post: SocialPost, t: ExportTarget, pixelRatio: number, onProgress?: Progress) {
  const slug = slugify(post.title);
  const blobs = await captureAll(post, t, range(post.slides.length), { pixelRatio, type: "png" }, onProgress);
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  blobs.forEach((b, i) => zip.file(`${pad2(i + 1)}-${slug}.png`, b));
  zip.file("caption.txt", captionText(post));
  download(await zip.generateAsync({ type: "blob" }), `${slug}.zip`);
}

/** One PDF page per slide, at the slide's size — LinkedIn takes carousels as a document upload. */
export async function downloadPdf(post: SocialPost, t: ExportTarget, pixelRatio: number, onProgress?: Progress) {
  const slug = slugify(post.title);
  const blobs = await captureAll(post, t, range(post.slides.length), { pixelRatio, type: "jpeg" }, onProgress);
  const { jsPDF } = await import("jspdf");
  const { w: SLIDE_W, h: SLIDE_H } = frameOf(post.ratio);
  const orientation = SLIDE_W > SLIDE_H ? "landscape" : "portrait";
  const pdf = new jsPDF({ unit: "px", format: [SLIDE_W, SLIDE_H], orientation, hotfixes: ["px_scaling"], compress: true });
  for (const [i, b] of blobs.entries()) {
    if (i) pdf.addPage([SLIDE_W, SLIDE_H], orientation);
    pdf.addImage(new Uint8Array(await b.arrayBuffer()), "JPEG", 0, 0, SLIDE_W, SLIDE_H);
  }
  pdf.setProperties({ title: post.title, creator: "Picode" });
  download(pdf.output("blob"), `${slug}.pdf`);
}

export async function downloadSlide(post: SocialPost, t: ExportTarget, index: number, pixelRatio: number) {
  const slug = slugify(post.title);
  const [blob] = await captureAll(post, t, [index], { pixelRatio, type: "png" });
  download(blob, `${pad2(index + 1)}-${slug}.png`);
}
