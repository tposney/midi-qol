import { activeEnchantment } from "./entries/engine.js";
import { onUseLines, type OnUseLine } from "./entries/onUseRules.js";
import { onUseChangeLine } from "../utils.js";
import { deprecation, RELEASES } from "./compatLine.js";

/*
 * On-use macro lines ("[pass]macro"), deprecated for rules: a document's stored `flags.midi-qol.onUseMacroName` and the
 * `flags.midi-qol.onUseMacroName` changes of the effects applying to it (a creature's effects, an item's enchantments).
 * Nothing is prepared or stored for them: they are read here when a use first asks, kept until the document is prepared
 * again, and run as rules (lib/entries/onUseRun.ts).
 */

const ON_USE_KEY = "flags.midi-qol.onUseMacroName";
type Holder = Actor.Implementation | Item.Implementation;
interface OwnMacroActivity { macro?: { command?: string } }

/** A document's lines, read only: which macros a pass runs */
export class OnUseTable {
  constructor(readonly items: readonly OnUseLine[] = []) { }

  /** The macros of a pass, and those of every pass ("all") */
  getMacros(pass: string | undefined): string {
    const lower = (pass ?? "").toLocaleLowerCase();
    return this.items.filter(line => line.macroName.length > 0 && (line.option.toLocaleLowerCase() === lower || line.option === "all")).map(line => line.macroName).toString();
  }

  /** The macros stored under exactly this pass (not "all") */
  getMacrosOnly(pass: string): string {
    const lower = pass.toLocaleLowerCase();
    return this.items.filter(line => line.macroName.length > 0 && line.option.toLocaleLowerCase() === lower).map(line => line.macroName).toString();
  }

  has(pass: string): boolean {
    const lower = pass.toLocaleLowerCase();
    return this.items.some(line => line.option.toLocaleLowerCase() === lower);
  }

  /**
   * A blank macro name is the item's own macro: the used activity's (`activityMacroName`) if it has one, else the
   * item's; with neither the line is dropped
   */
  withOwn(item: Item.Implementation | undefined, activity: OwnMacroActivity | undefined, activityMacroName = "ActivityMacro"): OnUseTable {
    if (!this.items.some(line => !line.macroName.trim())) return this;
    const own = activity?.macro?.command ? activityMacroName : item && globalThis.DAE?.getItemMacroCommand(item) ? "ItemMacro" : undefined;
    return new OnUseTable(this.items.flatMap(line => line.macroName.trim() ? [line] : own ? [{ option: line.option, macroName: own }] : []));
  }

  and(other: OnUseTable): OnUseTable {
    return other.items.length ? new OnUseTable([...this.items, ...other.items]) : this;
  }

  toString(): string {
    return this.items.map(line => `[${line.option}]${line.macroName}`).join(",");
  }
}

const NONE = new OnUseTable();
const tables = new WeakMap<Holder, OnUseTable>();

function read(holder: Holder): OnUseTable {
  const stored: unknown = foundry.utils.getProperty(holder._source, ON_USE_KEY);
  const lines = typeof stored === "string" ? onUseLines(stored) : [];
  const effects = holder instanceof Actor ? holder.appliedEffects : holder.effects.filter(activeEnchantment);
  for (const effect of effects) {
    for (const change of (foundry.utils.getProperty(effect, "system.changes") ?? []) as { key: string, value: unknown }[]) {
      if (change.key !== ON_USE_KEY) continue;
      const line = onUseChangeLine(holder, { value: change.value, effect });
      if (line) lines.push(...onUseLines(line));
    }
  }
  if (!lines.length) return NONE;
  // Once the line reaches 14.22.0 the lines are no longer read
  const read = deprecation("midi-qol | flags.midi-qol.onUseMacroName (an on-use macro table, stored or set by an effect) is deprecated: its lines are read as rules; keep them as rules (flags.midi-qol.entries, an item's Convert to rules)", { since: RELEASES.first, until: RELEASES.renames, once: true });
  return read ? new OnUseTable(lines) : NONE;
}

/** The document's on-use lines: its stored ones, then its effects' */
export function onUseTable(holder: Holder | null | undefined): OnUseTable {
  if (!holder) return NONE;
  let table = tables.get(holder);
  if (!table) tables.set(holder, table = read(holder));
  return table;
}

/** The document was prepared again: its lines are read afresh when next asked for */
export function forgetOnUseTable(holder: Holder): void {
  tables.delete(holder);
}
