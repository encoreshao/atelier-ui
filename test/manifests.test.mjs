import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

test("Claude, Codex and Gemini manifests agree on name and version, and point at skills/", () => {
  const claude = json(".claude-plugin/plugin.json");
  const market = json(".claude-plugin/marketplace.json").plugins[0];
  const codex = json(".codex-plugin/plugin.json");
  const gemini = json("gemini-extension.json");
  for (const m of [market, codex, gemini]) assert.deepEqual([m.name, m.version], [claude.name, claude.version]);
  for (const m of [claude, codex]) assert.ok(existsSync(join(root, m.skills, "atelier-ui/SKILL.md")));
  assert.equal(json(".agents/plugins/marketplace.json").plugins[0].name, claude.name);
});
