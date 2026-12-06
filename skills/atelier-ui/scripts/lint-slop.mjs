#!/usr/bin/env node
// Source linter for generated-UI tells and cheap a11y regressions. Zero deps, no network.
// Usage: node lint-slop.mjs [paths...] [--json] [--root dir]   exit 0 clean, 1 findings, 2 tool error
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const EXT = /\.(tsx|jsx|css|scss|html|erb|haml|slim)$/;
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "vendor", "coverage", "out", "tmp"]);
const UI_LIB = /(^|\/)components\/ui\//;
const isCss = (file) => /\.s?css$/.test(file);

class ToolError extends Error {}

function tagEnd(text, start) {
  let depth = 0, quote = null;
  for (let i = start + 1; i < text.length && i < start + 4000; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === ">" && depth <= 0) return i;
  }
  return -1;
}

// The element (markup) or rule block (CSS) around index i, so co-occurring classes
// split across lines of one className still count together.
function context(text, i, file) {
  if (isCss(file)) {
    const s = text.lastIndexOf("}", i) + 1;
    const e = text.indexOf("}", i);
    return text.slice(s, e < 0 ? text.length : e + 1);
  }
  for (let s = text.lastIndexOf("<", i); s >= 0; s = text.lastIndexOf("<", s - 1)) {
    if (!/[A-Za-z]/.test(text[s + 1] || "")) continue;
    const e = tagEnd(text, s);
    if (e >= i) return text.slice(s, e + 1);
    break;
  }
  const ls = text.lastIndexOf("\n", i) + 1;
  const le = text.indexOf("\n", i);
  return text.slice(ls, le < 0 ? text.length : le);
}

function anchored(text, file, anchor, needs) {
  const hits = [], seen = new Set();
  for (const m of text.matchAll(anchor)) {
    const ctx = context(text, m.index, file);
    if (needs && !needs.test(ctx)) continue;
    if (seen.has(ctx)) continue;
    seen.add(ctx);
    hits.push(m.index);
  }
  return hits;
}

const PURPLE = "purple|violet|fuchsia|indigo";
const BLUE = "blue|cyan|sky|indigo";

export const RULES = {
  "side-stripe": {
    severity: "P2",
    fix: "Drop the thick one-sided border; signal status with an icon, a tinted background or a full 1px border.",
    check: (t, f) => anchored(t, f, /\bborder-[lrse]-(?:[2-9]|\[\d+px\])(?![\w-])|border-(?:left|right|inline-start|inline-end)(?:-width)?\s*:\s*(?:[2-9]|\d{2,})px/g),
  },
  "gradient-text": {
    severity: "P2",
    fix: "Use a solid token color for the text; let weight and size carry emphasis.",
    check: (t, f) =>
      isCss(f)
        ? anchored(t, f, /background-clip\s*:\s*text/g, /gradient\(/)
        : anchored(t, f, /\bbg-clip-text\b/g, /\bbg-(?:gradient|linear|radial|conic)-|\bfrom-\w/),
  },
  "glass-glow": {
    severity: "P2",
    fix: "Use an opaque surface token and one depth strategy (border or shadow); remove the colored glow.",
    check: (t, f) => [
      ...anchored(t, f, /\bbackdrop-blur(?:-\w+)?\b/g, /\b(?:bg|border)-white\/\d+/),
      ...anchored(t, f, /backdrop-filter\s*:\s*blur/g, /rgba\(\s*255\s*,\s*255\s*,\s*255/),
      ...anchored(t, f, /(?:drop-)?shadow-\[0_0_\d{2,}px|box-shadow\s*:\s*0\s+0\s+\d{2,}px/g),
    ].sort((a, b) => a - b),
  },
  "purple-blue-gradient": {
    severity: "P2",
    fix: "Use the product's own accent token; if a gradient is earned, keep it within one hue.",
    check: (t, f) => [
      ...anchored(t, f, new RegExp(`\\bfrom-(?:${PURPLE})-\\d{2,3}\\b`, "g"), new RegExp(`\\b(?:via|to)-(?:${BLUE})-\\d{2,3}\\b`)),
      ...anchored(t, f, new RegExp(`\\bfrom-(?:${BLUE})-\\d{2,3}\\b`, "g"), new RegExp(`\\b(?:via|to)-(?:${PURPLE})-\\d{2,3}\\b`)),
    ].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b),
  },
  "nested-card": {
    severity: "P2",
    fix: "Flatten: replace the inner card with a section, a divider or a plain list row.",
    check: (t, f) => {
      if (isCss(f)) return [];
      const hits = [];
      let depth = 0;
      for (const m of t.matchAll(/<(\/?)Card(?=[\s>/])/g)) {
        if (m[1]) { depth = Math.max(0, depth - 1); continue; }
        const e = tagEnd(t, m.index);
        if (depth > 0) hits.push(m.index);
        if (!(e > 0 && t[e - 1] === "/")) depth++;
      }
      return hits;
    },
  },
  "eyebrow-label": {
    severity: "P3",
    fix: "Remove the tracked all-caps label above the heading, or make the heading itself carry the context.",
    check: (t, f) =>
      isCss(f)
        ? []
        : anchored(t, f, /\buppercase\b/g, /\btracking-(?:wide|wider|widest|\[)/).filter((i) => {
            const ctx = context(t, i, f);
            if (!/\btext-(?:xs|sm|\[1[0-3]px\])\b/.test(ctx) || !ctx.startsWith("<")) return false;
            // An eyebrow is a label element immediately followed by a heading.
            const after = t.slice(t.indexOf(ctx, Math.max(0, i - ctx.length)) + ctx.length, i + 600);
            return /^[^<]*<\/[\w.]+>\s*(?:\{\/\*[\s\S]*?\*\/\}\s*)?<(?:h[1-6]|Heading|CardTitle|DialogTitle|SheetTitle)\b/.test(after);
          }),
  },
  "focus-removed": {
    severity: "P1",
    skipUiLib: true,
    fix: "Keep a visible focus style: add focus-visible:ring-2 focus-visible:ring-ring (or an outline in :focus-visible).",
    check: (t, f) =>
      isCss(f)
        ? /focus-visible/.test(t) ? [] : anchored(t, f, /outline\s*:\s*(?:none|0)\b/g)
        : anchored(t, f, /(?<=^|[\s"'`{(])(?:focus:)?outline-none(?![\w-])/gm).filter(
            (i) => !/\bfocus(?:-visible|-within)?:(?!outline-none)/.test(context(t, i, f)),
          ),
  },
  "icon-button-unlabeled": {
    severity: "P1",
    skipUiLib: true,
    fix: 'Give the button an accessible name: aria-label="..." or a visually hidden <span className="sr-only">.',
    check: (t, f) => {
      if (isCss(f)) return [];
      const hits = [];
      for (const m of t.matchAll(/<(button|Button)(?=[\s>])/g)) {
        const e = tagEnd(t, m.index);
        if (e < 0 || t[e - 1] === "/") continue;
        if (/aria-label|aria-labelledby|\btitle=|\{\s*\.\.\./.test(t.slice(m.index, e))) continue;
        const close = t.indexOf(`</${m[1]}>`, e);
        if (close < 0) continue;
        const rest = t
          .slice(e + 1, close)
          .replace(/\{\/\*[\s\S]*?\*\/\}|<!--[\s\S]*?-->/g, "")
          .replace(/<svg[\s\S]*?<\/svg>/g, "")
          .replace(/<[A-Za-z][^>]*\/>/g, "")
          .replace(/<(\w+)[^>]*>\s*<\/\1>/g, "")
          .trim();
        if (rest === "") hits.push(m.index);
      }
      return hits;
    },
  },
  "transition-all": {
    severity: "P3",
    skipUiLib: true,
    fix: "Transition only the properties that change (transition-colors, transition-opacity, transform).",
    check: (t, f) => anchored(t, f, /(?<![\w-])transition-all(?![\w-])|transition(?:-property)?\s*:\s*all\b/g),
  },
  "h-screen": {
    severity: "P3",
    fix: "Use dvh units (h-dvh, min-h-dvh) so mobile browser chrome does not clip the layout.",
    check: (t, f) => anchored(t, f, /(?<![\w-])(?:min-|max-)?h-screen(?![\w-])|\b100vh\b/g),
  },
  "placeholder-copy": {
    severity: "P1",
    fix: "Replace placeholder text with real copy in the product's tone.",
    check: (t, f) => (isCss(f) ? [] : [...t.matchAll(/\blorem ipsum\b|\bdolor sit amet\b/gi)].map((m) => m.index)),
  },
};

function walk(p, out) {
  const st = statSync(p);
  if (st.isFile()) { if (EXT.test(p)) out.push(p); return; }
  for (const name of readdirSync(p)) {
    if (name.startsWith(".") || SKIP_DIRS.has(name)) continue;
    walk(join(p, name), out);
  }
}

function globToRe(glob) {
  const body = glob
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\/?/g, "\u0000")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replace(/\u0000/g, ".*");
  return new RegExp(`^${body}$`);
}

function loadWaivers(root) {
  const file = join(root, ".atelier", "waivers.json");
  if (!existsSync(file)) return [];
  let list;
  try { list = JSON.parse(readFileSync(file, "utf8")); } catch (e) { throw new ToolError(`${file}: ${e.message}`); }
  if (!Array.isArray(list)) throw new ToolError(`${file}: expected an array`);
  return list.map((w, i) => {
    if (typeof w?.rule !== "string" || typeof w?.reason !== "string" || !w.reason.trim())
      throw new ToolError(`${file}[${i}]: each waiver needs "rule" and a non-empty "reason"`);
    return { ...w, re: w.path ? globToRe(w.path) : null, used: false, index: i };
  });
}

export function lint(paths, { root = process.cwd(), reportUnused = true } = {}) {
  root = resolve(root);
  const files = [];
  for (const p of paths) {
    if (!existsSync(p)) throw new ToolError(`no such path: ${p}`);
    walk(resolve(p), files);
  }
  const waivers = loadWaivers(root);
  const findings = [];
  for (const file of files) {
    const rel = relative(root, file).split(sep).join("/");
    const raw = readFileSync(file, "utf8");
    const lines = raw.split("\n");
    // Blank the directive so rule ids inside it don't match their own rule.
    const text = raw.replace(/atelier-ignore\s+[\w-]+(?:[\s,]+[\w-]+)*/g, (m) => " ".repeat(m.length));
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === "\n") starts.push(i + 1);
    const lineOf = (idx) => {
      let lo = 0, hi = starts.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
      return lo + 1;
    };
    const ignores = [];
    lines.forEach((l, n) => {
      const m = l.match(/atelier-ignore\s+([\w-]+(?:[\s,]+[\w-]+)*)/);
      if (m) for (const rule of m[1].split(/[\s,]+/)) if (RULES[rule]) ignores.push({ line: n + 1, rule, used: false });
    });
    for (const [id, rule] of Object.entries(RULES)) {
      if (rule.skipUiLib && UI_LIB.test(rel)) continue;
      const seenLines = new Set();
      for (const idx of rule.check(text, file)) {
        const line = lineOf(idx);
        if (seenLines.has(line)) continue;
        seenLines.add(line);
        const ig = ignores.find((g) => g.rule === id && (g.line === line || g.line === line - 1));
        if (ig) { ig.used = true; continue; }
        const w = waivers.find((w) => w.rule === id && (!w.re || w.re.test(rel)));
        if (w) { w.used = true; continue; }
        findings.push({ severity: rule.severity, path: rel, line, rule: id, evidence: lines[line - 1].trim().slice(0, 140), fix: rule.fix });
      }
    }
    for (const g of ignores.filter((g) => !g.used))
      findings.push({ severity: "P3", path: rel, line: g.line, rule: "unused-ignore", evidence: lines[g.line - 1].trim().slice(0, 140), fix: `Remove the stale atelier-ignore for ${g.rule}.` });
  }
  if (reportUnused)
    for (const w of waivers.filter((w) => !w.used))
      findings.push({ severity: "P3", path: ".atelier/waivers.json", line: 1, rule: "unused-waiver", evidence: `[${w.index}] ${w.rule}${w.path ? ` ${w.path}` : ""}`, fix: "Remove the waiver; nothing matches it any more." });
  const order = { P0: 0, P1: 1, P2: 2, P3: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.path.localeCompare(b.path) || a.line - b.line);
  return { files: files.length, findings };
}

export { ToolError };
export const format = (f) => `[${f.severity}] ${f.path}:${f.line}  ${f.rule}  ${f.evidence}  fix: ${f.fix}`;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const ri = args.indexOf("--root");
  const root = ri >= 0 ? args[ri + 1] : process.cwd();
  const paths = args.filter((a, i) => !a.startsWith("--") && !(ri >= 0 && i === ri + 1));
  try {
    const result = lint(paths.length ? paths : ["."], { root });
    if (json) console.log(JSON.stringify(result, null, 2));
    else {
      for (const f of result.findings) console.log(format(f));
      console.log(`${result.findings.length} findings in ${result.files} files`);
    }
    process.exit(result.findings.length ? 1 : 0);
  } catch (e) {
    console.error(`lint-slop: ${e instanceof ToolError ? e.message : e.stack}`);
    process.exit(2);
  }
}
