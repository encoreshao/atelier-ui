import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const gate = join(dirname(fileURLToPath(import.meta.url)), "../skills/atelier-ui/scripts/stop-gate.mjs");

function repo(files) {
  const dir = mkdtempSync(join(tmpdir(), "atelier-gate-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), body);
  }
  return dir;
}

const run = (dir, active) =>
  spawnSync(process.execPath, [gate], { input: JSON.stringify({ hook_event_name: "Stop", cwd: dir, stop_hook_active: active }), encoding: "utf8", env: { ...process.env, ATELIER_URL: "" } });

test("blocks on P1 in touched files for three rounds, then lets go with a summary", () => {
  const dir = repo({ "app/chip.tsx": '<button className="outline-none">Tag</button>\n' });
  const first = run(dir, false);
  assert.equal(first.status, 2);
  assert.match(first.stderr, /round 1\/3/);
  assert.match(first.stderr, /focus-removed/);
  assert.equal(run(dir, true).status, 2);
  assert.equal(run(dir, true).status, 2);
  const fourth = run(dir, true);
  assert.equal(fourth.status, 0);
  assert.match(JSON.parse(fourth.stdout).systemMessage, /open findings/i);
  assert.ok(existsSync(join(dir, ".atelier/open-findings.md")));
  assert.equal(run(dir, false).status, 2, "a new user turn starts a fresh budget");
});

test("P2/P3 findings never block", () => {
  assert.equal(run(repo({ "a.tsx": '<main className="h-screen" />\n' }), false).status, 0);
});

test("no git repo or no UI changes: allow", () => {
  assert.equal(run(mkdtempSync(join(tmpdir(), "atelier-nogit-")), false).status, 0);
  assert.equal(run(repo({ "README.md": "x" }), false).status, 0);
});

test("ship-as-is marker allows once and is consumed", () => {
  const dir = repo({ "app/chip.tsx": '<button className="outline-none">Tag</button>\n', ".atelier/ship-as-is": "user approved\n" });
  assert.equal(run(dir, false).status, 0);
  assert.ok(!existsSync(join(dir, ".atelier/ship-as-is")));
  assert.equal(run(dir, false).status, 2);
});
