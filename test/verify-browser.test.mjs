import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { verify, findChrome, isLocal } from "../skills/atelier-ui/scripts/verify-browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "skills/atelier-ui/scripts/verify-browser.mjs");

test("only localhost URLs are accepted", () => {
  assert.ok(isLocal("http://localhost:3000/"));
  assert.ok(isLocal("http://127.0.0.1:5173/x"));
  assert.ok(isLocal("http://app.localhost:3000"));
  assert.ok(!isLocal("https://example.com"));
  assert.ok(!isLocal("http://localhost.evil.com"));
  assert.ok(!isLocal("file:///etc/passwd"));
  const r = spawnSync(process.execPath, [cli, "https://example.com"], { encoding: "utf8" });
  assert.equal(r.status, 2);
});

test("finds seeded problems in the fixture page", { skip: !findChrome() && "Chrome not found", timeout: 120_000 }, async () => {
  const html = readFileSync(join(root, "evals/fixtures/pages/bad.html"));
  const server = createServer((_, res) => res.end(html)).listen(0);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const out = mkdtempSync(join(tmpdir(), "atelier-verify-"));
  try {
    const report = await verify(url, { out });
    const by = (check) => report.findings.filter((f) => f.check === check);

    assert.deepEqual(by("horizontal-overflow").map((f) => f.at).sort(), ["320", "390"]);
    assert.ok(by("console-error").some((f) => /fixture boom/.test(f.evidence)));
    assert.ok(by("low-contrast").some((f) => /Low contrast paragraph/.test(f.evidence)));
    assert.ok(by("low-contrast").some((f) => /OKLCH faint/.test(f.evidence)), "oklch colors are measured, not skipped");
    assert.ok(!by("low-contrast").some((f) => /Readable heading|gradient/.test(f.evidence)));
    const veil = by("low-contrast").find((f) => /translucent veil/.test(f.evidence));
    assert.ok(veil && /rgb\(12[78], 12[78], 12[78]\)/.test(veil.evidence), "50% black over white blends to mid grey");
    assert.equal(by("zoom-clipped").length, 0, "sr-only text is not a clipping defect");
    assert.ok(report.contrast.unverifiable.some((u) => /gradient/.test(u)));
    assert.ok(by("no-visible-focus").some((f) => /No focus ring/.test(f.evidence)));
    assert.ok(!by("no-visible-focus").some((f) => /Good link/.test(f.evidence)));
    assert.equal(by("motion-ignores-reduced").length, 1);
    assert.equal(by("focus-trap").length, 0);
    assert.deepEqual(report.tabStops.map((s) => s.label), ["a Good link", "button No focus ring"]);
    for (const shot of ["320.png", "390.png", "768.png", "1440.png", "dark-1440.png", "zoom-200.png"])
      assert.ok(existsSync(join(out, shot)), shot);
  } finally {
    server.close();
  }
});
