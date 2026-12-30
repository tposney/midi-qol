/*
 * A use's consumption as one object, made once as the use starts (midi's activity use, activities/useRelaunch.ts,
 * before dnd5e first reads it): dnd5e's fields
 * (action, resources, spellSlot) and midi's action economy (bonusAction, reaction). `false`: not spent, and for the
 * economy not checked; `reaction: true`: the use is the creature's reaction whatever its casting time; otherwise as
 * the use costs. dnd5e reads its own fields from its copy of the use's config.
 */

/** What a use spends */
export interface UseConsume {
  action?: boolean;
  bonusAction?: boolean;
  reaction?: boolean;
  resources?: boolean | number[];
  spellSlot?: boolean;
}

interface ConsumeSource {
  consume?: boolean | UseConsume;
  midiOptions?: { isReaction?: boolean, workflowOptions?: { notAction?: boolean, notBonusAction?: boolean, notReaction?: boolean } };
}

/**
 * The use's `consume` as a complete object, then midi's options. `false`: no part spent; `true` or a part not named: as
 * the use costs (dnd5e's defaults: a cast's linked spell spends no slot). `isReaction` (taken as the creature's
 * reaction): `{ reaction: true, action: false, bonusAction: false }`, a part the caller named kept; `notAction`,
 * `notBonusAction`, `notReaction`: that part `false`, neither checked nor spent.
 */
export function useConsume(usage: ConsumeSource): UseConsume {
  const given = usage.consume;
  const all = given === false ? false : undefined;
  const consume: UseConsume = { action: all, bonusAction: all, reaction: all, resources: all, spellSlot: all, ...(typeof given === "object" && given ? given : {}) };
  // Its reaction whatever its casting time (an Action's activity offered as a reaction): a part the caller named stays
  if (usage.midiOptions?.isReaction) {
    const named = (key: keyof UseConsume) => typeof given === "object" && given?.[key] !== undefined;
    if (!named("reaction")) consume.reaction = true;
    if (!named("action")) consume.action = false;
    if (!named("bonusAction")) consume.bonusAction = false;
  }
  const options = usage.midiOptions?.workflowOptions;
  if (options?.notAction) consume.action = false;
  if (options?.notBonusAction) consume.bonusAction = false;
  if (options?.notReaction) consume.reaction = false;
  return consume;
}
