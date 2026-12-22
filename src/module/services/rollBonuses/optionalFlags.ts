import { askOwner, yesNo } from "../../lib/askOwner.js";
import { MODULE_ID, debugEnabled, i18n, warn } from "../../../midi-qol.js";
import { register } from "../../api/services.js";
import { checkMechanic, safeGetGameSetting, configSettings } from "../../settings.js";
import { dice3dEnabled } from "../../setupModules.js";
import { addRollTo, createConditionData, displayDSNForRoll, evalCondition, getOptionalCountRemainingShortFlag, hasEffectGranting, midiRenderRoll,
  playerForActor, removeEffectGranting, setRollOperatorEvaluated, speakerFor } from "../../utils.js";
import { DummyWorkflow, type Workflow } from "../../Workflow.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { parseFlagValue } from "../../rules/optionalFlags.js";
import { applyRollMode, type BonusCandidate, type BonusContext, type BonusPhase, type OfferedBonus, type RollBonusQuery } from "./service.js";

/*
 * flags.midi-qol.optional.NAME.* as a rollBonuses contributor ("midi-qol.optionalFlags"). A flag offers its value for
 * the roll's selector (attack.mwak, save.dex, damage.rsak, acOnAttack...) and its `.all` value, each a candidate; a
 * flag's `.fail.` values are after-result candidates for a failure. Its `activation` condition decides whether it is
 * offered, `force` makes it automatic, `count`/`countAlt` its uses (spent by the flag itself, removeEffectGranting).
 */

export const OPTIONAL_FLAGS_CONTRIBUTOR = "midi-qol.optionalFlags";

// Read when used: MODULE_ID is undefined while this module is first evaluated (circular import with midi-qol.ts)
const flagPrefix = () => `flags.${MODULE_ID}.optional.`;

/** A flag's candidate: its flag (both values withdrawn when one is used), its name, where its data is and whether it shows its roll */
export interface FlagCandidateFields {
  flagKey: string;
  flagLabel: string;
  flagOwner: object;
  displayRoll?: boolean;
}

export type FlagBonusButton = { icon: string, label: string, value: string, key: string };

/** The macro-style values a flag button shows by what they call */
function valueLabel(value: string, actor: Actor.Implementation, item: Item | undefined): { icon: string, label: string } {
  let icon = "fas fa-dice-d20";
  let label = Roll.replaceFormulaData(value, actor.getRollData() as Record<string, unknown>);
  if (value.startsWith("ItemMacro")) {
    icon = CONFIG.Macro.sidebarIcon;
    if (value === "ItemMacro") label = item?.name ?? "Macro";
    else {
      const uuid = value.split(".").slice(1).join(".");
      label = (fromUuidSync(uuid) as { name?: string } | null)?.name ?? uuid;
    }
  } else if (value.startsWith("function")) {
    icon = CONFIG.Macro.sidebarIcon;
    label = value.split(".").slice(-1).join(".");
  } else if (value.startsWith("Macro")) {
    icon = CONFIG.Macro.sidebarIcon;
    label = value.split(".").slice(1).join(".");
  }
  return { icon, label };
}

/** A flag's buttons for a roll: its own selector's value and its `.all` value, labelled */
export function flagBonusButtons(actor: Actor.Implementation, flag: string, flagSelector: string, owner: object | undefined, item: Item | undefined): FlagBonusButton[] {
  const buttons: FlagBonusButton[] = [];
  const flagData = foundry.utils.getProperty(owner ?? {}, flag) as Record<string, unknown> | undefined;
  const name = (flagData?.label as string | undefined) ?? "Bonus";
  // An object when DAE's deprecation logic appended ".all" to a key such as "damage.save"
  const valueAt = (selector: string) => {
    const value = foundry.utils.getProperty(flagData ?? {}, selector);
    return value === undefined || value === null || typeof value === "object" ? undefined : `${value}`;
  };
  const own = valueAt(flagSelector);
  if (own !== undefined) {
    const { icon, label } = valueLabel(own, actor, item);
    buttons.push({ icon: `<i class="${icon}"></i>`, label: `${name} (${label})`, value: own, key: flag });
  }
  const parts = flagSelector.split(".");
  // acOnAttack / acOnHit have no `.all`
  if (parts.length > 1 && parts.at(-1) !== "all") {
    parts[parts.length - 1] = "all";
    const all = valueAt(parts.join("."));
    if (all !== undefined) {
      const { icon, label } = valueLabel(all, actor, item);
      buttons.push({ icon: `<i class="${icon}"></i>`, label: name + (debugEnabled > 0 ? `: ${label}` : ""), value: all, key: flag });
    }
  }
  return buttons;
}

/** The selectors a roll's flags are read at: before the result, and (a `.fail.` key) after a failure */
function selectorsFor(query: RollBonusQuery): { selector: string, phase: BonusPhase, failure?: boolean }[] {
  switch (query.kind) {
    case "attack": {
      const type = query.activity?.hasAttack ? query.activity.actionType ?? "all" : "all";
      return [{ selector: `attack.${type}`, phase: "preResult" }, { selector: `attack.fail.${type}`, phase: "postResult", failure: true }];
    }
    case "damage": return [{ selector: `damage.${query.activity?.actionType ?? "all"}`, phase: "postResult" }];
    case "ac": return [{ selector: "acOnAttack", phase: "preResult" }, { selector: "acOnHit", phase: "postResult" }];
    case "death": return [{ selector: "save.death", phase: "preResult" }];
    case "save": case "check": case "skill": case "tool": {
      const category = query.kind === "tool" ? "check" : query.kind;
      const detail = (query.kind === "skill" ? query.skill : query.ability) || "all";
      return [{ selector: `${category}.${detail}`, phase: "preResult" }, { selector: `${category}.fail.${detail}`, phase: "postResult", failure: true }];
    }
    default: return [];
  }
}

/** The flags a roll may use: the actor's, and for a use's own rolls its item's (enchantments); the actor's win */
function flagSources(query: RollBonusQuery): { key: string, owner: object }[] {
  const actor = query.actor;
  const sources = Object.keys(actor.flags?.[MODULE_ID]?.optional ?? {}).map(name => ({ key: `${flagPrefix()}${name}`, owner: actor as object }));
  const item = query.kind === "attack" || query.kind === "damage" ? query.item ?? query.workflow?.item : undefined;
  const fromItem = (item?.flags?.[MODULE_ID] as { optional?: Record<string, unknown> } | undefined)?.optional ?? {};
  for (const name of Object.keys(fromItem)) if (!sources.some(s => s.key === `${flagPrefix()}${name}`)) sources.push({ key: `${flagPrefix()}${name}`, owner: item! });
  return sources;
}

/** Whether a flag still has a use left (`count` and `countAlt`) */
export function flagHasUses(actor: Actor.Implementation, flagKey: string, owner?: object): boolean {
  return Number(getOptionalCountRemainingShortFlag(actor, flagKey.slice(flagPrefix().length), owner)) > 0;
}

/** The flag fields of an offered bonus, when it is a flag's */
export function flagFields(candidate: OfferedBonus): FlagCandidateFields | undefined {
  return candidate.contributor === OPTIONAL_FLAGS_CONTRIBUTOR ? candidate as OfferedBonus & FlagCandidateFields : undefined;
}

/** The roll data a roll's bonuses evaluate with: a use's own rolls its activity's, any other roll its roller's */
export function bonusRollData(query: RollBonusQuery): object {
  const source = query.kind === "attack" || query.kind === "damage" ? query.activity ?? query.item ?? query.actor : query.actor;
  return source?.getRollData?.() ?? {};
}

/** The condition data a flag's activation and force conditions see: for an AC bonus the attacker is the actor */
function flagConditionData(query: RollBonusQuery) {
  if (query.kind === "ac") return createConditionData({ workflow: query.workflow, activity: query.activity, item: query.item,
    actor: query.target?.actor, tokenUuid: query.target?.uuid ?? undefined, target: query.token });
  const ownUse = query.kind === "attack" || query.kind === "damage";
  return createConditionData({ workflow: query.workflow, actor: query.actor, ...(ownUse ? { activity: query.activity, item: query.item, target: query.target } : {}) });
}

async function flagCandidates(query: RollBonusQuery): Promise<BonusCandidate[]> {
  const actor = query.actor;
  const sources = flagSources(query);
  if (!sources.length) return [];
  let conditionData: ReturnType<typeof createConditionData> | undefined;
  const condition = async (expression: unknown) => evalCondition(expression as string, conditionData ??= flagConditionData(query), { errorReturn: true, async: true });
  const candidates: (BonusCandidate & FlagCandidateFields)[] = [];
  for (const { key, owner } of sources) {
    if (!flagHasUses(actor, key, owner)) continue;
    const data = foundry.utils.getProperty(owner, key) as Record<string, unknown> | undefined;
    if (!data) continue;
    if (data.activation !== undefined && !await condition(data.activation)) continue;
    // A forced flag applies without asking; one whose force condition is false is not offered
    const forced = data.force !== undefined;
    if (forced && !await condition(data.force)) continue;
    const flagLabel = (data.label as string | undefined) || key.split(".").at(-1) || key;
    const displayRoll = data.displayBonusRolls === true;
    for (const { selector, phase, failure } of selectorsFor(query)) {
      const buttons = flagBonusButtons(actor, key, selector, owner, query.item);
      // A forced flag: its first value only
      for (const [index, button] of (forced ? buttons.slice(0, 1) : buttons).entries()) {
        const parsed = parseFlagValue(button.value);
        candidates.push({
          id: `${key.slice(flagPrefix().length)}#${selector}#${index}`, label: button.label, iconHTML: button.icon,
          phases: [phase], ...(failure ? { when: "failure" as const } : {}),
          effect: parsed && "effect" in parsed ? parsed.effect : { kind: "custom" },
          optional: !forced, spendsOwnCost: true,
          // On a natural 1 only a reroll can help
          onFumble: button.value.includes("roll"),
          flagKey: key, flagLabel, flagOwner: owner, displayRoll,
          apply: (ctx: BonusContext, rollData: object) => applyFlagValue(button, selector, owner, ctx, rollData)
        });
      }
    }
  }
  return candidates;
}

/** The DSN roll type of a query's roll */
const dsnType = (query: RollBonusQuery, d20 = false) => query.kind === "attack" ? (d20 ? "attackRollD20" : "attackRoll") : query.kind === "damage" ? "damageRoll" : "roll";

/** A flag's value applied to the roll, by the flag's own rules: the new roll; its use spent */
async function applyFlagValue(button: FlagBonusButton, selector: string, owner: object, ctx: BonusContext, rollData: object): Promise<Roll> {
  const { query } = ctx;
  const actor = query.actor;
  const roll = ctx.roll;
  const RollClass = roll.constructor as typeof Roll;
  const messageMode = safeGetGameSetting("core", "messageMode") as string;
  // A GM's private damage throws no dice for the players
  const hideDSN = query.kind === "damage" && game.user?.isGM && ["self", "blind", "gm"].includes(messageMode);
  const showDiceSoNice = !hideDSN && dice3dEnabled();
  const flagData = foundry.utils.getProperty(owner, button.key) as Record<string, any> | undefined;
  const rollMode = flagData?.rollMode ?? (roll.options as { rollMode?: string }).rollMode ?? messageMode;
  const throwDice = async (thrown: Roll, d20 = false) => { if (showDiceSoNice) await displayDSNForRoll(thrown, dsnType(query, d20), rollMode, undefined, actor); };
  if (!hasEffectGranting(actor, button.key, selector, owner)) return roll;
  const player = playerForActor(actor);
  await unTimedExecuteAsGM("queueUndoDataDirect", { id: foundry.utils.randomID(), userId: player?.id ?? "", userName: player?.name ?? "Gamemaster",
    itemName: button.label, itemUuid: "", actorUuid: actor.uuid, actorName: actor.name, isReaction: true });
  let value = button.value;
  let newRoll: Roll = roll;
  let resultApplied = false;

  // A macro value (the selector's or .all's), or the flag's macroToCall given the value
  let macroToCall = "";
  let specificMacro = false;
  const text = value.trim();
  if (text.startsWith("ItemMacro") || text.startsWith("Macro") || text.startsWith("function")) {
    macroToCall = text.startsWith("Macro.") ? text.replace("Macro.", "") : text;
    specificMacro = true;
  } else if (typeof flagData?.macroToCall === "string" && flagData.macroToCall.trim()) macroToCall = flagData.macroToCall.trim();
  if (macroToCall) {
    let workflow: Workflow | undefined = query.workflow;
    if (!workflow) {
      const itemUuidOrName = macroToCall.split(".").slice(1).join(".");
      const item = fromUuidSync(itemUuidOrName) ?? actor.items.getName(itemUuidOrName);
      workflow = new DummyWorkflow(actor, {}, speakerFor({ actor }), [], { item });
    }
    const macroData = workflow.getMacroData();
    macroData.macroPass = `${button.key}.${selector}`;
    macroData.workflow = workflow;
    macroData.tag = "optional";
    macroData.roll = roll;
    const result = await workflow.callMacro(workflow.item, macroToCall, macroData, { roll, bonus: !specificMacro ? value : undefined });
    if (typeof result === "string") value = result;
    else if (typeof result === "number") value = `${result}`;
    else if (result instanceof Roll) {
      newRoll = result;
      resultApplied = true;
    } else if (result === undefined && debugEnabled > 0) warn(`optional flag | macro ${value} returned undefined`);
  }

  if (!resultApplied) switch (value) {
    case "advantage":
    case "disadvantage":
      if (query.kind === "ac") {
        // The target's prompt when attacked (acOnAttack): the attacker's use gives its attack the Disadvantage
        if (value === "disadvantage") {
          newRoll = RollClass.fromData(JSON.parse(JSON.stringify(roll))) as Roll;
          foundry.utils.setProperty(newRoll, `options.${MODULE_ID}.imposeDisadvantage`, true);
        }
        break;
      }
      newRoll = await applyRollMode(roll, value);
      break;
    case "reroll":
      newRoll = await roll.reroll();
      await throwDice(newRoll);
      break;
    case "reroll-query": {
      const reRoll = await roll.reroll();
      await throwDice(reRoll);
      const keep = await askOwner<string>(actor, { kind: "choice", title: i18n("midi-qol.ConfirmReroll.Title"), buttons: yesNo(),
        content: `<div class="midi-qol-confirm-reroll"><label>${i18n("midi-qol.ConfirmReroll.Original")}</label>${await midiRenderRoll(roll)}<label>${i18n("midi-qol.ConfirmReroll.New")}</label>${await midiRenderRoll(reRoll)}</div>`,
        timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => "yes" });
      newRoll = keep === "yes" ? reRoll : roll;
      break;
    }
    case "reroll-kh": {
      const reRoll = await roll.reroll();
      await throwDice(reRoll, true);
      newRoll = (reRoll.total ?? 0) > (roll.total ?? 0) ? reRoll : roll;
      break;
    }
    case "reroll-kl": {
      const reRoll = await roll.reroll();
      await throwDice(reRoll, true);
      newRoll = (reRoll.total ?? 0) > (roll.total ?? 0) ? roll : reRoll;
      break;
    }
    case "reroll-max":
      newRoll = await roll.reroll({ maximize: true });
      await throwDice(newRoll, true);
      break;
    case "reroll-min":
      newRoll = await roll.reroll({ minimize: true });
      await throwDice(newRoll, true);
      break;
    case "success":
    case "fail": {
      const success = value === "success";
      newRoll = await roll.clone().evaluate();
      const term = newRoll.terms[0] as foundry.dice.terms.DiceTerm;
      for (const result of term?.results ?? []) result.result = success ? 99 : -1;
      // @ts-expect-error _total is protected
      newRoll._total = success ? 99 : -1;
      foundry.utils.setProperty(newRoll, "options", foundry.utils.duplicate(roll.options));
      foundry.utils.setProperty(newRoll, "options.success", success);
      break;
    }
    case "critical":
      foundry.utils.setProperty(newRoll, "options", foundry.utils.duplicate(roll.options));
      if ((newRoll.options as { rollType?: string }).rollType === "damage") {
        foundry.utils.setProperty(newRoll, "options.isCritical", true);
        foundry.utils.setProperty(newRoll, "options.configured", false);
        newRoll = await newRoll.reroll();
      } else {
        const term = newRoll.terms[0] as foundry.dice.terms.Die;
        const result = term?.results?.find(r => r.active)?.result ?? newRoll.total;
        foundry.utils.setProperty(term, "options.critical", result);
        foundry.utils.setProperty(term, "options.criticalSuccess", result);
        foundry.utils.setProperty(newRoll, "options.criticalSuccess", result);
      }
      query.workflow?.tracker.critical.force(`${button.key}.${selector}`, "Optional bonus");
      break;
    default: {
      const data = { ...rollData, ...roll.data };
      // A bonus's terms are named after it, so the roll's breakdown says where they came from
      const nameTerms = (bonusRoll: Roll) => {
        for (const term of bonusRoll.terms) if (!(term instanceof foundry.dice.terms.OperatorTerm)) term.options.flavor ||= flagData?.label || button.key.split(".").at(-1);
      };
      if (value.startsWith("replace ")) {
        newRoll = await new Roll(value.split(" ").slice(1).join(" "), data).evaluate();
        await throwDice(newRoll);
      } else if (value.startsWith("reroll-withBonus")) {
        let bonus = value.split("reroll-withBonus ").slice(1).join(" ");
        if (!bonus.startsWith("+")) bonus = `+${bonus}`;
        newRoll = await new RollClass(`${roll.formula} ${bonus}`, data).evaluate();
        await throwDice(newRoll);
      } else if (query.kind === "damage") {
        const rollOptions = foundry.utils.duplicate(roll.options) as Record<string, unknown>;
        if (flagData?.criticalDamage) rollOptions.configured = false;
        // @ts-expect-error no dnd5e-types
        const extra: Roll = await new CONFIG.Dice.DamageRoll(value, data, rollOptions).evaluate();
        setRollOperatorEvaluated(extra);
        await throwDice(extra);
        newRoll = addRollTo(roll, extra);
      } else {
        const extra = await new Roll(value, data, query.kind === "ac" ? foundry.utils.duplicate(roll.options) : undefined).evaluate();
        if (query.kind === "ac") setRollOperatorEvaluated(extra);
        await throwDice(extra);
        nameTerms(extra);
        // @ts-expect-error no dnd5e-types
        newRoll = addRollTo(query.kind === "ac" ? roll : CONFIG.Dice.D20Roll.fromRoll(roll), extra);
      }
    }
  }

  await removeEffectGranting(actor, button.key);
  const used: string[] = [...(foundry.utils.getProperty(newRoll, `flags.${MODULE_ID}.optionalsUsed`) as string[] ?? [])];
  used.push(`${button.key}.${selector}`);
  foundry.utils.setProperty(newRoll, `flags.${MODULE_ID}.optionalsUsed`, used);
  return newRoll;
}

/** Whether the roll's before and after are shown: the Display Bonus Rolls setting, or a flag offered that asks for it */
export function showsBonusRolls(candidates: readonly OfferedBonus[]): boolean {
  return !!checkMechanic("displayBonusRolls") || candidates.some(c => flagFields(c)?.displayRoll);
}

export function registerOptionalFlagBonuses() {
  register("rollBonuses", OPTIONAL_FLAGS_CONTRIBUTOR, { for: flagCandidates }, { label: "midi-qol.Services.Label.optionalFlags" });
}
