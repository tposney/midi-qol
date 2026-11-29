// Runs `tsc --project tsconfig.types.json` to emit .d.ts declarations.
//
// tsc still WRITES the declarations even when it reports errors, and the mixin-factory pattern used
// throughout midi (ApplicationV2 / document subclasses via `function defineX(base){return class extends base{}}`)
// makes fvtt-types emit "inferred type is not portable" diagnostics that cannot be fixed without
// annotating dozens of exports. Those specific codes are tolerated here so the declarations still
// generate cleanly; any OTHER error still fails the build.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// fvtt-types declaration-emit portability noise: not-portable inferred type / anonymous class member / unnameable name.
const TOLERATED = new Set(["TS2742", "TS4094", "TS4023"]);

// Emitted fresh: a declaration left from a module since removed or renamed would ship in @midi-qol/types
fs.rmSync(path.resolve("types"), { recursive: true, force: true });

const binDir = path.resolve("node_modules/.bin");
const res = spawnSync("tsc", ["--project", "tsconfig.types.json"], {
  encoding: "utf8",
  env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ""}` },
  shell: process.platform === "win32",
});

const output = `${res.stdout ?? ""}${res.stderr ?? ""}`;
const errorRe = /error (TS\d+):/;
const realErrors = [];
let tolerated = 0;
for (const line of output.split("\n")) {
  const m = line.match(errorRe);
  if (!m) continue;
  if (TOLERATED.has(m[1])) tolerated++;
  else realErrors.push(line);
}

if (tolerated) console.log(`generate-types: tolerated ${tolerated} known fvtt-types portability errors (${[...TOLERATED].join("/")}).`);

// tsc exiting non-zero without any diagnostic means it crashed (a stack trace, declarations half written)
if (res.status !== 0 && !realErrors.length && !tolerated) {
  console.error(`generate-types: tsc failed without diagnostics (exit ${res.status ?? res.signal}); declarations are incomplete:`);
  console.error(output.split("\n").slice(0, 12).join("\n"));
  process.exit(1);
}

if (realErrors.length) {
  console.error(`generate-types: ${realErrors.length} non-tolerated declaration error(s):`);
  console.error(realErrors.join("\n"));
  process.exit(1);
}

console.log("generate-types: declarations emitted successfully.");
