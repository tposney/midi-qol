import type { AnyMutableObject } from "fvtt-types/utils";
import type { RollModuleRequest, RollProcessConfig, TokenOrDocument } from "../../../globals.js";
import { debug, debugEnabled, error, MODULE_ID } from "../../../midi-qol.js";
import { timedExecuteAsGM } from "../../GMAction.js";
import { fixedD20Roll } from "../../lib/fixedDice.js";
import { challengeVisibleToPlayers } from "../../lib/saveVisibility.js";
import { configSettings, safeGetGameSetting } from "../../settings.js";
import { toLegacyRollMode } from "../../utils.js";
import type { Workflow } from "../../Workflow.js";
import type { PendingSaves } from "./pending.js";
import type { RollRequestContext } from "./types.js";

/*
 * The roll modules midi's adapters ask (adapters.ts moduleAdapter): each one's batch request sent through the GM, what
 * it listens to for its answers and how they are matched back to the use's pending saves. Called through these
 * objects, so a test can stand in for a module's dispatch.
 */

/** What a module's request needs of the use: the saves it waits for, and what its requests say */
export interface RollModuleUse {
  waits: PendingSaves;
  /** The hook whose roll messages answer: created in a trap's flow, rendered otherwise */
  rollMessageHook: "createChatMessage" | "renderChatMessageHTML";
  /** The use's roll mode in the legacy names the modules take ("roll" = public) */
  rollMode: string;
  /** Players see the DC */
  showDC: boolean;
  workflowId: string | undefined;
  /** The use's card, which the save messages link to */
  cardId: string | undefined;
  /** The save's ability, or a check's associated ability or skill (Epic Rolls' request type) */
  ability: string | undefined;
}

/** A use's description for the roll modules */
export function moduleUse(workflow: Workflow): RollModuleUse {
  return {
    waits: workflow.pendingSaves,
    rollMessageHook: workflow.flowId === "midi-qol.trap" ? "createChatMessage" : "renderChatMessageHTML",
    rollMode: (workflow.activity.midiProperties?.rollMode ?? "default") !== "default" ? toLegacyRollMode(workflow.activity.midiProperties!.rollMode) : "roll",
    showDC: challengeVisibleToPlayers(workflow.actor),
    workflowId: workflow.id,
    cardId: workflow.itemCardId,
    ability: workflow.saveActivity?.save?.ability.first() ?? workflow.saveActivity?.check?.associated.first()
  };
}

/** One request of a module's batch: every target of a use asks the same roll; the players' and the GM's are sent apart */
export interface RollModuleBatch {
  player: RollModuleRequest[];
  gm: RollModuleRequest[];
  /** save, check, skill or tool */
  rollType: string;
  abilities: string[];
  skills: string[];
  tools: string[];
  dc: number | undefined;
  /** The saves are whispered */
  whisper: boolean;
}

export interface RollModule {
  /** Send the batch (through the GM) */
  dispatch(use: RollModuleUse, batch: RollModuleBatch): void;
  /** Listen for its answers while the request is out (context.listen) */
  listen?(use: RollModuleUse, context: RollRequestContext): void;
  /** Whether a dnd5e roll config is one of its rolls (rollRequests' recognises) */
  recognises(config: object): boolean;
  /** Whether its rolls skip the roll dialog (its own setting) */
  fastForward?(): boolean;
}

/**
 * A target's entry in a module's batch: its token and actor (Monk's TokenBar and Flash Rolls name the token, Epic Rolls
 * the actor) and midi's advantage decision
 * @param target the target that saves
 * @param saveDetails the target's save details; its advantage and disadvantage are sent
 */
export function moduleRequest(target: TokenOrDocument, saveDetails: AnyMutableObject): RollModuleRequest {
  return {
    token: target.id ?? "",
    actorUuid: target.actor?.uuid ?? "",
    advantage: saveDetails.advantage as boolean | undefined,
    disadvantage: saveDetails.disadvantage as boolean | undefined,
  };
}

/** Roll messages answer a chat card (and a Monk's TokenBar request, by any roll of the token): created in a trap's flow, rendered otherwise */
export function listenForRollMessages(use: Pick<RollModuleUse, "waits" | "rollMessageHook">, context: RollRequestContext) {
  context.listen(use.rollMessageHook, "rollMessages", (message: ChatMessage.Implementation) => use.waits.answerMessage(message));
}

export const monksTokenBar: RollModule & { answer(waits: PendingSaves, message: ChatMessage.Implementation, update: ChatMessage.UpdateData): boolean } = {
  /** Its rolls carry their advantage on the event */
  recognises(config: object): boolean {
    const event = (config as RollProcessConfig).event as unknown as { advantage?: unknown, disadvantage?: unknown } | undefined;
    return event?.advantage !== undefined || event?.disadvantage !== undefined;
  },

  /** Monk's own bypass-dialog setting */
  fastForward: (): boolean => !!safeGetGameSetting("monks-tokenbar", "bypass-roll-dialog"),

  /**
   * Send the batch to Monk's TokenBar: the first ability or skill is requested; the DC is sent when players see it and
   * saves aren't whispered; whispered, players' and GM's requests are sent separately, the GM's as GM rolls
   */
  dispatch(use: RollModuleUse, { player, gm, rollType, abilities: rollAbilities, skills: rollSkills, dc: rollDC, whisper }: RollModuleBatch): void {
    // dc/showdc are requestRoll's top-level options, not per token. No fastForward: Monk's own bypass-dialog setting decides.
    const tokens = (requests: RollModuleRequest[]) => requests.map(({ token, advantage, disadvantage }) => ({ token, advantage, disadvantage }));
    const monkRequestsPlayer = tokens(player), monkRequestsGM = tokens(gm);
    const monkRequests = monkRequestsPlayer.concat(monkRequestsGM);
    if (monkRequests.length === 0) return;

    // MTB request string format: "save:dex", "ability:str", "skill:prc"
    let request: string | undefined;
    if (rollType === "save") {
      request = `save:${rollAbilities[0]}`;
    } else if (rollType === "check") {
      request = rollAbilities[0] ? `ability:${rollAbilities[0]}` : `dice:1d20`;
    } else if (rollType === "skill") {
      request = `skill:${rollSkills[0]}`;
    }

    const showdc = use.showDC;

    // requestRoll reads only request, silent, rollmode, dc, showdc, callback
    const buildRequestData = (tokenData: ReturnType<typeof tokens>, rollMode: string): AnyMutableObject => {
      const requestData: AnyMutableObject = { tokenData, request, silent: true, showdc, rollMode };
      if (showdc && "whisper" !== configSettings.autoCheckSaves) requestData.dc = rollDC;
      return requestData;
    };

    if (!whisper) {
      timedExecuteAsGM("monksTokenBarSaves", buildRequestData(monkRequests, use.rollMode));
    } else {
      // Whispered: GM and player requests separately, each with its roll mode
      if (monkRequestsPlayer.length > 0) timedExecuteAsGM("monksTokenBarSaves", buildRequestData(monkRequestsPlayer, use.rollMode));
      if (monkRequestsGM.length > 0) timedExecuteAsGM("monksTokenBarSaves", buildRequestData(monkRequestsGM, "gmroll"));
    }
  },

  /** Revealed rolls come as updates to Monk's message; a roll by the token answers it too */
  listen(use, context) {
    context.listen("updateChatMessage", "monks", (message: ChatMessage.Implementation, update: ChatMessage.UpdateData) => monksTokenBar.answer(use.waits, message, update));
    listenForRollMessages(use, context);
  },

  /** Revealed rolls come as updates to Monk's message (updateChatMessage): each answers its token's pending save */
  answer(waits: PendingSaves, message: ChatMessage.Implementation, update: ChatMessage.UpdateData) {
    if (!update.flags || !update.flags["monks-tokenbar"]) return true;
    const mflags = message.flags["monks-tokenbar"];
    for (let key of Object.keys(mflags)) {
      if (!key.startsWith("token")) continue;
      if (!mflags[key].roll) continue;
      const requestId = key.replace("token", "");
      if (!mflags[key].reveal) continue;
      const pendingKey = waits.keyForToken(requestId, message.speaker?.scene);
      if (pendingKey) {
        let roll: Roll.Any;
        try {
          roll = Roll.fromJSON(JSON.stringify(mflags[key].roll));
        } catch (err) {
          roll = foundry.utils.deepClone(mflags[key].roll);
        }
        waits.answer(pendingKey, roll);
      }
    }
    return true;
  }
};

export const flashRolls: RollModule & { answer(waits: PendingSaves, data: { actorUuid: string; roll: Roll.Any; total: number }): void } = {
  /** Flash Rolls marks its request rolls */
  recognises: (config: object): boolean => !!(config as { _isFlashRoll?: boolean })._isFlashRoll,

  /** Send the batch to Flash Rolls 5e: one requestRoll for every target, keyed by the first ability, skill or tool */
  dispatch(use: RollModuleUse, { player, gm, rollType, abilities: rollAbilities, skills: rollSkills, tools: rollTools, dc: rollDC }: RollModuleBatch): void {
    const flashRequests = player.concat(gm);
    if (flashRequests.length === 0) return;

    const types: Record<string, string> = { save: "savingthrow", check: "ability", skill: "skill", tool: "tool" };
    let flashRequestType = types[rollType] ?? "savingthrow";
    // A tool or skill check also lists the ability it is rolled with; its key is the tool or skill (https://gitlab.com/tposney/midi-qol/-/issues/1575).
    const flashRollKey = rollType === "skill" ? rollSkills?.[0]
      : rollType === "tool" ? rollTools?.[0]
        : rollAbilities?.[0];
    if (!flashRollKey) flashRequestType = "custom";
    const flashRequest = {
      requestType: flashRequestType,
      rollKey: flashRollKey ?? "1d20",
      actorIds: flashRequests.map(request => request.token),
      dc: rollDC,
      advantage: flashRequests.some(r => r.advantage) || undefined,
      disadvantage: flashRequests.some(r => r.disadvantage) || undefined,
      skipRollDialog: true,
      sendAsRequest: true,
      rollMode: use.rollMode,
      workflowId: use.workflowId,
      // Links the save messages to the card, as dnd5e's own save buttons do.
      originMessageId: use.cardId,
    };

    timedExecuteAsGM("flashTokenBarSaves", flashRequest);
  },

  listen(use, context) {
    context.listen("flash-rolls-5e.rollComplete", "flash", (data: { actorUuid: string; roll: Roll.Any; total: number }) => flashRolls.answer(use.waits, data));
  },

  /** Flash Rolls' rollComplete: the actor's roll answers one of its tokens' pending saves */
  answer(waits, data) {
    // Kept on the card: Flash Rolls may delete its save messages once rolled
    foundry.utils.setProperty(data.roll, `options.${MODULE_ID}.external`, "flash-rolls-5e");
    if (!waits.answerActor(data.actorUuid, data.roll) && debugEnabled > 0) debug(`flashRolls.answer | No pending request for ${data.actorUuid}`, waits.keys());
  }
};

export const epicRolls: RollModule = {
  /** Its rolls carry their advantage in the first roll's options, and no workflow */
  recognises(config: object): boolean {
    const { rolls, midiOptions } = config as RollProcessConfig;
    const options = rolls?.[0]?.options;
    return (options?.advantage !== undefined || options?.disadvantage !== undefined) && !midiOptions?.workflowId;
  },

  /**
   * Send save requests to Epic Rolls 5e; its answer settles them (a cancelled request, or an actor with no roll, as a
   * failed save rather than leaving the save waiting)
   * (the roll's type is the first part of Epic Rolls' request type)
   */
  dispatch(use: RollModuleUse, { player: rerRequestsPlayer, gm: rerRequestsGM, rollType, dc: rollDC }: RollModuleBatch): void {
    const rerRequests = rerRequestsPlayer.concat(rerRequestsGM);
    if (rerRequests.length === 0) return;

    const abilityOrAssociated = use.ability;
    const type = abilityOrAssociated ? `${rollType}.${abilityOrAssociated}` : "custom";
    const rerRequest = {
      actors: rerRequests.map(request => request.actorUuid),
      contestants: [],
      type,
      options: {
        DC: rollDC,
        showDC: use.showDC,
        blindRoll: configSettings.autoCheckSaves === "whisper",
        showRollResults: false,
        hideNames: true,
        noMessage: true,
        ...(abilityOrAssociated ? {} : { formula: "1d20" }),
        rollSettings: rerRequests.map(request => ({
          advantage: request.advantage,
          disadvantage: request.disadvantage,
          uuid: request.actorUuid
        })),
      }
    };

    //@ts-expect-error
    ui.EpicRolls5e.requestRoll(rerRequest).then(async (rerResult: { canceled: boolean; results: { actor: Actor.Implementation; roll: unknown; }[]; }) => {
      if (!rerResult.canceled) {
        for (const rerRoll of rerResult.results)
          if (rerRoll.roll) use.waits.answerActor(rerRoll.actor?.uuid ?? undefined, Roll.fromJSON(JSON.stringify(rerRoll.roll)));
      }
      for (const uuid of rerRequest.actors)
        for (const key of use.waits.keysForActor(uuid)) use.waits.answer(key, await fixedD20Roll(-1, { dc: rollDC, success: false }));
    });
  }
};

/** Run as GM (socket monksTokenBarSaves): Monk's TokenBar's requestRoll for the batch */
export function monksTokenBarSaves(data: {
  tokenData: Omit<RollModuleRequest, "actorUuid">[];
  request: string;
  silent: boolean;
  showdc: boolean;
  rollMode: string;
  dc?: number;
}) {
  //@ts-expect-error MonksTokenBar
  game.MonksTokenBar?.requestRoll(
    data.tokenData,
    {
      request: data.request,
      silent: data.silent,
      showdc: data.showdc,
      rollmode: data.rollMode,
      dc: data.dc,
    });
}

/** Run as GM (socket flashTokenBarSaves): Flash Rolls 5e's requestRoll for the batch */
export function flashTokenBarSaves(data: {
  requestType: string;
  rollKey: string;
  actorIds: string[];
  dc: number | undefined;
  advantage: boolean | undefined;
  disadvantage: boolean | undefined;
  skipRollDialog: boolean;
  sendAsRequest: boolean;
  rollMode: string | undefined;
  workflowId: string;
  originMessageId?: string;
}) {
  if (debugEnabled > 0) debug("flashTokenBarSaves | Called with data:", data);

  //@ts-expect-error FlashAPI
  if (typeof FlashAPI !== 'undefined') {
    if (debugEnabled > 0) debug("flashTokenBarSaves | FlashAPI found, calling requestRoll");
    //@ts-expect-error FlashAPI
    FlashAPI.requestRoll({
      requestType: data.requestType,
      rollKey: data.rollKey,
      actorIds: data.actorIds,
      dc: data.dc,
      advantage: data.advantage,
      disadvantage: data.disadvantage,
      skipRollDialog: data.skipRollDialog,
      sendAsRequest: data.sendAsRequest,
      rollMode: data.rollMode,
      workflowId: data.workflowId,
      originMessageId: data.originMessageId
    });
  } else {
    error("flashTokenBarSaves | FlashAPI not found! Is flash-rolls-5e module active?");
  }
}
