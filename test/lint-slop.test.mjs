import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { lint, RULES } from "../skills/atelier-ui/scripts/lint-slop.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixtures = join(root, "evals/fixtures");
const cli = join(root, "skills/atelier-ui/scripts/lint-slop.mjs");

const ruleOf = (file) => basename(file).replace(/\..*$/, "");

test("every rule has a seeded-bad fixture", () => {
  const covered = new Set(readdirSync(join(fixtures, "bad")).map(ruleOf));
  for (const id of Object.keys(RULES)) assert.ok(covered.has(id), `no fixture for ${id}`);
});

for (const file of readdirSync(join(fixtures, "bad"))) {
  test(`flags ${file}`, () => {
    const { findings } = lint([join(fixtures, "bad", file)], { root: fixtures });
    const rules = findings.map((f) => f.rule);
    assert.deepEqual([...new Set(rules)], [ruleOf(file)], JSON.stringify(findings, null, 1));
  });
}

test("glass-glow finds both the glass stack and the glow", () => {
  const { findings } = lint([join(fixtures, "bad/glass-glow.tsx")], { root: fixtures });
  assert.deepEqual(findings.map((f) => f.line), [1, 2]);
});

test("nested-card reports the inner card line", () => {
  const { findings } = lint([join(fixtures, "bad/nested-card.tsx")], { root: fixtures });
  assert.equal(findings[0].line, 5);
});

test("clean fixtures pass, including components/ui exclusions and inline ignore", () => {
  const { findings } = lint([join(fixtures, "clean")], { root: fixtures });
  assert.deepEqual(findings, []);
});

test("findings carry rule, severity, evidence and fix", () => {
  const { findings } = lint([join(fixtures, "bad/focus-removed.tsx")], { root: fixtures });
  const f = findings[0];
  assert.equal(f.severity, "P1");
  assert.equal(f.path, "bad/focus-removed.tsx");
  assert.match(f.evidence, /outline-none/);
  assert.ok(f.fix.length > 10);
});

function tmpProject(files) {
  const dir = mkdtempSync(join(tmpdir(), "atelier-"));
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), body);
  }
  return dir;
}

test("unused inline ignore is reported", () => {
  const dir = tmpProject({ "a.tsx": '<div className="p-2" /> {/* atelier-ignore h-screen */}\n' });
  const { findings } = lint([dir], { root: dir });
  assert.deepEqual(findings.map((f) => f.rule), ["unused-ignore"]);
});

test("waivers suppress by rule and path glob; unused waivers are reported", () => {
  const dir = tmpProject({
    "app/shell.tsx": '<main className="h-screen" />\n',
    "app/row.tsx": '<tr className="transition-all" />\n',
    ".atelier/waivers.json": JSON.stringify([
      { rule: "h-screen", path: "app/**", reason: "kiosk build targets fixed viewport" },
      { rule: "gradient-text", reason: "brand wordmark" },
    ]),
  });
  const { findings } = lint([dir], { root: dir });
  assert.deepEqual(findings.map((f) => f.rule).sort(), ["transition-all", "unused-waiver"]);
});

test("waiver without a reason is a tool error (exit 2)", () => {
  const dir = tmpProject({ "a.tsx": "x\n", ".atelier/waivers.json": '[{"rule":"h-screen"}]' });
  const r = spawnSync(process.execPath, [cli, dir], { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 2, r.stderr);
});

test("skips node_modules and build output", () => {
  const dir = tmpProject({
    "node_modules/x/a.tsx": '<main className="h-screen" />',
    ".next/a.tsx": '<main className="h-screen" />',
    "vendor/a.css": ".x{outline:none}",
  });
  assert.deepEqual(lint([dir], { root: dir }).findings, []);
});

test("CLI exit codes and JSON output", () => {
  const clean = spawnSync(process.execPath, [cli, "clean"], { cwd: fixtures, encoding: "utf8" });
  assert.equal(clean.status, 0, clean.stdout + clean.stderr);
  const bad = spawnSync(process.execPath, [cli, "bad/h-screen.tsx", "--json"], { cwd: fixtures, encoding: "utf8" });
  assert.equal(bad.status, 1);
  const out = JSON.parse(bad.stdout);
  assert.equal(out.findings[0].rule, "h-screen");
  const text = execFileSync(process.execPath, [cli, "clean"], { cwd: fixtures, encoding: "utf8" });
  assert.match(text, /0 findings/);
  const missing = spawnSync(process.execPath, [cli, "does-not-exist"], { cwd: fixtures, encoding: "utf8" });
  assert.equal(missing.status, 2);
});
