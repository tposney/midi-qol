// Lists en.json keys of the entry editor's groups that nothing in src/ or templates/ can reach.
// A key is reached by: its full text; a template literal's fixed start (`midi-qol.Event.${id}.label` reaches every
// key starting "midi-qol.Event."); or, in a file with a prefix helper (key => `midi-qol.Sentence.${key}`), that prefix
// joined to any string or template start in the same file, or to a whole string of any file. Over-counts what is reached, so what it lists is unused.
// `node tools/unused-lang.mjs [group ...]` (default: the editor's groups); `--delete` is not offered: read the list.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const groups = process.argv.slice(2).length ? process.argv.slice(2)
  : ["Sentence", "Entries", "EntryEditor", "ItemView", "ConditionBuilder", "Event", "Creature", "Recipe", "Overlay", "Vocabulary"];
const files = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const sources = [...files(path.join(root, "src")), ...files(path.join(root, "templates"))].filter(f => /\.(ts|js|mjs|hbs|html)$/.test(f)).map(f => fs.readFileSync(f, "utf8"));

// Sample items and overlays name keys too (an offer's label): whole keys only
for (const file of files(path.join(root, "..", "midi-qol-content", "pack-src")).filter(f => f.endsWith(".json"))) sources.push(fs.readFileSync(file, "utf8").replace(/[`$]/g, ""));

const keys = [...fs.readFileSync(path.join(root, "lang/en.json"), "utf8").matchAll(/^\s*"(midi-qol\.[^"]+)":\s*"/gm)].map(m => m[1])
  .filter(key => groups.includes(key.split(".")[1]));

const exact = new Set(), patterns = [], helpers = new Set(), everyLiteral = new Set();
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
for (let text of sources) {
  // A file's own string constants, written into its templates (`${KEY}.${key}`)
  for (const m of text.matchAll(/const (\w+) = "(midi-qol[A-Za-z0-9_.-]*)"/g)) text = text.replaceAll("${" + m[1] + "}", m[2]);
  text = text.replaceAll("${MODULE_ID}", "midi-qol");
  for (const m of text.matchAll(/midi-qol\.[A-Za-z0-9_.-]+/g)) exact.add(m[0].replace(/\.$/, ""));
  for (const m of text.matchAll(/concat\s+"(midi-qol\.[A-Za-z0-9_.-]*)"/g)) patterns.push(new RegExp(`^${escape(m[1])}`));
  const literals = [...text.matchAll(/["'`]([A-Za-z][A-Za-z0-9_.]*)["'`$]/g)].map(m => m[1]);
  for (const literal of literals) everyLiteral.add(literal);
  const starts = [...text.matchAll(/["'`]([A-Za-z][A-Za-z0-9_.]*)\$\{/g)].map(m => m[1]);
  const ends = [...text.matchAll(/`\$\{\w+\}([A-Za-z][A-Za-z0-9_.]*)`/g)].map(m => m[1]);
  // Template literals naming keys: `midi-qol.Event.${id}.label`
  for (const m of text.matchAll(/`(midi-qol\.[^`]*)`/g)) {
    const parts = m[1].split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/);
    // A key built from variables alone (`midi-qol.${a}.${b}`) can't be traced: not counted
    if (parts.length < 2 || parts[0] === "midi-qol.") continue;
    if (parts.length === 2 && !parts[1]) {
      // A prefix helper (`midi-qol.Sentence.${key}`): the prefix joined to what its file passes
      for (const literal of literals) { exact.add(parts[0] + literal); for (const end of ends) exact.add(parts[0] + literal + end); }
      helpers.add(parts[0]);
      // Its file also builds two-part names (`${group}.${value}`): any of its strings as the group
      if (/`\$\{\w+\}\.\$\{\w+\}`/.test(text)) for (const literal of literals) patterns.push(new RegExp(`^${escape(`${parts[0]}${literal}.`)}`));
      for (const start of starts) patterns.push(new RegExp(`^${escape(parts[0] + start)}`));
    } else patterns.push(new RegExp(`^${parts.map(escape).join("[^.].*")}$`));
  }
}
// A prefix helper's values may come from another file (an action's key, registered elsewhere): any file's strings
const elsewhere = key => [...helpers].some(helper => key.startsWith(helper) && everyLiteral.has(key.slice(helper.length)));
const unused = keys.filter(key => !exact.has(key) && !patterns.some(p => p.test(key)) && !elsewhere(key));
const by = {};
for (const key of unused) (by[key.split(".").slice(0, 3).join(".")] ??= []).push(key);
for (const [group, list] of Object.entries(by).sort((a, b) => b[1].length - a[1].length)) console.log(`${group} (${list.length})\n  ${list.join("\n  ")}`);
console.log(`\n${unused.length} of ${keys.length} keys unreached`);
