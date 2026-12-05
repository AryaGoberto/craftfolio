# Craftfolio Design System (`DESIGN.md`)

## Visual Direction

- **Character:** Calm, editorial, utilitarian precision inspired by Notion, iA Writer, and LaTeX academic typesetting.
- **No AI Slop:** No drifting neon blur orbs, no cursor spotlights, no sci-fi laser scan beams, no gradient text, no skeleton rectangles pretending to be templates.
- **Surface Mode Split:**
  - Landing (`/`): **Persuade** — authoritative Warm Forest Sage atmosphere framing a pure `#FFFFFF` A4 Computer Modern CV specimen.
  - Workspace (`/editor`, `/dashboard`, `/settings`): **Operate** — quiet, high-density structured editing.

## Palette — Warm Forest Sage

### Light Mode (Default)
- `--ui-canvas`: `#F5F4EF` (warm parchment editorial canvas)
- `--ui-panel`: `#FAF9F5` (elevated quiet panel)
- `--ui-subtle`: `#EAE8E0` (muted control well)
- `--ui-card`: `#FFFFFF` (crisp card surface)
- `--ui-text`: `#181917` (primary ink)
- `--ui-text-secondary`: `#57564F` (secondary ink)
- `--ui-text-muted`: `#6B6860` (WCAG AA `>= 5.2:1` on canvas and panel)
- `--ui-primary`: `#165B48` (forest emerald primary action)
- `--ui-link`: `#165B48`

### Dark Mode
- `--ui-canvas`: `#111311`
- `--ui-panel`: `#171A17`
- `--ui-subtle`: `#222622`
- `--ui-card`: `#1B1E1B`
- `--ui-text`: `#ECEEE8`
- `--ui-text-secondary`: `#B2B5AC`
- `--ui-text-muted`: `#8E9288`
- `--ui-primary`: `#1D6A54`
- `--ui-link`: `#58C4A0`

### Hero Atmospheric Tokens (Dark Emerald Frame)
- `--hero-surface`: `#06140F`
- `--hero-glass`: `rgba(7, 26, 19, 0.84)`
- `--hero-pill`: `rgba(11, 28, 22, 0.86)`
- `--hero-accent`: `#6EE7B7`

### Paper Isolation Rule
All CV sheets and miniature template previews strictly render on pure `#FFFFFF` with `#09090B` / `#27272A` print ink regardless of Light or Dark Mode. Inner white paper sheets inside matted preview wells are intentional physical document specimens, never nested UI cards.

## Typography

- **Display Headings:** `Funnel Display` (`--font-display`), balanced line wrapping (`text-balance`), `-0.03em` to `-0.035em` tracking.
- **UI & Landing Body:** `Inter` (`--font-sans` / `--font-landing`), `text-pretty`, 52–68ch prose measure.
- **Monospace (data, measurements, ATS X-Ray only):** `Geist Mono` (`--font-mono`).
- **CV Specimen Faces:** Self-hosted `CMU Serif` (`NewCM10`), `Inter`, `Merriweather`, and `Roboto`.
