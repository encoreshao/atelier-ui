# atelier-ui

![atelier-ui: makes the UI your coding agent generates look and work like a designer made it. Lint and browser checks for Claude Code, Codex and Gemini CLI.](.github/social-preview.png)

Your coding agent can build a page in seconds, but it often looks generic: purple gradients, cards inside cards, missing focus states, layouts that break on a phone. **atelier-ui** teaches the agent to design like a careful designer, follow your product's own style, and check its work in a real browser before saying it's done.

Works with Claude Code, Codex and Gemini CLI, on any web stack. Best on React, Next.js, Tailwind, shadcn and Rails views.

## Install

**Claude Code**

```
/plugin marketplace add encoreshao/atelier-ui
/plugin install atelier-ui@atelier-ui
```

Then restart Claude Code.

**Codex**

```sh
codex plugin marketplace add encoreshao/atelier-ui
codex plugin add atelier-ui@atelier-ui
```

**Gemini CLI**

```sh
gemini extensions install https://github.com/encoreshao/atelier-ui
```

Needs Node 20 or later. The browser check also needs Chrome.

## Use it

Open your app's repo and ask in plain words. There are no commands to learn.

| You say | It does |
|---|---|
| "Build an orders table page with filters" | Builds it with your components and colours, then checks it |
| "Make this dashboard quieter" / "bolder" / "simpler" | Changes only what you asked about |
| "Make the sidebar work on mobile" | Fixes layout at phone, tablet and desktop sizes |
| "Audit the settings page" | Lists problems by priority, with evidence. Fixes nothing unless you ask |
| "Build it like this screenshot" | Keeps the layout, uses your brand, drops fake logos and testimonials |
| "Set up PRODUCT.md and DESIGN.md for this repo" | Writes down who the product is for and its design style |
| "Generate a DESIGN.md from https://our-site.com" | Measures your live site's colours, fonts and spacing |
| "Our DESIGN.md is out of date, improve it" | Suggests updates based on how your code really looks |

## What you get

- **Less generic UI.** It avoids common tell-tale defaults, and knows when one is actually right for your product.
- **Your style, not its taste.** It reads `PRODUCT.md` and `DESIGN.md` in your repo, reuses your components and colours, and never adds a second palette.
- **Checked, not guessed.** It looks for problems in the code, then opens the page in a headless browser: four screen sizes, keyboard focus, colour contrast, dark mode and reduced motion.
- **An honest report.** Every task ends with what changed and what was checked. Anything it couldn't check is listed as not checked.
- **A design system that keeps up.** It notes values and patterns your design docs don't cover, and suggests updates. You approve every change.

## FAQ

**Do I need PRODUCT.md and DESIGN.md first?** No. It works from your existing code and offers to write them once.

**Will it change my design system on its own?** No. It only suggests; you approve.

**Will it copy another company's site?** No. A site you don't own is saved as a separate reference: its structure only, with a list of brand assets not to copy.

**No dev server or Chrome?** It still works, and tells you which checks it skipped.

## More

- [Reference](docs/REFERENCE.md): files it writes, scripts you can run yourself, the optional finish gate, repo layout
- [AGENTS.md](AGENTS.md): for contributors and agents working on this repo

MIT licensed. See [LICENSE](LICENSE).
