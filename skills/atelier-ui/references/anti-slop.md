# Anti-slop

Contents: linted tells · judgment-only tells · when a default is earned back

These are defaults that make UI read as generated. They are banned **as defaults**: a tell is legitimate when `PRODUCT.md`, `DESIGN.md` or the brief asks for it, or when it passes the "earned back" test below. If you are about to write one, stop and choose instead.

## Linted tells (`lint-slop.mjs` rule ids)

| Rule | What it catches | Use instead |
|---|---|---|
| `side-stripe` | Thick one-sided border as an accent on cards, alerts, list items | Icon plus tinted background, or a full 1px border |
| `gradient-text` | `background-clip: text` with a gradient | Solid token color; weight and size for emphasis |
| `glass-glow` | Translucent white plus backdrop blur; large colored glow shadows | Opaque surface token; one depth strategy |
| `purple-blue-gradient` | Purple/violet/indigo to blue/cyan gradients | The product's own accent; a single-hue gradient if earned |
| `nested-card` | A card inside a card | Sections, dividers or list rows inside one card |
| `eyebrow-label` | Small tracked ALL-CAPS label above a heading | Let the heading carry the context |
| `focus-removed` | `outline-none` / `outline: none` with no replacement focus style | `focus-visible:ring-2 focus-visible:ring-ring` |
| `icon-button-unlabeled` | Icon-only button with no accessible name | `aria-label`, or a `sr-only` span |
| `transition-all` | `transition-all` / `transition: all` | Transition the properties that change |
| `h-screen` | `h-screen` / `100vh` (clipped by mobile browser chrome) | `h-dvh`, `min-h-dvh` |
| `placeholder-copy` | Lorem ipsum left in markup | Real copy in the `PRODUCT.md` tone |

`components/ui` (shadcn sources) is skipped for `focus-removed`, `icon-button-unlabeled` and `transition-all`: those components carry focus styles and labels at the call site.

## Judgment-only tells (critique, not lint)

A regex cannot find these with useful precision. Look for them in the rendered page.

- **Hero-metric template:** a giant number with a small label and a tiny trend chip, repeated in a row of identical tiles, used as the first thing on a page whether or not the number matters.
- **Numbered markers** (01 / 02 / 03) on things that are not a sequence.
- **Icon tile above every heading:** a rounded square with a centered icon, repeated per section or card.
- **Identical card grids:** three or six same-size rounded cards with the same soft shadow as the only layout idea.
- **Default-dark "premium":** tinted near-black background with cyan, neon or purple accents as a house style.
- **Gray text on colored backgrounds.**
- **Generic hero copy:** "Supercharge your workflow", "All-in-one platform", "Built for teams of all sizes".
- **Invented proof:** placeholder logos, made-up testimonials or statistics presented as real. This includes strips of famous-brand logos, laurel "Trusted by" badges, star rows with a review count, and avatar stacks of people who are not users. See the props table in [composition.md](composition.md).
- **The generated hero:** dark background, glowing orb, caps eyebrow, one gradient word in the headline, glowing pill button, purple bento cards below.
- **Bounce or elastic easing; staggered fade-up on every section.**
- **Emoji as icons** in product UI.

## Earned back

A default is earned back when all three hold:

1. **It serves the job:** remove it and the user loses information or orientation, not just decoration. A stepper's numbered markers are a sequence, so they stay. A status table's colored left edge may be the only scannable status cue at 40 rows, so it can stay if it is also expressed in text.
2. **It comes from the product's world:** a fintech's chart gradient that encodes value, not a gradient because hero sections have one.
3. **It is recorded:** add it to `DESIGN.md` (the signature in Overview, or Do's and Don'ts), or waive the lint rule with a reason in `.atelier/waivers.json`.

Otherwise, rewrite the element.
