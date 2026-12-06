---
version: alpha
name: Larder design system
description: Dense, quiet kitchen-ops UI on warm neutrals with a herb-green action colour.
token_files: [styles/tokens.css]
source_hash: sha256:68f057987fa29ee88227ae3b57a9b90c506955421cbc9ac9738119673fe66642
generated_at: 2026-12-06
colors:
  primary: oklch(0.42 0.09 150)
  on-primary: oklch(0.98 0.01 150)
  error: oklch(0.52 0.19 27)
  warning: oklch(0.62 0.13 70)
  success: oklch(0.5 0.11 150)
  focus: oklch(0.55 0.12 150)
  light:
    surface: oklch(0.985 0.004 85)
    on-surface: oklch(0.22 0.01 85)
    surface-raised: oklch(1 0 0)
    surface-muted: oklch(0.955 0.006 85)
    muted: oklch(0.46 0.01 85)
    border: oklch(0.89 0.008 85)
    input-border: oklch(0.86 0.008 85)
  dark:
    primary: oklch(0.72 0.11 150)
    on-primary: oklch(0.18 0.02 150)
    surface: oklch(0.19 0.006 85)
    on-surface: oklch(0.93 0.006 85)
    surface-raised: oklch(0.23 0.006 85)
    surface-muted: oklch(0.26 0.006 85)
    muted: oklch(0.72 0.01 85)
    border: oklch(0.32 0.008 85)
typography:
  headline-md:
    fontFamily: system-ui
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
  headline-sm:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
  label-sm:
    fontFamily: system-ui
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    fontFeature: '"tnum"'
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 24px
  xl: 32px
rounded:
  md: 6px
  full: 9999px
motion:
  state-change:
    duration: 150ms
    timingFunction: ease-out
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 0 14px
    height: 36px
  button-primary-hover:
    backgroundColor: color-mix(in oklch, oklch(0.42 0.09 150) 88%, black)
  button-secondary:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 0 14px
    height: 36px
  input:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    rounded: "{rounded.md}"
    padding: 0 12px
    height: 36px
  badge:
    backgroundColor: "{colors.light.surface-muted}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  card:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    rounded: "{rounded.md}"
---

# Design system

## Overview
Larder is used by line cooks and kitchen managers between services. It should feel calm, exact and quick. Dense: a manager scans 30 orders at a glance.
Signature: herb-green action colour on warm neutrals; dense, ruled tables like a kitchen order sheet.

## Colors
- **Primary** (`--primary`, text `--primary-foreground`): herb green. Primary buttons and selection only.
- **Surface** (`--background`), **raised** (`--card`), **muted surface** (`--muted`): warm off-white page, white panels and tables, tinted badges.
- **On-surface** (`--foreground`) and **muted text** (`--muted-foreground`): body and secondary text.
- **Border** (`--border`) and **input border** (`--input`): 1px rules and field outlines. **Focus** (`--ring`): focus-visible outline.
- **Status**: `--destructive` for short orders, `--warning` for late, `--success` for delivered. Always with a text label.
Dark mode follows `prefers-color-scheme` with the `dark` group.

## Typography
System sans via `--font-sans`. Body 14px; scale 12/14/16/20. Weights 400, 500, 600. Numbers in tables use tabular figures.

## Layout
4px base. Item gap 8 to 12px, section gap 24 to 32px. Tables run full width; filters sit above them in one row.

## Elevation & Depth
Borders only, no shadows. Overlays use a single soft shadow.

## Shapes
`--radius` (6px) for controls and cards; badges fully rounded.

## Motion & Micro-interaction
150 to 200ms ease-out, state changes only. Nothing moves under reduced motion.

## Voice & Content Strategy
Plain, short, kitchen words: "order", "supplier", "short", "late". Sentence case. Buttons name the action ("Mark delivered"). Errors say what to do next.

## Components
`button-primary` for the one main action per view; `button-secondary` for the rest. Status shows as `badge` with text. Tables are the default for lists of orders.

## Do's and Don'ts
- Do show status as a badge with a word, never colour alone.
- Don't add stat-tile rows, gradient headers, glass panels or coloured card side-stripes.
- Rejected: a KPI tile row at the top of every page (managers act on rows, not totals); a card grid of orders (scanning 30 orders needs a table); an indigo or violet accent (reads as generic SaaS).
