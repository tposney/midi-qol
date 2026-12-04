import type { QueueSaveRollOptions } from "../../../globals.js";
import { installedModules } from "../../setupModules.js";
import type { Workflow } from "../../Workflow.js";
import { rollRequestsService } from "./service.js";
import type { AdapterAnswer, AdapterEntry, AdapterSupport, RollAdapter, RollRequestContext, RollTarget } from "./types.js";

/*
 * midi's own adapters, asking through the workflow's request builders (a use's saves and checks): each target carries
 * what they need as `options.midi`. The settings name them (Workflow#determineTargetRollSettings).
 */

/** midi's adapters, by id */
export const MIDI_ROLL_ADAPTERS = {
  player: "midi-qol.player",
  chat: "midi-qol.chat",
  monks: "midi-qol.monks-tokenbar",
  flash: "midi-qol.flash-rolls",
  epic: "midi-qol.epic-rolls"
} as const;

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
  dispatch: (workflow: Workflow, requests: QueueSaveRollOptions[]) => void, support: AdapterSupport): RollAdapter {
  return {
    supports: support,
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
  context.listen("updateChatMessage", "monks", workflow.monksSavingCheck.bind(workflow));
  listenForRollMessages(workflow, context);
}, (workflow, requests) => {
  const { player, gm } = split(requests, r => workflow.buildMonksTokenBarRequest(r.target, r.saveDetails));
  const s = shared(requests);
  workflow.dispatchMonksTokenBarSaves(player, gm, s.rollType, s.abilities, s.skills, s.dc, s.whisper);
}, supports(false));

const flash = moduleAdapter((workflow, context) => {
  context.listen("flash-rolls-5e.rollComplete", "flash", workflow.flashSavingCheck.bind(workflow));
}, (workflow, requests) => {
  const { player, gm } = split(requests, r => workflow.buildFlashRollsRequest(r.target, r.saveDetails));
  const s = shared(requests);
  workflow.dispatchFlashRollsSaves(player, gm, s.rollType, s.abilities, s.skills, s.tools, s.dc);
}, supports(true));

const epic = moduleAdapter(() => { }, (workflow, requests) => {
  const { player, gm } = split(requests, r => workflow.buildEpicRollsRequest(r.target, r.saveDetails));
  const s = shared(requests);
  workflow.dispatchEpicRollsSaves(player, gm, s.rollType, s.dc);
}, supports(true));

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

/** A connected player's creature: their own roll dialog, through the request core */
const player: RollAdapter = {
  supports: supports(true),
  send(_request, targets, context) {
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
