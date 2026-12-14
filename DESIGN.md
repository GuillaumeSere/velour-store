# Vélour — design direction

**Direction** A boutique housewares and apparel store for design-literate Parisian shoppers: quiet, precise,
editorial — the product photography and the numbers do the talking, the chrome stays out of the way.

**Colour** — warm paper neutrals tinted toward the brand hue, one committed *pétrole* (deep blue-green).
- `--canvas` oklch(0.984 0.004 85) page · `--surface` white · `--surface-sunk` oklch(0.966 0.006 85) alternating bands
- `--ink` oklch(0.22 0.014 210) body text (13:1 on canvas) · `--ink-muted` oklch(0.47 0.012 210) (4.9:1) · `--line` oklch(0.906 0.008 85)
- `--brand` oklch(0.42 0.062 213) — the masthead band, footer and every primary action · `--on-brand` oklch(0.985 0.004 213) (9:1)
- `--brand-soft` oklch(0.94 0.018 213) selected states · `--signal` oklch(0.55 0.14 25) sale prices · `--success` / `--warning`

**Type** Geologica only (400/500/600) — a grotesque with flat terminals that reads editorial at size and
neutral in tables. Sizes: label 13, body 16, lead 18, h3 20, h2 28, h1 40, display `clamp(2.6rem,6vw,5rem)`.
Tracking −0.02em on headings, `tabular-nums` on every price, count and total.

**Layout**
```
┌─ masthead: logo · nav · search ──────────────── account · wishlist · cart ┐
├─ pétrole band: offer line (full-bleed) ───────────────────────────────────┤
│  hero: display headline + one CTA  │  tall product photo (16:9 → 4:5)     │
├─ featured rail (4 across / 2 at md / 1.4 at sm) ──────────────────────────┤
├─ categories: one wide tile + four small ─────────────────────────────────┤
├─ best sellers: table-like list w/ rank, price, rating ────────────────────┤
├─ special offers: 2 large cards, struck-through compare price ─────────────┤
└─ footer: pétrole field, newsletter, store details ────────────────────────┘
```

**Signature** The full-bleed pétrole masthead band with the offer line cut into it, and product prices set
as a two-tier pair (sale above, struck compare price beneath) — the loudest thing on the page is the price.

**Avoided** The default boutique look: cream + terracotta, pill buttons everywhere, centred hero over
three feature cards. Instead: left-aligned editorial hero, 4px radii, one dark field per screen.
