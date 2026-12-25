import type { Activity } from "../../../globals.js";
import { askOwner, FIELDS_FORM } from "../../lib/askOwner.js";
import { MODULE_ID } from "../../../midi-qol.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { hiddenDC, markHidden, DEFAULT_DC as HIDE_DC } from "../../lib/hiding.js";
import { defineSearchablesService, registerSearchContributors, runSearch, searchWithItem, SEARCH_ID } from "./search.js";
import { stanchDC } from "../../lib/stanch.js";
import { applyStatusCondition, configLabel } from "../../utils.js";
import { genericActionEvent, ITEM_PROVIDER, ownChecks, registerActionProvider, registerGenericAction, useForAction, type ActionProvider, type GenericActionContext } from "./registry.js";
import { takeDash, takeDisengage } from "../economy/movement.js";
import { combatOfToken } from "../../lib/tokenResolver.js";

/*
 * midi's default generic actions (2024 rules), using dnd5e's statuses and rolls: Hide is dnd5e's Hiding status (lib/hiding.ts), Stabilize dnd5e's Stable status with the death
 * saves reset as dnd5e does, Help an effect with midi's advantage flags and dnd5e's source-turn expiry.
 */

const say = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(`midi-qol.GenericActions.${key}`, data) : game.i18n?.localize(`midi-qol.GenericActions.${key}`)) ?? key;

type SkillRoll = { total?: number, isSuccess?: boolean } | undefined;
/** dnd5e's skill roll; its dialog as midi's fast-forward settings say for the user rolling (isAutoFastForward) */
async function rollSkill(context: GenericActionContext, actor: Actor.Implementation, skill: string, target?: number): Promise<SkillRoll> {
  const roller = actor as unknown as { rollSkill(config: object, dialog?: object): Promise<SkillRoll[] | null> };
  const rolls = await roller.rollSkill({ skill, ...(target ? { target } : {}), event: genericActionEvent(context) });
  return rolls?.[0];
}

async function createEffectOn(actor: Actor.Implementation, data: object) {
  if (actor.isOwner) await actor.createEmbeddedDocuments("ActiveEffect", [data as never]);
  else await unTimedExecuteAsGM("createEffects", { actorUuid: actor.uuid, effects: [data], options: {} });
}

/** Hide without a Hide item: a DC 15 Stealth check; on a success dnd5e's Hiding status with the total as the DC to find you, if it can hide there */
async function hide(context: GenericActionContext) {
  const actor = context.subject.actor!;
  const roll = await rollSkill(context, actor, "ste", HIDE_DC);
  if (!roll) return false;
  if ((roll.total ?? 0) < HIDE_DC) return;
  await markHidden(actor, roll.total!);
}

/** The creature's own Hide item's check (system.identifier `hide`) */
const hideCheck = ({ subject }: GenericActionContext) => ownChecks(subject.actor, "hide")[0];

/**
 * Hide with the creature's own Hide item (midi's, CPR's): its check is the roll and its use charges its cost. The hide
 * is the action's: a success hides, unless the item's own automation has (CPR's applies Hiding with the total)
 */
const hideWithItem: ActionProvider = {
  label: "midi-qol.GenericActions.Provider.item",
  chargesCost: true,
  applies: context => !!hideCheck(context),
  perform: async context => {
    const { subject } = context, actor = subject.actor!;
    const workflow = await useForAction(context, hideCheck(context)!);
    const total = workflow?.saveRoll(subject)?.total;
    if (!workflow || total === undefined) return false;
    if (total >= HIDE_DC && !workflow.failedSaves.has(subject.object as Token.Implementation) && hiddenDC(actor) !== total) await markHidden(actor, total, { card: workflow.itemCardUuid });
    return workflow;
  }
};

const atZero = (actor: Actor.Implementation | null | undefined) => {
  const hp = (actor?.system as { attributes?: { hp?: { value?: number } } } | undefined)?.attributes?.hp?.value;
  return hp !== undefined && hp <= 0 && !actor!.statuses.has("dead");
};

/** Stabilize: a DC 10 Medicine check stabilizes a creature at 0 hit points (dnd5e's Stable status, its death saves reset); a wound that can be stanched is checked at its DC instead (lib/stanch.ts closes it) */
async function stabilize(context: GenericActionContext) {
  const { subject, target } = context;
  const creature = (target as TokenDocument.Implementation).actor!;
  const woundDC = stanchDC(creature);
  if (woundDC !== undefined) { await rollSkill(context, subject.actor!, "med", woundDC); return; }
  const roll = await rollSkill(context, subject.actor!, "med", 10);
  if (!roll) return false;
  if ((roll.total ?? 0) < 10) return;
  // Stable's own rules (the condition rules) reset its death saves and end it on damage or healing
  await applyStatusCondition(creature, "stable");
}

const skillLabel = (id: string) => configLabel("skill", id);
const proficientSkills = (actor: Actor.Implementation) =>
  Object.entries((actor.system as { skills?: Record<string, { value?: number }> }).skills ?? {}).filter(([, s]) => (s.value ?? 0) >= 1).map(([id]) => id);

function helpEffect(helper: Actor.Implementation, name: string, changes: object[], specialDuration: string[]) {
  return {
    name, img: "icons/svg/upgrade.svg", origin: helper.uuid, transfer: false,
    duration: { expiry: "sourceStart" },
    system: { changes },
    flags: { dae: { specialDuration }, [MODULE_ID]: { genericAction: "help" } }
  };
}

/** Help with a check: one of your skill proficiencies; the ally's next check with it has advantage, until your next turn */
async function helpCheck({ subject, target, options }: GenericActionContext) {
  const helper = subject.actor!, ally = (target as TokenDocument.Implementation).actor!;
  const skills = proficientSkills(helper);
  let skill = typeof options.skill === "string" ? options.skill : undefined;
  if (!skill) {
    const choices = skills.map(id => `<option value="${id}">${skillLabel(id)}</option>`).join("");
    skill = (await askOwner<{ skill?: string }>(helper, { user: game.user, kind: "choice", title: say("Help.check"), form: FIELDS_FORM,
      content: `<div class="form-group"><label>${say("Help.skill")}</label><select name="skill">${choices}</select></div>`,
      buttons: [{ action: "ok", label: game.i18n?.localize("Confirm") ?? "OK", default: true }],
      timeoutMs: 0, fallback: () => ({ skill: skills[0] }) }))?.skill;
  }
  if (!skill || !skills.includes(skill)) return false;
  await createEffectOn(ally, helpEffect(helper, `${say("Help.name")}: ${skillLabel(skill)}`,
    [{ key: `flags.${MODULE_ID}.advantage.skill.${skill}`, type: "custom", value: "1" }], [`isSkill.${skill}`]));
}

/** Help with an attack: an enemy within 5 ft of you; the next attack roll against it by one of your allies has advantage, until your next turn */
async function helpAttack({ subject, target }: GenericActionContext) {
  const helper = subject.actor!, enemy = (target as TokenDocument.Implementation).actor!;
  await createEffectOn(enemy, helpEffect(helper, `${say("Help.name")}: ${helper.name}`,
    [{ key: `flags.${MODULE_ID}.grants.advantage.attack.all`, type: "custom", value: `workflow.actor.uuid !== "${helper.uuid}"` }], ["isAttacked"]));
}

const disposition = (a: TokenDocument.Implementation, b: TokenDocument.Implementation) => a.disposition * b.disposition;

/** A turn's actions are offered in a fight (a started combat) */
const fighting = ({ subject }: GenericActionContext) => !!combatOfToken(subject);

/** Dodge: dnd5e's Dodging status until the start of the creature's next turn */
async function dodge({ subject }: GenericActionContext) {
  await applyStatusCondition(subject.actor, "dodging", { specialDuration: ["combatEnd"],
    prepare: data => { foundry.utils.setProperty(data, "duration.expiry", "turnStart"); } });
}

export function registerDefaultGenericActions() {
  // Dash and Disengage are the economy's (the Dashing and Disengaged statuses, which an item's Dash or Disengage sets too)
  registerGenericAction("midi-qol.dash", { label: "midi-qol.GenericActions.Dash.name", hint: "midi-qol.GenericActions.Dash.hint", icon: "fa-solid fa-forward-fast",
    targets: "self", cost: { action: 1 }, relevant: fighting, run: ({ subject }) => takeDash(subject.actor!), priority: 60 });
  registerGenericAction("midi-qol.disengage", { label: "midi-qol.GenericActions.Disengage.name", hint: "midi-qol.GenericActions.Disengage.hint", icon: "fa-solid fa-door-open",
    targets: "self", cost: { action: 1 }, relevant: fighting, run: ({ subject }) => takeDisengage(subject.actor!), priority: 59 });
  registerGenericAction("midi-qol.dodge", { label: "midi-qol.GenericActions.Dodge.name", hint: "midi-qol.GenericActions.Dodge.hint", icon: "fa-solid fa-shield",
    targets: "self", cost: { action: 1 }, relevant: fighting, run: dodge, priority: 58 });
  registerGenericAction("midi-qol.hide", { label: "midi-qol.GenericActions.Hide.name", hint: "midi-qol.GenericActions.Hide.hint", icon: "fa-solid fa-user-ninja",
    targets: "self", cost: { action: 1 }, run: hide, priority: 50 });
  registerActionProvider("midi-qol.hide", ITEM_PROVIDER, hideWithItem);
  defineSearchablesService();
  registerSearchContributors();
  registerGenericAction(SEARCH_ID, { label: "midi-qol.GenericActions.Search.name", hint: "midi-qol.GenericActions.Search.hint", icon: "fa-solid fa-magnifying-glass",
    targets: "self", sight: true, reachSetting: true, cost: { action: 1 }, run: runSearch, priority: 49 });
  registerActionProvider(SEARCH_ID, ITEM_PROVIDER, searchWithItem);
  registerGenericAction("midi-qol.stabilize", { label: "midi-qol.GenericActions.Stabilize.name", hint: "midi-qol.GenericActions.Stabilize.hint", icon: "fa-solid fa-kit-medical",
    targets: "creature", range: 5, sight: false, cost: { action: 1 }, run: stabilize, priority: 40,
    available: ({ target }) => atZero((target as TokenDocument.Implementation).actor) || stanchDC((target as TokenDocument.Implementation).actor) !== undefined ? undefined : say("Stabilize.notDying") });
  registerGenericAction("midi-qol.helpCheck", { label: "midi-qol.GenericActions.Help.check", hint: "midi-qol.GenericActions.Help.checkHint", icon: "fa-solid fa-handshake-angle",
    targets: "creature", cost: { action: 1 }, run: helpCheck, priority: 30,
    available: ({ subject, target }) => disposition(subject, target as TokenDocument.Implementation) === -1 ? say("Help.notAlly")
      : proficientSkills(subject.actor!).length ? undefined : say("Help.noSkill") });
  registerGenericAction("midi-qol.helpAttack", { label: "midi-qol.GenericActions.Help.attack", hint: "midi-qol.GenericActions.Help.attackHint", icon: "fa-solid fa-hand-fist",
    targets: "creature", range: 5, cost: { action: 1 }, run: helpAttack, priority: 29,
    available: ({ subject, target }) => disposition(subject, target as TokenDocument.Implementation) === -1 ? undefined : say("Help.notEnemy") });
}
