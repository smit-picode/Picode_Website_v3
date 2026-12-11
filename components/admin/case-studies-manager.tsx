"use client";

/* eslint-disable @next/next/no-img-element -- previews of uploaded / picked files */

import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { useFormState } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteCaseStudyAction,
  moveCaseStudyAction,
  saveCaseStudyAction,
  setCaseStudyPublishedAction,
  type FormState,
} from "@/app/admin/actions";
import { SavedToast, SaveButton } from "@/components/admin/form-bits";
import { DeviceStage, ProjectMark } from "@/components/case-studies/devices";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { isLinkedImage, legacyFromScreens, MAX_SCREENS, screensOf, type CaseStudy, type PreviewKind, type ScreenAs } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPT = "image/png,image/jpeg,image/webp,image/avif";

const EMPTY: CaseStudy = {
  id: "",
  name: "",
  category: "",
  headline: "",
  headlineAccent: "",
  summary: "",
  services: [{ title: "", description: "" }],
  accent: "#0D9488",
  preview: "both",
  url: "",
  logo: "",
  desktopImage: "",
  mobileImage: "",
  showcaseImage: "",
  screens: [],
  published: true,
  order: 0,
  location: "",
  challenge: "",
  outcome: "",
  facts: [],
  stack: [],
  features: [],
};

export function CaseStudiesManager({ studies }: { studies: CaseStudy[] }) {
  const [editing, setEditing] = useState<CaseStudy | "new" | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Shown on the home page in this order, after the tech stack. Projects without screenshots get a branded preview.
        </p>
        <Button leftIcon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing("new")}>
          Add case study
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {editing && (
          <motion.div
            key={editing === "new" ? "new" : editing.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <CaseStudyForm study={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className={cn("grid gap-5 md:grid-cols-2 xl:grid-cols-3", pending && "opacity-70 transition-opacity")}>
        {studies.map((s, i) => (
          <article
            key={s.id}
            className={cn(
              "group overflow-hidden rounded-2xl border border-gray-100 bg-surface shadow-soft",
              !s.published && "opacity-75",
            )}
          >
            <div
              className="relative overflow-hidden px-6 pt-5"
              style={{ background: `linear-gradient(160deg, color-mix(in oklab, ${s.accent} 22%, transparent), transparent 80%)` }}
            >
              <DeviceStage study={s} className="pointer-events-none" />
              {!s.published && (
                <span className="absolute left-3 top-3 rounded-full bg-gray-900/80 px-2.5 py-1 text-[0.6875rem] font-semibold text-white">
                  Hidden
                </span>
              )}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <ProjectMark study={s} className="text-[0.9375rem] text-gray-900" />
                  <p className="mt-1 truncate text-xs text-gray-500">{s.category}</p>
                </div>
                <span className="font-display text-xs tabular-nums text-gray-400">#{i + 1}</span>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-gray-600">{s.summary}</p>

              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <IconButton label={`Edit ${s.name}`} onClick={() => setEditing(s)}>
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton
                  label={s.published ? `Hide ${s.name} from the site` : `Show ${s.name} on the site`}
                  onClick={() => startTransition(() => setCaseStudyPublishedAction(s.id, !s.published))}
                >
                  {s.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </IconButton>
                <IconButton
                  label="Move earlier"
                  disabled={i === 0}
                  onClick={() => startTransition(() => moveCaseStudyAction(s.id, -1))}
                >
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton
                  label="Move later"
                  disabled={i === studies.length - 1}
                  onClick={() => startTransition(() => moveCaseStudyAction(s.id, 1))}
                >
                  <ArrowDown className="size-4" />
                </IconButton>
                {s.url && (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${s.name} live site`}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                )}
                <span className="flex-1" />
                <IconButton label={`Delete ${s.name}`} danger onClick={() => setConfirmId(s.id)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>

              {confirmId === s.id && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-danger/10 p-3 text-sm text-danger">
                  Delete {s.name} and its images?
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmId(null);
                      startTransition(() => deleteCaseStudyAction(s.id));
                    }}
                    className="rounded-full bg-danger px-3 py-1 text-xs font-semibold text-white"
                  >
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirmId(null)} className="text-xs font-medium">
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {studies.length === 0 && (
        <p className="rounded-2xl border border-dashed border-gray-200 p-10 text-center text-sm text-gray-500">
          No case studies yet. Add your first one; the section is hidden on the site until then.
        </p>
      )}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
  disabled,
  danger,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-35",
        danger && "hover:border-danger/40 hover:bg-transparent hover:text-danger",
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                               */
/* ------------------------------------------------------------------ */

/**
 * One image in the editor: a saved image, a new upload (shown via an object URL) or an image
 * URL typed in (`url`, posted as screen<i>Url).
 */
type Shot = { id: string; src: string; saved: string; url: string; as: ScreenAs };
let shotSeq = 0;
const newShotId = () => `shot-${++shotSeq}`;

function readDraft(form: HTMLFormElement, base: CaseStudy, logo: string, shots: Shot[]): CaseStudy {
  const fd = new FormData(form);
  const t = (k: string) => String(fd.get(k) ?? "");
  return {
    ...base,
    name: t("name") || "Project",
    category: t("category") || "Category",
    headline: t("headline") || "Headline",
    headlineAccent: t("headlineAccent"),
    summary: t("summary"),
    services: [0, 1, 2]
      .map((i) => ({ title: t(`service${i}Title`), description: t(`service${i}Description`) }))
      .filter((s) => s.title || s.description),
    accent: /^#[0-9a-f]{6}$/i.test(t("accent")) ? t("accent") : base.accent,
    url: t("url"),
    location: t("location"),
    challenge: t("challenge"),
    outcome: t("outcome"),
    facts: [0, 1, 2]
      .map((i) => ({ value: t(`fact${i}Value`), label: t(`fact${i}Label`) }))
      .filter((f) => f.value || f.label),
    stack: t("stack").split(",").map((v) => v.trim()).filter(Boolean),
    features: t("features").split(",").map((v) => v.trim()).filter(Boolean),
    logo,
    // The live preview shows uploads straight away (object URLs), before they're saved.
    screens: shots.filter((s) => s.src).map((s) => ({ src: s.src, as: s.as })),
    ...legacyFromScreens(
      shots.filter((s) => s.src).map((s) => ({ src: s.src, as: s.as })),
      (t("preview") || "both") as PreviewKind,
    ),
  };
}

function CaseStudyForm({ study, onClose }: { study: CaseStudy | null; onClose: () => void }) {
  const [state, action] = useFormState<FormState, FormData>(saveCaseStudyAction, {});
  const e = state.fieldErrors ?? {};
  const base = study ?? EMPTY;
  const formRef = useRef<HTMLFormElement>(null);

  const [accent, setAccent] = useState(base.accent);
  const [serviceCount, setServiceCount] = useState(Math.max(1, base.services.length));
  const [logo, setLogo] = useState(base.logo);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const [logoUrl, setLogoUrl] = useState(isLinkedImage(base.logo) ? base.logo : "");
  const logoInput = useRef<HTMLInputElement>(null);
  // The project's images, in order, each with how it's shown.
  const [shots, setShots] = useState<Shot[]>(() => screensOf(base).map((s) => ({ id: newShotId(), src: s.src, saved: s.src, url: isLinkedImage(s.src) ? s.src : "", as: s.as })),
  );
  // "Devices shown" only matters while there are no images (it picks the generated mock-ups).
  const [preview, setPreview] = useState<PreviewKind>(base.preview);
  const [draft, setDraft] = useState<CaseStudy>(base);
  const updateShot = (id: string, patch: Partial<Shot>) => setShots((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const moveShot = (id: string, by: -1 | 1) =>
    setShots((list) => {
      const i = list.findIndex((s) => s.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  const refresh = () => {
    if (formRef.current) setDraft(readDraft(formRef.current, base, logo, shots));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(refresh, [logo, shots, accent, serviceCount, preview]);

  // Bring the editor into view (it opens above the list, often off-screen).
  useEffect(() => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Close the editor shortly after a successful save.
  useEffect(() => {
    if (!state.ok) return;
    const t = window.setTimeout(onClose, 900);
    return () => window.clearTimeout(t);
  }, [state, onClose]);

  return (
    <form
      ref={formRef}
      action={action}
      onChange={(ev: FormEvent<HTMLFormElement>) => {
        if ((ev.target as HTMLInputElement).type !== "file") refresh();
      }}
      noValidate
      className="scroll-mt-32 rounded-2xl border border-primary/30 bg-surface p-6 shadow-float sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-h3">{study ? `Edit ${study.name}` : "New case study"}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="inline-flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
        >
          <X className="size-4" />
        </button>
      </div>

      <input type="hidden" name="id" value={study?.id ?? ""} />

      <div className="grid gap-8 xl:grid-cols-[1fr_26rem]">
        {/* Fields */}
        <div className="space-y-8">
          <fieldset className="grid gap-5 sm:grid-cols-6">
            <legend className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Project</legend>
            <Input name="name" label="Project name" placeholder="Breakbread" defaultValue={study?.name} error={e.name} wrapperClassName="sm:col-span-3" />
            <Input
              name="category"
              label="Category"
              placeholder="Marketplace · Web & mobile"
              defaultValue={study?.category}
              error={e.category}
              wrapperClassName="sm:col-span-3"
            />
            <Input
              name="headline"
              label="Headline"
              placeholder="Make it"
              defaultValue={study?.headline}
              error={e.headline}
              hint="First line, dark"
              wrapperClassName="sm:col-span-3"
            />
            <Input
              name="headlineAccent"
              label="Headline accent"
              placeholder="a moment."
              defaultValue={study?.headlineAccent}
              error={e.headlineAccent}
              hint="Second line, in the brand colour"
              wrapperClassName="sm:col-span-3"
            />
            <Textarea
              name="summary"
              label="Summary"
              rows={3}
              placeholder="What the product is and who it's for."
              defaultValue={study?.summary}
              error={e.summary}
              wrapperClassName="sm:col-span-6"
            />
          </fieldset>

          <fieldset className="grid gap-5 sm:grid-cols-6">
            <legend className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">
              Case study <span className="normal-case tracking-normal">(shown in &ldquo;Read case study&rdquo;)</span>
            </legend>
            <Input
              name="location"
              label="Client location"
              placeholder="Dubai, UAE"
              defaultValue={study?.location}
              error={e.location}
              wrapperClassName="sm:col-span-3"
            />
            <div className="hidden sm:col-span-3 sm:block" />
            <Textarea
              name="challenge"
              label="The challenge"
              rows={3}
              placeholder="What the client needed, and what made it hard."
              defaultValue={study?.challenge}
              error={e.challenge}
              wrapperClassName="sm:col-span-3"
            />
            <Textarea
              name="outcome"
              label="The outcome"
              rows={3}
              placeholder="What changed once it shipped. Only claims you can stand behind."
              defaultValue={study?.outcome}
              error={e.outcome}
              wrapperClassName="sm:col-span-3"
            />
            <div className="space-y-3 sm:col-span-6">
              <p className="font-display text-sm font-semibold text-gray-800">
                At a glance <span className="font-normal text-gray-500">(up to three numbers or facts, e.g. &ldquo;23,000+&rdquo; · &ldquo;activities to discover&rdquo;)</span>
              </p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                  <Input name={`fact${i}Value`} aria-label={`Fact ${i + 1} value`} placeholder={["23,000+", "3-step", "70+"][i]} defaultValue={study?.facts[i]?.value} error={e[`fact${i}`]} />
                  <Input name={`fact${i}Label`} aria-label={`Fact ${i + 1} label`} placeholder={["activities to discover", "goals-to-plan journey", "locations"][i]} defaultValue={study?.facts[i]?.label} />
                </div>
              ))}
            </div>
            <Input
              name="stack"
              label="Platforms & stack"
              placeholder="Shopify, Storefront API, iOS, Android"
              defaultValue={study?.stack.join(", ")}
              error={e.stack}
              hint="Comma-separated, up to 8"
              wrapperClassName="sm:col-span-3"
            />
            <Input
              name="features"
              label="Key features"
              placeholder="Daily suggestions, Bookings"
              defaultValue={study?.features.join(", ")}
              error={e.features}
              hint="Comma-separated, up to 4 · also used on the generated screens"
              wrapperClassName="sm:col-span-3"
            />
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">
              What we did <span className="normal-case tracking-normal">(the first two are shown on the site)</span>
            </legend>
            {e.services && <p className="text-xs font-medium text-danger">{e.services}</p>}
            {Array.from({ length: serviceCount }, (_, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 sm:grid-cols-[14rem_1fr]">
                <Input
                  name={`service${i}Title`}
                  label={`Service ${i + 1}`}
                  placeholder="Custom Shopify Frontend"
                  defaultValue={study?.services[i]?.title}
                  error={e[`service${i}`]}
                />
                <Textarea
                  name={`service${i}Description`}
                  label="Description"
                  rows={2}
                  placeholder="One or two sentences about the outcome."
                  defaultValue={study?.services[i]?.description}
                />
              </div>
            ))}
            <div className="flex gap-2">
              {serviceCount < 3 && (
                <Button variant="outline" size="sm" leftIcon={<Plus className="size-3.5" />} onClick={() => setServiceCount((n) => n + 1)}>
                  Add service
                </Button>
              )}
              {serviceCount > 1 && (
                <Button variant="ghost" size="sm" onClick={() => setServiceCount((n) => n - 1)}>
                  Remove last
                </Button>
              )}
            </div>
          </fieldset>

          <fieldset className="grid gap-5 sm:grid-cols-6">
            <legend className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Look & links</legend>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="accent" className="block font-display text-sm font-semibold text-gray-800">
                Brand colour
              </label>
              <div className="flex h-12 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-2">
                <input
                  type="color"
                  aria-label="Pick brand colour"
                  value={accent}
                  onChange={(ev) => setAccent(ev.target.value)}
                  className="size-8 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                />
                <input
                  id="accent"
                  name="accent"
                  value={accent}
                  onChange={(ev) => setAccent(ev.target.value)}
                  maxLength={7}
                  className="min-w-0 flex-1 bg-transparent font-mono text-sm uppercase text-gray-900 outline-none"
                />
              </div>
              {e.accent && <p className="text-xs font-medium text-danger">{e.accent}</p>}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="preview" className="block font-display text-sm font-semibold text-gray-800">
                Devices shown
              </label>
              {shots.some((s) => s.src) ? (
                <p className="flex h-12 items-center rounded-xl border border-dashed border-gray-200 px-3 text-sm text-gray-500">
                  Set by your images below
                </p>
              ) : (
                <select
                  id="preview"
                  name="preview"
                  value={preview}
                  onChange={(ev) => setPreview(ev.target.value as PreviewKind)}
                  className="block h-12 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-[0.9375rem] text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="both">Website + phone (sample screens)</option>
                  <option value="web">Website only (sample screen)</option>
                  <option value="mobile">Phones only (sample screens)</option>
                </select>
              )}
              {shots.some((s) => s.src) && <input type="hidden" name="preview" value={preview} />}
            </div>
            <Input
              name="url"
              type="url"
              label="Live URL (optional)"
              placeholder="https://example.com"
              defaultValue={study?.url}
              error={e.url}
              wrapperClassName="sm:col-span-2"
            />
            <label className="flex items-center gap-3 text-sm font-medium text-gray-800 sm:col-span-6">
              <input
                type="checkbox"
                name="published"
                defaultChecked={base.published}
                className="size-4 rounded border-gray-300 accent-[rgb(45_212_191)]"
              />
              Show on the website
            </label>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Images</legend>
            <p className="-mt-2 text-xs text-gray-500">
              Add up to {MAX_SCREENS} images and choose how each one is shown: in a <strong>browser</strong> window, in a{" "}
              <strong>phone</strong> frame, or <strong>as it is</strong> (a finished mock-up). The first image leads; the home page
              shows a browser with up to two phones, up to three phones, or your own image.
            </p>
            <input type="hidden" name="screenCount" value={shots.length} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shots.map((shot, i) => (
                <ScreenField
                  key={shot.id}
                  index={i}
                  count={shots.length}
                  shot={shot}
                  onChange={(patch) => updateShot(shot.id, patch)}
                  onMove={(by) => moveShot(shot.id, by)}
                  onRemove={() => setShots((list) => list.filter((s) => s.id !== shot.id))}
                />
              ))}
              {shots.length < MAX_SCREENS && (
                <button
                  type="button"
                  onClick={() =>
                    setShots((list) => [
                      ...list,
                      // Suggest the next display: a browser first, then phones.
                      { id: newShotId(), src: "", saved: "", url: "", as: list.some((s) => s.as === "browser") || preview === "mobile" ? "phone" : "browser" },
                    ])
                  }
                  className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 text-xs font-medium text-gray-500 transition-colors hover:border-primary/50 hover:bg-primary/[0.04] hover:text-gray-800"
                >
                  <ImagePlus className="size-6" aria-hidden />
                  Add image
                </button>
              )}
            </div>
            <div className="max-w-xs">
              <ImageField
                field="logo"
                label="Logo"
                hint="Transparent PNG/WebP, wide format."
                current={logo}
                inputRef={logoInput}
                removed={logoRemoved}
                url={logoUrl}
                error={e.logo}
                onPick={(v) => {
                  setLogoRemoved(false);
                  setLogoUrl("");
                  setLogo(v);
                }}
                onUrl={(v) => {
                  setLogoUrl(v);
                  if (isLinkedImage(v)) {
                    setLogoRemoved(false);
                    setLogo(v);
                  } else if (!v) {
                    // Cleared: a saved upload comes back; a saved link is removed.
                    const savedLink = isLinkedImage(base.logo);
                    if (savedLink) setLogoRemoved(true);
                    setLogo(base.logo && !savedLink && !logoRemoved ? base.logo : "");
                  }
                }}
                onRemove={() => {
                  setLogoRemoved(true);
                  setLogoUrl("");
                  setLogo("");
                }}
                contain
              />
            </div>
          </fieldset>
        </div>

        {/* Live preview */}
        <div className="xl:sticky xl:top-36 xl:self-start">
          <p className="mb-3 font-display text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Live preview</p>
          <div
            className="overflow-hidden rounded-2xl border border-gray-100 p-5"
            style={{
              background: `radial-gradient(80% 60% at 80% 100%, color-mix(in oklab, ${draft.accent} 30%, transparent), transparent 70%), rgb(var(--color-surface-muted))`,
              ["--accent" as string]: draft.accent,
            }}
          >
            <DeviceStage study={draft} />
            <p className="text-accent-brand mt-3 font-display text-[0.625rem] font-semibold uppercase tracking-[0.18em]">{draft.category}</p>
            <p className="mt-1.5 font-display text-2xl font-semibold leading-tight tracking-tight text-gray-900">
              {draft.headline}
              {draft.headlineAccent && (
                <>
                  <br />
                  <span className="text-accent-brand">{draft.headlineAccent}</span>
                </>
              )}
            </p>
            <p className="mt-2 line-clamp-3 text-xs text-gray-500">{draft.summary}</p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {state.error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-6 flex items-center gap-2 overflow-hidden rounded-xl bg-danger/[0.08] px-4 py-3 text-sm text-danger"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden /> {state.error}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <SaveButton label={study ? "Save case study" : "Add case study"} />
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <SavedToast message={state.ok ? state.message : undefined} stamp={state} />
      </div>
    </form>
  );
}

const SHOW_AS: { value: ScreenAs; label: string; hint: string }[] = [
  { value: "browser", label: "Browser", hint: "Inside a browser window. Full-page, 1440px+ wide; taller images scroll." },
  { value: "phone", label: "Phone", hint: "Inside a phone frame. Phone screen, ~1170×2532 or taller; taller images scroll." },
  { value: "image", label: "As it is", hint: "Exactly as uploaded, no frame. Best: a finished mock-up on a transparent PNG/WebP." },
];

/** Reads a picked file: checks the size and returns a preview URL (freed when the editor closes). */
function usePicker() {
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const [error, setError] = useState<string | null>(null);
  const pick = (ev: ChangeEvent<HTMLInputElement>): string | null => {
    const file = ev.target.files?.[0];
    setError(null);
    if (!file) return null;
    if (file.size > MAX_BYTES) {
      setError("Max 8 MB.");
      ev.target.value = "";
      return null;
    }
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    return url;
  };
  return { pick, error };
}

/** The picture area of an upload box: the image (with Replace / Remove on hover) or an Upload button. */
function UploadBox({
  current,
  label,
  contain,
  onBrowse,
  onRemove,
  extra,
}: {
  current: string;
  label: string;
  contain?: boolean;
  onBrowse: () => void;
  onRemove: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50">
      {current ? (
        <img src={current} alt="" className={cn("size-full", contain ? "object-contain p-4" : "object-cover object-top")} />
      ) : (
        <button type="button" onClick={onBrowse} className="flex flex-col items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800">
          <ImagePlus className="size-6" aria-hidden />
          Upload
        </button>
      )}
      {extra}
      {current && (
        <div className="absolute inset-x-2 bottom-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button type="button" onClick={onBrowse} className="flex-1 rounded-lg bg-white/95 px-2 py-1.5 text-xs font-semibold text-gray-900 shadow">
            Replace
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${label.toLowerCase()}`}
            className="rounded-lg bg-white/95 px-2 py-1.5 text-xs font-semibold text-danger shadow"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

/** One image of the project: upload, how it's shown, order and remove. Posts as screen<i>File / Saved / As. */
function ScreenField({
  index,
  count,
  shot,
  onChange,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  shot: Shot;
  onChange: (patch: Partial<Shot>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { pick, error } = usePicker();
  const meta = SHOW_AS.find((o) => o.value === shot.as)!;
  const label = `Image ${index + 1}`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-sm font-semibold text-gray-800">
          {label}
          {index === 0 && <span className="ml-1.5 text-xs font-medium text-gray-400">(leads)</span>}
        </p>
        <div className="flex items-center gap-0.5 text-gray-400">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${label.toLowerCase()} earlier`} className="rounded-md p-1 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30">
            <ArrowLeft className="size-3.5" />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move ${label.toLowerCase()} later`} className="rounded-md p-1 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30">
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>
      <UploadBox
        current={shot.src}
        label={label}
        contain={shot.as === "image"}
        onBrowse={() => input.current?.click()}
        onRemove={onRemove}
      />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
        <span className="whitespace-nowrap text-xs font-medium text-gray-500">Show as</span>
        <div role="radiogroup" aria-label={`Show ${label.toLowerCase()} as`} className="inline-flex rounded-full border border-gray-200 bg-gray-50 p-0.5">
          {SHOW_AS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={shot.as === o.value}
              onClick={() => onChange({ as: o.value })}
              className={cn(
                "whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
                shot.as === o.value ? "bg-surface text-gray-900 shadow-sm ring-1 ring-gray-200" : "text-gray-500 hover:text-gray-900",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        name={`screen${index}File`}
        accept={ACCEPT}
        onChange={(ev) => {
          const url = pick(ev);
          if (url) onChange({ src: url, url: "" });
        }}
        className="sr-only"
        tabIndex={-1}
      />
      <UrlField
        label={`${label} URL`}
        value={shot.url}
        onChange={(v) => {
          // A typed address replaces a picked file.
          if (input.current) input.current.value = "";
          // A saved link that's edited isn't kept as it was; a saved upload comes back when the box is cleared.
          const savedLink = isLinkedImage(shot.saved);
          onChange({ url: v, saved: savedLink ? "" : shot.saved, src: isLinkedImage(v) ? v : v || savedLink ? "" : shot.saved });
        }}
      />
      <input type="hidden" name={`screen${index}Url`} value={shot.url.trim()} />
      <input type="hidden" name={`screen${index}Saved`} value={shot.saved} />
      <input type="hidden" name={`screen${index}As`} value={shot.as} />
      <p className={cn("text-xs", error ? "font-medium text-danger" : "text-gray-500")}>{error ?? meta.hint}</p>
    </div>
  );
}

/** The logo upload. */
function ImageField({
  field,
  label,
  hint,
  current,
  inputRef,
  removed,
  url,
  error: fieldError,
  onPick,
  onUrl,
  onRemove,
  contain,
}: {
  field: "logo";
  label: string;
  hint: string;
  current: string;
  inputRef: React.RefObject<HTMLInputElement>;
  removed: boolean;
  url: string;
  error?: string;
  onPick: (src: string) => void;
  onUrl: (url: string) => void;
  onRemove: () => void;
  contain?: boolean;
}) {
  const { pick, error: pickError } = usePicker();
  const error = pickError ?? fieldError;
  return (
    <div className="space-y-1.5">
      <p className="font-display text-sm font-semibold text-gray-800">{label}</p>
      <UploadBox
        current={current}
        label={label}
        contain={contain}
        onBrowse={() => inputRef.current?.click()}
        onRemove={() => {
          if (inputRef.current) inputRef.current.value = "";
          onRemove();
        }}
      />
      <input
        ref={inputRef}
        type="file"
        name={`${field}File`}
        accept={ACCEPT}
        onChange={(ev) => {
          const url = pick(ev);
          if (url) onPick(url);
        }}
        className="sr-only"
        tabIndex={-1}
      />
      <UrlField
        label={`${label} URL`}
        value={url}
        onChange={(v) => {
          if (inputRef.current) inputRef.current.value = "";
          onUrl(v);
        }}
      />
      <input type="hidden" name={`${field}Url`} value={url.trim()} />
      <input type="hidden" name={`${field}Remove`} value={removed ? "1" : ""} />
      <p className={cn("text-xs", error ? "font-medium text-danger" : "text-gray-500")}>{error ?? hint}</p>
    </div>
  );
}

/** "…or an image URL": links an image hosted elsewhere instead of uploading it. */
function UrlField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const bad = value.trim() !== "" && !isLinkedImage(value.trim());
  return (
    <div>
      <div className="relative">
        <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" aria-hidden />
        <input
          type="url"
          inputMode="url"
          value={value}
          onChange={(ev) => onChange(ev.target.value)}
          placeholder="or image URL: https://… or /case_studies/…"
          aria-label={label}
          aria-invalid={bad || undefined}
          spellCheck={false}
          className={cn(
            "h-9 w-full rounded-lg border bg-surface pl-8 pr-2.5 text-xs text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20",
            bad ? "border-danger/60" : "border-gray-200",
          )}
        />
      </div>
      {bad && <p className="mt-1 text-xs font-medium text-danger">Use an https:// address or a path like /case_studies/name.webp</p>}
    </div>
  );
}
