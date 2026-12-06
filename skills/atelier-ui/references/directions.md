# Directions

Contents: how to use this file · domain starting points · type voices · named styles

Starting points for choosing a visual direction when `DESIGN.md` does not decide it yet: a new product, a new surface type, or a "make it feel like X" request. Treat every row as an opening position to argue with during the build route's explore step, not as an answer. An existing `DESIGN.md` always wins.

## How to use

1. Find the closest domain below. If two fit, read both and keep what the brief supports.
2. Pick a type voice and, if the request names one, a named style.
3. In the explore step, reject at least one thing this file suggested, with a reason from `PRODUCT.md`. A direction nobody argued with is a template.
4. Record the chosen direction in `DESIGN.md` (init route) so the next surface does not re-decide it.

## Domain starting points

| Domain | Users need to feel | Type voice | Color | Density and motion | Avoid |
|---|---|---|---|---|---|
| B2B operations, admin | in control, fast | Neutral workhorse | Neutrals, one action accent, status colors only for status | Dense; state-only motion | Hero banners, stat-tile rows, decorative illustration |
| Analytics, BI | the numbers are right | Neutral workhorse + mono for figures | Quiet canvas; a categorical palette tested for color blindness | Dense; no animated counters | 3D charts, gauges for everything, gradients behind data |
| Banking, fintech | safe, precise | Neutral or humanist sans | Deep, stable primary; green/red only for gain/loss with text labels | Medium; calm, no playful motion | Neon, crypto aesthetics, novelty fonts |
| Trading, crypto | quick, informed | Workhorse + tabular mono | Dark is legitimate here; red/green plus arrows or signs | Very dense; real-time updates without flashing | Purple-blue gradients, glow, ticker animations that steal focus |
| Healthcare, clinical | trustworthy, clear | Humanist sans with high legibility | Soft neutrals, a calm primary, strong error and warning colors | Medium; minimal motion | Playful color, low-contrast pastels for critical data |
| Mental health, wellness | calm, not judged | Warm humanist sans, optional gentle serif for headings | Muted naturals, warm neutrals | Relaxed; slow, soft transitions, all optional | Urgency patterns, streak pressure, alarm red |
| Education, learning | encouraged, oriented | Readable sans; a friendly display face for headings | Bright but not saturated; one color per subject if useful | Medium; progress feedback | Childish styling for adult learners, gamification noise |
| Kids, family | delighted, safe | Rounded, large sizes | Saturated primaries with strong contrast | Relaxed; playful but brief motion | Small targets, dark patterns, ads styled as content |
| Government, public service | it works for everyone | Highly legible sans (accessibility-first families) | Restrained, high contrast | Medium; no decoration | Marketing tone, low contrast, anything that needs a manual |
| Legal, insurance | serious, transparent | Serif for headings or a sober sans | Dark neutrals, one trustworthy accent | Medium | Stock-photo handshakes, fine-print styling for key terms |
| Developer tools | efficient, unpatronised | Workhorse sans + a good mono | Dark and light both first-class; syntax-like accents | Dense; keyboard-first, instant feedback | Marketing gloss inside the product, hidden shortcuts |
| AI assistant, chat | in control of the machine | Neutral sans; mono for code and tool output | Neutral; accent reserved for the user's actions | Medium; streaming text, visible stop and retry | Orbs, purple gradients, sparkles as the only icon, fake typing delays |
| E-commerce, general | confident buying | Clear sans, price in tabular figures | Product photography leads; UI stays neutral | Medium; fast, no blocking motion | Countdown pressure, fake scarcity, cluttered badges |
| Luxury, fashion | desire, exclusivity | Refined serif or high-contrast display | Near-monochrome, generous whitespace | Sparse; slow, deliberate motion | Discount badges, dense grids, loud accent colors |
| Food, hospitality | appetite, warmth | Characterful display + warm body | Warm palette drawn from the food or venue | Medium; photography carries it | Stock imagery, generic SaaS layouts for a restaurant |
| Real estate, property | aspiration with facts | Clean sans, figures prominent | Neutral UI around large photography | Medium; maps and filters done well | Invented statistics, text over busy photos without a scrim |
| Travel | anticipation, clarity on cost | Friendly sans | Destination photography; neutral booking UI | Medium; stepwise flows | Hidden fees, carousel-only content |
| Media, publishing | absorbed reading | Editorial serif for text, sans for UI | Mostly monochrome; brand color for links and sections | Read mode; no motion near text | Pop-ups over articles, autoplay |
| Agency, portfolio | point of view | Distinctive display face | Bold, committed, few colors | Experience mode allowed | Template portfolios, the same bento every studio uses |
| Nonprofit, charity | moved and able to act | Humanist sans, honest photography | Warm, a single strong action color | Medium | Guilt-heavy imagery, buried donate action |
| Gaming, entertainment | excitement | Display faces with character | Saturated, dark backgrounds are fine | Experience mode; motion leads but respects reduced motion | Unreadable text on effects, autoplaying audio |
| IoT, industrial, energy | situational awareness | Workhorse + mono for readings | Dark control-room palettes are legitimate; status colors strict | Dense; real-time, alarms clearly ranked | Decorative charts, color-only alarms |
| HR, recruiting | fair, human | Friendly humanist sans | Warm neutrals with one accent | Medium | Stock diversity photos, gamified scoring |
| Logistics, supply chain | on top of exceptions | Workhorse sans | Neutral; status colors for late, short, delivered | Dense tables, map plus list | Dashboards of totals with no way to act on a row |

## Type voices

Choose a voice first, then a family. In Operate mode, keep the project's existing family unless the brief asks for a change.

| Voice | Use for | Candidate families (open licence) |
|---|---|---|
| Neutral workhorse | product UI, dashboards, forms | system UI stack, IBM Plex Sans, Source Sans 3, Public Sans, Instrument Sans |
| Accessibility-first | public services, health, education | Atkinson Hyperlegible, Lexend, Public Sans |
| Humanist warm | wellness, nonprofit, HR, consumer apps | Nunito Sans, Figtree, Karla, Mulish |
| Technical mono | figures, code, logs, readings | IBM Plex Mono, JetBrains Mono, Source Code Pro |
| Editorial serif | long reading, publishing, legal, luxury headings | Newsreader, Source Serif 4, Literata, Instrument Serif, Libre Caslon |
| Display character | Persuade and Experience headlines | Bricolage Grotesque, Familjen Grotesk, Syne, Unbounded, DM Serif Display, Archivo (wide or black cuts) |
| Rounded friendly | kids, playful consumer | Fredoka, Baloo 2, Quicksand |

Rules:
- Faces seen on most generated pages (Inter, Roboto, Poppins, Montserrat, Open Sans, Space Grotesk, Plus Jakarta Sans, Geist, and the Playfair Display plus Inter pairing) are fine when the project already uses them, and a default to justify when it doesn't.
- Two families at most: one for display, one for text. A mono counts only if numbers or code need it.
- Self-host fonts (for example `next/font`), subset them, and load only the weights in use. Confirm the licence.
- Check the face in the product's locales: accents, Cyrillic, CJK fallbacks.

## Named styles

When a request names a style, use this table to apply it with care. Atelier stance says when the style is earned.

| Style | Signature traits | Fits | Risk | Atelier stance |
|---|---|---|---|---|
| Swiss / International | Grid, flush-left type, strong scale contrast, few colors | Most products; Read and Operate | Can feel cold | Safe default for structure |
| Editorial | Serif display, columns, rules, generous margins | Publishing, luxury, Read mode | Long load of web fonts | Earned when content is the product |
| Brutalism | Raw HTML feel, system fonts, hard borders, no polish | Art, culture, developer audiences | Usability if taken literally | Earned with a clear brand reason |
| Neubrutalism | Thick black borders, offset hard shadows, flat saturated fills | Playful consumer, creator tools | Turns into its own template | Use with restraint; keep contrast |
| Bento grid | Varied-size tiles in one grid | Feature overviews, portfolios | The most copied layout of the moment | Earned when tiles hold real, different content |
| Glassmorphism | Translucent blurred panels | Rarely: overlays on rich media | Contrast, performance | Linted; avoid as decoration |
| Neumorphism | Soft extruded surfaces | Almost never | Contrast and affordance failures | Avoid |
| Claymorphism | Soft 3D, pastel, rounded | Kids, playful marketing | Heavy assets, low contrast | Persuade only, with checks |
| Skeuomorphism | Real-world textures and controls | Audio, tools that mimic hardware | Dated if partial | Earned when the metaphor helps use |
| Flat | Solid fills, no depth | Simple apps, icons, illustration | Lost affordance on buttons | Keep borders or contrast on controls |
| Aurora / mesh gradient | Blurred multicolor gradients | Brand moments | Instantly reads as generated | Avoid unless the brand owns it |
| Retro, Y2K | Chrome, pixel fonts, bright gradients | Music, fashion, campaigns | Readability | Experience mode only |
| Dark OLED | True black, high-contrast accents | Media, trading, night use | Halation on thin text; slop when neon | Earned by usage context, not as "premium" |
| Data-dense | Compact rows, small multiples, mono figures | Analytics, ops, trading | Overwhelm without hierarchy | Operate mode default |
| Organic, natural | Warm neutrals, soft shapes, real textures | Food, wellness, craft | Clichés (leaf icons) | Earned when drawn from the product's world |
