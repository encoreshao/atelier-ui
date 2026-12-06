# Composition

Contents: building from a reference image · hero archetypes · props to question · what a static shot hides · imagery rules

For Persuade and Experience surfaces, and for any task where the user supplies a screenshot, mockup or site as a reference. Operate surfaces rarely need this file.

## Building from a reference image

A reference shows a composition and a mood. It also carries props, invented content and problems that a still image hides. Work in this order:

1. **Name the structure.** Grid (centered, split, asymmetric), focal point, type contrast (display to body size ratio), how many elements compete above the fold, where the action sits.
2. **List every prop and classify it:** keep (serves the job, real data exists), replace (good slot, invented content), drop (decoration). Use the table in "Props to question".
3. **List what the shot cannot show.** Mobile layout, states, focus, contrast on imagery, nav text size, motion, load weight. Plan each one.
4. **Translate into the project.** Use the project's tokens, components and type; take the structure, not the brand, logo, imagery or copy. A reference with a different palette is a composition reference, not a palette.
5. **Record it.** If the composition becomes this product's signature, add it to `DESIGN.md` as the signature in Overview.

State in the plan: "From the reference: keep X, replace Y with Z, drop W."

## Hero archetypes

Choose by what the product can show, not by what looks current.

### A. Full-bleed photo with a product card

Large photography of the product's world, headline on a calm area, one card laid over the image showing a real item (a listing, a room, a dish) with real data and a single action.
- Fits: property, travel, hospitality, physical products.
- Rules: a scrim (a dark-to-transparent overlay) behind text; headline on the quietest part of the image; card content is real inventory; at 390px the image stacks above the text rather than sitting behind it.
- Risks: text over a busy photo is unverifiable by tools, so check it by eye at every width; heavy imagery (see Imagery rules).

### B. Centered display type over a staged scene

A large display headline (often a serif) centered over one dominant subject, symmetric composition, one primary and one secondary action, short annotations at the sides.
- Fits: education, lifestyle, launches, Experience mode.
- Rules: the headline is at least 2.5× the body size; side annotations stay readable (≥ 14px, AA contrast) or are cut; on mobile the annotations move below the fold or disappear.
- Risks: decorative side text that nobody can read; the subject competing with the headline.

### C. Asymmetric editorial with product fragments

Headline and action on one side, imagery or space in the middle, and two or three floating fragments of the real product UI (a task list, a status card, a notification) that show what the product does.
- Fits: software and AI products that have no physical object to photograph.
- Rules: every fragment is a real state from the product, legible at 1×; any number shown is real or removed; fragments align to the grid instead of floating at random.
- Risks: fragments become fake dashboards with invented metrics.

### D. Split with a real screenshot

Headline, one-line explanation and action on the left; a real, current screenshot or live embed on the right, cropped to the part that matters.
- Fits: Operate products marketing themselves; the most honest default for B2B.
- Rules: the screenshot uses realistic sample data labelled as illustrative; crop to one job; keep it legible on mobile (crop tighter rather than shrink).

### E. Type-only statement

No image. A large, confident headline, short supporting text, the action. Typography and spacing carry the identity.
- Fits: brands with a strong voice, developer tools, studios, early products without imagery.
- Rules: a display face with real character; a type scale ratio of 1.333 or more; one accent at most.

### Anti-example: the generated hero

Dark background, a glowing purple orb or wave, a tracked caps eyebrow, a headline with one gradient word, a pill button with a glow, then three bento cards in purple tints. Every element is a default; the composition is recognised before it is read. If the plan resembles this, go back to the explore step.

## Props to question

| Prop | Keep only if | Otherwise |
|---|---|---|
| Big number ("12.8K+ customers") | The figure is real, current and sourced | Show the product doing its job |
| Rating ("4.9/5 from 20,000 reviews"), star rows | A real review source is linked | Drop |
| Laurel badge ("Trusted by…") | It is an actual award, named | Drop |
| Logo strip | You have permission and they are real customers | A single real quote, or nothing |
| Avatar stack | The people are real users who agreed | Drop |
| Tracked caps eyebrow | It names a real section in a long page | Let the heading carry it |
| Pill button plus separate round arrow chip | The project's button component already looks like that | The house primary button |
| Lorem ipsum, placeholder names | Never in shipped UI | Real copy from `PRODUCT.md` tone |
| Floating 3D objects, orbs, glass slabs | The brand owns them | Drop or replace with product imagery |

## What a static shot hides

- **Contrast on imagery:** text over photos and glass often fails AA; references rarely show it at the real size.
- **Small type:** nav links and captions in shots are often 11 to 12px; set them at 14px minimum.
- **Mobile:** most hero compositions collapse at 390px. Decide the mobile composition before building.
- **States:** hover, focus-visible, loading and error do not exist in a still.
- **Weight:** full-bleed imagery is usually the largest contentful paint.
- **Motion:** a still implies none; add only what the mode allows.

## Imagery rules

- Real photography of the product's world beats stock or generated imagery. If imagery is generated or stock, it must not depict fake customers or results.
- Serve AVIF or WebP at the rendered size with `width`/`height` (or `aspect-ratio`), `srcset` and `sizes`; preload the hero image; lazy-load everything below the fold. Aim for a hero image under about 200 KB.
- Text over images needs a scrim or a solid panel; verify contrast by eye at every width because tools cannot measure it.
- Art-direct crops per breakpoint (`<picture>` with media queries) instead of shrinking one wide image.
- Decorative images get `alt=""`; informative images get alt text that says what matters.
