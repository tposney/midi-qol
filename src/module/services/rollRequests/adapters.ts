import type { QueueSaveRollOptions, SaveDetails, SelectOptions, TokenOrDocument } from "../../../globals.js";
import { i18nFormat } from "../../../midi-qol.js";
import { entries, providers } from "../../api/services.js";
import { ACTION_SAVE_REQUEST, preferredActiveGM, rollAbility, SAVE_REQUEST, unTimedExecuteAsGM } from "../../GMAction.js";
import { gmRollChoices } from "../../lib/playerWaits.js";
import { askUser } from "../../lib/requests.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { configSettings } from "../../settings.js";
import { installedModules } from "../../setupModules.js";
import { CONCENTRATION_REQUEST, dnd5eRollType, playerForActor, answererFor } from "../../utils.js";
import type { Workflow } from "../../Workflow.js";
import { MIDI_ROLL_ADAPTERS } from "./ids.js";
import { epicRolls, flashRolls, listenForRollMessages, moduleRequest, moduleUse, monksTokenBar, type RollModule } from "./modules.js";
import { supportsRequest } from "./route.js";
import { kindRoll, rollRequest, rollRequestsService } from "./service.js";
import type { AdapterAnswer, AdapterEntry, AdapterSupport, RollAdapter, RollMode, RollRequest, RollRequestContext, RollTarget } from "./types.js";

/*
 * midi's own adapters. In a use (a workflow) they ask through its request builders, each target carrying what they
 * need as `options.midi`; without one (a rule's save, a concentration check) the player's dialog and the chat card
 * ask from the request alone. The settings name them (rollSettingsFor).
 */

export { MIDI_ROLL_ADAPTERS };

/** What midi's adapters read of a target in a use: the workflow's own request */
export const midiTarget = (target: RollTarget) => target.options?.midi as QueueSaveRollOptions;

function workflowOf(context: RollRequestContext): Workflow {
  if (!context.workflow) throw new Error("midi-qol | midi's roll adapters ask through a workflow");
  return context.workflow as Workflow;
}

const WORKFLOW_KINDS = ["save", "check", "skill", "tool"];
const supports = (tools: boolean, kinds = WORKFLOW_KINDS): AdapterSupport => ({ kinds, choices: "many", tools, hiddenDC: true });

/** A request's target id for a creature: its token's uuid, else its actor's */
export function saveTargetId(creature: TokenOrDocument | Actor.Implementation): string {
  return (creature instanceof Actor ? undefined : tokenFor(creature)?.uuid) ?? (creature instanceof Actor ? creature : creature.actor)?.uuid ?? "";
}

/**
 * A creature as a request's target: who rolls it and the adapter its setting names (rollSettingsFor, or the caller's)
 * @param creature its token, or an actor
 * @param who the user who rolls it (none: midi's automatic roll) and the adapter that asks
 * @param mode midi's advantage decision
 * @param options what midi's own adapters need (`midi`)
 */
export function rollTargetFor(creature: TokenOrDocument | Actor.Implementation, who: { player?: User | null, adapter?: string },
  mode: RollMode = "normal", options?: Record<string, unknown>): RollTarget {
  const tokenUuid = creature instanceof Actor ? undefined : tokenFor(creature)?.uuid ?? undefined;
  const actor = creature instanceof Actor ? creature : creature.actor;
  const { player, adapter } = who;
  return {
    id: saveTargetId(creature), ...(tokenUuid ? { tokenUuid } : {}), actorUuid: actor?.uuid ?? "",
    roller: player ? { kind: player.isGM ? "gm" : "player", userId: player.id! } : { kind: "auto" }, mode,
    ...(adapter ? { adapter } : {}), ...(options ? { options } : {})
  };
}

/** A module that answers a batch through its own message or hook, matched back to the use's pending saves */
function moduleAdapter(module: RollModule, support: AdapterSupport): RollAdapter {
  return {
    supports: support,
    recognises: config => module.recognises(config),
    ...(module.fastForward ? { fastForward: () => module.fastForward!() } : {}),
    send(request, targets, context) {
      const use = moduleUse(workflowOf(context));
      module.listen?.(use, context);
      const requests = targets.map(midiTarget);
      const answers = requests.map(r => use.waits.withPlayerWait(r, use.waits.wait(r.target).promise));
      const entries = (gm: boolean) => requests.filter(r => !!r.playerInfo.player?.isGM === gm).map(r => moduleRequest(r.target, r.saveDetails));
      const { abilities = [], skills = [], tools = [] } = request.choices;
      module.dispatch(use, { player: entries(false), gm: entries(true), rollType: request.kind, abilities, skills, tools, dc: request.dc,
        whisper: request.messageMode !== "public" });
      return answers.map(answer => ({ answer }));
    }
  };
}

/*
 * No deadline for Monk's TokenBar or Flash Rolls: the save waits for the module's roll. A GM
 * can roll it for the player from the chat log. With no GM connected, a GM-side request can't be sent.
 */
const monks = moduleAdapter(monksTokenBar, supports(false));
const flash = moduleAdapter(flashRolls, supports(true));
const epic = moduleAdapter(epicRolls, supports(true));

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
  const waiting = new Map<string, (answer: AdapterAnswer | Promise<AdapterAnswer>) => void>();
  context.listen("createChatMessage", `card.${request.id}`, (message: ChatMessage.Implementation) => {
    const uuid = rollMessageOf(request.kind, message) ? ChatMessage.getSpeakerActor(message.speaker)?.uuid : undefined;
    const resolve = uuid ? waiting.get(uuid) : undefined;
    if (!resolve) return;
    waiting.delete(uuid!);
    resolve(message.rolls as Roll[]);
  });
  return targets.map(target => ({
    answer: new Promise<AdapterAnswer>(resolve => {
      waiting.set(target.actorUuid, resolve);
      if (request.timeoutMs > 0) setTimeout(() => { if (waiting.delete(target.actorUuid)) resolve(kindRoll(request, target)); }, request.timeoutMs);
    })
  }));
}

/** A whispered chat card the player (or, for the GM's creatures with "none", the GM) answers by rolling */
const chat: RollAdapter = {
  supports: supports(true, [...WORKFLOW_KINDS, "concentration"]),
  send(request, targets, context) {
    if (!context.workflow) return answerFromCard(request, targets, context);
    const workflow = workflowOf(context);
    listenForRollMessages(moduleUse(workflow), context);
    return targets.map(midiTarget).map(r => {
      const { promise, requestCard } = workflow.createPlayerChatSaveRequest(
        r.target, r.playerInfo.player!, r.saveDetails, r.rollInfo.type, r.rollInfo.abilities, r.rollInfo.skills, r.rollInfo.tools,
        r.saveDetails.rollDC as number | undefined, r.displayOptions.showRoll, r.playerInfo.GMprompt, r.isMagicSave, r.rollInfo.action);
      return { answer: workflow.pendingSaves.withPlayerWait(r, promise), ...(requestCard ? { requestCard } : {}) };
    });
  }
};

/** The actor's concentration roll on the GM's client, with its dialog or not */
function gmConcentrationRoll(actor: Actor.Implementation, request: RollRequest, dialog: boolean): Promise<AdapterAnswer> {
  // @ts-expect-error no dnd5e-types
  return actor.rollConcentration({ legacy: false, target: request.dc }, { configure: dialog }, { create: true, rollMode: "gm" });
}

/** What a caller with no workflow adds to the player's ask (`target.options.ask`): a contest's card note, an effect's name */
export interface PlayerAsk { saveDetails?: Partial<SaveDetails>, displayOptions?: Record<string, unknown>, effectName?: string }

/**
 * A roll asked of the target's player with no workflow, through the request core: their dialog shows the deadline; on
 * time-out, disconnect or the GM's choice it is rolled for them (a concentration check on the GM's client, where a
 * roll the player confirms after that is cancelled: dnd5e's rollConcentration hook ends concentration wherever it's
 * rolled, so two rolls could both count). An action roll (`tags.action`) is the player's to take: they confirm or
 * decline, and nothing is rolled on a time-out.
 */
function askPlayerRoll(request: RollRequest, target: RollTarget): Promise<AdapterAnswer> {
  const user = target.roller.userId ? game.users?.get(target.roller.userId) : undefined;
  const actor = fromUuidSync(target.actorUuid, { strict: false }) as Actor.Implementation | null;
  if (!user || !actor) return Promise.resolve(null);
  let ask: { type: string, data: object, kind: string, rollForThem: () => Promise<AdapterAnswer> };
  if (request.kind === "concentration") {
    ask = { type: CONCENTRATION_REQUEST, data: { actorUuid: target.actorUuid, target: request.dc, create: true, rollMode: "gm" }, kind: "concentration",
      rollForThem: () => gmConcentrationRoll(actor, request, false) };
  } else {
    const { abilities = [], skills = [], tools = [] } = request.choices;
    const given = target.options?.ask as PlayerAsk | undefined;
    const saveDetails: SaveDetails = {
      actorUuid: target.actorUuid, advantage: target.mode === "advantage" || undefined, disadvantage: target.mode === "disadvantage" || undefined,
      modifierTracker: undefined, isFriendly: !!request.tags.friendly, isMagicSave: !!request.tags.magic, isConcentrationCheck: !!request.tags.concentration,
      rollDC: request.dc, saveItemUuid: request.cause.itemUuid ?? "", workflowId: request.cause.workflowId ?? "", itemCardUuid: "", workflowOptions: {},
      rollType: request.kind, rollAbilities: abilities, rollSkills: skills, rollTools: tools, itemId: "", ...(given?.saveDetails ?? {})
    };
    const displayOptions = { fastForward: false, chatMessage: true, showTargetDC: request.showDC, ...(given?.displayOptions ?? {}) };
    const forPlayer = (fastForward: boolean, mode?: RollMode) => ({
      saveDetails: mode ? { ...saveDetails, advantage: mode === "advantage", disadvantage: mode === "disadvantage" } : saveDetails,
      displayOptions: { ...displayOptions, fastForward, forUserId: user.id ?? undefined }
    });
    // Rolled for them on a GM's client (this one, or the preferred GM's); with no GM, here without prompts
    const rollFor = (fastForward: boolean, mode?: RollMode): Promise<AdapterAnswer> => (game.user?.isGM ? rollAbility(forPlayer(fastForward, mode))
      : preferredActiveGM() ? unTimedExecuteAsGM("rollAbility", forPlayer(fastForward, mode))
      : rollAbility({ ...forPlayer(true, mode), displayOptions: { ...forPlayer(true, mode).displayOptions, unattended: true } })) as Promise<AdapterAnswer>;
    const kind = request.tags.contest ? "contest" : request.kind === "save" ? "save" : "check";
    ask = request.tags.action
      ? { type: ACTION_SAVE_REQUEST, data: { actorUuid: target.actorUuid, effectName: given?.effectName ?? request.cause.label, saveDetails, displayOptions },
        kind, rollForThem: () => Promise.resolve(null) }
      : { type: SAVE_REQUEST, data: { saveDetails, displayOptions }, kind, rollForThem: () => rollFor(true) };
    return askUser<AdapterAnswer>(user, {
      type: ask.type, data: ask.data, kind: ask.kind, actorUuid: target.actorUuid, tokenUuid: target.tokenUuid, label: request.cause.label,
      timeoutMs: request.timeoutMs, fallback: ask.rollForThem,
      gmChoices: request.tags.action
        ? { roll: { label: "midi-qol.PlayerWaits.Choice.normal", value: () => rollFor(true) }, skip: () => null }
        : gmRollChoices(rollFor)
    }).settled.then(settled => settled.value, () => null);
  }
  return askUser<AdapterAnswer>(user, {
    type: ask.type, data: ask.data, kind: ask.kind, actorUuid: target.actorUuid, tokenUuid: target.tokenUuid, label: request.cause.label,
    timeoutMs: request.timeoutMs, fallback: ask.rollForThem,
    gmChoices: { roll: { label: "midi-qol.PlayerWaits.Choice.normal", value: ask.rollForThem } }
  }).settled.then(settled => settled.value, () => null);
}

/** A connected player's creature: their own roll dialog, through the request core */
const player: RollAdapter = {
  supports: { ...supports(true, [...WORKFLOW_KINDS, "concentration"]), tags: ["action", "contest", "rule"] },
  send(request, targets, context) {
    if (!context.workflow) return targets.map(target => ({ answer: askPlayerRoll(request, target) }));
    const workflow = workflowOf(context);
    return targets.map(midiTarget).map(r => ({ answer: workflow.askPlayerSave(r.target, r.playerInfo.player!, r.saveDetails, r.rollInfo, r.displayOptions) }));
  }
};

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
  const settings = rollSettingsFor(token ?? actor, false);
  const request: RollRequest = {
    id: foundry.utils.randomID(), kind: "concentration", choices: {}, dc, showDC: true, messageMode: "gm",
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
    cause: { label: i18nFormat("midi-qol.PlayerWaits.ConcentrationLabel", { dc }), card: card.uuid ?? undefined },
    tags: { concentration: true }, targets: [rollTargetFor(token ?? actor, settings)]
  };
  const owner = playerForActor(actor) as User.Implementation | undefined;
  return rollRequest(request, {
    autoRoll: target => owner?.active && !owner.isSelf && !owner.isGM
      ? askPlayerRoll(request, { ...target, roller: { kind: "player", userId: owner.id! } })
      : gmConcentrationRoll(actor, request, settings.showRollDialog)
  });
}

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
  const player = answererFor(actor);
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

/**
 * Who asks a creature for an action save, a contest side or a rule's save by another creature: the module adapter its
 * save setting names when that one takes the request, else `player`'s dialog (none: midi rolls it)
 */
export function askerFor(creature: TokenOrDocument | Actor.Implementation, player: User | undefined, request: Omit<RollRequest, "targets">): { player?: User, adapter?: string } {
  const { adapter, player: answerer } = rollSettingsFor(creature, false);
  const module = adapter !== MIDI_ROLL_ADAPTERS.player ? entries<RollAdapter>("rollRequests").find(e => e.id === adapter)?.provider : undefined;
  if (module && supportsRequest(module.supports, { ...request, targets: [] })) return { player: answerer, adapter };
  return player ? { player, adapter: MIDI_ROLL_ADAPTERS.player } : {};
}

/** The save settings that name an adapter that can't answer: the setting's key and the adapter */
export function unavailableSettingAdapters(settings: Record<string, string>): { key: string, adapter: string, label: string }[] {
  const unavailable = new Map(settingAdapters().filter(p => !p.available).map(p => [p.id, p.label ?? p.id]));
  return Object.entries(settings).filter(([, value]) => unavailable.has(value)).map(([key, adapter]) => ({ key, adapter, label: unavailable.get(adapter)! }));
}
