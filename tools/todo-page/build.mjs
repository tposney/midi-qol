#!/usr/bin/env node
// The midi to-do page: each midi module's TODO.md (the source; edit those) read into one filterable page.
// usage: node tools/todo-page/build.mjs [out.html]   (default: tools/todo-page/todo.html, not committed)
// A TODO.md: "# <module>", "## <section>" headings, "- [ ]" / "- [x]" items (continuation lines indented); "**Decision**"
// marks an item waiting on the maintainer, "*(partly done)*" one under way. A section with no items lists its "###" notes.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const here = path.dirname(new URL(import.meta.url).pathname);
const modulesrc = path.resolve(here, "../../..");
const REPOS = ["midi-qol-next", "midi-qol-world", "midi-qol-content", "midi-qol-editor", "midi-das-hud", "midi-qol-setup-wizard-next"];
const out = process.argv[2] ?? path.join(here, "todo.html");

const git = (repo, ...args) => { try { return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim(); } catch { return ""; } };
/** The file's page on its host (GitHub or GitLab), from the repo's origin and branch */
function webLink(repo) {
  const origin = git(repo, "remote", "get-url", "origin").replace(/^git@([^:]+):/, "https://$1/").replace(/\.git$/, "");
  const branch = git(repo, "branch", "--show-current");
  if (!origin || !branch) return undefined;
  return origin.includes("gitlab") ? `${origin}/-/blob/${branch}/TODO.md` : `${origin}/blob/${branch}/TODO.md`;
}

function parse(text) {
  const lines = text.split("\n");
  const doc = { title: "", sections: [] };
  let section, item, note = [], sub;
  const flushNote = () => { if (section && note.length && !section.note && !section.items.length) section.note = note.join(" ").trim(); note = []; };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    let m;
    if ((m = /^# (.+)/.exec(line))) { doc.title = m[1]; continue; }
    if ((m = /^## (.+)/.exec(line))) { flushNote(); section = { title: m[1], note: "", items: [], subs: [] }; doc.sections.push(section); item = sub = undefined; continue; }
    if (!section) continue;
    if ((m = /^### (.+)/.exec(line))) { item = undefined; sub = { title: m[1], text: [] }; section.subs.push(sub); continue; }
    if ((m = /^- \[( |x|X)\] (.*)/.exec(line))) { flushNote(); sub = undefined; item = { done: m[1] !== " ", text: m[2] }; section.items.push(item); continue; }
    if (item && /^ {2,}\S/.test(line)) { item.text += " " + line.trim(); continue; }
    if (!line) { item = undefined; flushNote(); continue; }
    if (sub) { sub.text.push(line); continue; }
    if (!item && !line.startsWith("- ")) note.push(line);
  }
  flushNote();
  return doc;
}

function status(item) {
  if (item.done) return "done";
  if (/\*\*Decision\*\*/.test(item.text)) return "wait";
  if (/\*\(partly done\)\*/.test(item.text)) return "part";
  return "todo";
}

const modules = [];
for (const name of REPOS) {
  const repo = path.join(modulesrc, name);
  const file = path.join(repo, "TODO.md");
  if (!fs.existsSync(file)) continue;
  const doc = parse(fs.readFileSync(file, "utf8"));
  const sections = doc.sections.map(s => ({
    title: s.title, note: s.note,
    items: s.items.length ? s.items.map(i => ({ s: status(i), t: i.text.replace(/\*\*Decision\*\*:?\s*/, "").replace(/\s*\*\(partly done\)\*:?/, ":") }))
      // A section of notes ("Older notes"): each ### a to-do, its first paragraph the detail
      : s.subs.map(sub => ({ s: "todo", t: `**${sub.title}**: ${sub.text.filter(l => !/^-{3,}$/.test(l)).slice(0, 4).join(" ")}` }))
  })).filter(s => s.items.length);
  const changed = git(repo, "log", "-1", "--format=%cs", "--", "TODO.md");
  modules.push({ id: name, title: doc.title.replace(/ to-do$/i, ""), link: webLink(repo), changed: changed || "not committed", sections });
}

const template = fs.readFileSync(path.join(here, "template.html"), "utf8");
const data = { built: new Date().toISOString().slice(0, 10), modules };
fs.writeFileSync(out, template.replace("/*DATA*/null", JSON.stringify(data).replace(/</g, "\\u003c")));
console.log(`${out}: ${modules.length} modules, ${modules.reduce((n, m) => n + m.sections.reduce((k, s) => k + s.items.length, 0), 0)} items`);
