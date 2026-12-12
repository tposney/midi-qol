/*
 * What using an activity spends, chosen without dnd5e's usage dialog: the spell slot (dnd5e's own options: the spell's
 * level or higher, pact slots, a spellcasting method's own slots, an empty slot shown but not chosen) and its scaling,
 * as dnd5e's usage config, spent by dnd5e (`activity.consume`) so its resources, slot and hooks are dnd5e's.
 * The options follow dnd5e's usage dialog (ActivityUsageDialog#_prepareScalingContext), which isn't a callable helper.
 */

type SlotData = { value?: number, max?: number, level?: number, label?: string, type?: string };
type SpellcastingModel = { exclusive?: { spells?: boolean, slots?: boolean }, isSingleLevel?: boolean };
type UsableActivity = {
  actor?: Actor.Implementation | null, item?: Item.Implementation, requiresSpellSlot?: boolean,
  consumption?: { spellSlot?: boolean, targets?: unknown[] },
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
}

const spellcasting = () => (CONFIG as { DND5E?: { spellcasting?: Record<string, SpellcastingModel | undefined> } }).DND5E?.spellcasting ?? {};

/**
 * The slots an activity may be cast with, as dnd5e's usage dialog offers them; undefined when it spends no slot
 * @param activity the spell's activity
 * @param consume whether a slot is spent (false: the empty ones may be chosen too)
 */
export function usageChoices(activity: UsableActivity | undefined, consume = true): UsageChoices | undefined {
  const item = activity?.item;
  const actor = activity?.actor;
  if (!item || !actor || !activity.requiresSpellSlot || activity.consumption?.spellSlot === false) return undefined;
  const system = item.system as { level?: number, method?: string, linkedActivity?: unknown };
  if (system.linkedActivity) return undefined;
  const baseLevel = Number(system.level) || 1;
  const spells = (actor.system as { spells?: Record<string, SlotData | undefined> }).spells ?? {};
  const maxLevel = Object.values(spells).reduce((max, slot) => slot?.max ? Math.max(max, Number(slot.level) || 0) : max, 0);
  const method = spellcasting()[system.method ?? ""];
  const options: UsageOption[] = [];
  for (const [value, slot] of Object.entries(spells)) {
    const level = Number(slot?.level) || 0;
    if (!slot?.max || !slot.type || level < baseLevel || level > maxLevel) continue;
    if (method?.exclusive?.spells && system.method !== slot.type) continue;
    const model = spellcasting()[slot.type];
    if (model?.exclusive?.slots && system.method !== slot.type) continue;
    const label = game.i18n?.format(`DND5E.SpellLevel${slot.type.capitalize()}`, { level: String(model?.isSingleLevel ? level : slot.label ?? level), n: String(slot.value ?? 0) }) ?? value;
    options.push({ value, label, level, disabled: consume && !slot.value });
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
  return { spell: { slot }, scaling: Math.max(0, level - choices.baseLevel), consume: { spellSlot: true, resources: consume.resources ?? true, action: false } };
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
