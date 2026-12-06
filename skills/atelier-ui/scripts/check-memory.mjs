#!/usr/bin/env node
// Checks root PRODUCT.md / DESIGN.md against the schema and the current token files. Read-only.
// Usage: node check-memory.mjs [--root dir] [--json]     exit 0 ok, 1 findings, 2 tool error
//        node check-memory.mjs --hash <token files...>   print the source_hash to write into DESIGN.md
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MODES = ["Persuade", "Operate", "Read", "Experience"];
const PRODUCT_SECTIONS = ["Product", "Audience", "Primary jobs", "Platform", "Default surface mode", "Tone", "Anti-references", "Locales", "Density"];
// DESIGN.md follows the open DESIGN.md format: YAML tokens plus these sections, in this order.
// Each entry: accepted headings, then the name an `omitted:` entry may use.
const DESIGN_SECTIONS = [
  [["Overview", "Brand & Style"], "overview"],
  [["Colors"], "colors"],
  [["Typography"], "typography"],
  [["Layout", "Layout & Spacing"], "spacing"],
  [["Elevation & Depth", "Elevation"], "elevation"],
  [["Shapes"], "rounded"],
  [["Motion & Micro-interaction", "Motion & Micro-interactions", "Motion"], "motion"],
  [["Voice & Content Strategy"], "voice"],
  [["Components"], "components"],
  [["Do's and Don'ts"], "dos-and-donts"],
];
const DIMENSION = /^-?\d*\.?\d+(px|em|rem)$/;
export function hashFiles(root, files) {
  const h = createHash("sha256");
  for (const f of files) h.update(`${f}\0`).update(readFileSync(join(root, f))).update("\0");
  return `sha256:${h.digest("hex")}`;
}

const scalar = (v) => {
  v = v.trim();
  const q = v.match(/^(["'])(.*)\1$/);
  if (q) return q[2];
  if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map(scalar).filter((x) => x !== "");
  return v;
};
const uncomment = (v) => v.match(/^\s*(["']).*?\1/)?.[0] ?? v.replace(/\s+#.*$/, "");

// shortcut: the YAML subset DESIGN.md uses (nested maps, scalars, inline and block lists); no anchors or multi-line strings.
export function yaml(src) {
  const root = {};
  const stack = [{ indent: -1, node: root }];
  for (const raw of src.split("\n")) {
    const text = raw.trim();
    if (!text || text.startsWith("#")) continue;
    const indent = raw.search(/\S/);
    const item = text === "-" || text.startsWith("- ");
    while (stack.length > 1 && (stack.at(-1).indent > indent || (stack.at(-1).indent === indent && !item))) stack.pop();
    const frame = stack.at(-1);
    if (item) {
      if (!Array.isArray(frame.node)) {
        if (!frame.owner || Object.keys(frame.node).length) continue;
        frame.node = frame.owner[frame.key] = [];
      }
      const rest = text.slice(2);
      const kv = rest.match(/^([\w.-]+):\s*(.*)$/);
      if (kv) {
        const obj = { [kv[1]]: scalar(uncomment(kv[2])) };
        frame.node.push(obj);
        stack.push({ indent: indent + 1, node: obj });
      } else frame.node.push(scalar(uncomment(rest)));
      continue;
    }
    const kv = text.match(/^("[^"]*"|'[^']*'|[^:]+?):(?:\s+(.*))?$/);
    if (!kv || Array.isArray(frame.node)) continue;
    const key = scalar(kv[1]);
    const value = uncomment(kv[2] ?? "");
    if (value.trim() === "") {
      const child = {};
      frame.node[key] = child;
      stack.push({ indent, node: child, owner: frame.node, key });
    } else frame.node[key] = scalar(value);
  }
  return root;
}

export function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  return m ? yaml(m[1]) : null;
}

const flatten = (obj, prefix = "", out = {}) => {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const path = prefix ? `${prefix}.${k}` : k;
    out[path] = v;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, path, out);
  }
  return out;
};

const srgbLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
// Relative luminance of a hex, rgb() or oklch() colour; null when the format is not handled.
export function luminance(color) {
  let lin;
  const c = String(color).trim().toLowerCase();
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/);
  const rgb = c.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  const ok = c.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((x) => x + x).join("") : hex[1];
    lin = [0, 2, 4].map((i) => srgbLinear(parseInt(h.slice(i, i + 2), 16) / 255));
  } else if (rgb) lin = rgb.slice(1, 4).map((v) => srgbLinear(Number(v) / 255));
  else if (ok) {
    const L = Number(ok[1]) / (ok[2] ? 100 : 1), C = Number(ok[3]), H = (Number(ok[4]) * Math.PI) / 180;
    const a = C * Math.cos(H), b = C * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  } else return null;
  const [r, g, b] = lin.map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return x == null || y == null ? null : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// Checks the DESIGN.md text itself: tokens, references, contrast and sections. No file system access.
export function designFindings(text) {
  const out = [];
  const add = (severity, rule, evidence, fix) => out.push({ severity, path: "DESIGN.md", rule, evidence, fix });
  const fm = frontmatter(text) ?? {};
  const flat = flatten(fm);
  const ref = (v) => typeof v === "string" && v.match(/^\{([\w.-]+)\}$/)?.[1];
  const resolve = (v, depth = 0) => (ref(v) && depth < 8 ? resolve(flat[ref(v)], depth + 1) : v);

  if (!fm.name) add("P2", "missing-name", "no `name` in the YAML front matter", "Add `name: <product> design system` to the front matter.");
  if (!Object.keys(flat).some((k) => /^colors\.(?:[\w-]+\.)*primary$/.test(k)))
    add("P1", "missing-primary", "no `colors.primary` token", "Define `primary` under `colors`: the main brand or action colour.");
  if (!fm.typography || typeof fm.typography !== "object" || !Object.keys(fm.typography).length)
    add("P2", "missing-typography", "no `typography` tokens", "Add typography levels (for example headline-lg, body-md, label-md) with fontFamily, fontSize, fontWeight, lineHeight.");

  for (const [path, value] of Object.entries(flat)) {
    const target = ref(value);
    if (target) {
      const hit = flat[target];
      const composite = hit && typeof hit === "object";
      if (hit === undefined || (composite && !path.startsWith("components.")))
        add("P1", "broken-ref", `${path}: {${target}}`, hit === undefined ? "Point the reference at a token that exists." : "Only components may reference a group such as a typography level.");
      continue;
    }
    if (typeof value !== "string") continue;
    const dim = /^rounded\./.test(path) || /^typography\..*\.(fontSize|letterSpacing)$/.test(path);
    if (dim && !DIMENSION.test(value)) add("P2", "invalid-value", `${path}: ${value}`, "Use a dimension with px, em or rem.");
    if (/^motion\..*\.(duration|delay)$/.test(path) && !/^\d+ms$/.test(value)) add("P2", "invalid-value", `${path}: ${value}`, "Use a duration in ms, for example 150ms.");
  }

  for (const [name, comp] of Object.entries(fm.components ?? {})) {
    if (!comp || typeof comp !== "object") continue;
    const [bg, fg] = [resolve(comp.backgroundColor), resolve(comp.textColor)];
    const ratio = bg && fg ? contrast(bg, fg) : null;
    if (ratio != null && ratio < 4.5)
      add("P2", "low-contrast", `components.${name}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`, "Pick colours that reach 4.5:1 for text (3:1 only for large text).");
  }

  const omitted = new Set((Array.isArray(fm.omitted) ? fm.omitted : []).map((o) => String(typeof o === "object" ? o.section : o).toLowerCase()));
  const norm = (h) => h.toLowerCase().replace(/[’‘]/g, "'").trim();
  const headings = [...text.replace(/^---\n[\s\S]*?\n---\n/, "").matchAll(/^##\s+(.+?)\s*$/gm)].map((m) => norm(m[1]));
  for (const h of new Set(headings.filter((h, i) => headings.indexOf(h) !== i))) add("P1", "duplicate-section", `"## ${h}" appears more than once`, "Merge the duplicate sections.");
  const order = [];
  for (const [i, [names, key]] of DESIGN_SECTIONS.entries()) {
    const at = headings.findIndex((h) => names.some((n) => norm(n) === h));
    if (at >= 0) order.push([at, i]);
    else if (!omitted.has(key) && !names.some((n) => omitted.has(norm(n))))
      add("P2", "missing-section", `no "## ${names[0]}" section`, `Add "## ${names[0]}", or list "${key}" under \`omitted\` with a reason.`);
  }
  const seq = order.sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  if (seq.some((v, i) => i && v < seq[i - 1])) add("P3", "section-order", "sections are out of the standard order", `Order sections: ${DESIGN_SECTIONS.map(([n]) => n[0]).join(", ")}.`);
  return out;
}

function sections(text) {
  const out = {};
  let cur = null;
  for (const line of text.split("\n")) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { cur = h[1]; out[cur] = ""; } else if (cur) out[cur] += `${line}\n`;
  }
  return out;
}

const find = (secs, name) => Object.keys(secs).find((k) => k.toLowerCase().startsWith(name.toLowerCase()));

export function checkMemory(root = process.cwd()) {
  root = resolve(root);
  const out = [];
  const add = (severity, path, rule, evidence, fix) => out.push({ severity, path, rule, evidence, fix });

  for (const file of ["PRODUCT.md", "DESIGN.md"])
    if (!existsSync(join(root, file))) add("P2", file, "missing-file", `${file} not found at repo root`, "Run atelier init to create it from the template.");

  if (existsSync(join(root, "PRODUCT.md"))) {
    const secs = sections(readFileSync(join(root, "PRODUCT.md"), "utf8"));
    for (const s of PRODUCT_SECTIONS)
      if (!find(secs, s)) add("P2", "PRODUCT.md", "missing-section", `no "## ${s}" section`, `Add a "## ${s}" section.`);
    const mode = find(secs, "Default surface mode");
    if (mode && !MODES.some((m) => new RegExp(`\\b${m}\\b`).test(secs[mode])))
      add("P2", "PRODUCT.md", "invalid-mode", secs[mode].trim().slice(0, 80), `Default surface mode must be one of ${MODES.join(", ")}.`);
  }

  if (existsSync(join(root, "DESIGN.md"))) {
    const text = readFileSync(join(root, "DESIGN.md"), "utf8");
    out.push(...designFindings(text));
    const fm = frontmatter(text);
    if (fm?.source_url && !fm.token_files?.length) {
      add("P3", "DESIGN.md", "site-extracted", `extracted from ${fm.source_url}; no repo token files yet`, "Once tokens exist in code, set token_files and source_hash so drift can be checked.");
    } else if (!fm || !Array.isArray(fm.token_files) || !fm.token_files.length || !fm.source_hash) {
      add("P1", "DESIGN.md", "missing-frontmatter", "frontmatter needs token_files, source_hash, generated_at", "Add the frontmatter block from the template; compute source_hash with --hash.");
    } else {
      const missing = fm.token_files.filter((f) => !existsSync(join(root, f)));
      for (const f of missing) add("P1", "DESIGN.md", "missing-token-file", f, "Point token_files at the files that define the tokens.");
      if (!missing.length) {
        if (hashFiles(root, fm.token_files) !== fm.source_hash)
          add("P1", "DESIGN.md", "stale-design", `token files changed since ${fm.generated_at ?? "generation"}`, "Review the token diff, update DESIGN.md by hand, then rewrite source_hash and generated_at.");
        const tokenText = fm.token_files.map((f) => readFileSync(join(root, f), "utf8")).join("\n");
        const body = text.replace(/^---\n[\s\S]*?\n---\n/, "");
        for (const name of new Set([...body.matchAll(/`(--[\w-]+)`/g)].map((m) => m[1])))
          if (!new RegExp(`${name}\\s*:`).test(tokenText))
            add("P2", "DESIGN.md", "unknown-token", name, "Map the role to a token that exists in token_files; do not invent a parallel vocabulary.");
      }
    }
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  try {
    if (args[0] === "--hash") {
      const files = args.slice(1);
      for (const f of files) if (!existsSync(f)) throw new Error(`no such file: ${f}`);
      console.log(hashFiles(process.cwd(), files));
      process.exit(0);
    }
    const ri = args.indexOf("--root");
    const findings = checkMemory(ri >= 0 ? args[ri + 1] : process.cwd());
    if (args.includes("--json")) console.log(JSON.stringify({ findings }, null, 2));
    else {
      for (const f of findings) console.log(`[${f.severity}] ${f.path}  ${f.rule}  ${f.evidence}  fix: ${f.fix}`);
      console.log(findings.length ? `${findings.length} memory findings` : "memory ok");
    }
    process.exit(findings.length ? 1 : 0);
  } catch (e) {
    console.error(`check-memory: ${e.message}`);
    process.exit(2);
  }
}
