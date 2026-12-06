---
token_files: [styles/tokens.css]
source_hash: sha256:68f057987fa29ee88227ae3b57a9b90c506955421cbc9ac9738119673fe66642
generated_at: 2026-12-06
---

# Design system

## Roles
| Role | Token | Notes |
|---|---|---|
| Canvas | `--background` | warm off-white page |
| Text | `--foreground` | |
| Muted text | `--muted-foreground` | secondary text |
| Surface | `--card` | panels, tables |
| Border | `--border` | 1px dividers |
| Action | `--primary` | herb green; primary buttons and selection only |
| Focus | `--ring` | focus-visible outline |
| Danger | `--destructive` | destructive actions, short orders |
| Warning | `--warning` | late orders |
| Success | `--success` | delivered |
| Radius | `--radius` | 6px; inner elements 4px |

## Type
System sans via `--font-sans`. Scale 12/14/16/18/20/24 (ratio ~1.125). Body 14px. Weights 400/500/600. tabular-nums for numbers.

## Spacing
4px base. Item gap 8–12px, section gap 24–32px.

## Radius
`--radius` for controls and cards; badges fully rounded.

## Elevation
Borders only, no shadows. Overlays use a single soft shadow.

## Motion
150–200ms ease-out, state changes only. None under reduced motion.

## Anti-references
Stat-tile rows, gradient headers, glass panels, coloured card side-stripes.

## Signature
Herb-green action colour on warm neutrals; dense, ruled tables like a kitchen order sheet.
Rejected defaults:
1. KPI tile row at the top of every page — managers act on rows, not totals.
2. Card grid of orders — scanning 30 orders needs a table.
3. Indigo/violet accent — reads as generic SaaS.
