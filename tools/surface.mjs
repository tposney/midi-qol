// Generates docs/surface.json: the names other modules may rely on (MidiQOL exports, midi-qol.* hooks, settings,
// services; M31: step and flow ids, entry events and actions, tags, the flags.midi-qol keys midi reads).
// `node tools/surface.mjs --check` fails if the file is stale. Names only: shapes are versioned by apiVersion.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const src = path.join(root, "src");
const outFile = path.join(root, "docs", "surface.json");

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.(ts|mjs|js)$/.test(e.name) && !e.name.endsWith(".d.ts") ? [p] : [];
  });
}
const sources = Object.fromEntries(files(src).map(f => [path.relative(src, f), fs.readFileSync(f, "utf8")]));
const stripComments = text => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

// Top-level keys of an object literal starting at text[open] === "{"
function objectKeys(text, open) {
  let depth = 0, i = open, start = open + 1;
  const entries = [];
  for (; i < text.length; i++) {
    const c = text[i];
    if ("{[(".includes(c)) depth++;
    else if ("}])".includes(c)) { depth--; if (depth === 0) { entries.push(text.slice(start, i)); break; } }
    else if (c === "," && depth === 1) { entries.push(text.slice(start, i)); start = i + 1; }
    else if (c === '"' || c === "'" || c === "`") { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === "\\") i++; i++; } }
  }
  return entries.map(e => e.trim().match(/^(?:get\s+|async\s+)?\[?["']?([A-Za-z_$][\w$]*)/)?.[1]).filter(Boolean);
}

// MidiQOL exports
const api = new Set();
for (const text of Object.values(sources).map(stripComments)) {
  for (const m of text.matchAll(/Object\.assign\(\s*globalThis\.MidiQOL\s*,\s*\{/g)) objectKeys(text, m.index + m[0].length - 1).forEach(k => api.add(k));
  // The named API objects midi-qol.ts assigns (their types are MidiQOL's): the module-load object and setup's
  for (const m of text.matchAll(/export const midiLoadApi\s*=\s*\{|function midiSetupApi\([^)]*\)\s*\{\s*return\s*\{/g)) objectKeys(text, m.index + m[0].length - 1).forEach(k => api.add(k));
  for (const m of text.matchAll(/globalThis\.MidiQOL\.([A-Za-z_$][\w$]*)\s*(?:\?\?)?=(?!=)/g)) api.add(m[1]);
}
const contract = sources[path.join("module", "api", "contract.ts")] ?? "";
const apiVersion = contract.match(/MIDI_API_VERSION\s*=\s*"([^"]+)"/)?.[1];

// Hooks fired by midi
const hooks = new Set();
const callers = /(?:Hooks\.callAll|Hooks\.call|callMidiHooks|callCancellableHooks|asyncHooksCallAll|asyncHooksCall|callActivityHooks)\(\s*(?:[^"'`(),]+,\s*)?["'`](midi-qol\.[A-Za-z][\w]*)["'`]/g;
// A hook named in a table that says where it is called (steps/stepHooks.ts COMPLETIONS: `hook: "midi-qol.…"`)
const tabled = /\bhook:\s*["'`](midi-qol\.[A-Za-z][\w]*)["'`]/g;
for (const text of Object.values(sources).map(stripComments)) for (const pattern of [callers, tabled]) for (const m of text.matchAll(pattern)) hooks.add(m[1]);
// Each of midi's steps fires pre<name>/post<name> (steps/steps.ts BUILT_IN; their bodies are in workflowSteps/, M5)
const stepsSource = sources[path.join("module", "steps", "steps.ts")] ?? "";
const builtIn = stepsSource.match(/const BUILT_IN[^=]*=\s*\[([\s\S]*?)\];/)?.[1] ?? "";
for (const m of builtIn.matchAll(/(?:^|[\[,]\s*)\[?\s*"([A-Za-z]+)"/g)) { hooks.add(`midi-qol.pre${m[1]}`); hooks.add(`midi-qol.post${m[1]}`); }

// Settings
const settings = new Set();
for (const text of Object.values(sources).map(stripComments)) {
  const consts = Object.fromEntries([...text.matchAll(/const\s+([A-Za-z_$][\w$]*)\s*=\s*["']([^"']+)["']/g)].map(m => [m[1], m[2]]));
  for (const m of text.matchAll(/game\.settings\.register\(\s*(?:"midi-qol"|'midi-qol'|MODULE_ID)\s*,\s*(?:["']([^"']+)["']|([A-Za-z_$][\w$]*))/g)) {
    const key = m[1] ?? consts[m[2]];
    if (key) settings.add(key);
  }
}

// Services (registered with registerDefaultProvider / services.define in src)
const services = new Set();
for (const text of Object.values(sources).map(stripComments)) for (const m of text.matchAll(/defineService(?:<[^>]*>)?\(\s*["']([\w.]+)["']/g)) services.add(m[1]);

// M31: the step ids, flows, entry events and actions, tags midi registers, and the flag keys it reads
const steps = new Set([...builtIn.matchAll(/(?:^|[\[,]\s*)\[?\s*"([A-Za-z]+)"/g)].map(m => `midi-qol.${m[1]}`));
const flows = new Set(), entryEvents = new Set(), entryActions = new Set(), tags = new Set(), flags = new Set();
for (const text of Object.values(sources).map(stripComments)) {
  const consts = Object.fromEntries([...text.matchAll(/(?:export\s+)?const\s+([A-Z_][A-Z0-9_]*)\s*=\s*["']([^"']+)["']/g)].map(m => [m[1], m[2]]));
  for (const m of text.matchAll(/registerFlow\(\s*\{\s*id:\s*["']([\w.-]+)["']/g)) flows.add(m[1]);
  for (const m of text.matchAll(/registerEvent\(\s*(?:["']([\w.-]+)["']|([A-Z_][A-Z0-9_]*))/g)) { const id = m[1] ?? consts[m[2]]; if (id) entryEvents.add(id); }
  for (const m of text.matchAll(/registerAction\(\s*["']([\w.-]+)["']/g)) entryActions.add(m[1]);
  for (const m of text.matchAll(/registerTag\(\s*["']([\w.-]+)["']/g)) tags.add(m[1]);
  for (const m of text.matchAll(/flags\.midi-qol\.([A-Za-z][\w-]*(?:\.[A-Za-z][\w-]*)*)/g)) flags.add(m[1].replace(/\.$/, ""));
  // The same key written with the module id's constant; one built for each of a list (`...attack.${at}`) is listed for "all"
  for (const m of text.matchAll(/flags\.\$\{MODULE_ID\}\.([A-Za-z][\w-]*(?:\.[A-Za-z][\w-]*)*)(\.\$\{at\})?[`"']/g)) flags.add(m[2] ? `${m[1]}.all` : m[1]);
  for (const m of text.matchAll(/\bmidiFlag\(\s*["'`]([A-Za-z][\w.-]*?)(?:\$\{|["'`])/g)) flags.add(m[1].replace(/\.$/, ""));
  for (const m of text.matchAll(/getFlag\(\s*(?:MODULE_ID|["']midi-qol["'])\s*,\s*["']([\w.-]+)["']/g)) flags.add(m[1]);
}

const sorted = s => [...s].sort((a, b) => a.localeCompare(b));
// midi's declared ConfigSettings keys (M4a, lib/settingsTable.ts)
// A usage card's midi data (system.midi): its schema's fields (ChatClasses/UsageCardMessage.ts, lib/cardState.ts).
// Each object block's top-level keys, a spread `...Object.fromEntries([...names].map(...))` giving its string names.
function blockKeys(text, open) {
  const keys = [];
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if ("{[(".includes(c)) depth++;
    else if ("}])".includes(c)) { depth--; if (depth === 0) break; }
    else if (c === '"' || c === "'" || c === "`") { const q = c; i++; while (i < text.length && text[i] !== q) { if (text[i] === "\\") i++; i++; } }
    else if (depth === 1 && /[A-Za-z_$]/.test(c) && !/[\w$.]/.test(text[i - 1] ?? "")) {
      const m = /^([A-Za-z_$][\w$]*)\s*:/.exec(text.slice(i));
      if (m) keys.push(m[1]);
      else if (text.startsWith("Object.fromEntries([", i - 0) ) {}
      i += (m?.[1].length ?? 1) - 1;
    }
  }
  return keys;
}
const blockAfter = (text, marker) => { const at = text.indexOf(marker); return at < 0 ? -1 : text.indexOf("{", at + marker.length - 1); };
const spreadNames = (text, open) => {
  // `...Object.fromEntries(["a", "b"]...` inside the block, at its top level
  const end = (() => { let d = 0; for (let i = open; i < text.length; i++) { if ("{[(".includes(text[i])) d++; else if ("}])".includes(text[i]) && --d === 0) return i; } return text.length; })();
  return [...text.slice(open, end).matchAll(/\.\.\.Object\.fromEntries\(\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/"([A-Za-z]+)"/g)].map(n => n[1]));
};
const usage = stripComments(sources[path.join("module", "ChatClasses", "UsageCardMessage.ts")] ?? "");
const cardStateText = stripComments(sources[path.join("module", "lib", "cardState.ts")] ?? "");
const card = new Set();
{
  const midiAt = blockAfter(usage, "midi: new SchemaField({");
  if (midiAt >= 0) for (const key of [...blockKeys(usage, midiAt), ...spreadNames(usage, midiAt)]) card.add(`system.midi.${key}`);
  const progressAt = blockAfter(usage, "progress: new SchemaField({");
  if (progressAt >= 0) for (const key of blockKeys(usage, progressAt)) card.add(`system.midi.progress.${key}`);
  const sectionNames = /SECTION_NAMES = \[([^\]]*)\]/.exec(usage)?.[1] ?? "";
  for (const m of sectionNames.matchAll(/"([A-Za-z]+)"/g)) card.add(`system.midi.sections.${m[1]}`);
  for (const key of ["state", "records"]) card.add(`system.midi.${key}`);
  const stateAt = blockAfter(cardStateText, "state: new SchemaField({");
  if (stateAt >= 0) for (const key of blockKeys(cardStateText, stateAt)) card.add(`system.midi.state.${key}`);
  const recordAt = blockAfter(cardStateText, "records: new TypedObjectField(new TypedObjectField(new SchemaField({");
  if (recordAt >= 0) for (const key of [...blockKeys(cardStateText, recordAt), ...spreadNames(cardStateText, recordAt)]) card.add(`system.midi.records.<scene>.<token>.${key}`);
  const setsAt = blockAfter(cardStateText, "export const RECORD_SETS = {");
  if (setsAt >= 0) for (const key of blockKeys(cardStateText, setsAt)) card.add(`system.midi.records.<scene>.<token>.${key}`);
  card.delete("system.midi.midi");
  // Every state key the workflow stores must be a field of the card's schema, or the card drops it (M29's redirections did)
  const stored = /export const STATE_KEYS = \[([\s\S]*?)\] as const/.exec(cardStateText)?.[1] ?? "";
  const missing = [...stored.matchAll(/"([A-Za-z]+)"/g)].map(m => m[1]).filter(key => !card.has(`system.midi.state.${key}`));
  if (missing.length) { console.error(`lib/cardState.ts: STATE_KEYS not in the card's schema (cardStateSchema state): ${missing.join(", ")}`); process.exit(1); }
}

const configKeys = new Set();
for (const m of (sources[path.join("module", "lib", "settingsTable.ts")] ?? "").matchAll(/^  "([\w.]+)": \{ group/gm)) configKeys.add(m[1]);
const surface = { apiVersion, api: sorted(api), hooks: sorted(hooks), settings: sorted(settings), configSettings: sorted(configKeys), services: sorted(services),
  steps: sorted(steps), flows: sorted(flows), entryEvents: sorted(entryEvents), entryActions: sorted(entryActions), tags: sorted(tags), flags: sorted(flags), card: sorted(card) };
const json = JSON.stringify(surface, null, 2) + "\n";

if (process.argv.includes("--check")) {
  const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8") : "";
  if (current === json) { console.log("docs/surface.json is up to date"); process.exit(0); }
  const old = current ? JSON.parse(current) : {};
  for (const k of ["api", "hooks", "settings", "configSettings", "services", "steps", "flows", "entryEvents", "entryActions", "tags", "flags", "card"]) {
    const before = new Set(old[k] ?? []), after = new Set(surface[k]);
    const added = [...after].filter(x => !before.has(x)), removed = [...before].filter(x => !after.has(x));
    if (added.length || removed.length) console.log(`${k}: +${added.join(", +") || "-"}  -${removed.join(", -") || "-"}`);
  }
  if (old.apiVersion !== surface.apiVersion) console.log(`apiVersion ${old.apiVersion} -> ${surface.apiVersion}`);
  console.error("docs/surface.json is stale: run npm run surface (and raise MIDI_API_VERSION if something was removed or changed)");
  process.exit(1);
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, json);
console.log(`docs/surface.json: ${surface.api.length} exports, ${surface.hooks.length} hooks, ${surface.settings.length} settings, ${surface.configSettings.length} config settings, ${surface.services.length} services, `
  + `${surface.steps.length} steps, ${surface.flows.length} flows, ${surface.entryEvents.length} entry events, ${surface.entryActions.length} entry actions, ${surface.tags.length} tags, ${surface.flags.length} flag keys, ${surface.card.length} card fields`);
