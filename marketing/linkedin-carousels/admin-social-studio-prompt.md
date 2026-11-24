Build a "Social posts" studio in the Picode admin panel: editable LinkedIn post and carousel templates in Picode branding, with a live preview and a one-click download of every slide as numbered PNGs in a ZIP.

## Read first and follow the existing patterns
- `components/admin/admin-shell.tsx`: admin navigation. Sections are tabs (`/admin?tab=<id>`) grouped under titles. Add a new group **"Marketing"** with an item `{ id: "social", label: "Social posts", icon: <a lucide icon such as Share2>, hint: "LinkedIn post & carousel templates" }`, and wire it into the tab rendering the same way `blog` is.
- `components/admin/blog-manager.tsx`, `blog-editor.tsx` and `lib/server/blog.ts`, plus `lib/server/store.ts` and `db.ts`: copy this list → editor → save flow, its storage, its auth checks and its zod validation (`lib/validations`). Don't add a new database or ORM.
- `app/globals.css` and `tailwind.config.ts`: brand tokens. Primary #2DD4BF, secondary #38BDF8, ink #0B111F, dark #0B1120, muted #4E596C, gradient text from teal-600 #0D9488 to sky-600 #0284C7 (on dark: #2DD4BF to #77E9AE). Fonts: Outfit (`font-display`) for headings, Poppins (`font-sans`) for body. Use the logo from `@/logo/picode-logo-colored-symbol.svg` plus a "picode" wordmark.
- `marketing/linkedin-carousels/carousels.data.js`: the content model and 13 ready-made carousels. Use them as the seed data and the template spec.

## Data model (zod schema plus TypeScript types in `lib/content/social.ts`)
- `SocialPost { id, title, kind: "single" | "carousel", status: "draft" | "ready" | "posted", accent: [hex, hex], darkFrom: number | null, slides: Slide[], caption, hashtags, firstComment, updatedAt }`
- `Slide` is a discriminated union on `t`, with the same types and fields as `carousels.data.js`: `cover | text | stat | list | check | compare | quote | chips | cta`. Keep `hl` (the highlighted phrase in the title), `size`, `bigSize`, `textSize` and `tags`.
- Seed on first load with the 13 carousels from `carousels.data.js` and a few single-image posts (website launch, four offerings, hiring, CTA).

## Rendering (shared by preview and export)
- `components/social/` holds one React component per slide type. Each renders at exactly 1080×1350 CSS px with inline-safe styles: Tailwind classes are fine, but no viewport units and no hover-only styling.
- Carousels must look like one long image: render a single **panorama** that is `1080 × N` wide. These background layers run across all slides:
  - a background gradient that changes per slide. When `darkFrom` is set, it fades from light to dark over the last ~170px before that slide's left edge.
  - blurred glow circles, and thin rings centred on slide edges so they cross from one slide into the next.
  - one flowing wavy line (an SVG path) near y≈1150 across the full width, with a glowing dot on every edge between two slides.
  
  Each slide's content sits on top at `x = i*1080 + 88`, vertically centred in the 96–1100px band. Each slide has a footer at y=1236: logo on the left, `NN / TT` and "Swipe →" on the right (no "Swipe" on the last slide).
- Single posts are a panorama of 1 slide.

## Editor UI (`components/admin/social-studio.tsx`)
- **List view:** cards with a thumbnail of slide 1, title, slide count, status and updated date. Actions: New (blank, or duplicate an existing post), Duplicate, Delete (with a confirm).
- **Edit view, left column:** a form.
  - Post settings: title, accent colour pair (presets plus custom), `darkFrom` slider, status.
  - One collapsible panel per slide. Its fields depend on the slide type, with list editors for items and groups. Each panel can change its type, move up or down (or drag), duplicate and delete.
  - "Add slide" with a type picker. Allow 1–20 slides.
  - Caption, hashtags and first-comment textareas, each with a Copy button and a LinkedIn character counter (3,000 max).
- **Edit view, right column:** a live preview of the full panorama, scaled to fit, with no gaps between slides. Below it, a filmstrip of the individual slides as they'll be exported. Clicking a slide in the filmstrip scrolls the form to that slide.
- Autosave the draft locally (debounced) and save explicitly to the server. Warn about unsaved changes before leaving.

## Export
- Use `html-to-image` (or `modern-screenshot`) plus `jszip`, entirely in the browser.
- Render the panorama off-screen at full size. Before capturing, wait for `document.fonts.ready` and for images to load. Then capture each 1080×1350 crop by shifting the panorama by `-i*1080`. Doing it this way keeps the crops pixel-continuous across slide edges.
- **"Download ZIP"** produces `<slug>.zip` containing `01-<slug>.png … NN-<slug>.png` in order, plus `caption.txt` (caption + hashtags + first comment). Offer a 1× or 2× resolution option.
- Also add **"Download PDF"**: all slides as pages of one PDF at 1080×1350 (use `jspdf`), because LinkedIn carousels are uploaded as a PDF document.
- Add **"Download this slide"** on each filmstrip item.
- Show progress (`Rendering 3/11…`) and disable the buttons while exporting.

## Requirements
- The admin-only API route `app/api/admin/social/...` (or server actions, if that's what the blog uses) must check the admin session the same way existing admin routes do, and validate every request body with zod.
- Don't change existing admin sections or public pages.
- The layout must work at tablet width and up. On mobile, editing is enough; the preview can stack below the form.
- Text must never overflow a slide. Clamp font sizes and show a warning badge on any slide whose content goes past the 1100px band.

## Done when
- `npm run typecheck` and `npm run lint` pass, and `npm run build` succeeds.
- In the running app, `/admin?tab=social` lists the seeded carousels, edits show live in the preview, saving survives a reload, and the downloaded ZIP has correctly numbered PNGs whose edges line up seamlessly when the images are placed side by side.
- Summarise the files you changed and any new dependencies.
