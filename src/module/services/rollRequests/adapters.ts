import type { QueueSaveRollOptions, SaveDetails } from "../../../globals.js";
import { rollAbility, SAVE_REQUEST } from "../../GMAction.js";
import { askUser } from "../../lib/requests.js";
import type { SelectOptions } from "../../../globals.js";
import { providers } from "../../api/services.js";
import { installedModules } from "../../setupModules.js";
import type { Workflow } from "../../Workflow.js";
import { MIDI_ROLL_ADAPTERS } from "./ids.js";
import { epicRolls, flashRolls, monksTokenBar } from "./modules.js";
import { rollRequestsService } from "./service.js";
import type { AdapterAnswer, AdapterEntry, AdapterSupport, RollAdapter, RollRequest, RollRequestContext, RollTarget } from "./types.js";

/*
 * midi's own adapters, asking through the workflow's request builders (a use's saves and checks): each target carries
 * what they need as `options.midi`. The settings name them (Workflow#determineTargetRollSettings).
 */

export { MIDI_ROLL_ADAPTERS };

/** What midi's adapters read of a target: the workflow's own request */
export const midiTarget = (target: RollTarget) => target.options?.midi as QueueSaveRollOptions;

function workflowOf(context: RollRequestContext): Workflow {
  if (!context.workflow) throw new Error("midi-qol | midi's roll adapters ask through a workflow");
  return context.workflow as Workflow;
}

/** A save answered by a module that rolls a batch: waited for until the module's answer matches it (by token) */
function pending(workflow: Workflow, request: QueueSaveRollOptions): Promise<AdapterAnswer> {
  return workflow.pendingSaves.wait(request.target).promise;
}

/** The batch's shared details, from its first target (every target of one request asks the same roll) */
function shared(requests: QueueSaveRollOptions[]) {
  const { rollInfo, saveDetails, displayOptions } = requests[0];
  return { rollType: rollInfo.type ?? "save", abilities: rollInfo.abilities, skills: rollInfo.skills, tools: rollInfo.tools,
    dc: saveDetails.rollDC as number | undefined, whisper: displayOptions.whisper };
}

/** Roll messages answer a chat card (and a Monk's TokenBar request, by any roll of the token): created in a trap's flow, rendered otherwise */
function listenForRollMessages(workflow: Workflow, context: RollRequestContext) {
  const hook = workflow.flowId === "midi-qol.trap" ? "createChatMessage" : "renderChatMessageHTML";
  context.listen(hook, "rollMessages", workflow.processSaveRoll.bind(workflow));
}

const split = <T>(requests: QueueSaveRollOptions[], build: (request: QueueSaveRollOptions) => T) => ({
  player: requests.filter(r => !r.playerInfo.player?.isGM).map(build),
  gm: requests.filter(r => !!r.playerInfo.player?.isGM).map(build)
});

const WORKFLOW_KINDS = ["save", "check", "skill", "tool"];
const supports = (tools: boolean, kinds = WORKFLOW_KINDS): AdapterSupport => ({ kinds, choices: "many", tools, hiddenDC: true });

/** A module that answers a batch through its own message or hook, matched back to the targets by token or actor */
function moduleAdapter(listen: (workflow: Workflow, context: RollRequestContext) => void,
  dispatch: (workflow: Workflow, requests: QueueSaveRollOptions[]) => void, support: AdapterSupport,
  module: Pick<RollAdapter, "recognises" | "fastForward">): RollAdapter {
  return {
    supports: support,
    ...module,
    send(_request, targets, context) {
      const workflow = workflowOf(context);
      listen(workflow, context);
      const requests = targets.map(midiTarget);
      const entries = requests.map(r => ({ answer: pending(workflow, r) }));
      dispatch(workflow, requests);
      return entries;
    }
  };
}

/*
 * No deadline for Monk's TokenBar or Flash Rolls: the save waits for the module's roll. A GM
 * can roll it for the player from the chat log. With no GM connected, a GM-side request can't be sent.
 */
const monks = moduleAdapter((workflow, context) => {
  // Revealed rolls come as updates to Monk's message; a roll by the token answers it too
  context.listen("updateChatMessage", "monks", (message: ChatMessage.Implementation, update: ChatMessage.UpdateData) => monksTokenBar.answer(workflow, message, update));
  listenForRollMessages(workflow, context);
}, (workflow, requests) => {
  const { player, gm } = split(requests, r => monksTokenBar.build(r.target, r.saveDetails));
  const s = shared(requests);
  monksTokenBar.dispatch(workflow, player, gm, s.rollType, s.abilities, s.skills, s.dc, s.whisper);
}, supports(false), { recognises: monksTokenBar.recognises, fastForward: monksTokenBar.fastForward });

const flash = moduleAdapter((workflow, context) => {
  context.listen("flash-rolls-5e.rollComplete", "flash", (data: Parameters<typeof flashRolls.answer>[1]) => flashRolls.answer(workflow, data));
}, (workflow, requests) => {
  const { player, gm } = split(requests, r => flashRolls.build(r.target, r.saveDetails));
  const s = shared(requests);
  flashRolls.dispatch(workflow, player, gm, s.rollType, s.abilities, s.skills, s.tools, s.dc);
}, supports(true), { recognises: flashRolls.recognises });

const epic = moduleAdapter(() => { }, (workflow, requests) => {
  const { player, gm } = split(requests, r => epicRolls.build(r.target, r.saveDetails));
  const s = shared(requests);
  epicRolls.dispatch(workflow, player, gm, s.rollType, s.dc);
}, supports(true), { recognises: epicRolls.recognises });

/** A whispered chat card the player (or, for the GM's creatures with "none", the GM) answers by rolling */
const chat: RollAdapter = {
  supports: supports(true),
  send(_request, targets, context) {
    const workflow = workflowOf(context);
    listenForRollMessages(workflow, context);
    return targets.map(midiTarget).map(r => {
      const { promise, requestCard } = workflow.createPlayerChatSaveRequest(
        r.target, r.playerInfo.player!, r.saveDetails, r.rollInfo.type, r.rollInfo.abilities, r.rollInfo.skills, r.rollInfo.tools,
        r.saveDetails.rollDC as number | undefined, r.displayOptions.showRoll, r.playerInfo.GMprompt, r.isMagicSave, r.rollInfo.action);
      return { answer: promise, requestCard } as AdapterEntry;
    });
  }
};

/**
 * A roll asked with no workflow (a rule's save by another creature): the player's own dialog through the request core
 * (its deadline; the GM can roll it for them), else rolled for them on the GM's client
 */
function askPlayerRoll(request: RollRequest, target: RollTarget): Promise<AdapterAnswer> {
  const user = target.roller.userId ? game.users?.get(target.roller.userId) : undefined;
  if (!user) return Promise.resolve(null);
  const { abilities = [], skills = [], tools = [] } = request.choices;
  const saveDetails: SaveDetails = {
    actorUuid: target.actorUuid, advantage: target.mode === "advantage" || undefined, disadvantage: target.mode === "disadvantage" || undefined,
    modifierTracker: undefined, isFriendly: !!request.tags.friendly, isMagicSave: !!request.tags.magic, isConcentrationCheck: !!request.tags.concentration,
    rollDC: request.dc, saveItemUuid: request.cause.itemUuid ?? "", workflowId: request.cause.workflowId ?? "", itemCardUuid: "", workflowOptions: {},
    rollType: request.kind, rollAbilities: abilities, rollSkills: skills, rollTools: tools, itemId: ""
  };
  const displayOptions = { fastForward: false, chatMessage: true, showTargetDC: request.showDC };
  const forPlayer = { saveDetails, displayOptions: { ...displayOptions, fastForward: true, forUserId: user.id ?? undefined } };
  const rollForThem = () => rollAbility(forPlayer) as Promise<AdapterAnswer>;
  return askUser<AdapterAnswer>(user, {
    type: SAVE_REQUEST, data: { saveDetails, displayOptions }, kind: request.kind === "save" ? "save" : "check", actorUuid: target.actorUuid,
    label: request.cause.label, timeoutMs: request.timeoutMs, fallback: rollForThem,
    gmChoices: { roll: { label: "midi-qol.PlayerWaits.Choice.normal", value: rollForThem } }
  }).settled.then(settled => settled.value, () => null);
}

/** A connected player's creature: their own roll dialog, through the request core */
const player: RollAdapter = {
  supports: supports(true),
  send(request, targets, context) {
    if (!context.workflow) return targets.map(target => ({ answer: askPlayerRoll(request, target), asked: true }));
    const workflow = workflowOf(context);
    return targets.map(midiTarget).map(r => ({ answer: workflow.askPlayerSave(r.target, r.playerInfo.player!, r.saveDetails, r.rollInfo, r.displayOptions), asked: true }));
  }
};

/** midi rolls it: on the owner's or a GM's client (auto, autoDialog), or here; the workflow's automatic roll */
export function workflowAutoRoll(workflow: Workflow): (target: RollTarget) => Promise<AdapterAnswer> {
  return target => {
    const r = midiTarget(target);
    return workflow.createStandardSaveRoll(r.target, r.saveDetails, r.displayOptions.whisper, r.displayOptions.showRoll,
      r.displayOptions.showRollDialog, r.displayOptions.simulate);
  };
}

/** midi's own adapters, by id: another module that claims some targets can hand others to one of these */
export const midiRollAdapters: Record<string, RollAdapter> = {
  [MIDI_ROLL_ADAPTERS.player]: player, [MIDI_ROLL_ADAPTERS.chat]: chat,
  [MIDI_ROLL_ADAPTERS.monks]: monks, [MIDI_ROLL_ADAPTERS.flash]: flash, [MIDI_ROLL_ADAPTERS.epic]: epic
};

export function registerMidiRollAdapters() {
  rollRequestsService.register(MIDI_ROLL_ADAPTERS.player, player, { label: "midi-qol.Services.Member.rollDialog" });
  rollRequestsService.register(MIDI_ROLL_ADAPTERS.chat, chat, { label: "midi-qol.Services.Member.rollChat" });
  rollRequestsService.register(MIDI_ROLL_ADAPTERS.monks, monks, { label: "Monk's TokenBar", available: () => !!installedModules.get("monks-tokenbar") });
  rollRequestsService.register(MIDI_ROLL_ADAPTERS.flash, flash, { label: "Flash Rolls 5e", available: () => !!installedModules.get("flash-rolls-5e") });
  rollRequestsService.register(MIDI_ROLL_ADAPTERS.epic, epic, { label: "Epic Rolls 5e", available: () => !!installedModules.get("epic-rolls-5e") });
}

/** The adapters a save setting can name: every registered one except midi's player dialog and chat card (its own choices) */
const settingAdapters = () => providers("rollRequests").filter(p => p.id !== MIDI_ROLL_ADAPTERS.player && p.id !== MIDI_ROLL_ADAPTERS.chat);

/**
 * A save setting's choices (playerRollSaves, rollNPCSaves, rollNPCLinkedSaves): midi's own, then each registered
 * adapter; one that can't answer (its module not active) is listed but can't be chosen.
 * @param own midi's own choices
 * @param notAvailable the text added to an adapter that can't answer
 */
export function withRollAdapters(own: SelectOptions, notAvailable: string): SelectOptions {
  return { ...own, ...Object.fromEntries(settingAdapters().map(p => [p.id,
    { label: p.available ? p.label ?? p.id : `${p.label ?? p.id} - ${notAvailable}`, hint: "", disabled: !p.available }])) };
}

/** The adapter a save setting's value names, if it names one */
export const settingAdapter = (setting: string): string | undefined => settingAdapters().some(p => p.id === setting) ? setting : undefined;

/** The save settings that name an adapter that can't answer: the setting's key and the adapter */
export function unavailableSettingAdapters(settings: Record<string, string>): { key: string, adapter: string, label: string }[] {
  const unavailable = new Map(settingAdapters().filter(p => !p.available).map(p => [p.id, p.label ?? p.id]));
  return Object.entries(settings).filter(([, value]) => unavailable.has(value)).map(([key, adapter]) => ({ key, adapter, label: unavailable.get(adapter)! }));
}
