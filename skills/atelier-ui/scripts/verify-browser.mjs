#!/usr/bin/env node
// Renders a localhost page in headless Chrome and checks what source linting cannot see.
// CDP over --remote-debugging-pipe: zero deps, works on Node 20+. Non-local requests are blocked.
// Usage: node verify-browser.mjs <http://localhost:PORT/path> [--out dir] [--json] [--chrome path]
//        exit 0 clean, 1 findings, 2 tool error
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isLocal, findChrome, launch } from "./cdp.mjs";

export { isLocal, findChrome };

const WIDTHS = [320, 390, 768, 1440];

// In-page probes. Each is stringified and evaluated in the page.
function probeOverflow() {
  const vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth <= vw + 1) return null;
  const off = [...document.body.querySelectorAll("*")].filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.right <= vw + 1 || r.width === 0) return false;
    return el.parentElement.getBoundingClientRect().right <= vw + 1;
  });
  return off.slice(0, 3).map((el) => `${el.tagName.toLowerCase()}${el.className ? "." + String(el.className).split(/\s+/)[0] : ""} (${Math.round(el.getBoundingClientRect().right)}px > ${vw}px)`);
}

function probeContrast() {
  // Canvas converts any CSS color (oklch, color-mix, hsl...) to sRGB pixels.
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const parse = (c) => {
    if (!c || c === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return a ? { r, g, b, a: a / 255 } : { r: 0, g: 0, b: 0, a: 0 };
  };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const label = (el) => `${el.tagName.toLowerCase()} "${el.textContent.trim().replace(/\s+/g, " ").slice(0, 50)}"`;
  const out = { checked: 0, failures: [], unverifiable: [] };
  const els = [...document.body.querySelectorAll("*")].filter((el) =>
    [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) &&
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    !el.closest(":disabled,[aria-disabled=true],[aria-hidden=true],script,style,noscript"));
  for (const el of els.slice(0, 400)) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const fgc = parse(s.color);
    if (!fgc) { out.unverifiable.push(`${label(el)}: non-rgb color`); continue; }
    const below = document.elementsFromPoint(r.left + Math.min(r.width / 2, 20), r.top + r.height / 2);
    const layers = [];
    let reason = null;
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== "none") { reason = "background image or gradient"; break; }
      if (cs.filter !== "none" || cs.mixBlendMode !== "normal") { reason = "filter or blend mode"; break; }
      const bg = parse(cs.backgroundColor);
      if (bg && bg.a > 0) { layers.push(bg); if (bg.a >= 1) break; }
    }
    if (!reason && below.some((b) => !el.contains(b) && !b.contains(el) && /^(IMG|VIDEO|CANVAS|PICTURE|svg)$/i.test(b.tagName))) reason = "over media";
    if (reason) { out.unverifiable.push(`${label(el)}: ${reason}`); continue; }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (const l of layers.reverse()) bg = over(l, bg);
    const fg = over(fgc, bg);
    const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    const got = ratio(fg, bg);
    out.checked++;
    if (got < need) out.failures.push(`${label(el)} ${got.toFixed(2)}:1 < ${need}:1 (${s.color} on rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)}))`);
  }
  return out;
}

function probeFocus() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return null;
  const settle = () => el.getAnimations().forEach((a) => { try { a.finish(); } catch {} });
  const pick = () => { const s = getComputedStyle(el); return [s.outlineStyle === "none" ? "none" : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine].join("|"); };
  settle();
  const focused = pick();
  el.blur(); settle();
  const blurred = pick();
  el.focus({ preventScroll: true }); settle();
  if (!el.dataset.atelierStop) el.dataset.atelierStop = String((window.__atelierStops = (window.__atelierStops || 0) + 1));
  const r = el.getBoundingClientRect();
  const name = (el.getAttribute("aria-label") || el.innerText || el.value || el.title || "").trim().replace(/\s+/g, " ").slice(0, 40);
  return { key: el.dataset.atelierStop, label: `${el.tagName.toLowerCase()} ${name}`.trim(), visible: focused !== blurred, zeroSize: !r.width || !r.height, devOverlay: !!el.closest("nextjs-portal, vite-error-overlay") };
}

function probeMotion() {
  return document.getAnimations().filter((a) => {
    if (a.playState !== "running") return false;
    const t = a.effect?.getComputedTiming?.();
    return t && (t.iterations === Infinity || t.duration > 100);
  }).slice(0, 5).map((a) => a.animationName || a.transitionProperty || "script animation");
}

function probeZoom() {
  const before = parseFloat(getComputedStyle(document.body).fontSize);
  document.documentElement.style.fontSize = "200%";
  const after = parseFloat(getComputedStyle(document.body).fontSize);
  const vw = document.documentElement.clientWidth;
  const clipped = [...document.body.querySelectorAll("*")].filter((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const visuallyHidden = r.width <= 1 || r.height <= 1 || s.clip !== "auto" || /inset\(50%\)/.test(s.clipPath);
    return !visuallyHidden && /hidden|clip/.test(s.overflow + s.overflowY) && el.scrollHeight > el.clientHeight + 2 && el.textContent.trim();
  }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0, 40)}"`);
  return { scales: after >= before * 1.5, overflow: document.documentElement.scrollWidth > vw + 1, clipped };
}

export async function verify(url, { out = ".atelier/verify", chrome } = {}) {
  if (!isLocal(url)) throw new Error(`refusing non-local URL: ${url}`);
  const bin = findChrome(chrome);
  if (!bin) throw new Error("Chrome not found; pass --chrome or set CHROME_PATH");
  mkdirSync(out, { recursive: true });
  const cdp = launch(bin);
  const findings = [], screenshots = [];
  const add = (severity, check, at, evidence, fix) => {
    if (!findings.some((f) => f.check === check && f.at === String(at) && f.evidence === evidence)) findings.push({ severity, check, at: String(at), evidence, fix });
  };
  const blocked = new Set(), consoleErrors = new Set();
  try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (m, p) => cdp.send(m, p, sessionId);
    cdp.on((msg) => {
      if (msg.sessionId !== sessionId) return;
      const p = msg.params;
      if (msg.method === "Fetch.requestPaused") {
        if (isLocal(p.request.url)) send("Fetch.continueRequest", { requestId: p.requestId }).catch(() => {});
        else { blocked.add(new URL(p.request.url).origin); send("Fetch.failRequest", { requestId: p.requestId, errorReason: "BlockedByClient" }).catch(() => {}); }
      } else if (msg.method === "Runtime.consoleAPICalled" && p.type === "error") {
        consoleErrors.add(p.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
      } else if (msg.method === "Runtime.exceptionThrown") {
        consoleErrors.add((p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).split("\n")[0].slice(0, 200));
      } else if (msg.method === "Log.entryAdded" && p.entry.level === "error" && !/ERR_BLOCKED_BY_CLIENT/.test(p.entry.text) && !/\/favicon\.ico$/.test(p.entry.url ?? "")) {
        consoleErrors.add(p.entry.text.slice(0, 200));
      }
    });
    for (const m of ["Page.enable", "Runtime.enable", "Log.enable"]) await send(m);
    await send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });

    const evaluate = async (fn) => {
      const r = await send("Runtime.evaluate", { expression: `(${fn})()`, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(`probe failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    };
    const load = async (width, media = []) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 768 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 768 });
      await send("Emulation.setEmulatedMedia", { features: media.some((m) => m.name === "prefers-color-scheme") ? media : [{ name: "prefers-color-scheme", value: "light" }, ...media] });
      const loaded = new Promise((ok, fail) => {
        const l = (msg) => { if (msg.sessionId === sessionId && msg.method === "Page.loadEventFired") { clearTimeout(t); cdp.off(l); ok(); } };
        const t = setTimeout(() => { cdp.off(l); fail(new Error(`load timeout at ${width}px`)); }, 30_000);
        cdp.on(l);
      });
      const nav = await send("Page.navigate", { url });
      if (nav.errorText) throw new Error(`navigation failed: ${nav.errorText}`);
      await loaded;
      await evaluate("async () => { await document.fonts.ready; await new Promise(r => setTimeout(r, 300)); }");
    };
    const shot = async (name) => {
      const { cssContentSize } = await send("Page.getLayoutMetrics");
      const width = await evaluate("() => document.documentElement.clientWidth");
      const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(Math.ceil(cssContentSize.height), 12000), scale: 1 } });
      const file = join(out, `${name}.png`);
      writeFileSync(file, Buffer.from(data, "base64"));
      screenshots.push(file);
    };

    for (const w of WIDTHS) {
      await load(w);
      await shot(String(w));
      const off = await evaluate(probeOverflow);
      if (off) add("P1", "horizontal-overflow", w, off.join("; "), "Let the offending element shrink (min-w-0, max-w-full, flex-wrap) or scroll inside its own container.");
    }

    // Light at 1440 is the last load: contrast and the keyboard walk run on it.
    const contrast = await evaluate(probeContrast);
    for (const f of contrast.failures) add("P1", "low-contrast", "1440 light", f, "Use a foreground token that reaches 4.5:1 (3:1 for large text) on this surface.");
    const tabStops = [];
    let last = null, repeats = 0;
    for (let i = 0; i < 60; i++) {
      for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
      const stop = await evaluate(probeFocus);
      if (!stop) { if (tabStops.length) break; continue; }
      if (tabStops.length && stop.key === tabStops[0].key) break;
      if (stop.key === last) {
        if (++repeats >= 3) { add("P0", "focus-trap", "1440", stop.label, "Make Tab move on; only modal dialogs may trap focus, and Escape must release them."); break; }
        continue;
      }
      last = stop.key; repeats = 0;
      if (stop.devOverlay) continue;
      tabStops.push(stop);
      if (!stop.visible) add("P1", "no-visible-focus", "1440", stop.label, "Add a :focus-visible style (ring or outline) that differs from the resting state.");
      if (stop.zeroSize) add("P2", "invisible-tab-stop", "1440", stop.label, "Remove hidden elements from the tab order (hidden, inert or tabindex=-1).");
    }
    if (!tabStops.length) add("P2", "no-tab-stops", "1440", "Tab never reached a focusable element", "Confirm the page has keyboard-reachable controls.");

    await load(1440, [{ name: "prefers-color-scheme", value: "dark" }]);
    await shot("dark-1440");
    const dark = await evaluate(probeContrast);
    for (const f of dark.failures.filter((f) => !contrast.failures.includes(f))) add("P1", "low-contrast", "1440 dark", f, "Use a foreground token that reaches 4.5:1 (3:1 for large text) on this surface.");

    await load(1440, [{ name: "prefers-reduced-motion", value: "reduce" }]);
    const motion = await evaluate(probeMotion);
    if (motion.length) add("P2", "motion-ignores-reduced", "1440", motion.join(", "), "Disable or shorten these animations under @media (prefers-reduced-motion: reduce).");

    await load(1280);
    const zoom = await evaluate(probeZoom);
    await shot("zoom-200");
    if (!zoom.scales) add("P2", "text-not-scalable", "zoom-200", "body text did not grow with the root font size", "Size text in rem so browser text zoom works.");
    if (zoom.overflow) add("P1", "zoom-overflow", "zoom-200", "horizontal scroll at 200% text", "Let containers wrap or grow with text.");
    for (const c of zoom.clipped) add("P2", "zoom-clipped", "zoom-200", c, "Remove fixed heights or overflow hidden on text containers.");

    for (const e of consoleErrors) add("P1", "console-error", "load", e, "Fix the error; the bar is a clean console.");
    for (const o of blocked) add("P3", "external-request-blocked", "load", o, "The page asked for a non-local origin; it was blocked. Bundle the asset or ignore if expected.");

    const order = { P0: 0, P1: 1, P2: 2, P3: 3 };
    findings.sort((a, b) => order[a.severity] - order[b.severity]);
    const report = {
      url, screenshots, findings,
      tabStops: tabStops.map(({ label, visible }) => ({ label, visible })),
      contrast: { checked: contrast.checked + dark.checked, unverifiable: [...new Set([...contrast.unverifiable, ...dark.unverifiable])] },
    };
    writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
    return report;
  } finally {
    await cdp.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const url = args.find((a, i) => !a.startsWith("--") && !["--out", "--chrome"].includes(args[i - 1]));
  try {
    if (!url) throw new Error("usage: verify-browser.mjs <http://localhost:PORT/path> [--out dir] [--json] [--chrome path]");
    const report = await verify(url, { out: opt("--out"), chrome: opt("--chrome") });
    if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
    else {
      for (const f of report.findings) console.log(`[${f.severity}] ${url} @${f.at}  ${f.check}  ${f.evidence}  fix: ${f.fix}`);
      console.log(`${report.findings.length} findings; ${report.tabStops.length} tab stops; contrast checked ${report.contrast.checked}, unverifiable ${report.contrast.unverifiable.length}; screenshots in ${opt("--out") ?? ".atelier/verify"}`);
    }
    process.exit(report.findings.length ? 1 : 0);
  } catch (e) {
    console.error(`verify-browser: ${e.message}`);
    process.exit(2);
  }
}
