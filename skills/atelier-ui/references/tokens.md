# Tokens

Contents: layers · naming rules · Tailwind v4 · Tailwind v3 · shadcn · Rails · dark mode · adding a token

## Layers

1. **Primitive:** raw values (`--blue-600`, `--space-4`, `--radius-md`).
2. **Semantic:** role and intent (`--primary`, `--muted-foreground`, `--border`). Components consume this layer.
3. **Component** (only when needed): one component needs a different mapping (`--sidebar-background: var(--muted)`).

Two layers are enough for most apps. Add the third only when a semantic token cannot express a component's need.

## Naming rules

- Name by role, not appearance: `--destructive`, not `--red`.
- Use the project's existing names. In shadcn projects the semantic layer already exists: `--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--radius`, each with a `-foreground` pair where relevant. Do not add a parallel vocabulary (`--bg-canvas`, `--text-primary`) next to it.
- Do not create a semantic token per component.
- OKLCH for new palettes: even lightness steps, predictable contrast.

## Tailwind v4

Detect the version in `package.json` before writing config. v4 defines tokens in CSS:

```css
@import "tailwindcss";

:root { --primary: oklch(0.55 0.15 250); --primary-foreground: oklch(0.98 0 0); }
.dark { --primary: oklch(0.72 0.12 250); }

@theme inline {
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
}
```

`DESIGN.md` `token_files` usually lists just `app/globals.css` (or the CSS entry file).

## Tailwind v3

Tokens are CSS variables; the config points utilities at them:

```js
// tailwind.config.js
theme: { extend: { colors: { primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" } } } }
```

`token_files` lists both `tailwind.config.*` and the CSS file with `:root` / `.dark`. Never mix v3 config style into a v4 project or the reverse.

## shadcn

Detected by `components.json`.

- Read `components.json` for aliases (do not assume `@/components/ui`), base library (Radix, Base UI), icon library and Tailwind version. If the CLI is available, `shadcn info --json` via the project's package runner gives the same.
- Components are source in the repo: edit in place for project-wide changes, wrap for one-offs.
- Search installed components and the registry before writing custom UI.
- Use semantic classes (`bg-primary text-primary-foreground`), never hard-coded colors.
- Tinted status styles (`bg-destructive/10 text-destructive`, the default destructive badge) measure about 4:1 in the default theme, which fails AA for small text. Use a darker foreground for the label, or a dot plus `text-foreground`, and confirm with verify-browser.

## Rails (ERB, ViewComponent)

Tokens live in CSS variables or the Tailwind theme, exactly as above. Buttons, inputs and cards have one canonical partial or component; repeated class strings are promoted into it. With `tailwindcss-rails`, the CSS entry is usually `app/assets/stylesheets/application.tailwind.css` (v3) or `app/assets/tailwind/application.css` (v4); confirm in the repo.

## Dark mode

Dark swaps semantic values, never component code. Check every surface in both themes (`verify-browser` renders dark at 1440). Shadows are weaker in dark; use tonal layers or borders for depth.

## Adding a token

Add one only when a role is missing and will be reused. Add it to every theme block, wire it into Tailwind, and record it in `DESIGN.md`: the value under `colors` in the YAML, and the code token in the Colors prose. Then rerun `check-memory --hash` and update `source_hash` and `generated_at`. That is the only time a route edits `DESIGN.md` without being asked, and only if the file already exists.
