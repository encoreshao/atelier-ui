# Evolve route

Contents: gather evidence · classify · propose · write · finish · proposals format · thresholds · promote · retire · fix drift · clarify · what not to change · log format

`DESIGN.md` should describe the system the product actually uses, and get sharper over time. Gather evidence, propose changes with that evidence, and write only what the user approves. No `DESIGN.md` yet? Use init ([init.md](init.md)) from code, or the site route ([site.md](site.md)) from a live URL.

## Gather evidence (read-only)

| Source | Command or file | Tells you |
|---|---|---|
| Memory health | `node <skill>/scripts/check-memory.mjs` | stale hash, unknown tokens, missing sections |
| Usage | `node <skill>/scripts/scan-usage.mjs [--json]` | used, unused and undefined tokens; repeated raw hex and arbitrary values; text, radius and shadow scales in use |
| Proposals | `.atelier/design-proposals.md` | what build and steer tasks needed but the system lacked |
| Waivers | `.atelier/waivers.json` | rules the team keeps overriding, and why |
| Live site (optional) | `node <skill>/scripts/extract-site.mjs <url>` | what production renders, if the user gives a URL |
| History | `.atelier/design-log.md` | what was already decided; do not re-propose a rejected change unless the evidence changed |

`scan-usage` counts are leads, not verdicts. A token "unused" in source may be used by a library, a CMS or generated CSS. Check with a search before proposing removal.

## Classify each finding

| Kind | Trigger | Change to DESIGN.md |
|---|---|---|
| **Promote** | A raw value or pattern recurs (3+ places, or 2+ proposals) | Add a role or rule, and the token it should become |
| **Retire** | A token or rule is unused and confirmed dead | Remove it, or mark it deprecated with a replacement |
| **Fix drift** | Doc and code disagree (stale hash, unknown token, live site differs) | Make the doc match the code, or flag that the code is wrong |
| **Clarify** | Waivers or proposals show a rule is ambiguous or too strict | Reword the rule, or add the earned exception with its reason |

Discard findings that do not fit a kind. Do not invent taste changes without evidence.

## Propose

Show one proposal list, highest value first. For each item give the kind and a one-line change; the evidence (counts, file:line examples, proposal dates, waiver reasons); the exact `DESIGN.md` diff; and any code follow-up (token to add, values to migrate). This route lists follow-ups but never edits code. Ask the user to approve, edit or reject each item. Nothing is written without approval.

## Write

1. Apply the approved diffs to `DESIGN.md` only. Keep the YAML values equal to what the token files resolve to, and the prose naming code tokens in backticks. Keep it under about 200 lines.
2. If `token_files` changed, or the doc now matches the code, recompute with `check-memory.mjs --hash <token files>` and update `source_hash` and `generated_at`.
3. Append to `.atelier/design-log.md`: the date, then each item with its kind, its decision and a one-line reason.
4. Move the handled entries out of `.atelier/design-proposals.md` and into the log. Leave unhandled ones in place.
5. Run `check-memory.mjs` again. It must report no new findings.

## Finish

Report instead of the standard finish: **Changed** (DESIGN.md sections edited), **Evidence** (sources used), **Rejected or deferred** (and why), **Follow-ups** (code changes such as new tokens or migrating raw values; a steer task can do them).

## Proposals file format

Build and steer append one entry per UI task, but only when something qualifies, to `.atelier/design-proposals.md`:

```
## 2026-12-06 orders table
- kind: new-token | repeated-pattern | waiver | override
- what: status pill colours hard-coded as #e6f4ea / #fce8e6
- where: app/orders/page.tsx:42, app/invoices/page.tsx:18
- why: no success/danger surface tokens in DESIGN.md
```

Read every entry, group the duplicates, and treat each group as one finding.

## Thresholds

| Signal | Promote when | Ignore when |
|---|---|---|
| Raw hex in markup | 3+ uses, or 2+ files | one-off illustration or chart colour already documented as data-viz |
| Arbitrary value (`text-[13px]`, `p-[18px]`) | 3+ uses | inside a third-party component copy you don't own |
| Proposal kind repeated | 2+ tasks | the same task logged twice |
| Waiver for one rule | 2+ waivers with similar reasons | a single justified exception |
| Scale spread | more than about 6 text sizes or 3 radii in use | the extra size lives only in long-form content |

## Promote

- Name the role, not the value: "Success surface", not "light green".
- Propose the token name in the project's own naming (shadcn `--success`, Tailwind `--color-success`), plus the migration list from scan-usage.
- If the recurring value is close to an existing token (within about 2% lightness, or 1 to 2px), propose migrating to the existing token instead of adding one.

## Retire

- Confirm with a repo-wide search, including CSS-in-JS, CMS templates and email templates, before calling a token dead.
- Prefer "deprecated: use `--x`" for one cycle over silent deletion when the code still defines the token.
- An unused rule, for example a motion rule for a component that no longer exists, is removed from the doc. Note it in the log.

## Fix drift

- **Stale hash**: diff the token files since `generated_at`, if git is available. Update the roles and values that changed, then rehash.
- **Unknown token** in DESIGN.md: the token was renamed or removed. Find the replacement in the token files.
- **Live site differs** from DESIGN.md: decide which is the truth. Code is usually the truth for values; the doc is the truth for intent. If production shows a value neither has, flag it as a production-only override.
- **Undefined token used in code** (scan-usage `undefined`): a bug or a missing token. List it as a code follow-up, not a doc change.

## Clarify

- Waiver reasons are the best signal of a rule that is too blunt. Rewrite the rule to name the earned case, for example: "Gradient text only in the hero wordmark, never in body headings."
- Proposals of kind `override` mean someone needed to break DESIGN.md. Either the doc gains an exception, or the override should be reverted. Ask.

## What not to change

- Signature and anti-references come from product decisions, not usage stats. Change them only when the user asks.
- Don't widen a scale just because the code drifted. Drift is often the thing to fix in code.
- Don't merge in values from a reference site's file in `design-references/`.

## Log format

`.atelier/design-log.md`, append only:

```
## 2026-12-06
- promote — Success surface `--success` — approved — 7 raw uses across 4 files; 2 proposals
- retire — `--legacy-blue` — rejected — still used by email templates
```
