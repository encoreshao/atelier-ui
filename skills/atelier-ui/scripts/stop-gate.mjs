#!/usr/bin/env node
// Claude Code Stop hook: blocks finishing while files changed in git have P0/P1 UI findings.
// At most 3 blocking rounds per user turn, then lets go and writes .atelier/open-findings.md.
// Set ATELIER_URL=http://localhost:PORT/path to add the browser verifier to the gate.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { lint, format } from "./lint-slop.mjs";

const MAX_ROUNDS = 3;
const EXT = /\.(tsx|jsx|css|scss|html|erb|haml|slim)$/;

let input = {};
try { input = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch {}
const cwd = input.cwd || process.cwd();
const dir = join(cwd, ".atelier");
const stateFile = join(dir, "state.json");

const allow = (systemMessage) => { if (systemMessage) console.log(JSON.stringify({ systemMessage })); process.exit(0); };
const saveState = (s) => { mkdirSync(dir, { recursive: true }); writeFileSync(stateFile, JSON.stringify(s)); };

if (existsSync(join(dir, "ship-as-is"))) { rmSync(join(dir, "ship-as-is")); saveState({ round: 0 }); allow("atelier: shipped as is at the user's request."); }

let changed;
try {
  changed = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\n").filter(Boolean)
    .map((l) => l.slice(3).split(" -> ").pop().replace(/^"|"$/g, ""))
    .filter((p) => EXT.test(p) && existsSync(join(cwd, p)));
} catch { allow(); }
if (!changed.length) allow();

let blocking;
try {
  blocking = lint(changed.map((p) => join(cwd, p)), { root: cwd, reportUnused: false }).findings
    .filter((f) => f.severity === "P0" || f.severity === "P1").map(format);
  if (process.env.ATELIER_URL) {
    const { verify } = await import("./verify-browser.mjs");
    const report = await verify(process.env.ATELIER_URL, { out: join(dir, "verify") });
    blocking.push(...report.findings.filter((f) => f.severity === "P0" || f.severity === "P1")
      .map((f) => `[${f.severity}] ${process.env.ATELIER_URL} @${f.at}  ${f.check}  ${f.evidence}  fix: ${f.fix}`));
  }
} catch (e) {
  allow(`atelier gate could not run: ${e.message}`);
}
if (!blocking.length) { saveState({ round: 0 }); allow(); }

let state = { round: 0 };
try { state = JSON.parse(readFileSync(stateFile, "utf8")); } catch {}
const round = input.stop_hook_active ? (state.round || 0) + 1 : 1;
if (round > MAX_ROUNDS) {
  writeFileSync(join(dir, "open-findings.md"), `# Open findings\n\nThe finish gate stopped after ${MAX_ROUNDS} rounds.\n\n${blocking.map((b) => `- ${b}`).join("\n")}\n`);
  saveState({ round });
  allow(`atelier: ${blocking.length} open findings after ${MAX_ROUNDS} rounds; see .atelier/open-findings.md. Waive with a reason in .atelier/waivers.json or ship as is.`);
}
saveState({ round });
process.stderr.write(
  `atelier finish gate (round ${round}/${MAX_ROUNDS}): fix these P0/P1 findings in files this task touched. ` +
  `Fix only these files. If a finding is intended, add a waiver with a reason to .atelier/waivers.json; if the user says ship as is, create .atelier/ship-as-is.\n\n${blocking.join("\n")}\n`,
);
process.exit(2);
