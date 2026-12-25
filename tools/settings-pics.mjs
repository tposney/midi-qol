// Retakes the settings pictures of GettingStartedPics/settings from a running world's Table settings window, through
// the CDP Chrome (:38287): node tools/settings-pics.mjs <host:port of the world's tab> <pictures folder> <output folder>
// Every <tab>-<section>.png (a section's box), <tab>.png (a tab with one box) and overview.png (the whole window) in
// the pictures folder is retaken into the output folder; names that match no section now are listed as "missing".
// F=<the screen's devicePixelRatio> (default 1.25); ONLY=<name prefix> retakes some. Other floating windows are hidden
// while it runs. services-services is the whole services list (very tall): keep the old picture or crop it.
import { readdirSync, writeFileSync } from "node:fs";
const [match, picsDir, outDir] = process.argv.slice(2);
const tab = (await (await fetch("http://localhost:38287/json")).json()).find(t => t.type === "page" && t.url.includes(match));
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
const F = Number(process.env.F ?? 1.25); const ONLY = process.env.ONLY; let n = 0; const waits = new Map();
ws.onmessage = ev => { const m = JSON.parse(ev.data); waits.get(m.id)?.(m); waits.delete(m.id); };
const send = (method, params = {}) => new Promise(r => { const id = ++n; waits.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async body => { const m = await send("Runtime.evaluate", { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400)); return m.result.result.value; };
const shot = async (rect, name) => { const m = await send("Page.captureScreenshot", { format: "png", clip: { x: rect.x * F, y: rect.y * F, width: rect.width * F, height: rect.height * F, scale: 1 / F } }); writeFileSync(`${outDir}/${name}`, Buffer.from(m.result.data, "base64")); };
await send("Emulation.setDeviceMetricsOverride", { width: 1700, height: 2600, deviceScaleFactor: 1, mobile: false });
try {
  await evalJs(`const menu = [...game.settings.menus.values()].find(m => m.namespace === "midi-qol" && m.type?.name === "ConfigPanel");
    const app = new menu.type(); await app.render(true); app.setPosition({ top: 0, left: 130, width: 860, height: 2500 }); globalThis.__picApp = app;
    globalThis.__picHidden = [...foundry.applications.instances.values()].filter(a => a !== app && a.rendered && a.options?.window?.frame && a.options?.window?.positioned !== false && a.element?.classList.contains("application") && !["sidebar","hotbar","players","scene-navigation","scene-controls","pause"].includes(a.id) && a.element.style.display !== "none" && a.element.closest("#ui-left, #ui-right, #ui-top, #ui-bottom, #sidebar") === null).map(a => a.element);
    for (const el of globalThis.__picHidden) el.style.visibility = "hidden";
    await new Promise(r => setTimeout(r, 1500));`);
  const names = readdirSync(picsDir).filter(f => f.endsWith(".png") && !f.startsWith("player-settings") && (!ONLY || f.startsWith(ONLY)));
  const done = [], missing = [];
  for (const name of names) {
    const [tabId, section] = name.replace(".png", "").split("-");
    const rect = await evalJs(`const app = globalThis.__picApp; const tabId = ${JSON.stringify(tabId)}, section = ${JSON.stringify(section ?? null)};
      if (!app.element.querySelector('nav [data-tab="' + tabId + '"]')) return null;
      app.changeTab(tabId, "sheet"); await new Promise(r => setTimeout(r, 400));
      const pane = app.element.querySelector('section.tab[data-tab="' + tabId + '"]');
      let el = tabId === "overview" ? app.element : section ? pane?.querySelector('.midi-qol-box[data-section="' + section + '"]') : pane;
      if (!el) return null;
      if (el === pane) { const boxes = [...pane.querySelectorAll(".midi-qol-box")].filter(b => b.offsetParent); if (!boxes.length) return null; const a = boxes[0].getBoundingClientRect(), b = boxes.at(-1).getBoundingClientRect(); return { x: a.x, y: a.y, width: a.width, height: b.bottom - a.y }; }
      if (!el.offsetParent && el !== app.element) return null;
      if (el === app.element) { const boxes = [...pane.children].filter(c => c.offsetParent); for (let i = 0; i < 4; i++) { const gap = pane.getBoundingClientRect().bottom - boxes.at(-1).getBoundingClientRect().bottom - 16; if (gap < 4) break; app.setPosition({ height: app.position.height - gap }); await new Promise(r => setTimeout(r, 400)); } const rr = el.getBoundingClientRect(); const out = { x: rr.x, y: rr.y, width: rr.width, height: rr.height }; globalThis.__picRestore = true; return out; }
      if (false) { const content = app.element.querySelector(".window-content"); const last = [...pane.children].filter(c => c.offsetParent).at(-1); const footer = [...app.element.querySelectorAll("footer, .form-footer, button[type=submit]")].filter(c => c.offsetParent).at(-1); const r = el.getBoundingClientRect(); const bottom = Math.max(last?.getBoundingClientRect().bottom ?? 0, footer?.getBoundingClientRect().bottom ?? 0) + 12; return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, bottom - r.y) }; }
      const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height };`);
    if (!rect || rect.height < 5) { missing.push(name); continue; }
    await shot(rect, name); await evalJs(`if (globalThis.__picRestore) { delete globalThis.__picRestore; globalThis.__picApp.setPosition({ height: 2500 }); await new Promise(r => setTimeout(r, 300)); }`); done.push(`${name} ${Math.round(rect.width)}x${Math.round(rect.height)}`);
  }
  const sections = await evalJs(`const app = globalThis.__picApp; return [...app.element.querySelectorAll("section.tab[data-tab]")].flatMap(p => [...p.querySelectorAll(".midi-qol-box[data-section]")].map(b => p.dataset.tab + "-" + b.dataset.section));`);
  console.log(JSON.stringify({ done, missing, sections }, null, 1));
} finally {
  await evalJs(`for (const el of globalThis.__picHidden ?? []) el.style.visibility = ""; delete globalThis.__picHidden; await globalThis.__picApp?.close(); delete globalThis.__picApp;`).catch(() => {});
  await send("Emulation.clearDeviceMetricsOverride");
  process.exit(0);
}
