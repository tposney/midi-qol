import { MODULE_ID } from "../../../midi-qol.js";
import { TARGET_PASSES, USE_PASSES } from "../../steps/usePoints.js";
import { onUseLines, onUseRules, onUseText, type OnUseLine, type OnUseRule } from "./onUseRules.js";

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
