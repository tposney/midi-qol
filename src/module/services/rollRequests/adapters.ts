import type { QueueSaveRollOptions, SaveDetails, TokenOrDocument } from "../../../globals.js";
import { i18nFormat } from "../../../midi-qol.js";
import { preferredActiveGM, rollAbility, SAVE_REQUEST } from "../../GMAction.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { configSettings } from "../../settings.js";
import { CONCENTRATION_REQUEST, dnd5eRollType, playerForActor } from "../../utils.js";
import { askUser } from "../../lib/requests.js";
import type { SelectOptions } from "../../../globals.js";
import { providers } from "../../api/services.js";
import { installedModules } from "../../setupModules.js";
import type { Workflow } from "../../Workflow.js";
import { MIDI_ROLL_ADAPTERS } from "./ids.js";
import { epicRolls, flashRolls, monksTokenBar } from "./modules.js";
import { rollKind } from "./kinds.js";
import { rollRequest, rollRequestsService } from "./service.js";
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
  supports: supports(true, [...WORKFLOW_KINDS, "concentration"]),
  send(request, targets, context) {
    if (!context.workflow) return answerFromCard(request, targets, context);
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
  if (request.kind === "concentration") return askConcentration(request, target, user);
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

/** The actor's concentration roll on the GM's client, its dialog as the request's target says (autoDialog) */
function gmConcentrationRoll(actor: Actor.Implementation, request: RollRequest, dialog: boolean): Promise<AdapterAnswer> {
  // @ts-expect-error no dnd5e-types
  return actor.rollConcentration({ legacy: false, target: request.dc }, { configure: dialog }, { create: true, rollMode: "gm" });
}

/**
 * A concentration roll asked of its player through the request core: their dialog shows the deadline; on time-out,
 * disconnect or the GM's choice the GM rolls it, and a roll the player confirms after that is cancelled (dnd5e's
 * rollConcentration hook ends concentration wherever it's rolled, so two rolls could both count)
 */
function askConcentration(request: RollRequest, target: RollTarget, user: User.Implementation): Promise<AdapterAnswer> {
  const actor = fromUuidSync(target.actorUuid, { strict: false }) as Actor.Implementation | null;
  if (!actor) return Promise.resolve(null);
  const gmRoll = () => gmConcentrationRoll(actor, request, false);
  return askUser<AdapterAnswer>(user, {
    type: CONCENTRATION_REQUEST, data: { actorUuid: target.actorUuid, target: request.dc, create: true, rollMode: "gm" },
    kind: "concentration", actorUuid: target.actorUuid, tokenUuid: target.tokenUuid, label: request.cause.label,
    timeoutMs: request.timeoutMs, fallback: gmRoll,
    gmChoices: { roll: { label: "midi-qol.PlayerWaits.Choice.normal", value: gmRoll } }
  }).settled.then(settled => settled.value, () => null);
}

/**
 * A concentration check asked from dnd5e's concentration card, with no workflow: rolled as midi's settings say for
 * its creature (rollRequests: the player's dialog, the card itself, a module that can roll it); otherwise the owner is
 * asked when connected, else the GM rolls it (with the dialog for autoDialog)
 * @param actor the concentrating creature
 * @param token its token, when the card names one
 * @param dc the check's DC
 * @param card the card asking for it, which the chat-card adapter waits on
 */
export async function requestConcentrationCheck(actor: Actor.Implementation, token: TokenDocument.Implementation | undefined, dc: number, card: ChatMessage.Implementation) {
  const { player, adapter, showRollDialog } = rollSettingsFor(token ?? actor, false);
  const actorUuid = actor.uuid ?? "";
  const target: RollTarget = {
    id: token?.uuid ?? actorUuid, ...(token?.uuid ? { tokenUuid: token.uuid } : {}), actorUuid,
    roller: player ? { kind: player.isGM ? "gm" : "player", userId: player.id! } : { kind: "auto" }, mode: "normal", ...(adapter ? { adapter } : {})
  };
  const request: RollRequest = {
    id: foundry.utils.randomID(), kind: "concentration", choices: {}, dc, showDC: true, messageMode: "gm",
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
    cause: { label: i18nFormat("midi-qol.PlayerWaits.ConcentrationLabel", { dc }), card: card.uuid ?? undefined },
    tags: { concentration: true }, targets: [target]
  };
  const owner = playerForActor(actor) as User.Implementation | undefined;
  return rollRequest(request, {
    autoRoll: () => owner?.active && !owner.isSelf && !owner.isGM ? askConcentration(request, target, owner) : gmConcentrationRoll(actor, request, showRollDialog)
  });
}

/** Whether a roll message is a roll of the kind: dnd5e marks a concentration roll as a save of type concentration */
function rollMessageOf(kind: string, message: ChatMessage.Implementation): boolean {
  const concentration = foundry.utils.getProperty(message, "system.type") === "concentration";
  const rolled = dnd5eRollType(message);
  if (kind === "concentration") return rolled === "save" && concentration;
  return !concentration && rolled === ({ save: "save", check: "ability", skill: "skill", tool: "tool" } as Record<string, string>)[kind];
}

/**
 * With no workflow, the card the request names (dnd5e's concentration card) is the chat request: each target's answer
 * is its creature's next roll of the kind (its roll message, from the card or anywhere); past the deadline the GM rolls it
 */
function answerFromCard(request: RollRequest, targets: RollTarget[], context: RollRequestContext): AdapterEntry[] {
  if (!request.cause.card) throw new Error(`midi-qol | the chat card adapter needs a workflow or a card asking for the roll`);
  const waiting = new Map<string, (answer: AdapterAnswer) => void>();
  context.listen("createChatMessage", `card.${request.id}`, (message: ChatMessage.Implementation) => {
    if (!rollMessageOf(request.kind, message)) return;
    const uuid = ChatMessage.getSpeakerActor(message.speaker)?.uuid;
    const resolve = uuid ? waiting.get(uuid) : undefined;
    if (!resolve) return;
    waiting.delete(uuid!);
    resolve(message.rolls as Roll[]);
  });
  return targets.map(target => ({
    answer: new Promise<AdapterAnswer>(resolve => {
      waiting.set(target.actorUuid, resolve);
      if (request.timeoutMs > 0) setTimeout(() => {
        if (!waiting.delete(target.actorUuid)) return;
        const actor = fromUuidSync(target.actorUuid, { strict: false }) as Actor.Implementation | null;
        const kind = rollKind(request.kind);
        const choice = kind?.choiceFrom ? request.choices[kind.choiceFrom]?.[0] : undefined;
        resolve(actor && kind ? kind.roll(actor, { choice, mode: target.mode, dc: request.dc, dialog: { configure: false } }) : null);
      }, request.timeoutMs);
    })
  }));
}

/** A connected player's creature: their own roll dialog, through the request core */
const player: RollAdapter = {
  supports: supports(true, [...WORKFLOW_KINDS, "concentration"]),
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

/**
 * Who rolls a creature's save or check, and the adapter midi's settings name to ask for it (a module's adapter may
 * claim it first; none: midi's automatic roll). The setting is the players', or the GM's for a linked or an unlinked
 * NPC. `simulate` turns off the roll modules and the GM's prompt.
 * @param target the creature: its token, or an actor (a linked one's setting)
 * @param simulate a simulated roll
 */
export function rollSettingsFor(target: TokenOrDocument | Actor.Implementation, simulate: boolean
): { player: User | undefined, showRollDialog: boolean, GMprompt: string, adapter: string | undefined } {
  const actor = target instanceof Actor ? target : target.actor;
  let player: User | null | undefined = playerForActor(actor);
  if (!player || !player.active) player = preferredActiveGM();
  const gm = !!player?.isGM;
  const linked = target instanceof Actor ? !target.isToken : !!tokenFor(target)?.isLinked;
  const setting: string = !gm ? configSettings.playerRollSaves : linked ? configSettings.rollNPCLinkedSaves : configSettings.rollNPCSaves;
  const showRollDialog = gm ? !simulate && setting === "autoDialog"
    : ["noneDialogPublic", "noneDialogPrivate", "noneDialogSelf", "noneDialogBlind"].includes(setting);
  const GMprompt = gm && !simulate ? setting : "none";
  const adapter = simulate ? undefined
    : settingAdapter(setting) ?? ((gm ? GMprompt === "none" : !!player && setting === "chat") ? MIDI_ROLL_ADAPTERS.chat
    : player && !gm ? MIDI_ROLL_ADAPTERS.player : undefined);
  return { player: player ?? undefined, showRollDialog, GMprompt, adapter };
}

/** The save settings that name an adapter that can't answer: the setting's key and the adapter */
export function unavailableSettingAdapters(settings: Record<string, string>): { key: string, adapter: string, label: string }[] {
  const unavailable = new Map(settingAdapters().filter(p => !p.available).map(p => [p.id, p.label ?? p.id]));
  return Object.entries(settings).filter(([, value]) => unavailable.has(value)).map(([key, adapter]) => ({ key, adapter, label: unavailable.get(adapter)! }));
}
