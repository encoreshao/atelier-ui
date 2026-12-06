#!/usr/bin/env node
// Measures how the design system is actually used in source: token use, dead and undefined tokens,
// raw values that keep recurring (candidates to promote), and Tailwind scale distribution. Read-only.
// Usage: node scan-usage.mjs [--root dir] [--json]   exit 0 ok, 2 tool error
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { frontmatter } from "./check-memory.mjs";

const EXT = /\.(tsx|jsx|vue|svelte|css|scss|html|erb|haml|slim)$/;
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "vendor", "coverage", "out", "tmp"]);
const isCss = (f) => /\.s?css$/.test(f);
const UTILITY = "bg|text|border|ring|fill|stroke|from|via|to|outline|shadow|divide|placeholder|accent|caret|decoration|rounded|font";

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".") || SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (EXT.test(name)) out.push(p);
  }
}

const count = () => { const m = new Map(); return { add: (k, n = 1) => m.set(k, (m.get(k) || 0) + n), top: (min = 1) => [...m].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1]).map(([value, c]) => ({ value, count: c })) }; };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function scanUsage(root = process.cwd()) {
  root = resolve(root);
  const files = [];
  walk(root, files);
  const rel = (f) => relative(root, f).split(sep).join("/");
  const text = new Map(files.map((f) => [rel(f), readFileSync(f, "utf8")]));

  const designPath = join(root, "DESIGN.md");
  const fm = existsSync(designPath) ? frontmatter(readFileSync(designPath, "utf8")) : null;
  const tokenFiles = fm?.token_files?.length ? fm.token_files.filter((f) => text.has(f)) : [...text.keys()].filter(isCss);
  const defs = (body) => [...body.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1]);
  const defined = [...new Set(tokenFiles.flatMap((f) => defs(text.get(f))))].filter((n) => !n.startsWith("--tw-"));
  const definedAnywhere = new Set([...text].filter(([f]) => isCss(f)).flatMap(([, b]) => defs(b)));
  for (const body of text.values()) for (const m of body.matchAll(/variable:\s*["'](--[\w-]+)["']/g)) definedAnywhere.add(m[1]);

  const used = {};
  for (const name of defined) {
    const suffix = name.replace(/^--(?:color|font|radius|shadow|spacing|text|ease|animate)-/, "").replace(/^--/, "");
    const varRe = new RegExp(`var\\(\\s*${esc(name)}(?![\\w-])`, "g");
    const classRe = new RegExp(`(?:^|[\\s"'\`])(?:[\\w-]+:)*(?:${UTILITY})-${esc(suffix)}(?:\\/\\d+)?(?=[\\s"'\`]|$)`, "gm");
    let n = 0;
    for (const [f, body] of text) {
      n += (body.match(varRe) || []).length;
      if (!isCss(f)) n += (body.match(classRe) || []).length;
    }
    used[name] = n;
  }

  const undef = count(), hex = count(), arbitrary = count(), textScale = count(), rounded = count(), shadow = count();
  for (const [f, body] of text) {
    for (const m of body.matchAll(/var\(\s*(--[\w-]+)/g)) if (!m[1].startsWith("--tw-") && !definedAnywhere.has(m[1])) undef.add(m[1]);
    if (!tokenFiles.includes(f)) for (const m of body.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])/g)) hex.add(m[0].toLowerCase());
    if (isCss(f)) continue;
    for (const m of body.matchAll(/(?<![\w\[-])(?:[\w-]+:)*([a-z][\w-]*-\[[^\]\s"'`]+\])(?![\w:-])/g)) arbitrary.add(m[1]);
    for (const m of body.matchAll(/(?<![\w-])text-(xs|sm|base|lg|xl|[2-9]xl)(?![\w-])/g)) textScale.add(`text-${m[1]}`);
    for (const m of body.matchAll(/(?<![\w-])rounded(?:-(?:none|xs|sm|md|lg|xl|2xl|3xl|full))?(?![\w-])/g)) rounded.add(m[0]);
    for (const m of body.matchAll(/(?<![\w-])shadow(?:-(?:none|xs|sm|md|lg|xl|2xl|inner))?(?![\w-])/g)) shadow.add(m[0]);
  }

  return {
    files: files.length,
    tokenFiles,
    tokens: {
      defined,
      used,
      unused: defined.filter((n) => used[n] === 0).sort(),
      undefined: undef.top().map(({ value, count: c }) => ({ name: value, count: c })),
    },
    raw: { hex: hex.top(2), arbitrary: arbitrary.top(2) },
    scales: { text: textScale.top(), rounded: rounded.top(), shadow: shadow.top() },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const ri = args.indexOf("--root");
  try {
    const r = scanUsage(ri >= 0 ? args[ri + 1] : process.cwd());
    if (args.includes("--json")) console.log(JSON.stringify(r, null, 2));
    else {
      const fmt = (list) => list.map((x) => `${x.value ?? x.name} ×${x.count}`).join(", ") || "none";
      console.log(`${r.files} files; token files: ${r.tokenFiles.join(", ") || "none found"}`);
      console.log(`tokens: ${r.tokens.defined.length} defined, ${r.tokens.unused.length} unused`);
      console.log(`unused tokens: ${r.tokens.unused.join(", ") || "none"}`);
      console.log(`undefined tokens: ${fmt(r.tokens.undefined)}`);
      console.log(`repeated raw hex (promote?): ${fmt(r.raw.hex.slice(0, 10))}`);
      console.log(`repeated arbitrary values (promote?): ${fmt(r.raw.arbitrary.slice(0, 10))}`);
      console.log(`text scale: ${fmt(r.scales.text)}`);
      console.log(`radius scale: ${fmt(r.scales.rounded)}`);
      console.log(`shadow scale: ${fmt(r.scales.shadow)}`);
    }
  } catch (e) {
    console.error(`scan-usage: ${e.message}`);
    process.exit(2);
  }
}
