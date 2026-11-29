// Checks that a change touched comments only: each changed .ts file (against a git ref, default HEAD) is parsed and
// printed by TypeScript without comments, before and after; the two must be identical (formatting is the printer's).
// usage: node tools/comments-only.mjs [ref] [paths...]   exit 1 and the files listed when code changed
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import ts from "typescript";

const [ref = "HEAD", ...paths] = process.argv.slice(2);
const changed = execFileSync("git", ["diff", "--name-only", ref, "--", ...(paths.length ? paths : ["src"])], { encoding: "utf8" })
  .split("\n").filter(f => f.endsWith(".ts"));

const printer = ts.createPrinter({ removeComments: true });
const code = (file, text) => printer.printFile(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS));

const bad = [];
for (const file of changed) {
  let before;
  try { before = execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8", maxBuffer: 64 << 20 }); }
  catch { bad.push(`${file} (not in ${ref})`); continue; }
  if (!fs.existsSync(file)) { bad.push(`${file} (deleted)`); continue; }
  if (code(file, before) !== code(file, fs.readFileSync(file, "utf8"))) bad.push(file);
}
if (bad.length) { console.error(`code changed, not just comments:\n  ${bad.join("\n  ")}`); process.exit(1); }
console.log(`${changed.length} file(s): comments only`);
