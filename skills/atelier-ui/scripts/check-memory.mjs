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
const DESIGN_SECTIONS = ["Roles", "Type", "Spacing", "Radius", "Elevation", "Motion", "Anti-references", "Signature"];

export function hashFiles(root, files) {
  const h = createHash("sha256");
  for (const f of files) h.update(`${f}\0`).update(readFileSync(join(root, f))).update("\0");
  return `sha256:${h.digest("hex")}`;
}

export function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fm = {};
  let listKey = null;
  for (const line of m[1].split("\n")) {
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && listKey) { fm[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, value] = kv;
    listKey = null;
    if (value === "") { fm[key] = []; listKey = key; }
    else if (/^\[.*\]$/.test(value)) fm[key] = value.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    else fm[key] = value.trim();
  }
  return fm;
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
    const secs = sections(text);
    for (const s of DESIGN_SECTIONS)
      if (!find(secs, s)) add("P2", "DESIGN.md", "missing-section", `no "## ${s}" section`, `Add a "## ${s}" section.`);
    const fm = frontmatter(text);
    if (fm?.source_url && !fm.token_files?.length) {
      add("P3", "DESIGN.md", "site-extracted", `extracted from ${fm.source_url}; no repo token files yet`, "Once tokens exist in code, set token_files and source_hash so drift can be checked.");
    } else if (!fm ||!Array.isArray(fm.token_files) || !fm.token_files.length || !fm.source_hash) {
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
        const hex = body.match(/#[0-9a-fA-F]{3,8}\b/);
        if (hex) add("P3", "DESIGN.md", "copied-value", hex[0], "Cite the token name instead of copying its value.");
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
