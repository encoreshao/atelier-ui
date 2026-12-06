# Audit route

Contents: choosing the mode · workflow · audit rules · critique rubric · severity · output · fixing

Two modes. Pick from the request; run both for a "full review".

- **Audit:** technical and checkable. Evidence required for every finding.
- **Critique:** judgment. Scored rubric.

Scope to what the user named (file, route, diff, component). For a PR, review only changed UI files and the screens they affect.

## Workflow

```
- [ ] 1. Preflight done (memory read, mode named)
- [ ] 2. lint-slop on the files in scope
- [ ] 3. verify-browser on the affected routes (if a dev server can run)
- [ ] 4. Read the code against the audit rules
- [ ] 5. Critique (if asked)
- [ ] 6. Report in the output format
- [ ] 7. Fix only if asked
```

A finding that contradicts the project's own `DESIGN.md` is a violation. A finding that only differs from your taste is not a finding.

## Evidence rule

Each audit finding names the rule, proves it reaches the screen, and gives one concrete fix. Proof is a source line **plus** rendered or computed evidence (a verify-browser finding, a screenshot observation, a computed style). A source line alone is acceptable only for rules that are true by construction (a missing `aria-label` on an icon-only button). **Prefer no finding to an unsupported one.**

## Audit rules

MUST is correctness and accessibility; SHOULD is quality.

**Keyboard and focus**
- MUST: every flow operable by keyboard, following WAI-ARIA Authoring Practices for the widget.
- MUST: visible, unobscured `:focus-visible` indicator; no `outline: none` without a replacement.
- MUST: dialogs and menus trap focus, return it on close, close on Escape.
- MUST: links are `a`, actions are `button`; no clickable `div`.

**Semantics and naming**
- MUST: icon-only controls have an accessible name; inputs have labels; one `h1`; no skipped heading levels.
- MUST: async updates (toasts, validation, results) announced via `aria-live` or equivalent.

**Forms**
- MUST: correct `type`, `name`, `autocomplete`, `inputmode`; never block paste.
- MUST: errors inline next to the field; focus moves to the first error on submit.
- MUST: submit shows loading without losing its label; no double submit.
- SHOULD: warn before losing unsaved changes.

**Color and type**
- MUST: text contrast ≥ 4.5:1, large text and UI boundaries ≥ 3:1. Status never by color alone.
- SHOULD: one accent per view; `tabular-nums` on numeric columns; line length ≤ ~75 characters.

**Layout and responsiveness**
- MUST: no horizontal page scroll at 320/390; touch targets ≥ 44px on mobile.
- MUST: images have dimensions or aspect ratio (no layout shift).
- SHOULD: `dvh` instead of `vh`; z-index from a named scale; long content truncates or wraps.

**Motion**
- MUST: `prefers-reduced-motion` honoured.
- MUST: animate `transform` / `opacity` only; no `transition: all`.
- SHOULD: interaction feedback ≤ 250ms, ease-out, interruptible.

**Navigation and search**
- MUST: the current location is visible (active nav item with `aria-current`, page title that matches).
- MUST: back and forward restore state and scroll; deep links open the same view.
- SHOULD: search tolerates typos and shows a useful empty result (suggestions, clear filters); recent searches when helpful.
- SHOULD: no more than about seven top-level destinations; group the rest.

**Touch and mobile**
- MUST: nothing requires hover; long-press is never the only path to an action.
- MUST: content respects safe areas (`env(safe-area-inset-*)`) on notched devices; fixed bars do not cover content or the on-screen keyboard.
- SHOULD: primary actions within thumb reach on phones; swipe gestures have a visible alternative.
- SHOULD: `inputmode` and `enterkeyhint` set so the right keyboard appears.

**AI interfaces**
- MUST: streaming responses can be stopped; failed generations can be retried without retyping.
- MUST: generated content is distinguishable from user content and from verified data; sources are linked when claimed.
- MUST: actions the AI takes on the user's behalf are previewed or undoable.
- SHOULD: progress is honest (streamed tokens or named steps), no fake typing delays; long outputs keep the scroll position stable.
- SHOULD: the input keeps its draft on error; keyboard shortcuts (Enter to send, Shift+Enter for a new line) are stated.

**Performance**
- SHOULD: lazy-load below-the-fold media; preload the hero image; virtualise long lists.
- SHOULD: URL reflects UI state (filters, tabs, pagination).

**Theming and consistency**
- MUST: colors, radii, spacing from tokens; flag raw hex, one-off arbitrary values, duplicate components.
- SHOULD: dark mode swaps the same semantic tokens.

## Critique rubric

Score each 1 to 5 with a one-line justification:

1. **Hierarchy:** can a new user find the primary action and the main information in 3 seconds?
2. **Clarity:** plain, specific copy; consistent verbs; errors explain the fix.
3. **Consistency:** the same pattern for the same job across screens; tokens respected.
4. **Fit to product:** right mode, right density, matches `PRODUCT.md` tone and avoids its anti-references.
5. **Restraint:** run the mode's slop test ([modes.md](modes.md)) and the judgment-only tells ([anti-slop.md](anti-slop.md)). Every decoration earns its place.

A tell is a finding only if the product's own direction did not ask for it.

## Severity

- **P0:** blocks use or access (keyboard trap, unlabeled main control, body-text contrast failure, broken at mobile width).
- **P1:** a defect users will hit (missing error or loading state, focus removed, layout shift, console error).
- **P2:** a quality gap (inconsistent spacing, weak hierarchy, token drift).
- **P3:** polish.

## Output

Group by severity, most severe first. One finding per line, then evidence and fix:

```
[P1] app/settings/page.tsx:42  icon-button-unlabeled  <Button size="icon"><X/></Button>  fix: aria-label="Close settings"
     evidence: verify-browser tab stop "button" has no name at 1440
```

End with three lines: overall verdict, the top two fixes, and what you could not verify. If the review is clean, say so and list what you checked. Do not invent findings to look thorough.

## Fixing

Only when asked. Fix P0 and P1 first, with the smallest change, in the files in scope. P2 drift is reported, not rewritten, unless the user asks. Re-run lint and verify, then report fixed, skipped (with reason) and open.
