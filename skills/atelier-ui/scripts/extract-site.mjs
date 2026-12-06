#!/usr/bin/env node
// Measures the design system a live site actually renders: custom properties, colors by role,
// type per role, spacing, radii, shadows, motion, breakpoints, components with hover and focus states,
// dark mode, copy voice, brand assets. Writes report.json and a DESIGN.draft.md in the open DESIGN.md format.
// Fresh Chrome profile (no cookies, no logins). Cookie banners are hidden, never accepted.
// Reads only the URLs given, at most 5; no crawling.
// Usage: node extract-site.mjs <url> [more urls...] [--out dir] [--json] [--chrome path]
//        exit 0 ok, 2 tool error
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findChrome, launch } from "./cdp.mjs";
import { contrast } from "./check-memory.mjs";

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
  // Which variables resolve to which colour, so the draft can cite a source for each token.
  const colorVars = {};
  for (const [name, v] of Object.entries(customProperties)) {
    const c = CSS.supports("color", v) ? v : CSS.supports("color", `hsl(${v})`) ? `hsl(${v})` : null;
    const h = c && hex(c);
    if (h && !h.includes("@") && !name.startsWith("--tw-")) (colorVars[h] ??= []).push(name);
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
    for (const p of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom", "rowGap", "columnGap"]) {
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

  // Some buttons paint their fill on a pseudo-element.
  const fill = (el, s) => hex(s.backgroundColor) || hex(getComputedStyle(el, "::before").backgroundColor) || hex(getComputedStyle(el, "::after").backgroundColor);
  const label = (el) => (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 80);
  const sig = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { background: fill(el, s), color: hex(s.color), radius: s.borderTopLeftRadius, padding: `${s.paddingTop} ${s.paddingRight}`, height: `${Math.round(r.height)}px`, border: parseFloat(s.borderTopWidth) ? `${s.borderTopWidth} ${hex(s.borderTopColor)}` : "none", shadow: s.boxShadow, font: `${s.fontWeight} ${s.fontSize}` }; };
  // Hashed class names hide intent; a short, padded, rounded link with a solid fill reads as a button.
  const looksLikeButton = (el) => { if (!el.matches("a")) return false; const s = getComputedStyle(el), f = fill(el, s); return !!f && !f.includes("@") && parseFloat(s.paddingLeft) >= 8 && parseFloat(s.borderTopLeftRadius) > 0 && label(el).length <= 30; };
  const solidFill = (x) => x.background && !x.background.includes("@");
  const uniq = (list) => { const seen = new Set(); return list.filter((x) => { const k = JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const components = {
    buttons: uniq(els.filter((el) => { const r = el.getBoundingClientRect(); return (el.matches("button, [role=button], input[type=submit], a[class*=btn i], a[class*=button i]") || looksLikeButton(el)) && r.height >= 24 && r.width >= 40 && label(el); }).map(sig)).sort((a, b) => !!solidFill(b) - !!solidFill(a)).slice(0, 6),
    inputs: uniq(els.filter((el) => { const h = el.getBoundingClientRect().height; return h >= 20 && h <= 120; }).filter((el) => el.matches("input:not([type=hidden]):not([type=submit]):not([type=checkbox]):not([type=radio]), select, textarea")).map(sig)).slice(0, 4),
    cards: uniq(els.filter((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return parseFloat(s.borderTopLeftRadius) > 0 && (parseFloat(s.borderTopWidth) >= 1 || s.boxShadow !== "none") && r.width * r.height > 10000 && !el.matches("button, a, input"); }).map(sig)).slice(0, 4),
  };

  const breakpoints = tally();
  let crossOriginSheets = 0;
  const walk = (rules) => { for (const rule of rules) { if (rule.media && rule.conditionText !== undefined) { for (const m of rule.conditionText.matchAll(/(?:min|max)-width:\s*([\d.]+(?:px|em|rem))/g)) breakpoints.add(m[1]); } if (rule.cssRules) walk(rule.cssRules); } };
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch { crossOriginSheets++; } }

  const meta = (sel) => document.querySelector(sel)?.getAttribute("content") || null;
  const logos = [...document.querySelectorAll("header img, header svg, [class*=logo] img, [class*=logo] svg, img[alt*=logo i], [id*=logo] img, [id*=logo] svg")].slice(0, 5).map((el) => ({ tag: el.tagName.toLowerCase(), alt: el.getAttribute("alt") || el.getAttribute("aria-label") || "", src: (el.getAttribute("src") || "").startsWith("data:") ? "data-uri" : (el.getAttribute("src") || "").slice(0, 160) }));

  const labels = (sel, n) => [...new Set(els.filter((el) => el.matches(sel)).map(label).filter(Boolean))].slice(0, n);
  const prose = els.filter((el) => el.matches("main p, article p, section p, p")).map((el) => el.innerText.trim()).join(" ").split(/\s+/).slice(0, 1500).join(" ");
  const voice = { headings: labels("h1, h2, h3", 12), buttons: labels("button, [role=button], a[class*=btn i], a[class*=button i], input[type=submit]", 12), nav: labels("header a, nav a", 12), labels: labels("label", 8), prose };

  // Mark one element per state target so the caller can force :hover and :focus-visible on it.
  const btnTarget = els.find((el) => { const r = el.getBoundingClientRect(); return (el.matches("button, [role=button], a[class*=btn i], a[class*=button i], input[type=submit]") || looksLikeButton(el)) && r.height >= 24 && fill(el, getComputedStyle(el)); });
  const targets = { button: btnTarget, input: first("input:not([type=hidden]):not([type=submit]):not([type=checkbox]):not([type=radio]), textarea"), link: first("main a, article a, p a") };
  for (const [k, el] of Object.entries(targets)) el?.setAttribute("data-atelier-state", k);

  const pageBg = () => hex(getComputedStyle(document.body).backgroundColor) || hex(getComputedStyle(document.documentElement).backgroundColor) || "#ffffff";
  return {
    title: document.title,
    customProperties, colorVars,
    colors: { background: bg.top(10), text: text.top(10), border: border.top(6), accent: accent.top(6) },
    type, fontSizes: sizes.top(12),
    fontsLoaded: [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "")))],
    spacing: spacing.top(14), radii: radii.top(6), shadows: shadows.top(6),
    motion: motion.top(5), easing: easing.top(4),
    breakpoints: breakpoints.top(12).sort((a, b) => parseFloat(a.value) - parseFloat(b.value)), crossOriginSheets,
    layout: { maxWidths: maxWidths.top(5) },
    components, voice, stateTargets: Object.keys(targets).filter((k) => targets[k]),
    pageBackground: pageBg(),
    brand: { siteName: meta('meta[property="og:site_name"]') || ((parts) => parts.find((t) => location.hostname.includes(t.toLowerCase().replace(/\s+/g, ""))) ?? parts.at(-1))(document.title.split(/\s[|–—-]\s/).map((t) => t.trim())), themeColor: hex(meta('meta[name="theme-color"]')), favicon: document.querySelector('link[rel~="icon"]')?.getAttribute("href") || null, logos },
  };
}

// Hides fixed cookie and consent overlays so they are not measured as the site's own design.
const HIDE_CONSENT = `(() => {
  const re = /cookie|consent|gdpr|onetrust|cookiebot|usercentrics|didomi|truste|privacy-banner|cmp-/i;
  let n = 0;
  // Consent managers often attach their host to <html>, outside <body>, with the banner in a closed shadow root.
  for (const el of document.querySelectorAll("html > :not(head):not(body), body *")) {
    const s = getComputedStyle(el);
    const overlay = s.position === "fixed" || s.position === "sticky" || (s.position === "absolute" && parseInt(s.zIndex) > 0);
    if (!overlay || s.display === "none") continue;
    const name = [el.id, typeof el.className === "string" ? el.className : "", el.getAttribute("aria-label") || ""].join(" ");
    const text = (el.innerText || "").slice(0, 2000);
    // Banners without telling class names still say what they are.
    const says = text.length < 1500 && /cookie|consent/i.test(text) && /accept|reject|allow|agree|settings|preferences/i.test(text);
    if (re.test(name) || says) { el.style.setProperty("display", "none", "important"); n++; }
  }
  for (const f of document.querySelectorAll("iframe")) if (re.test([f.id, f.src, f.title].join(" "))) { f.style.setProperty("display", "none", "important"); n++; }
  return n;
})()`;

const STATE_STYLE = `(() => { const el = document.querySelector('[data-atelier-state="KEY"]'); if (!el) return null; const s = getComputedStyle(el);
  const clear = (c) => c === "rgba(0, 0, 0, 0)" || c === "transparent";
  const bg = [s.backgroundColor, getComputedStyle(el, "::before").backgroundColor, getComputedStyle(el, "::after").backgroundColor].find((c) => !clear(c)) || s.backgroundColor;
  return { background: bg, color: s.color, border: s.borderTopWidth + " " + s.borderTopStyle + " " + s.borderTopColor, outline: s.outlineStyle === "none" ? "none" : s.outlineWidth + " " + s.outlineStyle + " " + s.outlineColor, outlineOffset: s.outlineOffset, shadow: s.boxShadow, textDecoration: s.textDecorationLine }; })()`;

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

    const states = async (keys) => {
      await send("DOM.enable"); await send("CSS.enable");
      await evaluate(`document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "*, *::before, *::after { transition: none !important; animation: none !important; }" })) && true`);
      const { root } = await send("DOM.getDocument", { depth: 0 });
      const out = {};
      for (const key of keys) {
        const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: `[data-atelier-state="${key}"]` });
        if (!nodeId) continue;
        out[key] = {};
        for (const [state, forced] of [["default", []], ["hover", ["hover"]], ["focus", ["focus", "focus-visible"]]]) {
          await send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: forced });
          out[key][state] = await evaluate(STATE_STYLE.replace("KEY", key));
        }
        await send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: [] });
      }
      return out;
    };

    const pages = [];
    for (const [i, url] of urls.entries()) {
      const n = i + 1;
      await load(url, 1440);
      let consentHidden = await evaluate(HIDE_CONSENT);
      const m = await evaluate(`(${probe})()`);
      consentHidden += await evaluate(HIDE_CONSENT);
      const screenshots = [await shot(`page${n}-1440.png`)];
      m.states = await states(m.stateTargets);
      await load(url, 1440, [{ name: "prefers-color-scheme", value: "dark" }]);
      const darkBg = await evaluate(`(${probe})().pageBackground`);
      await load(url, 390);
      await evaluate(HIDE_CONSENT);
      screenshots.push(await shot(`page${n}-390.png`));
      pages.push({ url, ...m, consentHidden, dark: { supported: darkBg !== m.pageBackground, background: darkBg }, screenshots });
    }
    const report = { generatedAt: new Date().toISOString(), pages };
    writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
    report.draft = join(out, "DESIGN.draft.md");
    writeFileSync(report.draft, designDraft(report));
    return report;
  } finally {
    await cdp.close();
  }
}

const px = (v) => parseFloat(v);
const solid = (c) => (c && !c.includes("@") ? c : null);
const merge = (lists) => {
  const m = new Map();
  for (const l of lists) for (const { value, weight } of l ?? []) m.set(value, (m.get(value) || 0) + weight);
  return [...m].sort((a, b) => b[1] - a[1]).map(([value, weight]) => ({ value, weight }));
};
const rgbHex = (c) => {
  const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
  if (!m || m[4] === "0") return null;
  return "#" + m.slice(1, 4).map((v) => Number(v).toString(16).padStart(2, "0")).join("");
};
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== "" && !(typeof v === "object" && !Object.keys(v).length)));
const emit = (o, pad = "") => Object.entries(o).map(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? `${pad}${k}:\n${emit(v, pad + "  ")}` : `${pad}${k}: ${Array.isArray(v) ? `[${v.join(", ")}]` : JSON.stringify(String(v))}`)).join("\n");
const casing = (s) => {
  const words = s.split(/\s+/).filter((w) => /^[A-Za-z]{4,}$/.test(w));
  if (words.length < 2) return null;
  return words.slice(1).filter((w) => /^[A-Z]/.test(w)).length / (words.length - 1) > 0.6 ? "title" : "sentence";
};

// Turns a report into a DESIGN.md draft in the open format: measured tokens in YAML, evidence in prose,
// and `<!-- write: -->` prompts where a person or agent has to judge.
export function designDraft(report) {
  const pages = report.pages, p0 = pages[0];
  const all = (f) => merge(pages.map(f));
  const host = new URL(p0.url).hostname.replace(/^www\./, "");
  const ratio = (a, b) => { const r = a && b ? contrast(a, b) : null; return r ? `${r.toFixed(1)}:1` : "n/a"; };

  const surface = p0.pageBackground;
  const textTally = all((p) => p.colors.text).filter((x) => solid(x.value));
  const common = textTally.slice(0, 5).filter((x) => x.weight >= (textTally[0]?.weight ?? 0) * 0.15).map((x) => x.value);
  const onSurface = [...common].sort((a, b) => contrast(b, surface) - contrast(a, surface))[0] ?? "#000000";
  const muted = common.find((c) => c !== onSurface && contrast(c, surface) < contrast(onSurface, surface) && contrast(c, surface) >= 2);
  const buttons = pages.flatMap((p) => p.components.buttons).filter((b) => solid(b.background) && b.background !== surface);
  // A saturated accent wins; a monochrome site's primary is its strongest filled button.
  const primary = all((p) => p.colors.accent).filter((x) => x.weight >= 2).map((x) => x.value).find(solid) ?? [...buttons].sort((a, b) => contrast(b.background, surface) - contrast(a.background, surface))[0]?.background ?? onSurface;
  const btn = buttons.find((b) => b.background === primary) ?? buttons[0];
  const onPrimary = btn?.background === primary && solid(btn.color) ? btn.color : contrast("#ffffff", primary) >= contrast("#000000", primary) ? "#ffffff" : "#000000";
  const card = pages.flatMap((p) => p.components.cards)[0];
  const raised = solid(card?.background) && card.background !== surface ? card.background : null;
  const darkBg = pages.find((p) => p.dark.supported)?.dark.background;
  const colors = compact({ primary, "on-primary": onPrimary, surface, "on-surface": onSurface, muted, border: all((p) => p.colors.border).map((x) => x.value).find((c) => solid(c) && c !== surface), "surface-raised": raised, dark: darkBg ? { surface: darkBg } : null });

  const level = (t) => {
    if (!t) return null;
    const size = px(t.size);
    const o = { fontFamily: t.family.split(",")[0].replace(/["']/g, "").trim(), fontSize: `${Math.round(size)}px`, fontWeight: t.weight };
    if (/px$/.test(t.lineHeight)) o.lineHeight = +(px(t.lineHeight) / size).toFixed(2);
    if (/px$/.test(t.letterSpacing) && px(t.letterSpacing)) o.letterSpacing = `${+(px(t.letterSpacing) / size).toFixed(3)}em`;
    return o;
  };
  const typeOf = (role) => pages.map((p) => p.type[role]).find(Boolean);
  const typography = compact({ "headline-lg": level(typeOf("h1")), "headline-md": level(typeOf("h2")), "headline-sm": level(typeOf("h3")), "body-md": level(typeOf("body")), "body-sm": level(typeOf("small")), "label-md": level(typeOf("button")), "label-sm": level(typeOf("label")) });

  const sp = all((p) => p.spacing).filter((x) => /px$/.test(x.value));
  const total = sp.reduce((a, x) => a + x.weight, 0) || 1;
  const share = (n) => sp.filter((x) => px(x.value) % n === 0).reduce((a, x) => a + x.weight, 0) / total;
  const base = share(8) >= 0.6 ? 8 : share(4) >= 0.6 ? 4 : Math.round(px(sp.at(-1)?.value) || 4);
  const steps = [...new Set(sp.filter((x) => px(x.value) % base === 0).slice(0, 8).map((x) => px(x.value)))].sort((a, b) => a - b).slice(0, 6);
  const container = all((p) => p.layout.maxWidths)[0]?.value;
  const spacing = compact({ base: `${base}px`, ...Object.fromEntries(steps.map((v, i) => [["xs", "sm", "md", "lg", "xl", "2xl"][i], `${v}px`])), container });

  const radii = [...new Set(all((p) => p.radii).map((x) => x.value).filter((v) => /px$/.test(v)))];
  const small = radii.filter((v) => px(v) < 999).slice(0, 3).sort((a, b) => px(a) - px(b));
  const rounded = compact({ ...Object.fromEntries(small.map((v, i) => [(small.length === 1 ? ["md"] : small.length === 2 ? ["sm", "md"] : ["sm", "md", "lg"])[i], v])), full: radii.some((v) => px(v) >= 999) ? "9999px" : null });

  const dur = all((p) => p.motion)[0]?.value;
  const ms = dur ? `${Math.round(px(dur) * (dur.endsWith("ms") ? 1 : 1000))}ms` : null;
  const motion = ms ? { "state-change": compact({ duration: ms, timingFunction: all((p) => p.easing)[0]?.value }) } : {};

  const ref = (group, obj, v, prefer = ["surface-raised", "surface", "on-surface", "primary", "on-primary", "muted", "border"]) => {
    const keys = [...prefer.filter((k) => k in obj), ...Object.keys(obj)];
    const k = keys.find((key) => obj[key] === v);
    return k ? `{${group}.${k}}` : v;
  };
  const st = p0.states ?? {};
  const hoverBg = rgbHex(st.button?.hover?.background) !== rgbHex(st.button?.default?.background) ? rgbHex(st.button?.hover?.background) : null;
  const input = pages.flatMap((p) => p.components.inputs)[0];
  const components = compact({
    "button-primary": btn && compact({ backgroundColor: ref("colors", colors, btn.background, ["primary"]), textColor: ref("colors", colors, btn.color, ["on-primary", "on-surface"]), typography: typography["label-md"] ? "{typography.label-md}" : null, rounded: ref("rounded", rounded, btn.radius), padding: btn.padding, height: btn.height }),
    "button-primary-hover": hoverBg ? { backgroundColor: hoverBg } : null,
    input: input && compact({ backgroundColor: ref("colors", colors, solid(input.background)), textColor: ref("colors", colors, input.color), rounded: ref("rounded", rounded, input.radius), padding: input.padding, height: input.height }),
    card: card && compact({ backgroundColor: raised ? "{colors.surface-raised}" : "{colors.surface}", textColor: "{colors.on-surface}", rounded: ref("rounded", rounded, card.radius), padding: px(card.padding) ? card.padding.split(" ")[0] : null }),
  });

  const fm = compact({ version: "alpha", name: `${p0.brand.siteName || host} design system`, description: `Measured from ${host} on ${report.generatedAt.slice(0, 10)}.`, source_url: p0.url, pages: pages.map((p) => p.url), generated_at: report.generatedAt.slice(0, 10), colors, typography, spacing, rounded, motion, components });

  const v = { headings: pages.flatMap((p) => p.voice.headings), buttons: pages.flatMap((p) => p.voice.buttons), prose: pages.map((p) => p.voice.prose).join(" ") };
  const cased = [...v.headings, ...v.buttons].map(casing).filter(Boolean);
  const sentences = v.prose.split(/[.!?]+\s/).filter((x) => x.trim().split(/\s+/).length > 2);
  const words = v.prose.split(/\s+/).filter(Boolean);
  const focus = st.button?.focus?.outline;
  const shadows = all((p) => p.shadows);
  const vars = Object.keys(p0.customProperties);
  const sizes = [...new Set(Object.values(typography).map((t) => px(t.fontSize)))].sort((a, b) => b - a);
  const typeRatios = sizes.slice(1).map((s, i) => (sizes[i] / s).toFixed(2));

  const table = (head, rows) => rows.length ? `\n\n| ${head.join(" | ")} |\n| ${head.map(() => "---").join(" | ")} |\n${rows.map((r) => `| ${r.map((c) => c ?? "—").join(" | ")} |`).join("\n")}` : "";
  const code = (x) => (x ? `\`${x}\`` : null);
  const colorVars = {};
  for (const p of pages) for (const [h, names] of Object.entries(p.colorVars ?? {})) colorVars[h] = [...new Set([...(colorVars[h] ?? []), ...names])];
  const weightOf = (list) => Object.fromEntries(all(list).map((x) => [x.value, x.weight]));
  const used = { text: weightOf((p) => p.colors.text), bg: weightOf((p) => p.colors.background), border: weightOf((p) => p.colors.border) };
  const bgTotal = Object.values(used.bg).reduce((a, w) => a + w, 0) || 1;
  const seen = (h) => [
    used.text[h] && `text (${used.text[h]} words)`,
    used.bg[h] && `fills (${Math.max(1, Math.round((used.bg[h] / bgTotal) * 100))}% of area)`,
    used.border[h] && `borders (${used.border[h]})`,
    buttons.filter((b) => b.background === h).length && `${buttons.filter((b) => b.background === h).length} button fill(s)`,
  ].filter(Boolean).join(", ") || null;
  const against = { "on-primary": primary, "on-surface": surface, muted: surface, primary: surface, "surface-raised": onSurface };
  const colorRows = Object.entries(colors).filter(([, v]) => typeof v === "string").map(([k, v]) => [code(k), code(v), against[k] ? ratio(v, against[k]) : null, colorVars[v]?.slice(0, 3).map(code).join(", "), seen(v)]);
  if (darkBg) colorRows.push([code("dark.surface"), code(darkBg), null, null, "page background under prefers-color-scheme: dark"]);
  const tokenValues = new Set(Object.values(colors).filter((v) => typeof v === "string"));
  const loose = [...all((p) => p.colors.background).filter((x) => x.weight / bgTotal >= 0.03), ...textTally.slice(0, 6)].map((x) => x.value).filter((h) => solid(h) && !tokenValues.has(h));
  const looseRows = [...new Set(loose)].slice(0, 6).map((h) => [code(h), ratio(h, surface), colorVars[h]?.slice(0, 3).map(code).join(", "), seen(h)]);

  const measuredOn = { "headline-lg": "first h1", "headline-md": "first h2", "headline-sm": "first h3", "body-md": "most common running text", "body-sm": "small or caption", "label-md": "first button", "label-sm": "first label" };
  const typeRows = Object.entries(typography).map(([k, t]) => [code(k), t.fontFamily, t.fontSize, t.fontWeight, t.lineHeight, t.letterSpacing, measuredOn[k]]);
  const pxShare = (v) => `${Math.round((sp.filter((x) => px(x.value) === v).reduce((a, x) => a + x.weight, 0) / total) * 100)}%`;
  const spaceRows = steps.map((v, i) => [code(["xs", "sm", "md", "lg", "xl", "2xl"][i]), `${v}px`, pxShare(v)]);
  const radiusUses = weightOf((p) => p.radii);
  const radiusRows = Object.entries(rounded).map(([k, v]) => [code(k), v, String(radiusUses[v] ?? Object.entries(radiusUses).filter(([r]) => px(r) >= 999).reduce((a, [, w]) => a + w, 0))]);
  const resolve = (x) => { const m = /^\{(\w+)\.([\w.-]+)\}$/.exec(x ?? ""); if (!m) return x; const val = m[2].split(".").reduce((o, k) => o?.[k], fm[m[1]]); return `${code(x)} ${typeof val === "string" ? val : ""}`.trim(); };
  const compRows = Object.entries(components).map(([k, c]) => [code(k), resolve(c.backgroundColor), resolve(c.textColor), resolve(c.rounded), c.padding, c.height]);

  const body = [
    "# Design system",
    `## Overview\n_Confidence: inferred._ Measured from ${pages.map((p) => p.url).join(", ")}.\n<!-- write: who it serves, how it should feel (three adjectives), how dense it is. Check the screenshots in the extract folder. -->`,
    `## Colors\n_Confidence: measured._ Contrast pairs each token with the colour it meets: text tokens with their background, primary and surface-raised with the text on them. Each row names the CSS variable that resolves to the value, where one exists, and where it was seen.${table(["Token", "Value", "Contrast", "CSS variable", "Seen on"], colorRows)}\n\n${darkBg ? "Dark mode follows prefers-color-scheme." : "Dark mode: not seen via prefers-color-scheme. If the site switches with a class, it is not measurable here."} The site defines ${vars.length} custom properties.${looseRows.length ? `\n\nFrequent colours with no token yet. Give each a role (a band, a secondary text level) or drop it:${table(["Value", "Contrast on surface", "CSS variable", "Seen on"], looseRows)}\n<!-- write: name the roles above, or say why they stay out. -->` : ""}`,
    `## Typography\n_Confidence: measured._ Fonts loaded: ${[...new Set(pages.flatMap((p) => p.fontsLoaded))].join(", ") || "system fonts only"}. Sizes in use, largest first: ${sizes.join(", ")}px${typeRatios.length ? ` (step ratios ${typeRatios.join(", ")})` : ""}.${table(["Token", "Family", "Size", "Weight", "Line height", "Tracking", "Measured on"], typeRows)}\n<!-- write: why this pairing; which level is for what. -->`,
    `## Layout\n_Confidence: inferred._ ${Math.round(share(base) * 100)}% of spacing values sit on a ${base}px grid. Common steps: ${steps.join(", ")}px.${container ? ` Content max width ${container}.` : ""} Breakpoints: ${[...new Set(pages.flatMap((p) => p.breakpoints.map((b) => b.value)))].join(", ") || "none readable"}.${table(["Token", "Value", "Share of spacing values"], spaceRows)}`,
    `## Elevation & Depth\n_Confidence: measured._ ${shadows.length === 0 ? "No shadows: depth comes from borders and tonal surfaces." : shadows.length === 1 ? `One shadow (${shadows[0].value}); the rest is borders and surfaces.` : `${shadows.length} shadow values, an elevation scale: ${shadows.slice(0, 3).map((x) => x.value).join(" | ")}.`}`,
    `## Shapes\n_Confidence: measured._ Corner radii in use: ${radii.join(", ") || "none"}.${table(["Token", "Value", "Elements"], radiusRows)}`,
    `## Motion & Micro-interaction\n_Confidence: measured._ ${ms ? `Transitions run about ${ms} with ${motion["state-change"].timingFunction}.` : "No transitions measured."}${hoverBg ? ` Primary button hover changes the background to ${hoverBg}.` : " Hover on the primary button did not change its background."}`,
    `## Voice & Content Strategy\n_Confidence: inferred from ${words.length} words of copy._\n- Casing: ${cased.length ? `${Math.round((cased.filter((c) => c === "sentence").length / cased.length) * 100)}% of headings and buttons are sentence case.` : "not enough headings to tell."}\n- Sentences average ${sentences.length ? Math.round(words.length / sentences.length) : "n/a"} words; ${(v.prose.match(/!/g) || []).length} exclamation marks; "you" appears ${words.filter((w) => /^you(r|'re)?$/i.test(w)).length} times.\n- Headings seen: ${v.headings.slice(0, 6).map((x) => `"${x}"`).join(", ") || "none"}.\n- Button labels seen: ${v.buttons.slice(0, 8).map((x) => `"${x}"`).join(", ") || "none"}.\n<!-- write: tone in three words, terminology, how errors and empty states should read. For a site you don't own, describe the pattern, never reuse its copy. -->`,
    `## Components\n_Confidence: measured._ Each recipe comes from the first example found on the page.${table(["Component", "Background", "Text", "Radius", "Padding", "Height"], compRows)}\n\n${focus && focus !== "none" ? `Keyboard focus on the primary button shows an outline: ${focus}.` : "No visible focus outline was measured on the primary button: check by hand."}${st.input?.focus?.outline && st.input.focus.outline !== "none" ? ` Inputs show ${st.input.focus.outline} on focus.` : ""}`,
    `## Do's and Don'ts\n${muted && contrast(muted, surface) < 4.5 ? `- Don't use the muted text colour for body copy: ${ratio(muted, surface)} is under 4.5:1.\n` : ""}<!-- write: three to five rules this design follows, and the defaults it avoids. -->`,
    `## Measurement notes\nOne visit per page, fresh profile, default locale.${pages.some((p) => p.consentHidden) ? ` Hid ${pages.reduce((a, p) => a + p.consentHidden, 0)} cookie or consent overlay(s) before measuring.` : ""}${pages.some((p) => p.crossOriginSheets) ? " Some stylesheets were cross-origin, so the breakpoint list may be incomplete." : ""}`,
  ];
  return `---\n${emit(fm)}\n---\n\n${body.join("\n\n")}\n`;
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
      console.log(`dark mode: ${p.dark.supported ? `yes (${p.dark.background})` : "no"}  logos: ${p.brand.logos.length}  consent overlays hidden: ${p.consentHidden}`);
    }
    if (!args.includes("--json")) console.log(`report, screenshots and DESIGN.draft.md in ${out}`);
  } catch (e) {
    console.error(`extract-site: ${e.message}`);
    process.exit(2);
  }
}
