import { MODULE_ID } from "../../../midi-qol.js";
import { TARGET_PASSES, USE_PASSES } from "../../steps/usePoints.js";
import { onUseLines, onUseRules, onUseText, type OnUseLine, type OnUseRule } from "./onUseRules.js";
import { givenRulesValue } from "./givenEntries.js";

/*
 * An item's stored on-use macro table kept as rules: the lines that can be said as rules are added to the item's own
 * rules (at the pass's point, the macro told what it always was) and leave the table; the rest stay in it.
 */

/** Passes that are not on-use passes: where the completion hooks are called */
const NOT_ON_USE = new Set(["attackRollComplete", "damageRollComplete", "rollComplete"]);
const PASSES = { use: Object.keys(USE_PASSES).filter(pass => !NOT_ON_USE.has(pass)), target: Object.keys(TARGET_PASSES), renamed: { isPreAttacked: "preAttack" } };

/** The item's stored table, line by line */
export function onUseLinesOf(item: Item.Implementation): OnUseLine[] {
  const text: unknown = (item._source.flags as Record<string, { onUseMacroName?: unknown } | undefined> | undefined)?.[MODULE_ID]?.onUseMacroName;
  return typeof text === "string" ? onUseLines(text) : [];
}

export const onUseLineCount = (item: Item.Implementation): number => onUseLinesOf(item).length;

/** The rules the item's lines would become (ids clear of its own rules'), what stays, and why */
export function onUseConversion(item: Item.Implementation): { entries: OnUseRule[], problems: string[], remaining: OnUseLine[] } {
  const lines = onUseLinesOf(item);
  const { rules, problems, converted } = onUseRules(lines, PASSES, "item");
  const stored: unknown = foundry.utils.getProperty(item, `flags.${MODULE_ID}.entries`);
  const taken = new Set((Array.isArray(stored) ? stored : []).map((entry: { id?: unknown }) => String(entry?.id ?? "")));
  for (const rule of rules) {
    let id = rule.id;
    for (let n = 2; taken.has(id); n++) id = `${rule.id}-${n}`;
    rule.id = id;
    taken.add(id);
  }
  return { entries: rules, problems, remaining: lines.filter((_line, index) => !converted.includes(index)) };
}

/** The lines replaced by rules: the rules added to the item's own, the table left with what couldn't be said */
export async function convertOnUse(item: Item.Implementation): Promise<{ converted: number, problems: string[] }> {
  const { entries, problems, remaining } = onUseConversion(item);
  if (!entries.length) return { converted: 0, problems };
  const stored: unknown = foundry.utils.getProperty(item, `flags.${MODULE_ID}.entries`);
  const update: Record<string, unknown> = {
    [`flags.${MODULE_ID}.entries`]: [...(Array.isArray(stored) ? stored : []), ...entries],
    [`flags.${MODULE_ID}.onUseMacroName`]: remaining.length ? onUseText(remaining) : new foundry.data.operators.ForcedDeletion()
  };
  await item.update(update);
  return { converted: entries.length, problems };
}

export interface FromOnUse {
  rules: OnUseRule[];
  /** The lines that can't be said as rules, and why */
  problems: string[];
  /** An effect change that gives the rules: to the effect's creature, or an enchantment's item; its value rule text, as the effect sheet writes it */
  change: { key: string, type: "add", value: string };
}

/**
 * On-use macro text as the rules that say the same (MidiQOL.entries.fromOnUse), for a module moving off
 * `flags.midi-qol.onUseMacroName`. `text`: a table ("[pass]macro,[pass]macro") or an effect change's value
 * ("macro, pass"). `home`: "item" (the default for a table): rules about uses of the item they are stored on;
 * "actor" (the default for a change's value): about the creature that has them, its uses and what is done to it.
 * `id`: the rules' ids (`<id>`, `<id>.1`...), to keep them apart from another effect's on the same creature.
 * @param text the on-use macro text: a table, or an effect change's value
 * @param options `home`: "item" or "actor", what the rules are about; `id`: the base of the rules' ids
 */
export function rulesFromOnUse(text: string, options: { home?: "item" | "actor", id?: string } = {}): FromOnUse {
  const table = /^\s*\[/.test(text);
  const lines = table ? onUseLines(text) : (() => {
    const [name = "", pass = ""] = text.split(",").map(part => part.trim());
    return [{ option: pass, macroName: name }];
  })();
  const { rules, problems } = onUseRules(lines, PASSES, options.home ?? (table ? "item" : "actor"));
  if (options.id) rules.forEach((rule, index) => { rule.id = index ? `${options.id}.${index}` : options.id!; });
  return { rules, problems, change: { key: `flags.${MODULE_ID}.entries`, type: "add", value: givenRulesValue(rules) } };
}
