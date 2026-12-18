// Generates docs/api/ from the source: MidiQOL's members with their signatures and doc comments (the
// TypeScript checker, from `var MidiQOL` in globals.ts), midi's hooks (the Hooks interface in globals.ts), and what is
// registered by name with a description (facts, points, services, rule events, rule actions, tags).
// Names with no comment are listed in missing-comments.md. `node tools/apiReference.mjs --check` fails if a page is stale.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import esbuild from "esbuild";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const surface = JSON.parse(fs.readFileSync(path.join(root, "docs", "surface.json"), "utf8"));
// A description or label may be a lang key: the reference gives the English text
const lang = new Map([...fs.readFileSync(path.join(root, "lang", "en.json"), "utf8").matchAll(/^  "((?:[^"\\]|\\.)+)":\s*"((?:[^"\\]|\\.)*)",?\s*$/gm)].map(m => [m[1], JSON.parse(`"${m[2]}"`)]));
const english = text => typeof text === "string" && lang.has(text) ? lang.get(text) : text;

const configPath = path.join(root, "tsconfig.json");
const parsed = ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, root);
const program = ts.createProgram({ rootNames: parsed.fileNames, options: { ...parsed.options, noEmit: true } });
const checker = program.getTypeChecker();
const srcDir = path.join(root, "src") + path.sep;
const sources = program.getSourceFiles().filter(f => f.fileName.startsWith(srcDir));

const MAX_TYPE = 140;
const oneLine = text => text.replace(/\s+/g, " ").trim();
const short = text => { const t = oneLine(text); return t.length > MAX_TYPE ? `${t.slice(0, MAX_TYPE - 1)}…` : t; };
const cell = text => oneLine(text).replace(/\|/g, "\\|");
const code = text => text ? `\`${oneLine(text).replace(/`/g, "'")}\`` : "";
const where = node => {
  if (!node) return "";
  const file = node.getSourceFile();
  if (!file.fileName.startsWith(srcDir)) return "";
  return `${path.relative(srcDir, file.fileName)}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
};
const docOf = symbol => symbol ? oneLine(ts.displayPartsToString(symbol.getDocumentationComment(checker))) : "";
const tagOf = (symbol, name) => symbol?.getJsDocTags(checker).find(tag => tag.name === name);
const unalias = symbol => symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;

/** What a member of an API object stands for: the declaration its value names (a shorthand, an identifier, a.b) */
function targetOf(prop) {
  const decl = prop.valueDeclaration ?? prop.declarations?.[0];
  if (!decl) return undefined;
  if (ts.isShorthandPropertyAssignment(decl)) return unalias(checker.getShorthandAssignmentValueSymbol(decl));
  if (ts.isPropertyAssignment(decl) && (ts.isIdentifier(decl.initializer) || ts.isPropertyAccessExpression(decl.initializer)))
    return unalias(checker.getSymbolAtLocation(decl.initializer));
  return undefined;
}

/** A deprecation written in the member's own body: deprecation("...", { until }) */
function inlineDeprecation(decl) {
  if (!decl) return undefined;
  // A wrapper written in place, or an accessor: a method that warns about one of its options is not itself deprecated
  const body = ts.isPropertyAssignment(decl) && (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer)) ? decl.initializer
    : ts.isGetAccessorDeclaration(decl) || ts.isSetAccessorDeclaration(decl) ? decl : undefined;
  const text = body?.getText() ?? "";
  if (!/\bdeprecation\(/.test(text)) return undefined;
  const until = /until:\s*["']([\d.]+)["']/.exec(text)?.[1];
  return until ? `until ${until}` : "yes";
}

/** A doc comment's @param texts by parameter name, and its @returns text */
function tagTexts(symbol) {
  const params = new Map();
  let returns = "";
  for (const tag of symbol?.getJsDocTags(checker) ?? []) {
    const text = oneLine(ts.displayPartsToString(tag.text));
    if (tag.name === "param") { const [name, ...rest] = text.split(" "); params.set(name, rest.join(" ").replace(/^- /, "")); }
    else if (tag.name === "returns" || tag.name === "return") returns = text;
  }
  return { params, returns };
}

function signature(name, type, decl, tags) {
  const calls = type.getCallSignatures();
  if (!calls.length) return undefined;
  const sig = calls[calls.length - 1];
  const params = sig.getParameters().map(p => {
    const pDecl = p.valueDeclaration;
    const isParam = pDecl && ts.isParameter(pDecl);
    // The type as written, when it is: the checker's expansion of a Foundry type runs to hundreds of characters
    const written = isParam && pDecl.type ? pDecl.type.getText() : checker.typeToString(checker.getTypeOfSymbolAtLocation(p, decl));
    // A destructured parameter has no name of its own
    const pName = p.name.startsWith("__") ? "options" : p.name;
    return { name: pName, type: oneLine(written), optional: !!(isParam && (pDecl.questionToken || pDecl.initializer)), rest: !!(isParam && pDecl.dotDotDotToken),
      initial: isParam && pDecl.initializer ? short(pDecl.initializer.getText()) : "", doc: tags?.params.get(p.name) ?? tags?.params.get(pName) ?? "" };
  });
  const sigDecl = sig.getDeclaration();
  const returns = oneLine(sigDecl?.type ? sigDecl.type.getText() : checker.typeToString(sig.getReturnType()));
  const text = `${name}(${params.map(p => `${p.rest ? "..." : ""}${p.name}${p.optional ? "?" : ""}: ${p.type}`).join(", ")}): ${returns}`;
  return { text: short(text) + (calls.length > 1 ? ` (+${calls.length - 1} overloads)` : ""), full: text, params, returns, overloads: calls.length - 1 };
}

const isClass = type => type.getConstructSignatures().length > 0;

/** An object written as a set of functions and values (not a class instance, a Map, an array): its members are the API */
function isNamespace(type, target, decl) {
  if (type.getCallSignatures().length || isClass(type)) return false;
  if (!(type.flags & ts.TypeFlags.Object) || checker.isArrayType(type) || checker.isTupleType(type)) return false;
  const props = type.getProperties();
  if (!props.length) return false;
  const symbol = type.getSymbol();
  if (symbol && !(symbol.flags & (ts.SymbolFlags.ObjectLiteral | ts.SymbolFlags.TypeLiteral))) return false;
  return props.some(p => checker.getTypeOfSymbolAtLocation(p, decl).getCallSignatures().length > 0);
}

const missing = [];
/** The MidiQOL members with no description, with where each is defined (a work list) */
const missingMembers = [];
/** What is slated for removal: named on its own page, described nowhere (docs/Deprecations-*.md is the reference) */
const deprecatedNames = [];
const STATE_METHOD = /^WorkflowState_/;
/** Functions whose parameters have no @param text: name, source, the parameters lacking it, whether the function is described */
const missingParams = [];
const noteParams = e => { const lacking = (e.sig?.params ?? []).filter(p => !p.doc).map(p => p.name); if (lacking.length) missingParams.push({ name: e.name, source: e.source, lacking, described: !!e.doc }); };
const counts = {};
const count = (section, documented) => { const c = counts[section] ??= { total: 0, documented: 0 }; c.total++; if (documented) c.documented++; };

function describe(prop, at, prefix) {
  const decl = prop.valueDeclaration ?? prop.declarations?.[0] ?? at;
  const target = targetOf(prop);
  const targetDecl = target?.valueDeclaration ?? target?.declarations?.[0];
  const type = checker.getTypeOfSymbolAtLocation(prop, decl);
  const doc = docOf(prop) || docOf(target);
  const deprecated = tagOf(prop, "deprecated") ?? tagOf(target, "deprecated");
  const dep = deprecated ? oneLine(ts.displayPartsToString(deprecated.text)) || "yes" : inlineDeprecation(decl);
  const name = `${prefix}${prop.name}`;
  const kind = isClass(type) ? "class" : type.getCallSignatures().length ? "function" : isNamespace(type, target, decl) ? "namespace" : "value";
  // The description may be on the API's property and the @param lines on the function it names: both are read
  const own = tagTexts(prop), named = tagTexts(target);
  const tags = { params: new Map([...named.params, ...own.params]), returns: own.returns || named.returns };
  const sig = kind === "function" ? signature(prop.name, type, decl, tags) : undefined;
  const entry = { name, local: prop.name, kind, doc, dep, type, decl, target, sig, returnsDoc: tags.returns, source: where(targetDecl) || where(decl),
    text: sig ? sig.text : kind === "class" ? `class ${target?.name ?? prop.name}` : short(checker.typeToString(type)) };
  if (!entry.dep) noteParams(entry);
  return entry;
}

const noted = entry => { noteParams(entry); return entry; };
const classDeclOf = entry => (entry.target?.declarations ?? []).find(d => ts.isClassDeclaration(d) || ts.isClassExpression(d));
/** The class a class extends, as written */
const extendsOf = entry => classDeclOf(entry)?.heritageClauses?.find(h => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]?.expression.getText();

/** A class's own public members (declared in midi's source): what an instance offers */
function classMembers(entry) {
  const construct = entry.type.getConstructSignatures()[0];
  const instance = construct?.getReturnType();
  if (!instance) return [];
  const classDecl = classDeclOf(entry);
  const members = [];
  const own = [...instance.getProperties().map(prop => ({ prop, isStatic: false })), ...entry.type.getProperties().filter(prop => prop.name !== "prototype").map(prop => ({ prop, isStatic: true }))];
  for (const { prop, isStatic } of own.sort((a, b) => Number(b.isStatic) - Number(a.isStatic) || a.prop.name.localeCompare(b.prop.name))) {
    const decl = prop.valueDeclaration ?? prop.declarations?.[0];
    if (!decl || !decl.getSourceFile().fileName.startsWith(srcDir)) continue;
    // Its own members only: what it inherits is on the class it extends
    if (classDecl && decl.parent !== classDecl) continue;
    if (prop.name.startsWith("_") || prop.name.startsWith("#")) continue;
    const flags = ts.getCombinedModifierFlags(decl);
    if (flags & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) continue;
    const type = checker.getTypeOfSymbolAtLocation(prop, decl);
    const tags = tagTexts(prop);
    const sig = type.getCallSignatures().length && (ts.isMethodDeclaration(decl) || ts.isMethodSignature(decl)) ? signature(prop.name, type, decl, tags) : undefined;
    const deprecated = tagOf(prop, "deprecated");
    const gone = deprecated ? oneLine(ts.displayPartsToString(deprecated.text)) || "yes" : STATE_METHOD.test(prop.name) ? "a step's forwarder for old callers: registered steps" : inlineDeprecation(decl);
    if (gone) { deprecatedNames.push({ name: `MidiQOL.${entry.name}${isStatic ? "." : "#"}${prop.name}`, note: gone, source: where(decl) }); continue; }
    members.push(noted({ name: `${entry.name}${isStatic ? "." : "#"}${prop.name}`, local: isStatic ? `static ${prop.name}` : prop.name, kind: sig ? "function" : "value", doc: docOf(prop), sig, returnsDoc: tags.returns,
      dep: deprecated ? oneLine(ts.displayPartsToString(deprecated.text)) || "yes" : inlineDeprecation(decl), source: where(decl),
      text: sig ? sig.text : short(decl.type ? decl.type.getText() : checker.typeToString(type)) }));
  }
  return members;
}

// ---- MidiQOL
const globals = sources.find(f => f.fileName === path.join(srcDir, "globals.ts"));
let midiDecl;
ts.forEachChild(globals, function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText() === "MidiQOL") midiDecl = node;
  else ts.forEachChild(node, visit);
});
if (!midiDecl) { console.error("globals.ts: var MidiQOL not found"); process.exit(1); }
const midiType = checker.getTypeAtLocation(midiDecl);

const namespaces = [], functions = [], classes = [], values = [];
function collect(type, at, prefix, depth, into) {
  for (const prop of [...type.getProperties()].sort((a, b) => a.name.localeCompare(b.name))) {
    if (prop.name.startsWith("_") || prop.name.startsWith("#")) continue;
    const entry = describe(prop, at, prefix);
    if (entry.dep) { deprecatedNames.push({ name: `MidiQOL.${entry.name}`, note: entry.dep, source: entry.source }); continue; }
    const section = prefix || "MidiQOL.";
    if (entry.kind === "namespace" && depth < 2) {
      const members = [];
      collect(entry.type, entry.decl, `${entry.name}.`, depth + 1, members);
      (depth === 0 ? namespaces : into.nested ??= []).push({ ...entry, members });
      if (!entry.doc) { missing.push(`MidiQOL.${entry.name} (namespace)`); missingMembers.push({ name: entry.name, kind: "namespace", source: entry.source, depth }); }
      count("MidiQOL namespaces", !!entry.doc);
      continue;
    }
    count(depth === 0 ? "MidiQOL top-level members" : "MidiQOL namespace members", !!entry.doc);
    if (!entry.doc) { missing.push(`MidiQOL.${entry.name}`); missingMembers.push({ name: entry.name, kind: entry.kind, source: entry.source, depth, params: (entry.sig?.params ?? []).map(p => p.name) }); }
    if (depth === 0) (entry.kind === "function" ? functions : entry.kind === "class" ? classes : values).push(entry);
    else into.push(entry);
    void section;
  }
}
collect(midiType, midiDecl, "", 0, []);

// ---- Registered by name
function stringOf(node) {
  if (!node) return undefined;
  if (ts.isStringLiteralLike(node)) return node.text;
  const type = checker.getTypeAtLocation(node);
  return type.isStringLiteral() ? type.value : undefined;
}
function propertyString(node, names) {
  if (!node || !ts.isObjectLiteralExpression(node)) return undefined;
  for (const p of node.properties) if (ts.isPropertyAssignment(p) && names.includes(p.name.getText())) return stringOf(p.initializer);
  return undefined;
}
/** The first string literal anywhere in a node (a tag built by a helper: target("Creature type", ...)) */
function firstString(node) {
  let found;
  (function visit(n) { if (found !== undefined) return; if (ts.isStringLiteralLike(n)) found = n.text; else ts.forEachChild(n, visit); })(node);
  return found;
}

/** A doc comment just above a call (an action registered with an inline handler) */
function callDoc(node, file) {
  const statement = ts.isExpressionStatement(node.parent) ? node.parent : node;
  const comment = (ts.getLeadingCommentRanges(file.text, statement.getFullStart()) ?? []).filter(r => file.text.startsWith("/**", r.pos)).at(-1);
  return comment ? oneLine(file.text.slice(comment.pos + 3, comment.end - 2).split("\n").map(line => line.replace(/^\s*\* ?/, "")).join("\n")) : "";
}

const registered = { defineFact: new Map(), definePoint: new Map(), defineService: new Map(), registerEvent: new Map(), registerAction: new Map(), registerTag: new Map() };
for (const file of sources) {
  ts.forEachChild(file, function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text in registered) {
      const fn = node.expression.text;
      const id = stringOf(node.arguments[0]);
      if (id) {
        const second = node.arguments[1];
        let text;
        if (fn === "defineFact" || fn === "definePoint") text = stringOf(second);
        else if (fn === "defineService") text = english(propertyString(second, ["description"]));
        else if (fn === "registerEvent") text = propertyString(second, ["label", "description"]);
        else if (fn === "registerTag") text = propertyString(second, ["label"]) ?? (second && !ts.isObjectLiteralExpression(second) ? firstString(second) : undefined);
        else if (fn === "registerAction" && second) {
          // An action's handler: its own comment, or the comment on the function it names
          const symbol = ts.isIdentifier(second) ? unalias(checker.getSymbolAtLocation(second)) : undefined;
          text = docOf(symbol) || callDoc(node, file);
        }
        const roles = (fn === "defineFact" || fn === "definePoint") && node.arguments[2] ? propertyString(node.arguments[2], []) : undefined;
        void roles;
        if (!registered[fn].has(id) || (text && !registered[fn].get(id).text)) registered[fn].set(id, { id, text: text ?? "", source: where(node) });
      }
    }
    ts.forEachChild(node, visit);
  });
}

// ---- Hooks
let hooksInterface;
ts.forEachChild(globals, function visit(node) {
  if (!hooksInterface && (ts.isInterfaceDeclaration(node) || ts.isTypeLiteralNode(node)) && node.members.some(m => m.name && stringOf(m.name) === "midi-qol.setup")) hooksInterface = node;
  else ts.forEachChild(node, visit);
});
const typedHooks = new Map();
for (const member of hooksInterface?.members ?? []) {
  const name = member.name && (stringOf(member.name) ?? member.name.getText());
  if (!name?.startsWith("midi-qol.")) continue;
  const symbol = checker.getSymbolAtLocation(member.name);
  typedHooks.set(name, { id: name, text: docOf(symbol), sig: member.type ? short(member.type.getText()) : "", source: where(member) });
}

// ---- Output: pages laid out as Foundry's API reference is (TypeDoc): an index by kind, a page per namespace and
// class, each member with its signature, description, parameters, what it returns and where it is defined.
const pages = new Map();
const slug = name => name.replace(/[^A-Za-z0-9]+/g, "-");
const dep = e => e.dep ? `**Deprecated (${e.dep}).** ` : "";
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map(r => `| ${r.map(c => cell(c ?? "")).join(" | ")} |`), ""];
const header = (title, crumbs) => [`# ${title}`, "", crumbs, ""];
const GENERATED = "Generated by `npm run api` from the source's types and doc comments. Do not edit: change the comment in the source and regenerate.";

/** One member, as TypeDoc lays it out */
function member(e, level = "###") {
  const lines = [`${level} ${e.local}`, ""];
  lines.push("```ts", e.sig ? e.sig.full : `${e.local}: ${e.text}`, "```", "");
  lines.push(dep(e) + (e.doc || "*No comment in the source.*"), "");
  if (e.sig?.params.length) {
    lines.push("**Parameters**", "", ...table(["Name", "Type", "Description"], e.sig.params.map(p =>
      [code(`${p.rest ? "..." : ""}${p.name}${p.optional ? "?" : ""}`), code(short(p.type)), [p.doc, p.initial ? `Default ${code(p.initial)}` : ""].filter(Boolean).join(". ")])));
  }
  if (e.sig) lines.push(`**Returns** ${code(short(e.sig.returns))}${e.returnsDoc ? `: ${e.returnsDoc}` : ""}`, "");
  if (e.sig?.overloads) lines.push(`${e.sig.overloads} more overload${e.sig.overloads > 1 ? "s" : ""} in the source.`, "");
  if (e.source) lines.push(`Defined in ${code(e.source)}`, "");
  return lines;
}
const indexRows = members => table(["Name", "Summary"], members.map(e => [`[${e.local}](#${e.local.toLowerCase().replace(/ /g, "-")})`, dep(e) + (e.doc ? e.doc.split(/(?<=\.)\s/)[0] : "*no comment*")]));

function namespacePage(ns, up) {
  const lines = header(`MidiQOL.${ns.name}`, `[midi-qol API](${up}README.md) / Namespaces / ${ns.name}`);
  lines.push(dep(ns) + (ns.doc || "*No comment in the source.*"), "");
  if (ns.source) lines.push(`Defined in ${code(ns.source)}`, "");
  const nested = ns.members.nested ?? [];
  if (nested.length) lines.push("## Namespaces", "", ...table(["Name", "Summary"], nested.map(n => [`[${n.local}](${slug(n.name)}.md)`, n.doc || "*no comment*"])));
  const fns = ns.members.filter(e => e.kind === "function"), others = ns.members.filter(e => e.kind !== "function");
  if (ns.members.length) lines.push("## Index", "", ...indexRows(ns.members));
  if (fns.length) lines.push("## Functions", "", ...fns.flatMap(e => member(e)));
  if (others.length) lines.push("## Variables", "", ...others.flatMap(e => member(e)));
  pages.set(`namespaces/${slug(ns.name)}.md`, lines);
  for (const inner of nested) namespacePage(inner, up);
}
for (const ns of namespaces) namespacePage(ns, "../");

const seenClasses = new Map();
for (const cls of classes) {
  // A second name for a class already listed
  const same = cls.target && seenClasses.get(cls.target);
  if (same) { cls.aliasOf = same; continue; }
  if (cls.target) seenClasses.set(cls.target, cls);
  const members = classMembers(cls);
  for (const m of members) { count("Class members", !!m.doc); if (!m.doc) missing.push(`MidiQOL.${m.name}`); }
  cls.members = members;
  const lines = header(`Class ${cls.name}`, `[midi-qol API](../README.md) / Classes / ${cls.name}`);
  lines.push(dep(cls) + (cls.doc || "*No comment in the source.*"), "");
  const base = extendsOf(cls);
  if (base) lines.push(`Extends ${code(base)}: only its own members are listed here.`, "");
  if (cls.source) lines.push(`Defined in ${code(cls.source)}`, "");
  const methods = members.filter(e => e.kind === "function"), props = members.filter(e => e.kind !== "function");
  if (members.length) lines.push("## Index", "", ...indexRows(members));
  if (props.length) lines.push("## Properties and accessors", "", ...props.flatMap(e => member(e)));
  if (methods.length) lines.push("## Methods", "", ...methods.flatMap(e => member(e)));
  pages.set(`classes/${slug(cls.name)}.md`, lines);
}

pages.set("functions.md", [...header("MidiQOL functions", "[midi-qol API](README.md) / Functions"), "## Index", "", ...indexRows(functions), "## Functions", "", ...functions.flatMap(e => member(e))]);
pages.set("variables.md", [...header("MidiQOL variables", "[midi-qol API](README.md) / Variables"), "## Index", "", ...indexRows(values), "## Variables", "", ...values.flatMap(e => member(e))]);

function registry(file, title, section, fn, names, intro) {
  const found = registered[fn];
  const ids = [...new Set([...(names ?? []), ...found.keys()])].sort((a, b) => a.localeCompare(b));
  pages.set(file, [...header(title, `[midi-qol API](README.md) / ${title}`), intro, "", ...table(["Id", "Description", "Defined in"], ids.map(id => {
    const entry = found.get(id);
    count(section, !!entry?.text);
    if (!entry?.text) missing.push(`${section}: ${id}`);
    return [code(id), entry?.text || "*no description*", entry?.source ?? ""];
  }))]);
}
registry("facts.md", "Facts", "Facts", "defineFact", undefined, "Raised once after something happened; a handler can't change or cancel it. `MidiQOL.facts.register(id, handlerId, handler)`; `MidiQOL.facts.list()` at run time.");
registry("points.md", "Points", "Points", "definePoint", undefined, "Named places to step in before something happens. `MidiQOL.interception.register(id, handlerId, handler, { priority })`; `MidiQOL.interception.list()` at run time. A use's passes (`use.<pass>`, `target.<pass>`) are declared from a table and are not listed here.");
registry("services.md", "Services", "Services", "defineService", surface.services, "Replaceable or extendable parts of midi. `MidiQOL.services.register(serviceId, providerId, provider)`, `wrap`, `list()`.");
registry("rule-events.md", "Rule events", "Rule events", "registerEvent", surface.entryEvents, "What a rule's `on` may name, besides `point:<id>` and `fact:<id>`.");
// What each event gives its rules (lib/entries/eventFields.ts, pure): bundled and read as it runs
const fieldsModule = esbuild.buildSync({ entryPoints: [path.join(root, "src", "module", "lib", "entries", "eventFields.ts")], bundle: true, format: "esm", write: false, platform: "neutral" });
const { MIDI_EVENT_FIELDS } = await import(`data:text/javascript;base64,${Buffer.from(fieldsModule.outputFiles[0].text).toString("base64")}`);
/** The per-event table (also written into the wiki's Rules page between its event-fields markers: tools/wikiEventFields.mjs) */
export const eventFieldLines = [
  "## What each event gives its rules", "",
  "`source` does what the event is about, `target` is who it is done to or happens to; either is absent where the event has none (never `self` by default). Everywhere: `self`, `origin`, `config`, `counts`, `entry`, `choices`, `takenSinceTurn`, `self.economy`. A use's `use`, `targets`, `outcomes`, `rolls`, `tags.use.*` and `tags.result.*` only where it says so; `tags.target.*` read the target, with or without a use.", "",
  ...table(["Event", "source", "target", "event.*", "Use"], Object.entries(MIDI_EVENT_FIELDS).sort(([a], [b]) => a.localeCompare(b)).map(([id, f]) => [
    code(id), f.source ?? "—", f.target ?? "—",
    Object.entries(f.fields ?? {}).map(([name, what]) => `${code(name)}: ${what}`).join("; ") || "—",
    f.use === true ? "yes" : f.use ?? "no"]))
];
registry("rule-actions.md", "Rule actions", "Rule actions", "registerAction", surface.entryActions, "What a rule's `do` may contain (`type`). The description is the handler's doc comment; an action's fields are in lib/entries/actionModels.ts.");
registry("tags.md", "Tags", "Tags", "registerTag", surface.tags, "Named facts about a use or target that conditions read (`tags.<name>`).");

// The step hooks (pre<Step> / post<Step>, their premades forms) and the three completion hooks are deprecated (steps/stepHooks.ts)
pages.get("rule-events.md").push(...eventFieldLines);

const stepNames = surface.steps.map(id => id.replace(/^midi-qol\./, ""));
const deprecatedHooks = new Set([...stepNames.flatMap(name => [`midi-qol.pre${name}`, `midi-qol.post${name}`, `midi-qol.premades.pre${name}`, `midi-qol.premades.post${name}`]),
  "midi-qol.AttackRollComplete", "midi-qol.DamageRollComplete", "midi-qol.RollComplete"]);
const allHooks = [...new Set([...surface.hooks, ...typedHooks.keys()])].sort((a, b) => a.localeCompare(b));
for (const id of allHooks) if (deprecatedHooks.has(id)) deprecatedNames.push({ name: `Hook ${id}`, note: "the point use.<pass> (steps/stepHooks.ts)", source: typedHooks.get(id)?.source ?? "" });
pages.set("hooks.md", [...header("Hooks", "[midi-qol API](README.md) / Hooks"), "midi's `midi-qol.*` hooks that are not deprecated. Arguments are given for those typed in globals.ts.", "",
  ...table(["Hook", "Arguments", "Description", "Defined in"], allHooks.filter(id => !deprecatedHooks.has(id)).map(id => {
    const hook = typedHooks.get(id);
    count("Hooks", !!hook?.text);
    if (!hook) missing.push(`Hook (not typed in globals.ts): ${id}`); else if (!hook.text) missing.push(`Hook: ${id}`);
    return [code(id), code(hook?.sig ?? ""), hook?.text || (hook ? "*no comment*" : "*not typed*"), hook?.source ?? ""];
  }))]);

const paramRows = list => table(["Function", "Parameters without @param", "Defined in"], list.map(m => [code(`MidiQOL.${m.name}`), m.lacking.join(", "), m.source]));
pages.set("deprecated.md", [...header("Deprecated", "[midi-qol API](README.md) / Deprecated"),
  `${deprecatedNames.length} names are slated for removal and are not described in this reference. What replaces each and the release that removes it: docs/Deprecations-2026-12-03.md.`, "",
  ...table(["Name", "Note in the source", "Defined in"], deprecatedNames.sort((a, b) => a.name.localeCompare(b.name)).map(d => [code(d.name), d.note === "yes" ? "" : d.note, d.source]))]);
pages.set("missing-comments.md", [...header("Missing comments", "[midi-qol API](README.md) / Missing comments"), `${missing.length} names have no description in the source.`, "", ...missing.map(name => `- ${name}`), "",
  "## Parameters without @param", "", `${missingParams.filter(m => m.described).length} described functions have a parameter with no @param text; ${missingParams.filter(m => !m.described).length} more are functions with no description at all.`, "",
  "### Described functions", "", ...paramRows(missingParams.filter(m => m.described)), "### Functions with no description", "", ...paramRows(missingParams.filter(m => !m.described))]);
fs.mkdirSync(path.join(root, "tools", ".cache"), { recursive: true });
if (process.argv.includes("--json")) fs.writeFileSync(path.join(root, "tools", ".cache", "apiMissing.json"), JSON.stringify({ missing, missingParams, deprecatedNames, missingMembers }, null, 1));

const link = (label, file, note) => [`[${label}](${file})`, note];
const flat = list => list.flatMap(ns => [ns, ...(ns.members.nested ?? [])]);
pages.set("README.md", [
  "# midi-qol API reference", "", `${GENERATED} API version ${surface.apiVersion}.`, "",
  "Laid out as Foundry's API reference is: namespaces, classes, functions and variables of `MidiQOL`, then what midi registers by name. A signature is as written in the source.", "",
  "## Namespaces", "", ...table(["Namespace", "Summary"], flat(namespaces).map(ns => [`[MidiQOL.${ns.name}](namespaces/${slug(ns.name)}.md)`, dep(ns) + (ns.doc || "*no comment*")])),
  "## Classes", "", ...table(["Class", "Summary"], classes.map(c => c.aliasOf ? [code(c.name), `The same class as [${c.aliasOf.name}](classes/${slug(c.aliasOf.name)}.md)`] : [`[${c.name}](classes/${slug(c.name)}.md)`, dep(c) + (c.doc || "*no comment*")])),
  "## Functions and variables", "", ...table(["Page", "Contents"], [link("Functions", "functions.md", `${functions.length} functions of MidiQOL`), link("Variables", "variables.md", `${values.length} values of MidiQOL`)]),
  "## Registered by name", "", ...table(["Page", "Contents"], [link("Facts", "facts.md", `${registered.defineFact.size}`), link("Points", "points.md", `${registered.definePoint.size}, besides a use's passes`),
    link("Services", "services.md", `${surface.services.length}`), link("Rule events", "rule-events.md", `${surface.entryEvents.length}`), link("Rule actions", "rule-actions.md", `${surface.entryActions.length}`),
    link("Tags", "tags.md", `${surface.tags.length}`), link("Hooks", "hooks.md", `${allHooks.length - deprecatedNames.filter(d => d.name.startsWith("Hook ")).length}`),
    link("Deprecated", "deprecated.md", `${deprecatedNames.length} names not described here`)]),
  "## Coverage", "", "How many names the source describes. The rest are listed in [Missing comments](missing-comments.md).", "",
  "| Section | Described | Total |", "|---|---|---|", ...Object.entries(counts).map(([section, c]) => `| ${section} | ${c.documented} | ${c.total} |`), ""]);

const outDir = path.join(root, "docs", "api");
const render = lines => lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
const existing = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? existing(path.join(dir, e.name)) : [path.join(dir, e.name)]) : [];
if (process.argv.includes("--check")) {
  const stale = [...pages].filter(([file, lines]) => !fs.existsSync(path.join(outDir, file)) || fs.readFileSync(path.join(outDir, file), "utf8") !== render(lines)).map(([file]) => file);
  const extra = existing(outDir).map(f => path.relative(outDir, f)).filter(f => !pages.has(f));
  if (!stale.length && !extra.length) { console.log("docs/api is up to date"); process.exit(0); }
  console.error(`docs/api is stale: run npm run api (${[...stale, ...extra.map(f => `${f} (no longer generated)`)].slice(0, 8).join(", ")})`);
  process.exit(1);
}
fs.rmSync(outDir, { recursive: true, force: true });
for (const [file, lines] of pages) { fs.mkdirSync(path.dirname(path.join(outDir, file)), { recursive: true }); fs.writeFileSync(path.join(outDir, file), render(lines)); }
console.log(`docs/api: ${pages.size} pages; ${Object.entries(counts).map(([section, c]) => `${section} ${c.documented}/${c.total}`).join(", ")}; ${missing.length} without a description`);
