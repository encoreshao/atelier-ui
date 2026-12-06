import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { extract, designDraft } from "../skills/atelier-ui/scripts/extract-site.mjs";
import { designFindings, frontmatter } from "../skills/atelier-ui/scripts/check-memory.mjs";
import { findChrome } from "../skills/atelier-ui/scripts/cdp.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "skills/atelier-ui/scripts/extract-site.mjs");

test("refuses non-http URLs", () => {
  for (const url of ["file:///etc/passwd", "javascript:alert(1)", "not a url"]) {
    const r = spawnSync(process.execPath, [cli, url], { encoding: "utf8" });
    assert.equal(r.status, 2, url);
  }
});

test("extracts tokens, type, spacing, radius, motion, breakpoints and brand assets", { skip: !findChrome() && "Chrome not found", timeout: 120_000 }, async () => {
  const html = readFileSync(join(root, "evals/fixtures/pages/site.html"));
  const server = createServer((_, res) => res.end(html)).listen(0);
  const url = `http://127.0.0.1:${server.address().port}/`;
  const out = mkdtempSync(join(tmpdir(), "atelier-extract-"));
  try {
    const r = await extract([url], { out });
    const p = r.pages[0];
    assert.equal(p.customProperties["--primary"], "#0f766e");
    assert.equal(p.customProperties["--radius"], "8px");
    assert.equal(p.type.h1.size, "40px");
    assert.equal(p.type.h1.weight, "700");
    assert.match(p.type.h1.family, /Helvetica/);
    assert.match(p.type.body.family, /Georgia/);
    assert.equal(p.type.body.size, "16px");
    assert.ok(p.spacing.slice(0, 4).some((s) => s.value === "24px"));
    assert.equal(p.radii[0].value, "8px");
    assert.ok(p.colors.background.some((c) => c.value === "#ffffff"));
    assert.ok(p.colors.text.some((c) => c.value === "#111827"));
    assert.ok(p.colors.accent.some((c) => c.value === "#0f766e"));
    assert.ok(p.motion.some((m) => m.value === "0.15s"));
    assert.equal(p.easing[0].value, "cubic-bezier(0.4, 0, 0.2, 1)");
    assert.deepEqual(p.breakpoints.map((b) => b.value), ["768px", "1200px"]);
    assert.equal(p.layout.maxWidths[0].value, "1120px");
    assert.equal(p.components.buttons.find((b) => b.background === "#0f766e").radius, "8px");
    assert.ok(p.components.buttons.some((b) => b.background === "#e5e5e6"), "a filled link with a hashed class counts as a button");
    assert.equal(p.dark.supported, true);
    assert.equal(p.dark.background, "#0b0f14");
    assert.equal(p.brand.siteName, "Fixture Co");
    assert.equal(p.brand.themeColor, "#0f766e");
    assert.ok(p.brand.logos.length >= 1);
    for (const shot of ["page1-1440.png", "page1-390.png"]) assert.ok(existsSync(join(out, shot)), shot);

    assert.equal(p.consentHidden, 2, "the body banner and the shadow-root banner attached to <html>");
    assert.ok(!p.colors.accent.some((c) => c.value === "#1d4ed8" || c.value === "#7c3aed"), "cookie banner colour leaked into the palette");
    assert.equal(p.states.button.hover.background, "rgb(17, 94, 89)");
    assert.equal(p.states.button.focus.outline, "2px solid rgb(15, 118, 110)");
    assert.equal(p.states.input.focus.border, "1px solid rgb(15, 118, 110)");
    assert.deepEqual(p.voice.buttons, ["Get started", "Learn more"]);
    assert.ok(p.voice.labels.includes("Work email"));

    const draft = readFileSync(r.draft, "utf8");
    assert.deepEqual(designFindings(draft), []);
    const fm = frontmatter(draft);
    assert.equal(fm.colors.primary, "#0f766e");
    assert.equal(fm.colors.muted, "#6b7280");
    assert.equal(fm.colors.dark.surface, "#0b0f14");
    assert.equal(fm.typography["headline-lg"].letterSpacing, "-0.02em");
    assert.equal(fm.spacing.base, "8px");
    assert.deepEqual(fm.components["button-primary-hover"], { backgroundColor: "#115e59" });
    assert.equal(fm.components["button-primary"].backgroundColor, "{colors.primary}");
    assert.match(draft, /Hid 2 cookie or consent overlay/);
    assert.match(draft, /\| `primary` \| `#0f766e` \| 5\.\d:1 \| `--primary` \| .*button fill/);
    assert.match(draft, /\| `headline-lg` \| Helvetica \| 40px \| 700 \|/);
    assert.notEqual(fm.colors.border, fm.colors.surface);
  } finally {
    server.close();
  }
});

test("draft for a monochrome site takes primary from its strongest filled button, not a one-off accent", () => {
  const page = {
    url: "https://mono.example/", pageBackground: "#ffffff", customProperties: {}, fontsLoaded: [], breakpoints: [], crossOriginSheets: 0, consentHidden: 0,
    colors: { text: [{ value: "#737373", weight: 900 }, { value: "#0a0a0a", weight: 400 }], background: [], border: [], accent: [{ value: "#e4f222", weight: 1 }] },
    type: { body: { family: "Inter", size: "16px", weight: "400", lineHeight: "24px", letterSpacing: "normal" } },
    spacing: [{ value: "8px", weight: 10 }], radii: [{ value: "6px", weight: 5 }], shadows: [], motion: [], easing: [], layout: { maxWidths: [] },
    components: { buttons: [{ background: "#f5f5f5", color: "#0a0a0a", radius: "6px", padding: "8px 12px", height: "36px" }, { background: "#171717", color: "#fafafa", radius: "6px", padding: "8px 16px", height: "36px" }], inputs: [], cards: [] },
    voice: { headings: [], buttons: [], prose: "" }, states: {}, dark: { supported: false }, brand: { siteName: "Mono", themeColor: "#ffffff" },
  };
  const fm = frontmatter(designDraft({ generatedAt: "2026-12-06T00:00:00Z", pages: [page] }));
  assert.equal(fm.colors.primary, "#171717");
  assert.equal(fm.colors["on-primary"], "#fafafa");
  assert.equal(fm.colors["on-surface"], "#0a0a0a");
  assert.equal(fm.colors.muted, "#737373");
});
