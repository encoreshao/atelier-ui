---
version: alpha
name: Product design system
description: One sentence on the look and who it serves.
token_files: [app/globals.css]
source_hash: sha256:run-check-memory-hash
generated_at: YYYY-MM-DD
colors:
  primary: "#1F4D3A"
  on-primary: "#FFFFFF"
  secondary: "#5B6470"
  error: "#B42318"
  on-error: "#FFFFFF"
  light:
    surface: "#FAF9F6"
    on-surface: "#1B1D1F"
    surface-raised: "#FFFFFF"
    muted: "#5B6470"
    border: "#E3E1DA"
  dark:
    surface: "#121416"
    on-surface: "#E7E5E0"
    surface-raised: "#1B1E21"
    muted: "#A3A9B1"
    border: "#2C3035"
typography:
  headline-lg:
    fontFamily: Source Serif 4
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Source Serif 4
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
  body-md:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: system-ui
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  container: 1200px
rounded:
  sm: 4px
  md: 6px
  lg: 10px
  full: 9999px
motion:
  state-change:
    duration: 150ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  button-secondary:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 10px 16px
  input:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    rounded: "{rounded.sm}"
    padding: 8px 12px
    height: 40px
  card:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    rounded: "{rounded.lg}"
    padding: 24px
---

# Design system

<!-- The YAML above holds the values; an agent builds new screens from them. The prose says how to use them.
     Code tokens in backticks (`--primary`) must exist in token_files; check-memory verifies them.
     After token files change, refresh values and source_hash: node <skill>/scripts/check-memory.mjs --hash <token files...> -->

## Overview
Two or three sentences: who uses this, how it should feel (three adjectives), and how dense it is.
Signature: the one element that makes this product recognisable, or "none yet".

## Colors
- **Primary** (`--primary`): the action colour. Primary buttons, selection, links. Nothing decorative.
- **Surface** (`--background`) and **raised surface** (`--card`): page and panels.
- **On-surface** (`--foreground`) and **muted** (`--muted-foreground`, at least 4.5:1 on surface): body and secondary text.
- **Border** (`--border`): 1px dividers and inputs. **Focus** (`--ring`): the focus-visible ring.
- **Error** (`--destructive`): destructive actions and errors, always with text, never colour alone.
Dark mode uses the `dark` group with the same roles.

## Typography
Why these families. Headlines use `headline-*`, running text `body-md`, controls and table headers `label-md`. Numbers in tables use tabular figures.

## Layout
4px base. Item gap 8 to 16px, section gap 24 to 48px. Content max width 1200px. Say how it collapses on mobile.

## Elevation & Depth
One depth strategy, for example borders and tonal surfaces with no shadows, and why. z-index layers for header, popover and modal.

## Shapes
Corner radius `--radius` (`rounded.md`) for controls; nested elements step down one level; pills only for status tags.

## Motion & Micro-interaction
State changes use `state-change`; panels entering use `surface-enter`. Nothing loops or moves for decoration. Honour reduced motion.

## Voice & Content Strategy
Tone in three words. Sentence case everywhere. Buttons name the outcome ("Save changes", not "Submit"). Errors say what failed and what to do next. The product's own words for its concepts.

## Components
`button-primary` for the single main action per view; `button-secondary` for the rest. Inputs show a label above, helper text below, and the error in text. Cards hold one topic; no card inside a card.

## Do's and Don'ts
- Do keep one primary action per view.
- Don't copy anything from the rejected defaults below.
- Anti-references: looks this product rejects, specific to it.
- Rejected defaults: three defaults turned down during domain exploration, each with its reason.
