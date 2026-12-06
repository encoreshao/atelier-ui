import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, mkdtempSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkMemory, hashFiles } from "../skills/atelier-ui/scripts/check-memory.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const skills = readdirSync(join(root, "skills"));
const triggers = JSON.parse(read("evals/triggers.json"));

assert.deepEqual(skills, ["atelier-ui"]);

for (const name of skills) {
  const dir = `skills/${name}`;
  const skill = read(`${dir}/SKILL.md`);
  const refs = existsSync(join(root, dir, "references")) ? readdirSync(join(root, dir, "references")) : [];

  test(`${name}: frontmatter name matches folder; third-person description under 1024 chars`, () => {
    const fm = skill.match(/^---\nname: (.+)\ndescription: (.+)\n---\n/);
    assert.ok(fm, "frontmatter missing");
    assert.equal(fm[1], name);
    assert.ok(fm[2].length < 1024, `description is ${fm[2].length} chars`);
    assert.doesNotMatch(fm[2], /\b(I|you|we)\b/i);
    assert.match(fm[2], /Use when/);
  });

  test(`${name}: SKILL.md under 200 lines; references under 300, with contents past 100`, () => {
    assert.ok(skill.split("\n").length <= 200);
    for (const r of refs) {
      const lines = read(`${dir}/references/${r}`).split("\n");
      assert.ok(lines.length <= 300, `${r}: ${lines.length} lines`);
      if (lines.length > 100) assert.ok(lines.slice(0, 6).some((l) => /^Contents:/.test(l)), `${r} needs a contents line`);
    }
  });

  test(`${name}: every reference is linked, every link resolves, links go one level deep`, () => {
    const linked = new Set([...skill.matchAll(/\]\(references\/([\w-]+\.md)\)/g)].map((m) => m[1]));
    assert.deepEqual([...linked].sort(), [...refs].sort());
    for (const [, target] of skill.matchAll(/\]\(((?:references|templates)\/[\w.-]+)\)/g)) assert.ok(existsSync(join(root, dir, target)), `missing ${target}`);
    for (const r of refs) {
      const body = read(`${dir}/references/${r}`);
      for (const [, target] of body.matchAll(/\]\(([\w-]+\.md)\)/g)) assert.ok(refs.includes(target), `${r} links to missing ${target}`);
      assert.doesNotMatch(body, /\]\((?!https?:)[^)]*\/[^)]*\.md\)/, r);
    }
  });

  test(`${name}: every script SKILL.md names exists, and every script is named`, () => {
    const scripts = readdirSync(join(root, dir, "scripts")).filter((f) => f.endsWith(".mjs"));
    const named = new Set([...skill.matchAll(/([\w-]+\.mjs)/g)].map((m) => m[1]));
    for (const s of named) assert.ok(scripts.includes(s), `SKILL.md names missing ${s}`);
    const helpers = new Set(["cdp.mjs"]);
    for (const s of scripts) if (!helpers.has(s)) assert.ok(named.has(s), `${s} not mentioned in SKILL.md`);
  });

  test(`${name}: trigger set has at least 8 positives and 8 near-misses`, () => {
    const t = triggers[name];
    assert.ok(t, `no triggers for ${name}`);
    assert.ok(t.should_trigger.length >= 8 && t.should_not_trigger.length >= 8);
  });
}

test("atelier-ui: every lint rule is documented in anti-slop.md", async () => {
  const { RULES } = await import("../skills/atelier-ui/scripts/lint-slop.mjs");
  const doc = read("skills/atelier-ui/references/anti-slop.md");
  for (const id of Object.keys(RULES)) assert.match(doc, new RegExp("`" + id + "`"), id);
});

test("atelier-ui: filled templates pass check-memory", () => {
  const dir = mkdtempSync(join(tmpdir(), "atelier-tpl-"));
  mkdirSync(join(dir, "app"));
  writeFileSync(join(dir, "app/globals.css"), [
    "--background", "--foreground", "--muted-foreground", "--card", "--border", "--primary", "--ring", "--destructive", "--radius",
  ].map((t) => `${t}: 0;`).join("\n"));
  copyFileSync(join(root, "skills/atelier-ui/templates/PRODUCT.md"), join(dir, "PRODUCT.md"));
  writeFileSync(join(dir, "DESIGN.md"), read("skills/atelier-ui/templates/DESIGN.md")
    .replace("sha256:run-check-memory-hash", hashFiles(dir, ["app/globals.css"]))
    .replace("YYYY-MM-DD", "2026-12-06"));
  assert.deepEqual(checkMemory(dir), []);
});

test("no trigger prompt is both a positive and a near-miss", () => {
  for (const t of Object.values(triggers)) for (const q of t.should_trigger) assert.ok(!t.should_not_trigger.includes(q), q);
});
