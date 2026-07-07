# Visual Direction 2 — Made by Fritz

A second, parallel visual direction for madebyfritz.com — **editorial / gallery
minimalism**. Deliberate contrast to the current live build (soft, rounded,
light, Helvetica/Inter). This one is flat, sharp, text-first: giant condensed
Helvetica headlines used as graphics, tiny mono labels for all utility text,
asymmetric grid-broken layouts, warm neutral palette with one saturated photo
moment per composition.

> Plain static HTML/CSS/JS. No framework, no build step — same as the main site.

## Files

```
Visual direction 2/
├── css/tokens.css     ← SHARED FOUNDATION — import first, from every page
├── styleguide.html    ← visual proof of the tokens (type, palette, grid, labels)
├── references/        ← moodboard screenshots (see references/README.md)
└── README.md
```

## Start here: `css/tokens.css`

The single source of truth for color, type, and grid. **Both the landing/home
owner and the about/work/detail pages import this same file** so styles don't
drift. Coordinate before editing it.

Import it at the top of every page:

```html
<link rel="stylesheet" href="css/tokens.css" />
```

### Type — only two fonts, ever
| Role | Family | Weights |
|---|---|---|
| Display + body | `var(--font-display)` — Helvetica Neue → Arial fallback | 400, 700–900 |
| All labels / meta / captions / nav / indices | `var(--font-mono)` — IBM Plex Mono | 400, 500 |

The Helvetica ↔ mono contrast is the point (editorial vs. spec-sheet). **Do not
add a third typeface** — build icons/decoration from these two or from SVG.

- IBM Plex Mono is loaded via `@import` inside `tokens.css` (Google Fonts CDN).
- Helvetica Neue is **not** self-hosted yet; on Windows it falls back to Arial.
  That's the accepted default for now — flag it if we license a web-font file.

### Color — warm, no fixed accent
`--c-canvas #efeee9` · `--c-surface #f7f6f2` · `--c-ink #161511` ·
`--c-dim #6f6d66` · `--c-line #d8d6cf`. The one saturated moment per page comes
from real photography, not a brand color. One inverted dark section (ink bg /
surface text) is allowed.

### Grid — strict grid, free composition
- **4px base unit for every measurement** — use `--u` / `--space-*`. No arbitrary px.
- Margin **20px fixed on all breakpoints** · gutter **16px** · baseline **8px**.
- Columns: **12** (laptop/desktop/wide) · **8** (tablet) · **1** (mobile),
  resolved automatically via `--grid-cols`.
- Breakpoints — laptop and wide are each their **own** explicit range:

  | | range | cols |
  |---|---|---|
  | Mobile | `<600px` | 1 |
  | Tablet | `600–1023px` | 8 |
  | Laptop | `1024–1439px` | 12 |
  | Desktop | `1440–1919px` | 12 |
  | Wide | `1920px+` | 12, content capped at `--content-max`; full-bleed still hits the viewport edge |

- Two layout modes: **strict/uniform** for scannable listings (work index,
  thumbnail rails) and **scatter/pinboard** for hero/gallery pages (freeform
  placement snapped to the 8px baseline, asymmetric on purpose).

## Page split
- Landing/home + project (detail) content — **site owner**.
- about · work (listing) · detail **template** — this workstream.

## Preview locally
From the repo root (`madebyfritz-main`):

```bash
npx -y serve -l 5050 .
# then open http://localhost:5050/_versions/Visual%20direction%202/styleguide.html
```
