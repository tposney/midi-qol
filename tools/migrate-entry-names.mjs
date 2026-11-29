// Rewrites entries in pack-src to the creature names used everywhere (src/module/lib/entries/names.ts):
//   who: "owner" / "bearer" → "self" (and a near who's of); to / for / by: "attacker" / "event.actor" → "source",
//   "bearer" → "self"; in conditions `bearer` → `self.actor` and `entry.origin.actor` → `origin.actor`.
// The old names still run, so a pack not yet migrated works. `node tools/migrate-entry-names.mjs [--dry] [dir]`.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dry = process.argv.includes("--dry");
const dir = path.resolve(root, process.argv.slice(2).find(a => !a.startsWith("--")) ?? "../midi-qol-content/pack-src");
const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith(".json") ? [path.join(d, e.name)] : []);

const creature = value => Array.isArray(value) ? value.map(creature) : value === "attacker" || value === "event.actor" ? "source" : value === "bearer" ? "self" : value;
const condition = text => text
  .replace(/\bevent\.actor(\?)?\.uuid === entry\.origin(\?)?\.actor(\?)?\.uuid/g, "source.actor$1.uuid === origin$2.actor$3.uuid")
  .replace(/\bentry\.origin(\?)?\.actor\b/g, "origin$1.actor")
  .replace(/(?<![.\w'"])bearer\b(?!['"])/g, "self.actor");

const who = value => {
  if (Array.isArray(value)) return value.map(who);
  if (value === "owner" || value === "bearer") return "self";
  if (value && typeof value === "object") return { ...value, ...(value.of === "bearer" ? { of: "self" } : {}), ...(typeof value.filter === "string" ? { filter: condition(value.filter) } : {}) };
  return value;
};

let changes = 0;
/** One entry and what it holds (its actions, their branches and tables), in place */
function entry(node, note) {
  if (Array.isArray(node)) { node.forEach(n => entry(n, note)); return; }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    let next = value;
    if (key === "who") next = who(value);
    else if (["to", "for", "by"].includes(key) && (typeof value === "string" || Array.isArray(value))) next = creature(value);
    else if (["if", "filter"].includes(key) && typeof value === "string") next = condition(value);
    else if (value && typeof value === "object") { if (key === "who") continue; entry(value, note); continue; }
    if (JSON.stringify(next) !== JSON.stringify(value)) { node[key] = next; changes++; note(`${key}: ${JSON.stringify(value)} → ${JSON.stringify(next)}`); }
    if (next && typeof next === "object" && key !== "who") entry(next, note);
  }
}
/** Every list of entries in a document: flags.midi-qol.entries (item, effect), an activity's midiEntries */
function document(node, note) {
  if (Array.isArray(node)) { node.forEach(n => document(n, note)); return; }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    if ((key === "entries" || key === "midiEntries") && Array.isArray(value) && value.every(e => e && typeof e === "object" && Array.isArray(e.do))) entry(value, note);
    else document(value, note);
  }
}

for (const file of files(dir)) {
  const text = fs.readFileSync(file, "utf8");
  const data = JSON.parse(text);
  const notes = [];
  document(data, note => notes.push(note));
  if (!notes.length) continue;
  console.log(`${path.relative(root, file)}\n  ${notes.join("\n  ")}`);
  if (dry) continue;
  let out = JSON.stringify(data, null, 2) + (text.endsWith("\n") ? "\n" : "");
  // A file written with \u escapes keeps them
  if (/\\u[0-9a-f]{4}/i.test(text)) out = out.replace(/[\u0080-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
  fs.writeFileSync(file, out);
}
console.log(`\n${changes} change${changes === 1 ? "" : "s"}${dry ? " (dry run: nothing written)" : ""}`);
