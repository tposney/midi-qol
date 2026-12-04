import type { AnyMutableObject } from "fvtt-types/utils";
import type { EpicRollsRequest, FlashRollsRequest, MonksTokenBarRequest, RollProcessConfig, TokenOrDocument } from "../../../globals.js";
import { debug, debugEnabled, MODULE_ID } from "../../../midi-qol.js";
import { timedExecuteAsGM } from "../../GMAction.js";
import { challengeVisibleToPlayers } from "../../lib/saveVisibility.js";
import { configSettings, safeGetGameSetting } from "../../settings.js";
import { toLegacyRollMode } from "../../utils.js";
import type { Workflow } from "../../Workflow.js";

/*
 * The roll modules midi's adapters ask (adapters.ts): each one's per-target request, its batch request sent through the
 * GM, and how its answer is matched back to the use's pending saves. Called through these objects, so a test can stand
 * in for a module's dispatch.
 */

/** The use's roll mode in the legacy names the roll modules take ("roll" = public) */
const legacyRollMode = (workflow: Workflow) => ((workflow.activity.midiProperties?.rollMode ?? "default") !== "default")
  ? toLegacyRollMode(workflow.activity.midiProperties!.rollMode)
  : "roll";

export const monksTokenBar = {
  /** Its rolls carry their advantage on the event */
  recognises(config: object): boolean {
    const event = (config as RollProcessConfig).event as unknown as { advantage?: unknown, disadvantage?: unknown } | undefined;
    return event?.advantage !== undefined || event?.disadvantage !== undefined;
  },

  /** Monk's own bypass-dialog setting */
  fastForward: (): boolean => !!safeGetGameSetting("monks-tokenbar", "bypass-roll-dialog"),

  /**
   * A Monk's TokenBar save request for a target
   * @param target the target that saves
   * @param saveDetails the target's save details; its advantage and disadvantage are sent
   */
  build(target: TokenOrDocument, saveDetails: AnyMutableObject): MonksTokenBarRequest {
    // dc/showdc are requestRoll's top-level options, not per token. No fastForward: Monk's own bypass-dialog setting decides.
    return {
      token: target.id ?? "",
      advantage: saveDetails.advantage as boolean | undefined,
      disadvantage: saveDetails.disadvantage as boolean | undefined,
    };
  },

  /**
   * Send save requests to Monk's TokenBar
   * @param workflow the use
   * @param monkRequestsPlayer the requests for players' creatures
   * @param monkRequestsGM the requests for the GM's creatures
   * @param rollType save, check or skill
   * @param rollAbilities the abilities to roll; the first is requested
   * @param rollSkills the skills to roll; the first is requested
   * @param rollDC the DC, sent when players see it and saves aren't whispered
   * @param whisper players' and GM's requests are sent separately, the GM's as GM rolls
   */
  dispatch(workflow: Workflow, monkRequestsPlayer: MonksTokenBarRequest[], monkRequestsGM: MonksTokenBarRequest[], rollType: string,
    rollAbilities: string[], rollSkills: string[], rollDC: number | undefined, whisper: boolean): void {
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

    const showdc = challengeVisibleToPlayers(workflow.actor);

    // requestRoll reads only request, silent, rollmode, dc, showdc, callback
    const buildRequestData = (tokenData: MonksTokenBarRequest[], rollMode: string): AnyMutableObject => {
      const requestData: AnyMutableObject = { tokenData, request, silent: true, showdc, rollMode };
      if (showdc && "whisper" !== configSettings.autoCheckSaves) requestData.dc = rollDC;
      return requestData;
    };

    if (!whisper) {
      timedExecuteAsGM("monksTokenBarSaves", buildRequestData(monkRequests, legacyRollMode(workflow)));
    } else {
      // Whispered: GM and player requests separately, each with its roll mode
      if (monkRequestsPlayer.length > 0) timedExecuteAsGM("monksTokenBarSaves", buildRequestData(monkRequestsPlayer, legacyRollMode(workflow)));
      if (monkRequestsGM.length > 0) timedExecuteAsGM("monksTokenBarSaves", buildRequestData(monkRequestsGM, "gmroll"));
    }
  },

  /** Revealed rolls come as updates to Monk's message (updateChatMessage): each answers its token's pending save */
  answer(workflow: Workflow, message: ChatMessage.Implementation, update: ChatMessage.UpdateData) {
    if (!update.flags || !update.flags["monks-tokenbar"]) return true;
    const mflags = message.flags["monks-tokenbar"];
    for (let key of Object.keys(mflags)) {
      if (!key.startsWith("token")) continue;
      if (!mflags[key].roll) continue;
      const requestId = key.replace("token", "");
      if (!mflags[key].reveal) continue;
      const pendingKey = workflow.pendingSaves.keyForToken(requestId, message.speaker?.scene);
      if (pendingKey) {
        let roll: Roll.Any;
        try {
          roll = Roll.fromJSON(JSON.stringify(mflags[key].roll));
        } catch (err) {
          roll = foundry.utils.deepClone(mflags[key].roll);
        }
        workflow.pendingSaves.answer(pendingKey, roll);
      }
    }
    return true;
  }
};

export const flashRolls = {
  /** Flash Rolls marks its request rolls */
  recognises: (config: object): boolean => !!(config as { _isFlashRoll?: boolean })._isFlashRoll,

  /**
   * A Flash Rolls 5e save request for a target (dispatch joins them into one requestRoll)
   * @param target the target that saves
   * @param saveDetails the target's save details; its advantage and disadvantage are sent
   */
  build(target: TokenOrDocument, saveDetails: AnyMutableObject): FlashRollsRequest {
    return {
      token: target.id ?? "",
      advantage: saveDetails.advantage as boolean | undefined,
      disadvantage: saveDetails.disadvantage as boolean | undefined,
    };
  },

  /**
   * Send save requests to Flash Rolls 5e
   * @param workflow the use
   * @param flashRequestsPlayer the requests for players' creatures
   * @param flashRequestsGM the requests for the GM's creatures
   * @param rollType save, check, skill or tool
   * @param rollAbilities the abilities to roll; the first is the key of a save or check
   * @param rollSkills the skills to roll; the first is the key of a skill check
   * @param rollTools the tools to roll; the first is the key of a tool check
   * @param rollDC the DC sent with the request
   */
  dispatch(workflow: Workflow, flashRequestsPlayer: FlashRollsRequest[], flashRequestsGM: FlashRollsRequest[], rollType: string,
    rollAbilities: string[], rollSkills: string[], rollTools: string[], rollDC: number | undefined): void {
    const flashRequests = flashRequestsPlayer.concat(flashRequestsGM);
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
      rollMode: legacyRollMode(workflow),
      workflowId: workflow.id,
      // Links the save messages to the card, as dnd5e's own save buttons do.
      originMessageId: workflow.itemCardId,
    };

    timedExecuteAsGM("flashTokenBarSaves", flashRequest);
  },

  /** Flash Rolls' rollComplete: the actor's roll answers one of its tokens' pending saves */
  answer(workflow: Workflow, data: { actorUuid: string; roll: Roll.Any; total: number }) {
    if (debugEnabled > 0) debug(`flashRolls.answer | Received roll for ${data.actorUuid}`, data);
    const requestId = data.actorUuid;
    // An actor's roll answers one of its tokens' saves (two tokens of one linked actor each get one)
    const [key] = workflow.pendingSaves.keysForActor(requestId);
    if (!key) {
      if (debugEnabled > 0) debug(`flashRolls.answer | No pending request for ${requestId}`, workflow.pendingSaves.keys());
      return;
    }
    // Kept on the card: Flash Rolls may delete its save messages once rolled
    foundry.utils.setProperty(data.roll, `options.${MODULE_ID}.external`, "flash-rolls-5e");
    workflow.pendingSaves.answer(key, data.roll);
  }
};

export const epicRolls = {
  /** Its rolls carry their advantage in the first roll's options, and no workflow */
  recognises(config: object): boolean {
    const { rolls, midiOptions } = config as RollProcessConfig;
    const options = rolls?.[0]?.options;
    return (options?.advantage !== undefined || options?.disadvantage !== undefined) && !midiOptions?.workflowId;
  },

  /**
   * An Epic Rolls 5e save request for a target
   * @param target the target that saves; the request names its actor
   * @param saveDetails the target's save details; its advantage and disadvantage are sent
   */
  build(target: TokenOrDocument, saveDetails: AnyMutableObject): EpicRollsRequest {
    return {
      actorUuid: (target.actor as Actor).uuid ?? "",
      advantage: saveDetails.advantage as boolean | undefined,
      disadvantage: saveDetails.disadvantage as boolean | undefined,
    };
  },

  /**
   * Send save requests to Epic Rolls 5e; its answer settles them (a cancelled request, or an actor with no roll, as a
   * failed save rather than leaving the save waiting)
   * @param workflow the use
   * @param rerRequestsPlayer the requests for players' creatures
   * @param rerRequestsGM the requests for the GM's creatures
   * @param rollType the roll's type, the first part of Epic Rolls' request type
   * @param rollDC the DC sent with the request
   */
  dispatch(workflow: Workflow, rerRequestsPlayer: EpicRollsRequest[], rerRequestsGM: EpicRollsRequest[], rollType: string, rollDC: number | undefined): void {
    //@ts-expect-error
    const BasicRoll = CONFIG.Dice.BasicRoll as typeof Roll;
    const rerRequests = rerRequestsPlayer.concat(rerRequestsGM);
    if (rerRequests.length === 0) return;

    const abilityOrAssociated = workflow.saveActivity?.save?.ability.first() ?? workflow.saveActivity?.check?.associated.first();
    const type = abilityOrAssociated ? `${rollType}.${abilityOrAssociated}` : "custom";
    const rerRequest = {
      actors: rerRequests.map(request => request.actorUuid),
      contestants: [],
      type,
      options: {
        DC: rollDC,
        showDC: challengeVisibleToPlayers(workflow.actor),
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
    ui.EpicRolls5e.requestRoll(rerRequest).then((rerResult: { canceled: boolean; results: { actor: Actor.Implementation; roll: unknown; }[]; }) => {
      const failed = () => new BasicRoll("-1").evaluateSync({ strict: false });
      if (!rerResult.canceled) {
        for (const rerRoll of rerResult.results) {
          // An actor's roll answers one of its tokens' saves (two tokens of one linked actor each get one)
          const [key] = workflow.pendingSaves.keysForActor(rerRoll.actor?.uuid);
          if (!key || !rerRoll.roll) continue;
          workflow.pendingSaves.answer(key, Roll.fromJSON(JSON.stringify(rerRoll.roll)));
        }
      }
      for (const uuid of rerRequest.actors)
        for (const key of workflow.pendingSaves.keysForActor(uuid)) workflow.pendingSaves.answer(key, failed());
    });
  }
};
