import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkMemory, hashFiles } from "../skills/atelier-ui/scripts/check-memory.mjs";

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

const SECTIONS = "## Type\n## Spacing\n## Radius\n## Elevation\n## Motion\n## Anti-references\n## Signature\n";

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
---
## Roles
canvas: \`--background\`; action: \`--primary\`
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

test("unknown token names and copied hex values are flagged", () => {
  const design = `---
token_files: [app/globals.css]
source_hash: {{HASH}}
generated_at: 2026-12-06
---
## Roles
canvas: \`--bg-canvas\` (#ffffff)
${SECTIONS}`;
  assert.deepEqual(rules(project({ design })), ["copied-value", "unknown-token"]);
});

test("frontmatter problems: none at all, and a missing token file", () => {
  assert.deepEqual(rules(project({ design: `## Roles\n${SECTIONS}` })), ["missing-frontmatter"]);
  const gone = project({ design: `---\ntoken_files:\n  - app/missing.css\nsource_hash: x\ngenerated_at: 2026-12-06\n---\n## Roles\n${SECTIONS}` });
  assert.deepEqual(rules(gone), ["missing-token-file"]);
});

test("site-extracted DESIGN.md without token files is noted, not failed for frontmatter", () => {
  const design = `---\nsource_url: https://example.com\ngenerated_at: 2026-12-06\n---\n## Roles\ncanvas: #ffffff\n${SECTIONS}`;
  assert.deepEqual(rules(project({ design })), ["site-extracted"]);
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
