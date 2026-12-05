import type { QueueSaveRollOptions, SaveDetails, TokenOrDocument } from "../../../globals.js";
import { debugEnabled, i18n, i18nFormat, warn } from "../../../midi-qol.js";
import { trackPlayerWait, type WaitChoice, type WaitChoiceSpec } from "../../lib/playerWaits.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { dnd5eRollType, isDnd5eRollMessage, rollAnswersRequest, type SaveRequestKind } from "../../utils.js";

/*
 * The saves a use is waiting for, keyed by the target's token uuid. Monk's TokenBar and chat cards answer by token id,
 * Flash Rolls and Epic Rolls by actor uuid, so each entry keeps both; an actor's answer settles one of its tokens' saves
 * (two tokens of one linked actor must not collide). Roll messages and midi's roll modules answer through it; a use's
 * players' saves go on the player list through it, with the GM's choices.
 */

type SaveResult = Roll[] | Roll | null;

interface Pending {
  resolve: (value: SaveResult) => void;
  tokenId?: string;
  actorUuid?: string;
  /** What a chat-card request asks for: another roll by the token doesn't answer it */
  kind?: SaveRequestKind;
  timeout?: ReturnType<typeof setTimeout>;
}

/** What a use adds to its pending saves: the player list's entries and the record of a message that answered */
export interface PendingSavesHost {
  /** The player list's entries end with it */
  owner: object;
  /** The item a player-list entry names */
  itemName(): string;
  /** What the GM can answer a player's save with from the player list */
  gmChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Partial<Record<WaitChoice, WaitChoiceSpec<SaveResult>>>;
  /** A roll message answered a save */
  answeredBy?(message: ChatMessage.Implementation): void;
}

export class PendingSaves {
  #pending = new Map<string, Pending>();
  #host: PendingSavesHost | undefined;

  constructor(host?: PendingSavesHost) {
    this.#host = host;
  }

  /** A save now waiting for its answer: its key (the token's uuid; a random one for a token with none) and its result */
  wait(target: TokenOrDocument, kind?: SaveRequestKind): { key: string, promise: Promise<SaveResult> } {
    const document = target instanceof TokenDocument ? target : target.document as TokenDocument.Implementation | undefined;
    const key = document?.uuid ?? foundry.utils.randomID();
    const promise = new Promise<SaveResult>(resolve => {
      this.#pending.set(key, { resolve, tokenId: document?.id ?? undefined, actorUuid: target.actor?.uuid ?? undefined, kind });
    });
    return { key, promise };
  }

  has(key: string | null | undefined): boolean {
    return !!key && this.#pending.has(key);
  }

  kindOf(key: string): SaveRequestKind | undefined {
    return this.#pending.get(key)?.kind;
  }

  /** A deadline for the save at `key` (the chat card's takeover); cleared when it is answered */
  setTimeout(key: string, timeout: ReturnType<typeof setTimeout>): void {
    const pending = this.#pending.get(key);
    if (pending) pending.timeout = timeout;
    else clearTimeout(timeout);
  }

  /** Answer the save at `key`; false when none waits there */
  answer(key: string | null | undefined, value: SaveResult | Roll.Any): boolean {
    const resolve = this.take(key);
    // A module's roll (Roll.fromJSON) is a Roll of any data
    resolve?.(value as SaveResult);
    return !!resolve;
  }

  /** Stop waiting at `key` and return its resolver: nothing else answers it meanwhile (a takeover that rolls first) */
  take(key: string | null | undefined): ((value: SaveResult) => void) | undefined {
    const pending = key ? this.#pending.get(key) : undefined;
    if (!pending) return undefined;
    clearTimeout(pending.timeout);
    this.#pending.delete(key!);
    return pending.resolve;
  }

  /** Stop waiting at `key` without an answer (the GM answered from the player list) */
  cancel(key: string | null | undefined): void {
    this.take(key);
  }

  /**
   * The key of the save a token waits for, from an answer that names the token by id (Monk's TokenBar, a chat roll's
   * speaker): by its TokenDocument uuid when the answer's scene gives one that waits (a token id is unique only within a
   * scene), else by the id alone (an answer whose speaker scene isn't the token's)
   */
  keyForToken(tokenId: string | null | undefined, sceneId?: string | null): string | undefined {
    if (!tokenId) return undefined;
    const uuid = sceneId ? `Scene.${sceneId}.Token.${tokenId}` : undefined;
    if (uuid && this.#pending.has(uuid)) return uuid;
    for (const [key, pending] of this.#pending) if (pending.tokenId === tokenId) return key;
    return undefined;
  }

  /** The keys of the saves an actor's tokens wait for, in the order asked */
  keysForActor(actorUuid: string | null | undefined): string[] {
    if (!actorUuid) return [];
    return [...this.#pending].filter(([, pending]) => pending.actorUuid === actorUuid).map(([key]) => key);
  }

  /** A save of this actor's (by any of its tokens) is waited for */
  awaitsActor(actor: Actor.Implementation): boolean {
    for (const pending of this.#pending.values()) if (pending.actorUuid === actor.uuid) return true;
    return false;
  }

  /** An actor's roll answers one of its tokens' pending saves (two tokens of one linked actor each get one); false: none waits */
  answerActor(actorUuid: string | null | undefined, roll: SaveResult | Roll.Any): boolean {
    const [key] = this.keysForActor(actorUuid);
    return !!key && this.answer(key, roll);
  }

  /**
   * A roll message by a token answers its pending save: only a roll of the kind asked for (not an initiative roll, nor
   * another roll by the token). A hook handler: always true.
   */
  answerMessage(message: ChatMessage.Implementation): true {
    const isRoll = isDnd5eRollMessage(message) && dnd5eRollType(message) !== "initiative";
    const key = this.keyForToken(message?.speaker?.token, message?.speaker?.scene);
    if (debugEnabled > 0) warn("answerMessage |", key, this.keys());
    if (!key || !isRoll) return true;
    const kind = this.kindOf(key);
    if (kind && !rollAnswersRequest(message, kind)) return true;
    this.#host?.answeredBy?.(message);
    this.answer(key, message.rolls[0]);
    return true;
  }

  /**
   * A player's save that wasn't asked through the request core goes on the player list, with the GM's choices (the GM
   * answers for them); with no host, or the GM's own, it isn't listed
   * @param options the save request: its target, save details, roll and player
   * @param answer the adapter's answer for it; returned, listed or not
   */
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
      onSettled: () => this.cancel(tokenFor(target)?.uuid)
    }, () => answer);
  }

  get size(): number {
    return this.#pending.size;
  }

  /** For debugging: the keys waiting */
  keys(): string[] {
    return [...this.#pending.keys()];
  }
}
