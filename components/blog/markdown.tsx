import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { slugify } from "@/lib/content/blog";
import { mediaProps } from "@/lib/content/media-url";

/**
 * Tiny, safe Markdown renderer for blog posts (no HTML passthrough):
 * ## / ### headings, paragraphs, - / 1. lists, > quotes, ``` code blocks, --- rules,
 * **bold**, *italic*, ~~strike~~, `code`, [links](url) and ![images](src "caption").
 * Images may only be base64 data URLs (png/jpeg/gif/webp/avif), https or site-relative.
 */
export type Heading = { id: string; text: string; level: 2 | 3 };

type Block =
  | { t: "h"; level: 2 | 3; text: string; id: string }
  | { t: "p"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "quote"; text: string }
  | { t: "code"; text: string }
  | { t: "hr" }
  | { t: "img"; src: string; alt: string; caption: string };

const IMAGE_RE = /^!\[([^\]]*)\]\(((?:[^()\s]|\([^()]*\))+)(?:\s+"([^"]*)")?\)$/;

/** Only images we can show safely: inline base64 rasters, https URLs or files on this site. */
export function safeImageSrc(src: string) {
  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(src)) return src;
  if (/^https:\/\//i.test(src) || /^\/(?!\/)/.test(src)) return src;
  return null;
}

export function parse(body: string): { blocks: Block[]; headings: Heading[] } {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  const headings: Heading[] = [];
  const used = new Map<string, number>();
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ t: "p", text: para.join(" ") });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i]!.trim().startsWith("```"); i++) code.push(lines[i]!);
      blocks.push({ t: "code", text: code.join("\n") });
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flush();
      blocks.push({ t: "hr" });
      continue;
    }
    const img = IMAGE_RE.exec(trimmed);
    if (img) {
      flush();
      blocks.push({ t: "img", alt: img[1] ?? "", src: img[2] ?? "", caption: img[3] ?? "" });
      continue;
    }
    // # and ## become section headings, ### and #### sub-headings.
    const h = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (h) {
      flush();
      const level = (h[1]!.length >= 3 ? 3 : 2) as 2 | 3;
      const text = h[2]!.trim();
      let id = slugify(text) || "section";
      const n = used.get(id) ?? 0;
      used.set(id, n + 1);
      if (n) id = `${id}-${n + 1}`;
      blocks.push({ t: "h", level, text, id });
      headings.push({ id, text, level });
      continue;
    }
    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      flush();
      const ordered = /^\d+\./.test(trimmed);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\d+\.\s+/ : /^[-*]\s+/).test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(ordered ? /^\d+\.\s+/ : /^[-*]\s+/, ""));
        i++;
      }
      i--;
      blocks.push({ t: ordered ? "ol" : "ul", items });
      continue;
    }
    if (trimmed.startsWith(">")) {
      flush();
      const q: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) q.push(lines[i++]!.trim().replace(/^>\s?/, ""));
      i--;
      blocks.push({ t: "quote", text: q.join(" ") });
      continue;
    }
    if (!trimmed) {
      flush();
      continue;
    }
    para.push(trimmed.replace(/\$/, ""));
  }
  flush();
  return { blocks, headings };
}

const linkCls = "font-medium text-primary-strong underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary";

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re =
    /\\([\\`*_{}[\]()#+\-.!~>|])|!\[([^\]]*)\]\(((?:[^()\s]|\([^()]*\))+)(?:\s+"[^"]*")?\)|`([^`]+)`|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*([^*]+)\*|(?<![\w])_([^_]+)_(?![\w])|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(m[1]);
    else if (m[3] !== undefined) {
      const src = safeImageSrc(m[3]);
      // eslint-disable-next-line @next/next/no-img-element
      if (src) out.push(<img key={k++} src={src} alt={m[2] ?? ""} className="inline-block max-h-[1.5em] align-middle" />);
    } else if (m[4]) out.push(<code key={k++} className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[0.85em] text-gray-800">{m[4]}</code>);
    else if (m[5] || m[6]) out.push(<strong key={k++} className="font-semibold text-gray-900">{inline(m[5] ?? m[6]!)}</strong>);
    else if (m[7]) out.push(<s key={k++}>{inline(m[7])}</s>);
    else if (m[8] || m[9]) out.push(<em key={k++}>{inline(m[8] ?? m[9]!)}</em>);
    else if (m[10] && m[11]) {
      const href = m[11];
      if (href.startsWith("/")) out.push(<Link key={k++} href={href} className={linkCls}>{inline(m[10])}</Link>);
      else if (/^(https?:|mailto:)/i.test(href))
        out.push(
          <a key={k++} href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>
            {inline(m[10])}
          </a>,
        );
      else out.push(m[10]);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ body }: { body: string }) {
  const { blocks } = parse(body);
  return (
    <div className="space-y-6 text-[1.0625rem] leading-[1.8] text-gray-600">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h":
            return b.level === 2 ? (
              <h2 key={i} id={b.id} className="scroll-mt-28 pt-6 font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-gray-900">
                {inline(b.text)}
              </h2>
            ) : (
              <h3 key={i} id={b.id} className="scroll-mt-28 pt-2 font-display text-xl font-semibold text-gray-900">
                {inline(b.text)}
              </h3>
            );
          case "p":
            return <p key={i}>{inline(b.text)}</p>;
          case "ul":
            return (
              <ul key={i} className="space-y-2.5">
                {b.items.map((it, k) => (
                  <li key={k} className="flex gap-3">
                    <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-gradient-primary" aria-hidden />
                    <span>{inline(it)}</span>
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="space-y-3">
                {b.items.map((it, k) => (
                  <li key={k} className="flex gap-3">
                    <span className="mt-[0.15em] flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-display text-sm font-semibold text-primary-strong">
                      {k + 1}
                    </span>
                    <span>{inline(it)}</span>
                  </li>
                ))}
              </ol>
            );
          case "quote":
            return (
              <blockquote key={i} className="relative my-10 rounded-2xl border-l-4 border-primary bg-primary/[0.05] px-7 py-6 font-display text-xl font-medium leading-snug text-gray-900">
                {inline(b.text)}
              </blockquote>
            );
          case "code":
            return (
              <pre key={i} className="overflow-x-auto rounded-2xl bg-[#0b1220] p-5 font-mono text-sm leading-relaxed text-slate-200">
                <code>{b.text}</code>
              </pre>
            );
          case "hr":
            return <hr key={i} className="!my-12 border-0 text-center before:font-display before:text-2xl before:tracking-[1em] before:text-gray-300 before:content-['···']" />;
          case "img": {
            const src = safeImageSrc(b.src);
            if (!src) return <Fragment key={i} />;
            return (
              <figure key={i} className="!my-10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...mediaProps(src, 860, "(max-width: 900px) 92vw, 860px")} alt={b.alt} loading="lazy" decoding="async" className="w-full rounded-2xl ring-1 ring-black/5" />
                {b.caption && <figcaption className="mt-3 text-center text-sm text-gray-500">{b.caption}</figcaption>}
              </figure>
            );
          }
          default:
            return <Fragment key={i} />;
        }
      })}
    </div>
  );
}
