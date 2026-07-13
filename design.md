# Snip — Design System

Inspired by lovable.dev's visual language: dark-first, minimal, warm gradient hero glow.

## Color Tokens

| Token | Value | Role |
|-------|-------|------|
| `--bg-page` | `#080810` | Page background (near-black, cool tint) |
| `--bg-surface` | `rgba(255,255,255,0.04)` | Card / elevated surface |
| `--bg-input` | `rgba(255,255,255,0.06)` | Pill input background |
| `--text` | `#f0f0f8` | Primary text |
| `--text-muted` | `#8080a0` | Secondary / supporting text |
| `--text-dim` | `#4a4a64` | Placeholder / disabled |
| `--border` | `rgba(255,255,255,0.08)` | Default hairline border |
| `--border-active` | `rgba(255,255,255,0.20)` | Focused / highlighted border |

## Accent Gradient

Coral → rose → violet: `linear-gradient(135deg, #ff6b6b, #e040a0, #9f5af2)`

Used on: hero `h1` (gradient text), primary button fill, code links in the table.

## Hero Glow

A radial-gradient pseudo-element (`main::before`) positioned at the top-center of the page, casting warm coral/rose ambient light behind the hero.

```css
background: radial-gradient(
  ellipse at top,
  rgba(255, 80, 80, 0.18) 0%,
  rgba(200, 60, 150, 0.10) 40%,
  transparent 70%
);
```

## Typography

```
'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif
-webkit-font-smoothing: antialiased
```

| Scale | Value | Use |
|-------|-------|-----|
| Hero h1 | `clamp(2.5rem, 7vw, 4.5rem)` · 700 · `letter-spacing: -0.03em` | Page title (gradient text) |
| Subtitle | `1.1rem` · 400 | Hero sub-line (muted) |
| Section label | `0.75rem` · 600 · uppercase · `letter-spacing: 0.12em` | Card `h2` |
| Body | `1rem` | General copy |
| Small | `0.875rem` | Table rows, notices |

## Spacing Scale

`--sp-N` where value = N × 0.25rem.

`--sp-1` 0.25 · `--sp-2` 0.5 · `--sp-3` 0.75 · `--sp-4` 1 · `--sp-6` 1.5 · `--sp-8` 2 · `--sp-10` 2.5 · `--sp-16` 4 rem

## Border Radii

| Token | Value | Use |
|-------|-------|-----|
| `--radius-pill` | `9999px` | Input bar, CTA button |
| `--radius-card` | `20px` | Content cards |
| `--radius-sm` | `10px` | Inline notices |

## Shadows & Glow

```
--shadow-card:  0 0 0 1px var(--border), 0 8px 40px rgba(0,0,0,0.6)
--shadow-input: 0 0 0 1px rgba(255,107,107,0.25), 0 0 48px rgba(255,107,107,0.08)
```

Input `:focus-within` intensifies to `rgba(255,107,107,0.5)` ring + `0 0 64px` bloom.

## Element Mapping

| Snip element | Design role |
|-------------|-------------|
| `<header class="hero"> h1` | Gradient-text headline centered above the glow |
| `.subtitle` | Muted one-liner below the headline |
| `main::before` | Warm coral/rose radial glow — the hero atmosphere |
| `.input-section .input-bar` | Large pill-rounded chat-style input centerpiece |
| Button inside `.input-bar` | Gradient CTA pill (accent gradient) |
| `.notice--success` | Soft green tinted rounded notice |
| `.notice--error` | Soft red tinted rounded notice |
| `.links-card` | Dark glass card (surface bg + hairline border + shadow) |
| `.links-card h2` | Small-caps section label (muted, tracked) |
| Table rows | Hairline-separated rows on dark surface |
| Code `<a>` in table | Gradient text (accent gradient, bold) |
