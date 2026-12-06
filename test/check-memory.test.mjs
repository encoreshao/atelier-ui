import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkMemory, hashFiles, yaml, contrast, designFindings } from "../skills/atelier-ui/scripts/check-memory.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "skills/atelier-ui/scripts/check-memory.mjs");

const PRODUCT = `# Product
## Product
Kitchen ops tool.
## Audience
Line cooks.
## Primary jobs
Track prep.
## Platform and browsers
Web, evergreen.
## Default surface mode
Operate
## Tone and copy rules
Plain.
## Anti-references
Generic SaaS dashboards.
## Locales and accessibility
en, fr. WCAG 2.2 AA.
## Density
Data-heavy.
`;

const SECTIONS = ["Overview", "Colors", "Typography", "Layout", "Elevation & Depth", "Shapes", "Motion & Micro-interaction", "Voice & Content Strategy", "Components", "Do's and Don'ts"].map((h) => `## ${h}\ntext\n`).join("");
const TOKENS = `name: Kitchen
colors:
  primary: "#1F4D3A"
  on-primary: "#FFFFFF"
typography:
  body-md:
    fontFamily: system-ui
    fontSize: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"`;
const design = (tokens = TOKENS, sections = SECTIONS) => `---\n${tokens}\n---\n${sections}`;
const specRules = (text) => designFindings(text).map((f) => f.rule).sort();

function project({ design, product = PRODUCT, css = ":root { --background: #fff; --primary: #123; }\n" } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "atelier-mem-"));
  mkdirSync(join(dir, "app"));
  writeFileSync(join(dir, "app/globals.css"), css);
  if (product) writeFileSync(join(dir, "PRODUCT.md"), product);
  const hash = hashFiles(dir, ["app/globals.css"]);
  const body = (design ?? `---
token_files: [app/globals.css]
source_hash: {{HASH}}
generated_at: 2026-12-06
${TOKENS}
---
Surface is \`--background\`; action is \`--primary\`.
${SECTIONS}`).replace("{{HASH}}", hash);
  writeFileSync(join(dir, "DESIGN.md"), body);
  return dir;
}

const rules = (dir) => checkMemory(dir).map((f) => f.rule).sort();

test("fresh memory passes", () => {
  assert.deepEqual(rules(project()), []);
});

test("token file change makes DESIGN.md stale, and nothing is rewritten", () => {
  const dir = project();
  const before = readFileSync(join(dir, "DESIGN.md"), "utf8");
  writeFileSync(join(dir, "app/globals.css"), ":root { --background: #000; --primary: #123; }\n");
  assert.deepEqual(rules(dir), ["stale-design"]);
  assert.equal(readFileSync(join(dir, "DESIGN.md"), "utf8"), before);
});

test("missing files are reported, not created", () => {
  const dir = mkdtempSync(join(tmpdir(), "atelier-mem-"));
  assert.deepEqual(rules(dir), ["missing-file", "missing-file"]);
});

test("missing sections and invalid default mode", () => {
  const product = PRODUCT.replace("## Density\nData-heavy.\n", "").replace("Operate", "Dashboard");
  assert.deepEqual(rules(project({ product })), ["invalid-mode", "missing-section"]);
});

test("unknown code token names are flagged; values in the YAML are expected", () => {
  const design = `---
token_files: [app/globals.css]
source_hash: {{HASH}}
generated_at: 2026-12-06
${TOKENS}
---
Surface is \`--bg-canvas\` (#ffffff).
${SECTIONS}`;
  assert.deepEqual(rules(project({ design })), ["unknown-token"]);
});

test("frontmatter problems: none at all, and a missing token file", () => {
  assert.deepEqual(rules(project({ design: SECTIONS })), ["missing-frontmatter", "missing-name", "missing-primary", "missing-typography"]);
  const gone = project({ design: `---\ntoken_files:\n  - app/missing.css\nsource_hash: x\ngenerated_at: 2026-12-06\n${TOKENS}\n---\n${SECTIONS}` });
  assert.deepEqual(rules(gone), ["missing-token-file"]);
});

test("site-extracted DESIGN.md without token files is noted, not failed for frontmatter", () => {
  const design = `---\nsource_url: https://example.com\ngenerated_at: 2026-12-06\n${TOKENS}\n---\n${SECTIONS}`;
  assert.deepEqual(rules(project({ design })), ["site-extracted"]);
});

test("yaml: nested maps, quoted values with comments, inline and block lists", () => {
  const y = yaml(`name: "A"  # c\nlist: [a, b]\ncolors:\n  light:\n    surface: "#fff"\nomitted:\n  - spacing\n  - section: rounded\n    reason: none\n`);
  assert.deepEqual(y, { name: "A", list: ["a", "b"], colors: { light: { surface: "#fff" } }, omitted: ["spacing", { section: "rounded", reason: "none" }] });
});

test("contrast handles hex, rgb and oklch", () => {
  assert.equal(contrast("#fff", "#000"), 21);
  assert.equal(contrast("rgb(255, 255, 255)", "#000000"), 21);
  assert.ok(Math.abs(contrast("oklch(1 0 0)", "#000") - 21) < 0.01);
  assert.equal(contrast("hsl(0 0% 0%)", "#fff"), null);
});

test("spec checks: clean file passes", () => {
  assert.deepEqual(specRules(design()), []);
});

test("spec checks: broken references, missing primary and typography, bad units", () => {
  const tokens = `name: K\ncolors:\n  accent: "#123456"\nrounded:\n  md: 6\nmotion:\n  state-change:\n    duration: 0.2s\ncomponents:\n  card:\n    backgroundColor: "{colors.surface}"`;
  assert.deepEqual(specRules(design(tokens)), ["broken-ref", "invalid-value", "invalid-value", "missing-primary", "missing-typography"]);
  assert.deepEqual(specRules(design(TOKENS.replace('textColor: "{colors.on-primary}"', 'textColor: "{typography.body-md}"').replace("components:", "colors2:"))), ["broken-ref", "broken-ref"]);
  assert.deepEqual(specRules(design(`${TOKENS}\n  other:\n    textColor: "{typography}"`)), []);
  assert.deepEqual(specRules(design(TOKENS.replace('on-primary: "#FFFFFF"', 'on-primary: "{typography.body-md}"'))), ["broken-ref"]);
});

test("spec checks: component contrast, including oklch values", () => {
  assert.deepEqual(specRules(design(TOKENS.replace('on-primary: "#FFFFFF"', 'on-primary: "#2A5C47"'))), ["low-contrast"]);
  assert.deepEqual(specRules(design(TOKENS.replace('"#1F4D3A"', "oklch(0.97 0.01 90)"))), ["low-contrast"]);
});

test("spec checks: sections missing, omitted, duplicated and out of order", () => {
  const without = SECTIONS.replace("## Shapes\ntext\n", "");
  assert.deepEqual(specRules(design(TOKENS, without)), ["missing-section"]);
  assert.deepEqual(specRules(design(`${TOKENS}\nomitted:\n  - section: rounded\n    reason: square UI`, without)), []);
  assert.deepEqual(specRules(design(TOKENS, `${SECTIONS}## Colors\nagain\n`)), ["duplicate-section"]);
  const swapped = SECTIONS.replace("## Colors\ntext\n", "").replace("## Shapes\ntext\n", "## Shapes\ntext\n## Colors\ntext\n");
  assert.deepEqual(specRules(design(TOKENS, swapped)), ["section-order"]);
});

test("CLI: exit codes and --hash", () => {
  const dir = project();
  assert.equal(spawnSync(process.execPath, [cli], { cwd: dir }).status, 0);
  writeFileSync(join(dir, "app/globals.css"), "changed");
  assert.equal(spawnSync(process.execPath, [cli], { cwd: dir }).status, 1);
  const h = spawnSync(process.execPath, [cli, "--hash", "app/globals.css"], { cwd: dir, encoding: "utf8" });
  assert.equal(h.stdout.trim(), hashFiles(dir, ["app/globals.css"]));
  assert.equal(spawnSync(process.execPath, [cli, "--hash", "nope.css"], { cwd: dir }).status, 2);
});
