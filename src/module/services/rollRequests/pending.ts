import type { QueueSaveRollOptions, SaveDetails, TokenOrDocument } from "../../../globals.js";
import { debugEnabled, i18n, i18nFormat, warn } from "../../../midi-qol.js";
import { trackPlayerWait, type WaitChoice, type WaitChoiceSpec } from "../../lib/playerWaits.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { dnd5eRollType, isDnd5eRollMessage, rollAnswersRequest, type SaveRequestKind } from "../../utils.js";

/*
 * The saves a use waits for, by the target's token uuid. Monk's TokenBar and chat rolls answer by token id, Flash Rolls
 * and Epic Rolls by actor uuid: an actor's answer settles one of its tokens' saves (two tokens of a linked actor each
 * get one).
 */

type SaveResult = Roll[] | Roll | null;

interface Pending {
  resolve: (value: SaveResult) => void;
  actorUuid?: string;
  /** A chat-card request's: another roll by the token doesn't answer it */
  kind?: SaveRequestKind;
}

/** The use: for its saves' player-list entries */
export interface PendingSavesHost {
  owner: object;
  itemName(): string;
  gmChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Partial<Record<WaitChoice, WaitChoiceSpec<SaveResult>>>;
  answeredBy?(message: ChatMessage.Implementation): void;
}

export class PendingSaves {
  #pending = new Map<string, Pending>();
  #host: PendingSavesHost | undefined;

  constructor(host?: PendingSavesHost) {
    this.#host = host;
  }

  /** Keyed by the token's uuid (random for a token with none). `waiting`: still this save, for a deadline to check before taking over */
  wait(target: TokenOrDocument, kind?: SaveRequestKind): { key: string, promise: Promise<SaveResult>, waiting: () => boolean } {
    const document = target instanceof TokenDocument ? target : target.document as TokenDocument.Implementation | undefined;
    const key = document?.uuid ?? foundry.utils.randomID();
    let entry: Pending | undefined;
    const promise = new Promise<SaveResult>(resolve => {
      this.#pending.set(key, entry = { resolve, actorUuid: target.actor?.uuid ?? undefined, kind });
    });
    return { key, promise, waiting: () => this.#pending.get(key) === entry };
  }

  has(key: string | null | undefined): boolean {
    return !!key && this.#pending.has(key);
  }

  /** False when none waits at `key` */
  answer(key: string | null | undefined, value: SaveResult | Roll.Any): boolean {
    const resolve = this.take(key);
    // A module's roll (Roll.fromJSON) is a Roll of any data
    resolve?.(value as SaveResult);
    return !!resolve;
  }

  /** Nothing else answers `key` while the caller rolls (a takeover) or after a GM answered */
  take(key: string | null | undefined): ((value: SaveResult) => void) | undefined {
    const pending = key ? this.#pending.get(key) : undefined;
    if (!pending) return undefined;
    this.#pending.delete(key!);
    return pending.resolve;
  }

  /**
   * By the token's uuid when the answer's scene gives one that waits (a token id is unique only within a scene), else by
   * the id alone (an answer whose speaker scene isn't the token's)
   */
  keyForToken(tokenId: string | null | undefined, sceneId?: string | null): string | undefined {
    if (!tokenId) return undefined;
    const uuid = sceneId ? `Scene.${sceneId}.Token.${tokenId}` : undefined;
    if (uuid && this.#pending.has(uuid)) return uuid;
    return [...this.#pending.keys()].find(key => key.endsWith(`.Token.${tokenId}`));
  }

  /** In the order asked */
  keysForActor(actorUuid: string | null | undefined): string[] {
    if (!actorUuid) return [];
    return [...this.#pending].filter(([, pending]) => pending.actorUuid === actorUuid).map(([key]) => key);
  }

  answerActor(actorUuid: string | null | undefined, roll: SaveResult | Roll.Any): boolean {
    const [key] = this.keysForActor(actorUuid);
    return !!key && this.answer(key, roll);
  }

  /** Only a roll of the kind asked for answers (not initiative, nor another roll). A hook handler: always true */
  answerMessage(message: ChatMessage.Implementation): true {
    const isRoll = isDnd5eRollMessage(message) && dnd5eRollType(message) !== "initiative";
    const key = this.keyForToken(message?.speaker?.token, message?.speaker?.scene);
    if (debugEnabled > 0) warn("answerMessage |", key, this.keys());
    if (!key || !isRoll) return true;
    const kind = this.#pending.get(key)?.kind;
    if (kind && !rollAnswersRequest(message, kind)) return true;
    this.#host?.answeredBy?.(message);
    this.answer(key, message.rolls[0]);
    return true;
  }

  /** Not asked through the request core, so listed here for the GM to answer; not the GM's own */
  withPlayerWait(options: QueueSaveRollOptions, answer: Promise<SaveResult>): Promise<SaveResult> {
    const { target, saveDetails, rollInfo, displayOptions, playerInfo: { player } } = options;
    const host = this.#host;
    if (!host || !player || player.isGM) return answer;
    const what = [...rollInfo.abilities, ...rollInfo.skills, ...rollInfo.tools].map(key => key.toUpperCase()).join("/");
    return trackPlayerWait<SaveResult>({
      kind: rollInfo.type === "save" ? "save" : "check", owner: host.owner,
      userId: player.id!,
      actorUuid: target.actor?.uuid ?? undefined,
      tokenUuid: tokenFor(target)?.uuid ?? undefined,
      label: i18nFormat("midi-qol.PlayerWaits.SaveLabel", {
        what, type: i18n(rollInfo.type === "save" ? "DND5E.SavingThrow" : "DND5E.AbilityCheck"), item: host.itemName()
      }),
      choices: host.gmChoices(saveDetails, player, displayOptions.showRoll),
      onSettled: () => { this.take(tokenFor(target)?.uuid); }
    }, () => answer);
  }

  get size(): number {
    return this.#pending.size;
  }

  keys(): string[] {
    return [...this.#pending.keys()];
  }
}
