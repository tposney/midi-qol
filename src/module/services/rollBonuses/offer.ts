import { configSettings, safeGetGameSetting } from "../../settings.js";
import { DSNMarkDiceDisplayed, displayBeforeAfterRolls, midiRenderRoll, playerForActor, toMessageMode } from "../../utils.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { TroubleShooter } from "../../apps/TroubleShooter.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { recordRollChange } from "../../lib/rollParts.js";
import { askBonusDecision } from "../../lib/bonusDecisions.js";
import type { IncomingRequest } from "../../lib/requests.js";
import type { PromptResponses } from "../../lib/promptCosts.js";
import { applyOfferedBonus, type BonusCost, type BonusPhase, type OfferedBonus, type RollBonusQuery } from "./service.js";
import { addCosts, canAfford, orderForApplication } from "./rules.js";
import { bonusSession } from "./session.js";
import { applyStandingChoices, setStandingChoice, standingKey } from "./standing.js";
import { bonusPromptService } from "./prompt.js";
import { noteRollBonuses } from "./notes.js";
import { BonusPromptApp, type BonusPromptData } from "./promptApp.js";
import { bonusRollData, flagFields, flagHasUses, showsBonusRolls } from "./optionalFlags.js";

const DEFAULT_TIMEOUT = 30;

export interface OfferRollBonusesOptions {
  query: RollBonusQuery;
  phase: BonusPhase;
  /** collectBonusCandidates' candidates for the roll and phase */
  candidates: OfferedBonus[];
  title: string;
  rollType: "attackRoll" | "damageRoll" | "roll";
  /** The before and after shown (default: the Display Bonus Rolls setting, or a flag asking for it) */
  showRoll?: boolean;
  /** The use card the change is shown on, and where on it */
  card?: string | ChatMessage.Implementation;
  anchor?: string;
  /** The roll's own message data (the before and after message is based on it) */
  messageData?: object;
  /** Asked through the request core (a player's failed save bonuses) */
  request?: IncomingRequest;
  /** The roll answers a request: the requester holds the decision */
  withinRequest?: IncomingRequest;
  /** Another part's rows shown after the bonuses (a failed save's reactions) */
  responses?: PromptResponses;
  /** Chosen already (the reaction prompt's AC bonuses): applied with no prompt; [] the automatic ones only */
  preChosen?: string[];
  /** Filled with the ids of the bonuses applied */
  taken?: string[];
  timeout?: number;
  rollMode?: string;
}

/** The window the bonus prompt service picks (midi's when no provider is registered) */
function openBonusPrompt(data: BonusPromptData): { render(options?: object): unknown } {
  return bonusPromptService?.get()?.open?.(data) ?? new BonusPromptApp(data);
}

/**
 * A roll's bonuses for a phase: the automatic ones (and the roller's standing choices) applied, the optional ones
 * offered to the roller in the bonus prompt, applied in the application order; the roll as changed.
 */
export async function offerRollBonuses(roll: Roll, options: OfferRollBonusesOptions): Promise<Roll> {
  const { query, phase, title, rollType } = options;
  const actor = query.actor;
  const workflow = query.workflow;
  const card = options.card ?? workflow?.itemCardUuid;
  const anchor = options.anchor ?? (rollType === "attackRoll" ? "attack" : rollType === "damageRoll" ? "damage" : "saves");
  const showRoll = options.showRoll ?? showsBonusRolls(options.candidates);
  // The bonuses applied, by name, for the before and after display
  const usedLabels: string[] = [];
  const display = { messageData: options.messageData, card, anchor, bonusLabels: usedLabels };
  const player = playerForActor(actor);
  const rollData = bonusRollData(query);
  const contextFor = (current: Roll) => ({ query, phase, roll: current });
  const messageMode = () => options.rollMode ?? safeGetGameSetting("core", "messageMode") as string;
  const visible = () => game.user?.isGM || ["public", "gm", "self"].includes(toMessageMode(messageMode()));
  const showChange = async (before: Roll, after: Roll) => {
    const shown = await displayBeforeAfterRolls({ originalRoll: before, newRoll: after,
      rollMode: (before.options as { rollMode?: string }).rollMode ?? messageMode(), title, player, options: display, actor });
    if (shown?.uuid && workflow && configSettings.undoWorkflow) await unTimedExecuteAsGM("addUndoChatCards", { id: workflow.id, chatCardUuids: [shown.uuid] });
  };

  // The roll's session across its phases: what was spent, applied and declined
  const rollCount = workflow ? (rollType === "attackRoll" ? workflow.attackRollCount : rollType === "damageRoll" ? workflow.damageRollCount : 0) : 0;
  const sessionKey = `${rollType}:${rollCount}`;
  const session = bonusSession(workflow ?? {}, sessionKey);
  // Taken and not yet noted on the use card
  let toNote: OfferedBonus[] = [];
  const note = async () => {
    const bonuses = toNote;
    toNote = [];
    await noteRollBonuses(workflow ? card : undefined, anchor, session, sessionKey, bonuses, actor, rollData);
  };
  const automatic = options.candidates.filter(c => !c.optional);
  let optional = options.candidates.filter(c => c.optional && !session.declined.has(c.id) && !session.applied.has(c.id));
  // The roller's standing choices: never and critical-only drop out, always and next apply without asking. A use's own
  // decision (its tracker: a noCritical modifier makes a natural 20 ordinary); the roll's only outside a use
  const critical = workflow ? !!workflow.isCritical : !!foundry.utils.getProperty(roll, "isCritical");
  const standing = options.preChosen ? undefined : applyStandingChoices(actor, optional, critical);
  if (standing) {
    optional = standing.ask;
    automatic.push(...standing.apply);
  }
  // What chosen bonuses have spent this roll: a later one drawing on the same pool must still fit
  let spent: BonusCost = session.spent;
  const took = (candidate: OfferedBonus) => {
    // A flag is withdrawn by its uses, not the session
    if (!flagFields(candidate)) session.applied.add(candidate.id);
    spent = addCosts(spent, candidate.cost);
    session.spent = spent;
    usedLabels.push(candidate.flagLabel ?? candidate.label);
    options.taken?.push(candidate.id);
    toNote.push(candidate);
  };
  const stillOffered = () => { optional = optional.filter(c => canAfford(c.cost, spent)); };

  if (automatic.length) {
    const before = roll;
    for (const candidate of orderForApplication(automatic.filter(c => !session.applied.has(c.id)))) {
      if (!canAfford(candidate.cost, spent)) continue;
      roll = await applyOfferedBonus(candidate, contextFor(roll), rollData);
      took(candidate);
    }
    if (roll !== before) recordRollChange(roll, before, usedLabels);
    // Armed for one roll: back to ask once applied
    for (const candidate of standing?.armed ?? []) if (session.applied.has(candidate.id) || flagFields(candidate))
      await setStandingChoice(actor, standingKey(candidate), "ask", candidate.flagLabel ?? candidate.label);
    stillOffered();
    if (showRoll && roll !== before) {
      DSNMarkDiceDisplayed(roll);
      await showChange(before, roll);
      // Its before and after names them on the card already
      toNote = [];
    }
  }
  if (optional.length === 0) {
    await note();
    return roll;
  }

  // What the prompt's bonuses change is recorded against the roll they were offered on
  const offeredOn = roll;
  const offered = optional.map(c => c.id);
  const taken = new Set<string>();
  const automaticLabels = usedLabels.length;
  /** A chosen bonus applied; a flag's other value withdrawn with it, and a flag whose uses are spent */
  const take = async (candidate: OfferedBonus) => {
    roll = await applyOfferedBonus(candidate, contextFor(roll), rollData);
    took(candidate);
    taken.add(candidate.id);
    const flag = flagFields(candidate);
    optional = optional.filter(c => {
      if (c.id === candidate.id) return false;
      const other = flagFields(c);
      if (!other) return true;
      return other.flagKey !== flag?.flagKey && flagHasUses(actor, other.flagKey, other.flagOwner);
    });
    stillOffered();
  };
  const onCandidate = async (dialog: BonusPromptApp, button: { candidate: OfferedBonus }) => {
    await take(button.candidate);
    dialog.data.candidates = optional;
    if (optional.length === 0) {
      void dialog.close();
      return;
    }
    dialog.data.currentRoll = roll;
    dialog.data.content = visible() ? await midiRenderRoll(roll) : "Hidden Roll";
    void dialog.render(true);
  };
  const timeout = options.timeout ?? configSettings.reactionTimeout ?? DEFAULT_TIMEOUT;
  // Inside a roll answering a request (a player's requested save): the requester holds the decision, on its deadline and
  // with the GM's skip
  const decision = !options.request && options.withinRequest
    ? await askBonusDecision(options.withinRequest, { actorUuid: actor.uuid ?? undefined, tokenUuid: tokenFor(actor)?.uuid ?? undefined, label: title })
    : undefined;
  const request = options.request ?? decision?.incoming;
  /** The prompt is done: dice marked shown, the change recorded, what wasn't taken declined, the before and after shown */
  let finished = false;
  const finish = async () => {
    if (finished) return;
    finished = true;
    DSNMarkDiceDisplayed(offeredOn);
    DSNMarkDiceDisplayed(roll);
    if (roll !== offeredOn) recordRollChange(roll, offeredOn, usedLabels.slice(automaticLabels));
    // Offered and not taken: not asked again in this roll's later phases
    for (const id of offered) if (!taken.has(id)) session.declined.add(id);
    if (showRoll && roll !== offeredOn) {
      await showChange(offeredOn, roll);
      // Its before and after names them on the card already
      toNote = [];
    }
    await note();
  };

  // A provider that answers (`ask`), or a choice made already: the selection applied in the application order, asked
  // again with what is left after a reroll or a replacement
  const preChosen = options.preChosen ? [...options.preChosen] : undefined;
  const prompter = preChosen ? { ask: async () => preChosen.splice(0) } : bonusPromptService?.get();
  if (prompter?.ask) {
    try {
      while (optional.length) {
        const ids = await prompter.ask({ title, actor, roll, rollHTML: visible() ? await midiRenderRoll(roll) : "Hidden Roll",
          phase, candidates: optional, timeout });
        if (!ids?.length) break;
        // An answer is an id, or an id with its selection
        const answers = new Map(ids.map(answer => typeof answer === "string" ? [answer, undefined] : [answer.id, answer.selection] as const));
        const picked = orderForApplication(optional.filter(c => answers.has(c.id)).map(c => answers.get(c.id) ? { ...c, selection: answers.get(c.id) } : c));
        for (const candidate of picked) if (optional.some(c => c.id === candidate.id)) await take(candidate);
        if (!picked.some(c => c.effect.kind === "reroll" || c.effect.kind === "replace" || c.effect.kind === "mode")) break;
      }
    } catch (err) {
      TroubleShooter.recordError(err, "midi-qol | bonus prompt ask");
    } finally {
      decision?.finish();
    }
    await finish();
    return roll;
  }
  const rollHTML = await midiRenderRoll(roll);
  const chosen = new Promise<Roll>(resolve => {
    openBonusPrompt({
      actor, title, content: visible() ? rollHTML : "Hidden Roll", currentRoll: roll, rollHTML, timeout,
      item: query.item, workflow, candidates: optional, onCandidate, request, responses: options.responses,
      bonusQuery: query, bonusPhase: phase,
      close: async () => {
        await finish();
        resolve(roll);
      }
    }).render({ force: true });
  });
  return chosen.finally(() => decision?.finish());
}
