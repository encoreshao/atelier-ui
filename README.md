# atelier-ui

![A printout of a typical AI-generated landing page, marked up in red pencil: the gradient word circled, the glowing button flagged for having no focus ring, the fake logo strip crossed out.](.github/social-preview.png)

Coding agents are quick at building UI and careless about how it looks. Ask for a landing page and you get the page everyone gets: a dark hero, a glowing button, one gradient word in the headline, a row of logos from companies that have never heard of you. It works. Nobody would mistake it for something a designer made.

atelier-ui gives your agent the habits of a good designer. Before it builds, it learns who your product is for and how it already looks. While it builds, it reuses your components and colours and stays away from the defaults that make a page look generated. Before it says it's done, it opens the page in a real browser and tries it on a phone, with a keyboard and in dark mode. When it couldn't check something, it tells you.

An atelier is a workshop where work gets looked at closely before it leaves the room. That's the idea.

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

Open your app's repo and ask the way you'd ask a colleague. There are no commands to learn.

| You say | It does |
|---|---|
| "Build an orders table page with filters" | Builds it with your components and colours, then checks it |
| "Make this dashboard quieter" / "bolder" / "simpler" | Changes only what you asked about |
| "Make the sidebar work on mobile" | Fixes layout at phone, tablet and desktop sizes |
| "Audit the settings page" | Lists problems by priority, with evidence. Fixes nothing unless you ask |
| "Build it like this screenshot" | Keeps the layout, uses your brand, drops fake logos and testimonials |
| "Set up PRODUCT.md and DESIGN.md for this repo" | Writes down who the product is for and its design style |
| "Generate a DESIGN.md from https://our-site.com" | Measures your live site and drafts a full design system from it |
| "Our DESIGN.md is out of date, improve it" | Suggests updates based on how your code really looks |

## What changes

Your pages stop looking like everyone else's. The skill knows the usual giveaways (gradient headlines, cards inside cards, an icon tile over every heading, invented testimonials) and steers around them, unless your product has a real reason for one.

It follows the design you already have. Two short files at the root of your repo, `PRODUCT.md` and `DESIGN.md`, say who the product is for and how it looks. `DESIGN.md` holds the actual colours, type, spacing and component recipes, in the open DESIGN.md format, so any agent can build a new screen from it. The skill reads both on every task and offers to write them the first time, from your code or from your live site.

It checks its own work. A linter catches problems in the code, and a headless browser catches the rest: a layout that breaks on a small phone, a button you can't reach with the keyboard, grey text too faint to read, a dark mode nobody tried. Each task ends with a short note on what changed, what was checked and what wasn't.

Your design system keeps up. When a page needs a colour or pattern your docs don't cover, the skill writes it down. Later it can turn those notes into suggested edits to `DESIGN.md`. Nothing changes without your say-so.

## Questions

**Do I need PRODUCT.md and DESIGN.md first?** No. It works from your existing code and offers to write them once.

**Will it change my design system on its own?** No. It only suggests; you approve.

**Will it copy another company's site?** No. A site you don't own is saved as a separate reference: its structure only, with a list of brand assets not to copy.

**No dev server or Chrome?** It still works, and tells you which checks it skipped.

## More

- [Reference](docs/REFERENCE.md): files it writes, scripts you can run yourself, the optional finish gate, repo layout
- [AGENTS.md](AGENTS.md): for contributors and agents working on this repo

MIT licensed. See [LICENSE](LICENSE).
