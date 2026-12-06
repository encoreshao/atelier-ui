#!/usr/bin/env node
// Measures the design system a live site actually renders: custom properties, colors by role,
// type per role, spacing, radii, shadows, motion, breakpoints, components, dark mode, brand assets.
// Fresh Chrome profile (no cookies, no logins). Reads only the URLs given, at most 5; no crawling.
// Usage: node extract-site.mjs <url> [more urls...] [--out dir] [--json] [--chrome path]
//        exit 0 ok, 2 tool error
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "./cdp.mjs";

const MAX_PAGES = 5;

export function isHttp(url) {
  try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; }
}

// Runs in the page. Returns raw measurements; nothing here mutates the page.
function probe() {
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const hex = (c) => {
    if (!c || c === "transparent" || c === "rgba(0, 0, 0, 0)") return null;
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (!a) return null;
    const h = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
    return a < 255 ? `${h} @${(a / 255).toFixed(2)}` : h;
  };
  const sat = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(mx + mn - 1));
  };
  const tally = () => { const m = new Map(); return { add: (v, w = 1) => v && m.set(v, (m.get(v) || 0) + w), top: (n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([value, weight]) => ({ value, weight: Math.round(weight) })) }; };
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ");

  const rootStyle = getComputedStyle(document.documentElement);
  const customProperties = {};
  for (let i = 0; i < rootStyle.length && Object.keys(customProperties).length < 400; i++) {
    const name = rootStyle[i];
    if (name.startsWith("--")) customProperties[name] = rootStyle.getPropertyValue(name).trim();
  }

  const els = [...document.querySelectorAll("body, body *")].filter((el) => !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|META|LINK)$/.test(el.tagName) && visible(el)).slice(0, 4000);
  const text = tally(), bg = tally(), border = tally(), accent = tally(), spacing = tally(), radii = tally(), shadows = tally(), motion = tally(), easing = tally(), maxWidths = tally(), sizes = tally();
  const body = new Map();
  for (const el of els) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const words = ownText(el);
    const fg = hex(s.color);
    if (words) { text.add(fg, words.length); sizes.add(s.fontSize, words.length); }
    const b = hex(s.backgroundColor);
    bg.add(b, (r.width * r.height) / 1000);
    if (parseFloat(s.borderTopWidth) >= 1) border.add(hex(s.borderTopColor));
    if (el.matches("a, button, [role=button], input[type=submit]"))
      for (const c of [b, fg]) if (c && !c.includes("@") && sat(c) > 0.3) accent.add(c, 1);
    for (const p of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginRight", "marginBottom", "marginLeft", "rowGap", "columnGap"]) {
      const v = s[p];
      if (/^\d+(\.\d+)?px$/.test(v) && parseFloat(v) > 0) spacing.add(v);
    }
    if (parseFloat(s.borderTopLeftRadius) > 0) radii.add(s.borderTopLeftRadius);
    if (s.boxShadow !== "none") shadows.add(s.boxShadow);
    if (s.transitionDuration && s.transitionDuration !== "0s") { motion.add(s.transitionDuration.split(",")[0].trim()); easing.add(s.transitionTimingFunction.split(/,(?![^(]*\))/)[0].trim()); }
    if (s.maxWidth !== "none" && /px$/.test(s.maxWidth)) maxWidths.add(s.maxWidth);
    if (words.length > 40 && el.matches("p, li, dd, td, article *")) {
      const key = JSON.stringify([s.fontFamily, s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing]);
      body.set(key, (body.get(key) || 0) + words.length);
    }
  }
  const styleOf = (el) => { if (!el) return null; const s = getComputedStyle(el); return { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, transform: s.textTransform, color: hex(s.color) }; };
  const first = (sel) => els.find((el) => el.matches(sel));
  const bodyKey = [...body].sort((a, b) => b[1] - a[1])[0]?.[0];
  const type = {
    h1: styleOf(first("h1")), h2: styleOf(first("h2")), h3: styleOf(first("h3")), h4: styleOf(first("h4")),
    body: bodyKey ? (([family, size, weight, lineHeight, letterSpacing]) => ({ family, size, weight, lineHeight, letterSpacing }))(JSON.parse(bodyKey)) : styleOf(first("p")),
    button: styleOf(first("button, [role=button], input[type=submit]")),
    nav: styleOf(first("header a, nav a")),
    label: styleOf(first("label")),
    small: styleOf(first("small, figcaption, .caption")),
  };

  const sig = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { background: hex(s.backgroundColor), color: hex(s.color), radius: s.borderTopLeftRadius, padding: `${s.paddingTop} ${s.paddingRight}`, height: `${Math.round(r.height)}px`, border: parseFloat(s.borderTopWidth) ? `${s.borderTopWidth} ${hex(s.borderTopColor)}` : "none", shadow: s.boxShadow, font: `${s.fontWeight} ${s.fontSize}` }; };
  const uniq = (list) => { const seen = new Set(); return list.filter((x) => { const k = JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const components = {
    buttons: uniq(els.filter((el) => el.matches("button, [role=button], input[type=submit], a[class*=btn], a[class*=button]")).map(sig)).slice(0, 5),
    inputs: uniq(els.filter((el) => el.matches("input:not([type=hidden]):not([type=submit]):not([type=checkbox]):not([type=radio]), select, textarea")).map(sig)).slice(0, 4),
    cards: uniq(els.filter((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return parseFloat(s.borderTopLeftRadius) > 0 && (parseFloat(s.borderTopWidth) >= 1 || s.boxShadow !== "none") && r.width * r.height > 10000 && !el.matches("button, a, input"); }).map(sig)).slice(0, 4),
  };

  const breakpoints = tally();
  let crossOriginSheets = 0;
  const walk = (rules) => { for (const rule of rules) { if (rule.media && rule.conditionText !== undefined) { for (const m of rule.conditionText.matchAll(/(?:min|max)-width:\s*([\d.]+(?:px|em|rem))/g)) breakpoints.add(m[1]); } if (rule.cssRules) walk(rule.cssRules); } };
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch { crossOriginSheets++; } }

  const meta = (sel) => document.querySelector(sel)?.getAttribute("content") || null;
  const logos = [...document.querySelectorAll("header img, header svg, [class*=logo] img, [class*=logo] svg, img[alt*=logo i], [id*=logo] img, [id*=logo] svg")].slice(0, 5).map((el) => ({ tag: el.tagName.toLowerCase(), alt: el.getAttribute("alt") || el.getAttribute("aria-label") || "", src: (el.getAttribute("src") || "").startsWith("data:") ? "data-uri" : (el.getAttribute("src") || "").slice(0, 160) }));

  const pageBg = () => hex(getComputedStyle(document.body).backgroundColor) || hex(getComputedStyle(document.documentElement).backgroundColor) || "#ffffff";
  return {
    title: document.title,
    customProperties,
    colors: { background: bg.top(10), text: text.top(10), border: border.top(6), accent: accent.top(6) },
    type, fontSizes: sizes.top(12),
    fontsLoaded: [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")))],
    spacing: spacing.top(14), radii: radii.top(6), shadows: shadows.top(6),
    motion: motion.top(5), easing: easing.top(4),
    breakpoints: breakpoints.top(12).sort((a, b) => parseFloat(a.value) - parseFloat(b.value)), crossOriginSheets,
    layout: { maxWidths: maxWidths.top(5) },
    components,
    pageBackground: pageBg(),
    brand: { siteName: meta('meta[property="og:site_name"]') || document.title, themeColor: hex(meta('meta[name="theme-color"]')), favicon: document.querySelector('link[rel~="icon"]')?.getAttribute("href") || null, logos },
  };
}

export async function extract(urls, { out = ".atelier/extract", chrome } = {}) {
  if (!urls.length) throw new Error("give at least one URL");
  if (urls.length > MAX_PAGES) throw new Error(`at most ${MAX_PAGES} URLs; pick one per page template`);
  for (const u of urls) if (!isHttp(u)) throw new Error(`not an http(s) URL: ${u}`);
  const bin = findChrome(chrome);
  if (!bin) throw new Error("Chrome not found; pass --chrome or set CHROME_PATH");
  mkdirSync(out, { recursive: true });
  const cdp = launch(bin);
  try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const send = (m, p) => cdp.send(m, p, sessionId);
    await send("Page.enable");
    const evaluate = async (expr) => {
      const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(`probe failed: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    };
    const load = async (url, width, media = [{ name: "prefers-color-scheme", value: "light" }]) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 768 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 768 });
      await send("Emulation.setEmulatedMedia", { features: media });
      const loaded = new Promise((ok) => {
        const l = (msg) => { if (msg.sessionId === sessionId && msg.method === "Page.loadEventFired") { clearTimeout(t); cdp.off(l); ok(); } };
        const t = setTimeout(() => { cdp.off(l); ok(); }, 30_000);
        cdp.on(l);
      });
      const nav = await send("Page.navigate", { url });
      if (nav.errorText) throw new Error(`navigation failed for ${url}: ${nav.errorText}`);
      await loaded;
      // Slow third-party requests can hold the load event; a parsed document is enough to measure.
      if ((await evaluate("document.readyState")) === "loading") throw new Error(`load timeout: ${url}`);
      // Scroll through once so lazy content renders, then return to the top.
      await evaluate(`(async () => { await document.fonts.ready; const h = Math.min(document.body.scrollHeight, 20000); for (let y = 0; y < h; y += 800) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 600)); })()`);
    };
    const shot = async (file) => {
      const { cssContentSize } = await send("Page.getLayoutMetrics");
      const width = await evaluate("document.documentElement.clientWidth");
      const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(Math.ceil(cssContentSize.height), 4000), scale: 1 } });
      writeFileSync(join(out, file), Buffer.from(data, "base64"));
      return join(out, file);
    };

    const pages = [];
    for (const [i, url] of urls.entries()) {
      const n = i + 1;
      await load(url, 1440);
      const m = await evaluate(`(${probe})()`);
      const screenshots = [await shot(`page${n}-1440.png`)];
      await load(url, 1440, [{ name: "prefers-color-scheme", value: "dark" }]);
      const darkBg = await evaluate(`(${probe})().pageBackground`);
      await load(url, 390);
      screenshots.push(await shot(`page${n}-390.png`));
      pages.push({ url, ...m, dark: { supported: darkBg !== m.pageBackground, background: darkBg }, screenshots });
    }
    const report = { generatedAt: new Date().toISOString(), pages };
    writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
    return report;
  } finally {
    await cdp.close();
  }
}

const list = (items) => items.map((x) => `${x.value} (${x.weight})`).join(", ");

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const urls = args.filter((a, i) => !a.startsWith("--") && !["--out", "--chrome"].includes(args[i - 1]));
  const out = opt("--out") ?? ".atelier/extract";
  try {
    const report = await extract(urls, { out, chrome: opt("--chrome") });
    if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
    else for (const p of report.pages) {
      console.log(`== ${p.url}  "${p.title}"`);
      console.log(`custom properties: ${Object.keys(p.customProperties).length}`);
      console.log(`background: ${list(p.colors.background.slice(0, 5))}`);
      console.log(`text: ${list(p.colors.text.slice(0, 5))}`);
      console.log(`accent: ${list(p.colors.accent)}`);
      for (const [role, t] of Object.entries(p.type)) if (t) console.log(`type ${role}: ${t.weight} ${t.size}/${t.lineHeight} ${t.family.split(",")[0]}`);
      console.log(`spacing: ${list(p.spacing.slice(0, 8))}`);
      console.log(`radii: ${list(p.radii)}`);
      console.log(`motion: ${list(p.motion)}  breakpoints: ${p.breakpoints.map((b) => b.value).join(", ") || "none readable"} (${p.crossOriginSheets} cross-origin sheets)`);
      console.log(`dark mode: ${p.dark.supported ? `yes (${p.dark.background})` : "no"}  logos: ${p.brand.logos.length}`);
    }
    if (!args.includes("--json")) console.log(`report and screenshots in ${out}`);
  } catch (e) {
    console.error(`extract-site: ${e.message}`);
    process.exit(2);
  }
}
