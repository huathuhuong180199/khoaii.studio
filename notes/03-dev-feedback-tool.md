# 03 – Dev Feedback Tool (local only)

## Goal

When running `npm run dev:local`, the owner can click any element on the page, write a note ("make this button rounder", "price too small on mobile"), collect several notes, and press **Copy for AI** to get a ready-to-paste prompt for an AI coding assistant.

## Feasibility

**Yes — fully possible.** Astro ships a **Dev Toolbar** (the bar at the bottom of the page in `astro dev`) with an official API for custom apps (`addDevToolbarApp` in an Astro integration). It only exists in the dev server, so it is excluded from production builds automatically.

Fallback (if needed): a `<FeedbackOverlay />` component rendered only when `import.meta.env.DEV` is true.

## User flow

1. Run `npm run dev:local`, open `http://localhost:4321`.
2. Click the 💬 **Feedback** icon in the Astro dev toolbar → picker mode turns on.
3. Hover → element gets an outline + label (tag / component name).
4. Click → small popover: textarea + **Save** / **Cancel**. Esc cancels picker.
5. Saved note shows a numbered pin on the element.
6. Open the panel → list of all notes (edit / delete / clear all).
7. Click **Copy for AI** → Markdown copied to clipboard. Paste into Claude / other AI.

## Data captured per note

| Field       | Example                                                                               |
| ----------- | ------------------------------------------------------------------------------------- |
| `id`        | 3                                                                                     |
| `page`      | `/` (+ hash if modal open, e.g. `#p/tui-coi`)                                         |
| `selector`  | `main > section.grid > article:nth-child(2) > .price`                                 |
| `component` | `ProductCard.astro` (from Astro's `data-astro-source-file` attr in dev, if available) |
| `sourceLoc` | `src/components/ProductCard.astro:24` (`data-astro-source-loc`)                       |
| `text`      | first 80 chars of element text, e.g. "250.000 ₫"                                      |
| `viewport`  | `390×844` (helps for mobile-specific issues)                                          |
| `note`      | "Price font too small on mobile, make it bold"                                        |
| `createdAt` | ISO timestamp                                                                         |

Stored in `localStorage` key `devFeedback:v1` so notes survive reloads/HMR.

## "Copy for AI" output format

```markdown
## UI feedback (3 items) – http://localhost:4321/

1. **ProductCard.astro** (src/components/ProductCard.astro:24)
   - Selector: `main section.grid article:nth-child(2) .price`
   - Element text: "250.000 ₫"
   - Viewport: 390×844
   - Feedback: Price font too small on mobile, make it bold

2. ...

Please update the code to address each item above. Keep the warm craft design tokens in src/styles/tokens.css.
```

## Options / nice-to-haves

- Screenshot of the selected element (via `html2canvas`) attached as a downloadable PNG — optional, phase 2.
- "Copy single note" button.
- Optional: also write notes to `notes/feedback/<date>.md` through a tiny dev-only Vite middleware endpoint, so the AI can read them from the repo directly.

## Acceptance criteria

- AC1: Tool appears only under `astro dev`; `npm run build` output contains no feedback code (grep `dist/` for `devFeedback` → 0 hits).
- AC2: Can select any visible element including inside the open product modal.
- AC3: Notes persist across page reload.
- AC4: Copy for AI puts Markdown in the clipboard matching the format above.
- AC5: Picker does not trigger the page's own click handlers (e.g. doesn't open the modal when selecting a card).

## Tasks

See Epic 6 in [02-task-breakdown.md](02-task-breakdown.md).
