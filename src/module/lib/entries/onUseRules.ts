/*
 * An on-use macro table (`flags.midi-qol.onUseMacroName` / `onUseMacroParts`: a list of [pass]macro) as the rules that
 * say the same: each line a rule at the pass's point that runs the macro, told the pass and tag it always was. In the
 * table's order, which is the order the macros run in. Pure: the table's lines and the pass names in, rules out.
 */

export interface OnUseLine { macroName: string, option: string }
type Action = { type: string, [key: string]: unknown };
export interface OnUseRule { id: string, on: string | string[], who: { is: "this" | "self" }, do: Action[] }
export interface OnUseConversion { rules: OnUseRule[], problems: string[], /** The lines (by index) the rules stand for; the others stay in the table */ converted: number[] }
export interface OnUsePasses { use: readonly string[], target: readonly string[], /** Old target pass names and what they are now */ renamed?: Readonly<Record<string, string>> }

export const ON_USE_RULE = "onUse.";
/** The event a use's own lines run at, where its on-use macros always ran: onUse.<pass>, onUse.target.<pass> */
export const ON_USE_EVENT = "onUse.";

/** One line as a rule at `on`: its macro told `tag` and `pass` */
export function lineRule(index: number, name: string, on: string | string[], who: "this" | "self", tag: string, pass?: string): OnUseRule {
  return { id: `${ON_USE_RULE}${index}`, on, who: { is: who }, do: [{ type: "macro", name: name.trim() || "ItemMacro", tag, ...(pass ? { pass } : {}) }] };
}

/**
 * The rules for a table. `home`: an item's table is about uses of the item; an actor's about any use by the creature
 * (its use passes) or of it (its target passes). A blank macro name is the item's own macro, as in the table.
 */
export function onUseRules(lines: readonly OnUseLine[], passes: OnUsePasses, home: "item" | "actor"): OnUseConversion {
  const rules: OnUseRule[] = [];
  const problems: string[] = [];
  const converted: number[] = [];
  const byLower = (names: readonly string[]) => new Map(names.map(name => [name.toLowerCase(), name]));
  const usePasses = byLower(passes.use);
  const targetPasses = byLower(passes.target);
  const renamed = new Map(Object.entries(passes.renamed ?? {}).map(([old, now]) => [old.toLowerCase(), now]));
  lines.forEach((line, index) => {
    const option = (line.option ?? "").trim();
    const name = (line.macroName ?? "").trim() || "ItemMacro";
    const lower = option.toLowerCase();
    const id = `${ON_USE_RULE}${index}`;
    if (lower === "all") {
      // Every use pass; with no pass given the macro is told the one it runs at
      rules.push({ id, on: passes.use.map(pass => `point:use.${pass}`), who: { is: home === "item" ? "this" : "self" }, do: [{ type: "macro", name, tag: "OnUse" }] });
      converted.push(index);
      if (!(line.macroName ?? "").trim()) rules.at(-1)!.do[0].ownMacro = true;
      return;
    }
    const use = usePasses.get(lower);
    const target = targetPasses.get(lower) ?? targetPasses.get((renamed.get(lower) ?? "").toLowerCase());
    if (use) rules.push({ id, on: `point:use.${use}`, who: { is: home === "item" ? "this" : "self" }, do: [{ type: "macro", name, tag: "OnUse", pass: use }] });
    // Told the name it was stored under: an old spelling stays the macro's macroPass
    else if (target && home === "item") problems.push(`${option}: a target's pass, which an item's table never ran (${name})`);
    else if (target) rules.push({ id, on: `point:target.${target}`, who: { is: "self" }, do: [{ type: "macro", name, tag: "TargetOnUse", pass: option }] });
    else problems.push(`${option || "(no pass)"}: not a pass (${name})`);
    if (rules.at(-1)?.id === id) {
      converted.push(index);
      // No name: the used activity's macro if it has one, else the item's, as in the table
      if (!(line.macroName ?? "").trim()) rules.at(-1)!.do[0].ownMacro = true;
    }
  });
  return { rules, problems, converted };
}

/** The table's text for these lines, as it is stored */
export function onUseText(lines: readonly OnUseLine[]): string {
  return lines.map(line => `[${line.option}]${line.macroName}`).join(",");
}

/** The table's lines from its stored text: "[pass]macro,[pass]macro"; no pass is postActiveEffects */
export function onUseLines(text: string): OnUseLine[] {
  return text.split(",").map(part => part.trim()).filter(Boolean).map(part => {
    const match = /^(?:\[(.*?)\])?(.*)$/.exec(part);
    return { option: match?.[1] ?? "postActiveEffects", macroName: (match?.[2] ?? "").trim() };
  });
}
