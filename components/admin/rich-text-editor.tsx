"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import {
  Bold,
  Check,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Trash2,
  Undo2,
  Unlink,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type RichTextHandle = { getMarkdown: () => string };

const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const MAX_EDGE = 1600;

/**
 * Reads an image file as a base64 data URL. Photos are scaled down to 1600px and re-encoded
 * (WebP, or JPEG where WebP encoding isn't supported) so articles stay light; small GIFs are kept as-is.
 */
async function imageToDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpe?g|gif|webp|avif)$/.test(file.type)) throw new Error("Use a PNG, JPEG, GIF, WebP or AVIF image.");
  if (file.size > MAX_SOURCE_BYTES) throw new Error("That image is over 25 MB.");
  const asIs = () =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error("Could not read the image."));
      r.readAsDataURL(file);
    });
  if (file.type === "image/gif" && file.size < 3 * 1024 * 1024) return asIs();

  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  let url = canvas.toDataURL("image/webp", 0.82);
  if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", 0.85);
  return url;
}

const altFromName = (name: string) =>
  name
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();

/** WYSIWYG article editor. Stores Markdown, so the public renderer, TOC and reading time keep working. */
export const RichTextEditor = forwardRef<RichTextHandle, { initialMarkdown: string; onChange?: (words: number, edited: boolean) => void; className?: string }>(
  function RichTextEditor({ initialMarkdown, onChange, className }, ref) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const editorRef = useRef<Editor | null>(null);

    const insertFiles = useCallback(async (files: File[], pos?: number) => {
      const editor = editorRef.current;
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (!editor || !images.length) return;
      setBusy(true);
      setError(null);
      try {
        for (const file of images) {
          const src = await imageToDataUrl(file);
          const chain = editor.chain().focus();
          if (pos !== undefined) chain.setTextSelection(pos);
          chain.setImage({ src, alt: altFromName(file.name) }).run();
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not add that image.");
      } finally {
        setBusy(false);
      }
    }, []);

    const editor = useEditor({
      immediatelyRender: false,
      extensions: [
        StarterKit.configure({
          heading: { levels: [2, 3] },
          underline: false,
          link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer", target: null } },
        }),
        Image.configure({ allowBase64: true, HTMLAttributes: { loading: "lazy" } }),
        Placeholder.configure({
          placeholder: ({ node }) => (node.type.name === "heading" ? "Section heading" : "Start writing… type ## for a heading, - for a list, or paste an image"),
        }),
        Markdown,
      ],
      content: initialMarkdown,
      contentType: "markdown",
      editorProps: {
        attributes: { class: "blog-prose", "aria-label": "Article body" },
        handlePaste: (_view, event) => {
          const files = [...(event.clipboardData?.files ?? [])];
          if (!files.some((f) => f.type.startsWith("image/"))) return false;
          event.preventDefault();
          void insertFiles(files);
          return true;
        },
        handleDrop: (view, event) => {
          const files = [...(event.dataTransfer?.files ?? [])];
          if (!files.some((f) => f.type.startsWith("image/"))) return false;
          event.preventDefault();
          const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
          void insertFiles(files, at?.pos);
          return true;
        },
      },
      onUpdate: ({ editor }) => onChange?.(editor.getText().split(/\s+/).filter(Boolean).length, true),
      onCreate: ({ editor }) => onChange?.(editor.getText().split(/\s+/).filter(Boolean).length, false),
    });
    editorRef.current = editor;

    useImperativeHandle(ref, () => ({ getMarkdown: () => editor?.getMarkdown() ?? initialMarkdown }), [editor, initialMarkdown]);

    return (
      <div className={cn("blog-editor relative", className)}>
        {editor ? (
          <Toolbar editor={editor} busy={busy} onPickImage={() => fileRef.current?.click()} />
        ) : (
          <div className="h-12 rounded-xl bg-gray-100/70" />
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
          multiple
          hidden
          onChange={(e) => {
            void insertFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger"
            >
              {error}
              <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
                <X className="size-4" />
              </button>
            </motion.p>
          )}
        </AnimatePresence>
        <EditorContent editor={editor} className="mt-6 min-h-[28rem]" />
      </div>
    );
  },
);

function Toolbar({ editor, busy, onPickImage }: { editor: Editor; busy: boolean; onPickImage: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      p: e.isActive("paragraph"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      link: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      ul: e.isActive("bulletList"),
      ol: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
      image: e.isActive("image"),
      alt: (e.getAttributes("image").alt as string | undefined) ?? "",
      caption: (e.getAttributes("image").title as string | undefined) ?? "",
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const c = () => editor.chain().focus();

  useEffect(() => {
    if (s.image) setLinkOpen(false);
  }, [s.image]);

  return (
    <div className="sticky top-20 z-20 -mx-2 rounded-2xl border border-gray-200/80 bg-surface/90 p-1.5 shadow-soft backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-0.5">
        <Btn label="Undo (Ctrl+Z)" disabled={!s.undo} onClick={() => c().undo().run()}>
          <Undo2 />
        </Btn>
        <Btn label="Redo (Ctrl+Shift+Z)" disabled={!s.redo} onClick={() => c().redo().run()}>
          <Redo2 />
        </Btn>
        <Sep />
        <Btn label="Paragraph" on={s.p} onClick={() => c().setParagraph().run()}>
          <Pilcrow />
        </Btn>
        <Btn label="Heading (##)" on={s.h2} onClick={() => c().toggleHeading({ level: 2 }).run()}>
          <Heading2 />
        </Btn>
        <Btn label="Subheading (###)" on={s.h3} onClick={() => c().toggleHeading({ level: 3 }).run()}>
          <Heading3 />
        </Btn>
        <Sep />
        <Btn label="Bold (Ctrl+B)" on={s.bold} onClick={() => c().toggleBold().run()}>
          <Bold />
        </Btn>
        <Btn label="Italic (Ctrl+I)" on={s.italic} onClick={() => c().toggleItalic().run()}>
          <Italic />
        </Btn>
        <Btn label="Strikethrough" on={s.strike} onClick={() => c().toggleStrike().run()}>
          <Strikethrough />
        </Btn>
        <Btn label="Inline code" on={s.code} onClick={() => c().toggleCode().run()}>
          <Code />
        </Btn>
        <Btn label="Link (Ctrl+K)" on={s.link || linkOpen} onClick={() => setLinkOpen((v) => !v)}>
          <Link2 />
        </Btn>
        <Sep />
        <Btn label="Bulleted list" on={s.ul} onClick={() => c().toggleBulletList().run()}>
          <List />
        </Btn>
        <Btn label="Numbered list" on={s.ol} onClick={() => c().toggleOrderedList().run()}>
          <ListOrdered />
        </Btn>
        <Btn label="Quote" on={s.quote} onClick={() => c().toggleBlockquote().run()}>
          <Quote />
        </Btn>
        <Btn label="Code block" on={s.codeBlock} onClick={() => c().toggleCodeBlock().run()}>
          <SquareCode />
        </Btn>
        <Btn label="Divider" onClick={() => c().setHorizontalRule().run()}>
          <Minus />
        </Btn>
        <Sep />
        <button
          type="button"
          onClick={onPickImage}
          disabled={busy}
          className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary/10 px-3 text-sm font-semibold text-primary-strong transition-colors hover:bg-primary/15 disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
          {busy ? "Optimising…" : "Image"}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {linkOpen && !s.image && <LinkRow key="link" editor={editor} href={s.href} onDone={() => setLinkOpen(false)} />}
        {s.image && <ImageRow key="img" editor={editor} alt={s.alt} caption={s.caption} />}
      </AnimatePresence>
      <KeyboardLink onOpen={() => setLinkOpen(true)} editor={editor} />
    </div>
  );
}

/** Ctrl/Cmd+K opens the link row. */
function KeyboardLink({ editor, onOpen }: { editor: Editor; onOpen: () => void }) {
  useEffect(() => {
    const dom = editor.view.dom;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      }
    };
    dom.addEventListener("keydown", onKey);
    return () => dom.removeEventListener("keydown", onKey);
  }, [editor, onOpen]);
  return null;
}

const rowMotion = { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: { duration: 0.2 } };
const rowInput =
  "h-9 min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary";

function LinkRow({ editor, href, onDone }: { editor: Editor; href: string; onDone: () => void }) {
  const [url, setUrl] = useState(href);
  const apply = () => {
    const v = url.trim();
    if (!v) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else {
      const safe = /^(https?:\/\/|mailto:|\/)/i.test(v) ? v : `https://${v}`;
      if (editor.state.selection.empty && !editor.isActive("link")) editor.chain().focus().insertContent({ type: "text", text: v, marks: [{ type: "link", attrs: { href: safe } }] }).run();
      else editor.chain().focus().extendMarkRange("link").setLink({ href: safe }).run();
    }
    onDone();
  };
  return (
    <motion.div {...rowMotion} className="overflow-hidden">
      <div className="mt-1.5 flex items-center gap-2 border-t border-gray-100 px-1 pt-2">
        <Link2 className="size-4 shrink-0 text-gray-400" aria-hidden />
        <input
          autoFocus
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
            if (e.key === "Escape") onDone();
          }}
          placeholder="Paste a link: https://… or /contact"
          aria-label="Link address"
          className={rowInput}
        />
        <Btn label="Apply link" onClick={apply}>
          <Check />
        </Btn>
        {href && (
          <Btn
            label="Remove link"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              onDone();
            }}
          >
            <Unlink />
          </Btn>
        )}
      </div>
    </motion.div>
  );
}

function ImageRow({ editor, alt, caption }: { editor: Editor; alt: string; caption: string }) {
  const set = (attrs: Record<string, string>) => editor.chain().updateAttributes("image", attrs).run();
  return (
    <motion.div {...rowMotion} className="overflow-hidden">
      <div className="mt-1.5 flex flex-wrap items-center gap-2 border-t border-gray-100 px-1 pt-2">
        <ImagePlus className="size-4 shrink-0 text-gray-400" aria-hidden />
        <input value={alt} onChange={(e) => set({ alt: e.target.value.replace(/[[\]]/g, "") })} placeholder="Alt text (describe the image)" aria-label="Alt text" className={rowInput} />
        <input value={caption} onChange={(e) => set({ title: e.target.value.replace(/"/g, "”") })} placeholder="Caption (optional)" aria-label="Caption" className={rowInput} />
        <Btn label="Remove image" danger onClick={() => editor.chain().focus().deleteSelection().run()}>
          <Trash2 />
        </Btn>
      </div>
    </motion.div>
  );
}

function Btn({ label, on, disabled, danger, onClick, children }: { label: string; on?: boolean; disabled?: boolean; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-xl transition-colors disabled:opacity-35 [&>svg]:size-[1.05rem]",
        on ? "bg-gray-900 text-surface" : danger ? "text-gray-500 hover:bg-danger/10 hover:text-danger" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
      )}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-6 w-px bg-gray-200" aria-hidden />;
