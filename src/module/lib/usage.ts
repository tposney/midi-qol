/*
 * What using an activity spends, chosen without dnd5e's usage dialog: the spell slot (dnd5e's own options: the spell's
 * level or higher, pact slots, a spellcasting method's own slots, an empty slot shown but not chosen) and its scaling,
 * or, for an activity that spends no slot, its own consumption scaling (a wand's charges: 1 to its maximum), as
 * dnd5e's usage config, spent by dnd5e (`activity.consume`) so its resources, slot and hooks are dnd5e's.
 * The options follow dnd5e's usage dialog (ActivityUsageDialog#_prepareScalingContext), which isn't a callable helper.
 */

type SlotData = { value?: number, max?: number, level?: number, label?: string, type?: string };
type SpellcastingModel = { exclusive?: { spells?: boolean, slots?: boolean }, isSingleLevel?: boolean };
type UsableActivity = {
  actor?: Actor.Implementation | null, item?: Item.Implementation, requiresSpellSlot?: boolean,
  consumption?: { spellSlot?: boolean, targets?: unknown[], scaling?: { allowed?: boolean, max?: string } },
  getRollData?(): object,
  consume?(config: object, message: object): Promise<unknown>
};

export interface UsageOption {
  /** dnd5e's slot key (`spell3`, `pact`) */
  value: string;
  label: string;
  level: number;
  /** No slot left: shown, not chosen */
  disabled: boolean;
}

export interface UsageChoices {
  /** The spell's own level: dnd5e's scaling is the slot's level above it */
  baseLevel: number;
  options: UsageOption[];
  /** The lowest slot left (dnd5e's default) */
  selected?: string;
  /** Not a slot: the activity's own consumption scaling, each option a scaling value (`level`, from 1) */
  scaled?: boolean;
  /** Scaled, and each value a spell slot's level (its cost a slot whose level scales) */
  slots?: boolean;
}

/** dnd5e's scaling as formulas read it (`@scaling.increase` the steps above the base, `@scaling.value` from 1): a rule's own, chosen as it paid (`own`) */
export const scalingOf = (increase: number) => ({ increase, value: increase + 1, own: true, toString: () => String(increase + 1) });

/** The highest scaling value an activity's consumption allows (dnd5e's: the steps + 1); 1 when it doesn't scale */
export function scalingMax(activity: UsableActivity | undefined): number {
  const scale = activity?.consumption?.scaling;
  if (!scale?.allowed || !activity?.consumption?.targets?.length) return 1;
  const simplify = (globalThis as { dnd5e?: { utils?: { simplifyBonus?: (bonus: string, data: object) => number } } }).dnd5e?.utils?.simplifyBonus;
  return scale.max ? Math.max(1, Number(simplify?.(scale.max, activity.getRollData?.() ?? {})) || 1) : 20;
}

const spellcasting = () => (CONFIG as { DND5E?: { spellcasting?: Record<string, SpellcastingModel | undefined> } }).DND5E?.spellcasting ?? {};

/**
 * The slots an activity may be cast with, as dnd5e's usage dialog offers them; an activity that spends no slot: its
 * consumption scaling's values; undefined when it has neither
 * @param activity the spell's activity
 * @param consume whether a slot is spent (false: the empty ones may be chosen too)
 */
export function usageChoices(activity: UsableActivity | undefined, consume = true): UsageChoices | undefined {
  const item = activity?.item;
  const actor = activity?.actor;
  if (!item || !actor) return undefined;
  const spells = (actor.system as { spells?: Record<string, SlotData | undefined> }).spells ?? {};
  const slotLabel = (slot: SlotData, level: number) => game.i18n?.format(`DND5E.SpellLevel${(slot.type ?? "spell").capitalize()}`,
    { level: String(spellcasting()[slot.type ?? ""]?.isSingleLevel ? level : slot.label ?? level), n: String(slot.value ?? 0) }) ?? String(level);
  if (!activity.requiresSpellSlot || activity.consumption?.spellSlot === false) {
    const max = scalingMax(activity);
    if (max <= 1) return undefined;
    // Its cost a spell slot whose level scales (dnd5e's spell slots consumption): each value a slot level, as a spell's
    const slots = (activity.consumption?.targets as { type?: string, target?: string, scaling?: { mode?: string } }[] | undefined)?.find(t => t.type === "spellSlots" && t.scaling?.mode === "level");
    const options = Array.fromRange(max, 1).map(n => {
      const slot = slots ? spells[`spell${(Number(slots.target) || 1) + n - 1}`] : undefined;
      return { value: String(n), label: slot ? slotLabel(slot, Number(slot.level) || n) : String(n), level: n, disabled: !!slots && consume && !slot?.value };
    });
    return { baseLevel: 1, scaled: true, slots: !!slots, selected: options.find(o => !o.disabled)?.value, options };
  }
  const system = item.system as { level?: number, method?: string, linkedActivity?: unknown };
  if (system.linkedActivity) return undefined;
  const baseLevel = Number(system.level) || 1;
  const maxLevel = Object.values(spells).reduce((max, slot) => slot?.max ? Math.max(max, Number(slot.level) || 0) : max, 0);
  const method = spellcasting()[system.method ?? ""];
  const options: UsageOption[] = [];
  for (const [value, slot] of Object.entries(spells)) {
    const level = Number(slot?.level) || 0;
    if (!slot?.max || !slot.type || level < baseLevel || level > maxLevel) continue;
    if (method?.exclusive?.spells && system.method !== slot.type) continue;
    const model = spellcasting()[slot.type];
    if (model?.exclusive?.slots && system.method !== slot.type) continue;
    options.push({ value, label: slotLabel(slot, level), level, disabled: consume && !slot.value });
  }
  options.sort((a, b) => a.level - b.level);
  return { baseLevel, options, selected: options.find(o => !o.disabled)?.value };
}

/**
 * dnd5e's usage config for a choice: the slot and the scaling it gives
 * @param choices the activity's choices
 * @param slot the slot chosen (its key); none: the default
 * @param consume what else dnd5e spends (its consumption targets); the action is midi's to spend
 */
export function usageConfig(choices: UsageChoices, slot = choices.selected, consume: { resources?: boolean } = {}) {
  const level = choices.options.find(o => o.value === slot)?.level ?? choices.baseLevel;
  return { ...(choices.scaled ? {} : { spell: { slot } }), scaling: Math.max(0, level - choices.baseLevel),
    consume: { spellSlot: !choices.scaled, resources: choices.scaled || (consume.resources ?? true), action: false } };
}

/** The level a choice casts at */
export function usageLevel(choices: UsageChoices, slot = choices.selected): number {
  return choices.options.find(o => o.value === slot)?.level ?? choices.baseLevel;
}

/**
 * Spends a usage through dnd5e; false when dnd5e refused (it says why)
 * @param activity the activity used
 * @param config dnd5e's usage config (usageConfig)
 */
export async function consumeUsage(activity: UsableActivity | undefined, config: object): Promise<boolean> {
  if (!activity?.consume) return false;
  return (await activity.consume(config, {})) !== false;
}
