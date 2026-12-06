# Surface modes

Contents: choosing a mode · Operate · Persuade · Read · Experience · craft that holds in every mode

The mode is chosen per surface, not per project. A product can have an Operate dashboard, a Persuade pricing page and a Read help centre. `PRODUCT.md` holds the default; the task can override it. State the mode before designing.

## Choosing

| Signal | Mode |
|---|---|
| Users return daily to get work done: tables, filters, forms, settings, admin | Operate |
| A visitor must understand and act once: landing, pricing, signup, marketing | Persuade |
| Long text is the product: docs, articles, changelogs, legal | Read |
| The point is to show something off: product story, showcase, launch, portfolio | Experience |

If two fit, pick the one that matches the user's main job on that surface.

## Operate

Familiarity and speed win. Personality comes from craft, not decoration.

- **Type:** one familiar sans (the project's, or the system stack). Fixed rem scale, ratio 1.125 to 1.2 (for example 12/14/16/18/20/24). Body 14 to 16px. `tabular-nums` for every number column and metric.
- **Color:** neutrals do the work. Accent only for primary action, selection and state. Status colors (success, warning, destructive) only for status. One accent per view.
- **Density:** match `PRODUCT.md`. Data-heavy means 32 to 40px rows, compact controls, no hero sections.
- **Layout:** stable regions (nav, toolbar, content, detail). Nothing shifts when data loads. Put the primary action where the eye lands after the title.
- **Feedback:** skeletons shaped like the content, not spinners, for loads over about 300ms. Optimistic updates where safe.
- **Motion:** state changes only, 150 to 250ms, ease-out. No page-load sequence, no scroll reveals.
- **Overlays:** inline editing, then a side panel, then a modal as a last resort. Never a modal over a modal.
- **Slop test:** would a power user notice anything decorative? If yes, remove it.

## Persuade

A point of view wins. The page must make one argument.

- **Type:** a display face with character, or a strong single family with real contrast between display and body sizes. Ratio 1.25 to 1.5.
- **Color:** a palette from the product's world, not a trend. One dominant color, used with intent.
- **Layout:** lead with the most characteristic thing about the product: the product itself, a real artifact, a real number. Then the proof, then the action. Vary section rhythm. Identical repeated card rows are not a layout.
- **Copy:** specific claims from the user's point of view. One primary call to action, repeated at the end.
- **Motion:** one orchestrated entrance at most; scroll effects only when they explain something.
- **Slop test:** cover the logo. Could this page sell any other product? If yes, the hero is generic.

## Read

Text is the interface.

- **Type:** body 16 to 20px, line-height 1.5 to 1.7, measure 60 to 75 characters. A serif or humanist sans that reads well for a long time. Ratio about 1.2.
- **Structure:** clear heading hierarchy, a table of contents for long pages, anchored headings, visible code and table styling.
- **Color:** near-monochrome. Links are the accent and stay recognisable.
- **Motion:** none beyond hover and focus.
- **Slop test:** is anything competing with the text for attention? Remove it.

## Experience

The rare mode where spectacle is the job. Apply it only to surfaces that exist to show something off.

- **Type and color:** free, but derived from the subject's world, not from a template.
- **Motion:** can lead, but every sequence respects `prefers-reduced-motion` with a static equivalent, and content never waits on animation to become usable.
- **Performance:** still budgeted. Heavy media lazy-loads; text renders first.
- **Slop test:** name the one idea this surface exists to show. If you can't, it is decoration.

## Craft that holds in every mode

- **Depth:** choose one strategy per surface: borders, or shadows, or tonal layers. Never a hairline border plus a wide soft shadow on the same card.
- **Radius:** one or two values from the token scale. Nested elements use a smaller radius than their container (inner = outer − padding).
- **Borders:** 1px, using the border token. Thicker borders only for focus and selection.
- **Spacing:** one scale (4 or 8 base). Related items closer than unrelated ones; section gaps visibly larger than item gaps.
- **Hit areas:** at least 44×44px on touch, 24×24px on desktop. Pad small icons instead of shrinking the target.
- **Type details:** `text-wrap: balance` on headings, `pretty` on short paragraphs; real quotes and ellipsis characters; no text under 12px.
- **Motion:** animate `transform` and `opacity` only, never layout properties, never `transition: all`. No bounce or elastic easing. Honour `prefers-reduced-motion`.
- **Focus:** every interactive element has a visible `:focus-visible` style that differs from rest and hover.
