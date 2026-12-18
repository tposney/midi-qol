/*
 * Rule text: rules as people read and write them. Written with unquoted keys where a key is a plain name
 * (`{ id: "halt", on: "hit", do: [...] }`), short objects and lists on one line; read from that, or from strict JSON,
 * with single-quoted strings, trailing commas and comments allowed. What is stored doesn't change: rules are objects
 * on their documents (an effect change's value is this text). A parser, never eval: players may type it. Pure.
 */

const PLAIN_KEY = /^[A-Za-z_$][\w$]*$/;

export interface RuleTextOptions {
  /** Spaces per level (default 2) */
  indent?: number;
  /** An object or list that fits in this many characters (with its indent) stays on one line (default 100; Infinity: all on one line) */
  width?: number;
}

/**
 * A value as rule text: plain-name keys without quotes, strings in double quotes, what fits on a line on one line
 * @param value the rule, rules or any part of one (JSON-safe; undefined members are left out, as JSON does)
 * @param options indent and line width
 */
export function formatRuleText(value: unknown, options: RuleTextOptions = {}): string {
  const indent = options.indent ?? 2;
  const width = options.width ?? 100;
  const json = JSON.stringify(value);
  if (json === undefined) return "";
  const plain: unknown = JSON.parse(json);
  const key = (k: string) => PLAIN_KEY.test(k) ? k : JSON.stringify(k);
  const inline = (v: unknown): string => {
    if (Array.isArray(v)) return v.length ? `[${v.map(inline).join(", ")}]` : "[]";
    if (v && typeof v === "object") {
      const members = Object.entries(v);
      return members.length ? `{ ${members.map(([k, m]) => `${key(k)}: ${inline(m)}`).join(", ")} }` : "{}";
    }
    return JSON.stringify(v);
  };
  const block = (v: unknown, depth: number, lead: number): string => {
    const one = inline(v);
    if (!v || typeof v !== "object" || lead + one.length <= width) return one;
    const pad = " ".repeat((depth + 1) * indent);
    const close = " ".repeat(depth * indent);
    if (Array.isArray(v)) return `[\n${v.map(m => pad + block(m, depth + 1, pad.length)).join(",\n")}\n${close}]`;
    const members = Object.entries(v).map(([k, m]) => {
      const head = `${pad}${key(k)}: `;
      return head + block(m, depth + 1, head.length);
    });
    return `{\n${members.join(",\n")}\n${close}}`;
  };
  return block(plain, 0, 0);
}

/**
 * Rule text read back: strict JSON, or with unquoted keys, single-quoted strings, trailing commas and comments
 * (`//`, `/* *\/`). Throws a SyntaxError naming the line and column, with the character `offset`.
 * @param text the text
 */
export function parseRuleText(text: string): unknown {
  // Most stored text is strict JSON (and is read during data preparation): the native reader first
  try { return JSON.parse(text) as unknown; } catch { /* rule text */ }
  let at = 0;
  const fail = (what: string): never => {
    const before = text.slice(0, at);
    const line = before.split("\n").length;
    const column = at - before.lastIndexOf("\n");
    throw Object.assign(new SyntaxError(`${what} at line ${line}, column ${column}`), { offset: at });
  };
  const space = () => {
    for (;;) {
      while (at < text.length && /\s/.test(text[at])) at++;
      if (text.startsWith("//", at)) {
        const end = text.indexOf("\n", at);
        at = end < 0 ? text.length : end + 1;
      } else if (text.startsWith("/*", at)) {
        const end = text.indexOf("*/", at + 2);
        if (end < 0) fail("Unclosed comment");
        at = end + 2;
      } else return;
    }
  };
  const ESCAPES: Record<string, string> = { "\"": "\"", "'": "'", "\\": "\\", "/": "/", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t" };
  const string = (): string => {
    const quote = text[at++];
    let out = "";
    while (at < text.length && text[at] !== quote) {
      const c = text[at++];
      if (c === "\n") fail("Unclosed string");
      if (c !== "\\") { out += c; continue; }
      const e = text[at++];
      if (e === "u") {
        const hex = text.slice(at, at + 4);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail("Bad \\u escape");
        out += String.fromCharCode(parseInt(hex, 16));
        at += 4;
      } else if (e in ESCAPES) out += ESCAPES[e];
      else fail(`Bad escape \\${e ?? ""}`);
    }
    if (text[at] !== quote) fail("Unclosed string");
    at++;
    return out;
  };
  const word = (): string => {
    const match = /^[A-Za-z_$][\w$]*/.exec(text.slice(at));
    if (!match) fail(`Unexpected ${text[at] === undefined ? "end of text" : JSON.stringify(text[at])}`);
    at += match![0].length;
    return match![0];
  };
  const value = (): unknown => {
    space();
    const c = text[at];
    if (c === "{") {
      at++;
      const out: Record<string, unknown> = {};
      for (;;) {
        space();
        if (text[at] === "}") { at++; return out; }
        const k = text[at] === "\"" || text[at] === "'" ? string() : /[0-9]/.test(text[at] ?? "") ? String(number()) : word();
        space();
        if (text[at] !== ":") fail(`Expected ":" after ${JSON.stringify(k)}`);
        at++;
        out[k] = value();
        space();
        if (text[at] === ",") { at++; continue; }
        if (text[at] === "}") { at++; return out; }
        fail(`Expected "," or "}"`);
      }
    }
    if (c === "[") {
      at++;
      const out: unknown[] = [];
      for (;;) {
        space();
        if (text[at] === "]") { at++; return out; }
        out.push(value());
        space();
        if (text[at] === ",") { at++; continue; }
        if (text[at] === "]") { at++; return out; }
        fail(`Expected "," or "]"`);
      }
    }
    if (c === "\"" || c === "'") return string();
    if (c === "-" || c === "+" || c === "." || /[0-9]/.test(c ?? "")) return number();
    const start = at;
    const w = word();
    if (w === "true") return true;
    if (w === "false") return false;
    if (w === "null") return null;
    at = start;
    return fail(`Unexpected ${JSON.stringify(w)} (a text value needs quotes)`);
  };
  const number = (): number => {
    const match = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(text.slice(at));
    if (!match) fail("Bad number");
    at += match![0].length;
    return Number(match![0]);
  };
  const result = value();
  space();
  if (at < text.length) fail(`Unexpected ${JSON.stringify(text[at])} after the end`);
  return result;
}
