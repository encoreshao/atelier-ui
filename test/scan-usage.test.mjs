import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scanUsage } from "../skills/atelier-ui/scripts/scan-usage.mjs";

const cli = join(dirname(fileURLToPath(import.meta.url)), "../skills/atelier-ui/scripts/scan-usage.mjs");

function project(files) {
  const dir = mkdtempSync(join(tmpdir(), "atelier-scan-"));
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), body);
  }
  return dir;
}

const DESIGN = "---\ntoken_files: [app/globals.css]\nsource_hash: x\ngenerated_at: 2026-12-06\n---\n## Roles\n";

test("measures token use, dead and undefined tokens, raw values and scales", () => {
  const dir = project({
    "DESIGN.md": DESIGN,
    "app/globals.css": ":root { --background: #fff; --primary: #123; --sidebar: #eee; --legacy-blue: #00f; }\n.btn { color: var(--primary); }\n",
    "app/page.tsx": [
      '<main className="bg-background text-sm rounded-lg">',
      '<p className="text-[13px] text-sm rounded-lg">a</p>',
      '<p className="text-[13px] bg-[#060914] rounded-xl">b</p>',
      '<p className="text-[13px] text-base" style={{ color: "#060914" }}>c</p>',
      '<span style={{ color: "var(--brand-pink)" }} />',
      "</main>",
    ].join("\n"),
    "components/ui/sidebar.tsx": '<aside className="bg-sidebar" />',
    "components/ui/button.tsx": '<b className="has-data-[icon=end]:pr-2 has-data-[icon=end]:pr-2 has-data-[icon=end]:pr-2" />',
    "app/layout.tsx": 'const mono = Geist_Mono({ variable: "--font-geist-mono" });\n<body style={{ fontFamily: "var(--font-geist-mono)" }} />',
    "node_modules/x/a.tsx": '<p className="text-[99px] bg-legacy-blue" />',
  });
  const r = scanUsage(dir);
  assert.deepEqual(r.tokens.defined.sort(), ["--background", "--legacy-blue", "--primary", "--sidebar"]);
  assert.equal(r.tokens.used["--primary"], 1);
  assert.equal(r.tokens.used["--background"], 1);
  assert.equal(r.tokens.used["--sidebar"], 1);
  assert.deepEqual(r.tokens.unused, ["--legacy-blue"]);
  assert.deepEqual(r.tokens.undefined, [{ name: "--brand-pink", count: 1 }]);
  assert.deepEqual(r.raw.arbitrary, [{ value: "text-[13px]", count: 3 }], "variant selectors are not values");
  assert.deepEqual(r.raw.hex[0], { value: "#060914", count: 2 });
  assert.deepEqual(r.scales.text.slice(0, 2), [{ value: "text-sm", count: 2 }, { value: "text-base", count: 1 }]);
  assert.deepEqual(r.scales.rounded[0], { value: "rounded-lg", count: 2 });
});

test("works without DESIGN.md by finding token definitions in CSS", () => {
  const dir = project({ "styles.css": ":root { --accent: red; }\n.a { color: var(--accent); }\n" });
  const r = scanUsage(dir);
  assert.deepEqual(r.tokens.defined, ["--accent"]);
  assert.equal(r.tokens.used["--accent"], 1);
});

test("CLI prints a summary and JSON", () => {
  const dir = project({ "styles.css": ":root { --accent: red; }\n" });
  const text = spawnSync(process.execPath, [cli, "--root", dir], { encoding: "utf8" });
  assert.equal(text.status, 0);
  assert.match(text.stdout, /unused tokens: --accent/);
  const json = spawnSync(process.execPath, [cli, "--root", dir, "--json"], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(json.stdout).tokens.unused, ["--accent"]);
});
