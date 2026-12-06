# Steer route

Contents: protocol · bolder · quieter · distill · harden · adapt · polish

Adjust existing UI with one verb. Verbs can be combined ("quieter and polish"); apply them in the order listed in the request.

## Protocol (every verb)

1. Read `DESIGN.md` (or the token files) and state the surface's mode.
2. **Restate what you will preserve:** in two lines, name the layout, components, tokens and copy that stay. This is the contract; the user can correct it before you edit if the scope is unclear.
3. Change only the surface in scope. No new palette, font or component library.
4. Verify as in [build.md](build.md) step 7, at the widths the verb affects.
5. Report: before → after, as a short list of concrete changes ("primary button: ghost → solid `--primary`").

## bolder

Raise contrast, scale and emphasis so the main thing is unmistakable.

- Find the one primary element (action, number or heading). Increase its contrast against everything else.
- Persuade/Experience: larger display size, stronger color, more whitespace around it, a bolder layout move.
- **Operate:** change hierarchy with weight and color, not size or decoration. Demote secondary elements (muted text, ghost buttons) instead of inflating the primary one. Never add hero banners or gradients to a dashboard.
- Check that "bolder" did not create two competing focal points.

## quieter

Reduce visual noise and saturation.

- Desaturate or remove decorative color; keep accent for action and state only.
- Replace shadows plus borders with one depth strategy. Lighten borders to the border token.
- Reduce the number of font sizes and weights in use on the surface.
- Remove motion that is not a response to the user.
- Keep status colors legible: quieter never means lower contrast for text.

## distill

Remove elements that do not serve the user's job.

- List every element on the surface with the job it serves. Remove one at a time, starting with decoration, then duplicates, then rarely-used options (move them behind "More" or into settings).
- Stop when the next removal would make the task harder. There is no target percentage.
- Merge repeated explanations into one. Cut copy to what the user needs at that moment.
- Report what you removed and where anything moved.

## harden

Make the surface survive real data and real users. Cover:

- **Empty:** first-use and no-results states, each with the next action.
- **Loading:** skeletons shaped like the content (Operate) or a stable placeholder; no layout shift.
- **Error:** what happened, how to fix it, a retry; field errors inline with focus moved to the first one.
- **Long text:** 3× expected length names, emails, numbers, translations (+30% for German/French); truncate with a tooltip or wrap.
- **i18n:** no text in images, no concatenated sentences, RTL-safe logical properties (`ms-`, `me-`, `ps-`, `pe-`) if `PRODUCT.md` lists RTL locales.
- **Permissions:** read-only and forbidden states; disabled controls explain why.
- **Volume:** 0, 1 and 10,000 rows; pagination or virtualisation past a few hundred.

## adapt

Make the surface work across breakpoints and input modes.

- Test at 320, 390, 768 and 1440 (`verify-browser` does this).
- Reflow, don't shrink: stack columns, turn tables into stacked rows or allow horizontal scroll inside the table container (never the page).
- Touch: 44px targets, no hover-only affordances, inputs with the right `type`, `inputmode` and `autocomplete`.
- Keyboard and pointer both work; nothing depends on hover alone.
- Respect `prefers-reduced-motion`, `prefers-color-scheme` if the project supports dark.

## polish

Alignment, spacing, states and motion. Small changes, many of them.

- Align to a grid: shared left edges, baseline-consistent rows, consistent gutters.
- Spacing on the token scale only; related items closer than unrelated.
- Every interactive state present (hover, focus-visible, active, disabled, loading).
- Durations come from the mode: Operate 150 to 250ms, Persuade entrances up to 400ms, Read none. Ease-out; `transform` and `opacity` only.
- Typography details: balance headings, `tabular-nums` on numbers, real quotes, no orphans in short headings.
- Icon sizes and stroke widths consistent; icons optically centered.
