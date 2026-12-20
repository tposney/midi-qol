import { MODULE_ID } from "../../midi-qol.js";
import type { TokenOrDocument } from "../../globals.js";
import type { WorkflowOptions } from "../Workflow.js";
import { cardDamageMessages, cardMidi, cardPreSelected, RECORD_SETS, recordList, recordPathOfUuid, rollTypeOf, STATE_KEYS,
  type RecordFacts, type RecordSet, type StateKey } from "./cardState.js";
import { mergeDamageRules } from "./damageRules.js";
import { eventModifiers } from "./rollKeys.js";
import { TokenDocumentSet } from "./tokenDocumentSet.js";
import { decodeWorkflowOptions } from "./workflowOptionsCodec.js";

/** The record facts of a token's save */
const SAVE_FACTS = ["saveTotal", "saveCover", "saveMode", "saveAttribution"] as const;
export type SaveFacts = Pick<RecordFacts, typeof SAVE_FACTS[number]>;

export const RECORD_VALUES = ["otherDamage", "ammunitionDamage", "preSelected"] as const;

/**
 * `value` with only what survives JSON (primitives, arrays and plain objects of them): class instances (an Event, a
 * module's session object) are left out. Undefined if nothing does.
 */
export function jsonSafe(value: unknown): unknown {
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
  if (Array.isArray(value)) return value.every(v => jsonSafe(v) === v) ? value : undefined;
  // A plain object only: getType calls any class instance (an Event) "Object"
  const prototype = typeof value === "object" ? Object.getPrototypeOf(value) : undefined;
  if (prototype !== Object.prototype && prototype !== null) return undefined;
  const kept = Object.entries(value as Record<string, unknown>).map(([key, v]) => [key, jsonSafe(v)] as const).filter(([, v]) => v !== undefined);
  return kept.length ? Object.fromEntries(kept) : undefined;
}

/** A damageContributions contribution of a use: its key (contributor#n), its message's role and its rolls */
export interface DamageContribution { key: string, role: string, rolls: Roll[] }

/**
 * The workflow's stored fields: kept in memory, written to its card (lib/cardState.ts) through the card's update cache.
 * The card is read only when the workflow is rebuilt from it (load). Writing undefined forgets the value.
 */
export class CardStateStore {
  #cache = new Map<string, unknown>();
  #write: (updates: Record<string, unknown>) => void;
  #persistRolls: () => void;

  /** `write`: updates by path, queued with the card's next update; `persistRolls`: the card's rolls */
  constructor(write: (updates: Record<string, unknown>) => void, persistRolls: () => void) {
    this.#write = write;
    this.#persistRolls = persistRolls;
  }

  // The roll counts are the card's own (its buttons show them), not workflow state
  static #path(key: string) {
    return ["attackRollCount", "damageRollCount"].includes(key) ? `system.midi.${key}` : `system.midi.state.${key}`;
  }

  /** What the card holds, for a workflow rebuilt from it (a card with a workflow recorded: fromChatCardUuid): its state, its records' token sets and its rolls */
  load(card: ChatMessage.Implementation): void {
    const midi = cardMidi(card);
    const state = midi.state ?? {};
    this.#cache.set("workflowClass", state.workflowClass);
    for (const key of STATE_KEYS) {
      const value = state[key];
      if (value === undefined || value === null) continue;
      if (key === "workflowOptions") this.#cache.set(key, decodeWorkflowOptions(foundry.utils.deepClone(value)));
      else if (key === "damageRules") this.#cache.set(key, mergeDamageRules(value as Parameters<typeof mergeDamageRules>[0]));
      else this.#cache.set(key, foundry.utils.deepClone(value));
    }
    for (const key of ["attackRollCount", "damageRollCount"] as const) if (midi[key] != null) this.#cache.set(key, midi[key]);
    // Pre-selected targets are kept in the records, not the stored options
    this.#cache.set("workflowOptions", { ...((this.#cache.get("workflowOptions") as WorkflowOptions | undefined) ?? {}), preSelectedTargetUuids: cardPreSelected(midi.records) });
    const records = recordList(midi.records);
    for (const field of RECORD_VALUES) {
      const uuids = records.filter(record => record[field]).map(record => record.uuid);
      if (uuids.length) this.#cache.set(`recordValues.${field}`, new Set(uuids));
    }
    // Every member, with a canvas token or not (TokenDocumentSet); a record whose token no longer exists is left alone
    for (const field of Object.keys(RECORD_SETS) as RecordSet[]) {
      const tokens = new TokenDocumentSet(records.filter(record => record[field]).map(record => record.uuid));
      this.#cache.set(field, tokens);
      this.#cache.set(`written.${field}`, new Set(tokens.uuids));
    }
    const hitRows = records.filter(record => typeof record.hitClass === "string").map(record => record.uuid);
    if (hitRows.length) this.#cache.set("hitRows", new Set(hitRows));
    for (const record of records) this.#noteSave(record.uuid, record);
    // Rolls by the type midi tags them with
    const rollKeys: Record<string, string> = { attack: "attackRoll", defaultDamage: "damageRolls", bonusDamage: "bonusDamageRolls", otherDamage: "otherDamageRolls", utility: "utilityRolls" };
    for (const roll of (card.rolls ?? []) as Roll[]) {
      // Another workflow's: not this card's own rolls
      if (foundry.utils.getProperty(roll, `options.${MODULE_ID}.addedBy`)) continue;
      const key = rollKeys[String(rollTypeOf(roll))];
      if (!key) continue;
      if (key === "attackRoll") { if (!this.#cache.has(key)) this.#cache.set(key, roll); }
      else this.#cache.set(key, [...((this.#cache.get(key) as Roll[] | undefined) ?? []), roll]);
    }
    this.#loadDamageMessages(card);
  }

  /** The damage contributions read back from their messages (loadDamageMessages), for the workflow's ledger */
  loadedContributions: DamageContribution[] = [];

  /**
   * The use's damage from its contributions' messages, found by dnd5e's message registry (origin the card): the card
   * holds none of the damage they do, only damage never in a message. Another workflow's (a damage-only one adding to
   * this card, keyed workflow:) are its own; the newest of a key wins. Copies: the messages' rolls are theirs. A
   * contribution's untargeted rolls were also bonus damage.
   */
  #loadDamageMessages(card: ChatMessage.Implementation): void {
    const byKey = new Map<string, ChatMessage.Implementation>();
    for (const message of cardDamageMessages(card)) {
      const key = String(foundry.utils.getProperty(message, `flags.${MODULE_ID}.damage.key`) ?? "");
      if (key && !key.startsWith("workflow:")) byKey.set(key, message);
    }
    if (!byKey.size) return;
    const copy = (rolls: Roll[]) => rolls.map(roll => Roll.fromJSON(JSON.stringify(roll)) as Roll);
    const rollsOf = (key: string) => copy((byKey.get(key)?.rolls ?? []) as Roll[]);
    const own: Record<string, string> = { activity: "damageRolls", other: "otherDamageRolls", bonus: "bonusDamageRolls" };
    for (const [key, field] of Object.entries(own)) {
      if (!byKey.has(key)) continue;
      const rolls = rollsOf(key);
      if (rolls.length) this.#cache.set(field, rolls);
      else this.#cache.delete(field);
    }
    this.loadedContributions = [...byKey].filter(([key]) => !own[key]).map(([key, message]) => ({
      key, role: String(foundry.utils.getProperty(message, `flags.${MODULE_ID}.damage.role`) ?? "module"), rolls: rollsOf(key)
    }));
    const untargeted = this.loadedContributions.flatMap(c => c.rolls.filter(roll => !foundry.utils.getProperty(roll, `options.${MODULE_ID}.contribution.targeted`)));
    if (untargeted.length) this.#cache.set("bonusDamageRolls", [...((this.#cache.get("bonusDamageRolls") as Roll[] | undefined) ?? []), ...untargeted]);
  }

  scalar<T>(key: StateKey | "attackRollCount" | "damageRollCount", dflt: T): T {
    return (this.#cache.has(key) ? this.#cache.get(key) : dflt) as T;
  }

  setScalar<T>(key: StateKey | "attackRollCount" | "damageRollCount", value: T, storeAs?: (value: T) => unknown): void {
    if (value === undefined) {
      this.#cache.delete(key);
      const cleared = CardStateStore.#cleared(key);
      if (cleared !== undefined) this.#write({ [CardStateStore.#path(key)]: cleared });
      return;
    }
    this.#cache.set(key, value);
    this.#write({ [CardStateStore.#path(key)]: storeAs ? storeAs(value) : value });
  }

  /** What clears a stored value: false for a BooleanField, null for a nullable field (a non-nullable one drops null) */
  static #cleared(key: string): false | null | undefined {
    const path = CardStateStore.#path(key).replace(/^system\./, "");
    const models: Partial<Record<string, typeof foundry.abstract.DataModel>> = CONFIG.ChatMessage.dataModels;
    const field = models.usage?.schema?.getField(path);
    if (field instanceof foundry.data.fields.BooleanField) return false;
    if (field?.nullable) return null;
    console.warn(`midi-qol | the card's ${path} can't be cleared`);
    return undefined;
  }

  /** The workflow's tokens in set `field`: the same TokenDocumentSet each time, so changes made in place are written (syncTokenSets) */
  tokenSet(field: RecordSet): TokenDocumentSet {
    let tokens = this.#cache.get(field) as TokenDocumentSet | undefined;
    if (!tokens) this.#cache.set(field, tokens = new TokenDocumentSet());
    return tokens;
  }

  setTokenSet(field: RecordSet, tokens: Set<TokenOrDocument> | undefined, store = true): void {
    if (tokens === undefined) this.#cache.delete(field);
    // syncTokenSets passes the cached set itself: kept, so references to it stay the workflow's; another TokenDocumentSet is
    // copied, keeping its members with no canvas token
    else if (tokens !== this.#cache.get(field)) this.#cache.set(field, new TokenDocumentSet(tokens as Iterable<Token.Implementation | TokenDocument.Implementation>));
    if (!store) {
      this.#unstoredSets.add(field);
      return;
    }
    this.#unstoredSets.delete(field);
    // Compared with what was last written, not the cached set: callers change that in place before assigning it. As
    // syncTokenSets compares (the set's uuids): midi's stand-in for an actor with no token has none and no record
    this.#mark(`written.${field}`, new Map(this.tokenSet(field).uuids.map(uuid => [uuid, { [field]: true }])), { [field]: false });
  }

  /**
   * Facts written to the records of the tokens given (by uuid), and `cleared` to the tokens that had them under `key`
   * and aren't given now. By uuid: a token deleted since has no document, and its record must still be cleared
   */
  #mark(key: string, now: Map<string, RecordFacts>, cleared: RecordFacts): void {
    for (const [uuid, facts] of now) this.#writeFacts(uuid, facts);
    for (const uuid of this.#marked(key)) if (!now.has(uuid)) this.#writeFacts(uuid, cleared);
    this.#cache.set(key, new Set(now.keys()));
  }

  /** The token uuids last written under `key` (mark) */
  #marked(key: string): Set<string> {
    return (this.#cache.get(key) as Set<string> | undefined) ?? new Set();
  }

  /** A record's facts by its token's uuid, with the uuid: a record is created whole */
  #writeFacts(uuid: string, facts: RecordFacts): void {
    const at = recordPathOfUuid(uuid);
    if (!at) return;
    this.#noteSave(uuid, facts);
    const leaves: Record<string, unknown> = { [`${at}.uuid`]: uuid };
    for (const [key, value] of Object.entries(facts)) if (value !== undefined) leaves[`${at}.${key}`] = value;
    this.#write(leaves);
  }

  // Sets last assigned as not stored (failed saves of a use with no save)
  #unstoredSets = new Set<RecordSet>();

  /**
   * The sets as they are now, written where they differ from what was last written: macros change them in place
   * (`workflow.saves.add(token)`), which no setter sees. Before each card write (Workflow#flushCardWrites).
   */
  syncTokenSets(): void {
    for (const field of Object.keys(RECORD_SETS) as RecordSet[]) {
      if (this.#unstoredSets.has(field)) continue;
      const current = this.#cache.get(field) as TokenDocumentSet | undefined;
      const now = new Set(current?.uuids ?? []);
      const written = this.#marked(`written.${field}`);
      if (now.size !== written.size || [...now].some(uuid => !written.has(uuid))) this.setTokenSet(field, current);
    }
  }

  /** The workflow's class, flow or step (steps/flows.ts, steps/steps.ts): written with the card's next flush, when it changes */
  setPlace(key: "workflowClass" | "flow" | "step", value: string | undefined): void {
    if (!value || this.#cache.get(key) === value) return;
    this.#cache.set(key, value);
    this.#write({ [`system.midi.state.${key}`]: value });
  }

  /** Each token's save facts as last written to its record (its save row): the workflow's only copy of them */
  #saves = new Map<string, SaveFacts>();

  #noteSave(uuid: string, facts: RecordFacts): void {
    const given = Object.fromEntries(SAVE_FACTS.filter(key => facts[key] !== undefined).map(key => [key, facts[key]]));
    if (foundry.utils.isEmpty(given)) return;
    this.#saves.set(uuid, { ...this.#saves.get(uuid), ...given });
  }

  /** The save facts by token uuid */
  saves(): ReadonlyMap<string, SaveFacts> {
    return this.#saves;
  }

  /** Every token's save facts forgotten and cleared from its record (the saves are asked again) */
  clearSaves(): void {
    for (const uuid of this.#saves.keys()) this.#writeFacts(uuid, { saveTotal: null, saveMode: null, saveAttribution: [] });
    this.#saves.clear();
  }

  /** The hits rows: each token's row facts; a token whose row went (a re-rolled attack) has its row cleared */
  setHitRows(rows: [TokenDocument.Implementation, RecordFacts][]): void {
    const before = this.#marked("hitRows");
    // A null clears a value a previous row had; a new row needs none
    const facts = (uuid: string, row: RecordFacts) => before.has(uuid) ? row : Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null));
    this.#mark("hitRows", new Map(rows.flatMap(([{ id, uuid }, row]) => id && uuid ? [[uuid, facts(uuid, row)] as const] : [])), { hitClass: null });
  }

  /** A per-token value on the records for the tokens given, cleared from tokens that had one */
  setRecordValues(field: typeof RECORD_VALUES[number], values: Map<TokenDocument.Implementation, true | number>): void {
    const now = new Map([...values].flatMap(([{ id, uuid }, value]) => id && uuid ? [[uuid, { [field]: value } as RecordFacts] as const] : []));
    this.#mark(`recordValues.${field}`, now, { [field]: field === "preSelected" ? null : false });
  }

  /** The damage tray's matches: the matched tokens flagged in the records, and the state marked as worked out */
  setDamageMatches(kind: "otherDamage" | "ammunitionDamage", matches: TokenDocumentSet | undefined): void {
    this.#write({ [`system.midi.state.${kind}Matched`]: !!matches });
    const documents = matches?.documents ?? [];
    this.setRecordValues(kind, new Map(documents.map(document => [document, true as const])));
  }

  /** The workflow's options, stored as `stored` gives them; the pre-selected targets go in the records */
  setWorkflowOptions(options: WorkflowOptions, stored: (options: WorkflowOptions) => WorkflowOptions): void {
    const { preSelectedTargetUuids, ...rest } = stored(options) as WorkflowOptions & { preSelectedTargetUuids?: string[] };
    // What survives JSON: the use's event as the keys it held; documents and Sets are per-use state
    const event = rest.event instanceof Event ? eventModifiers(rest.event) : rest.event;
    this.setScalar("workflowOptions", options, () => jsonSafe({ ...rest, event }) ?? {});
    const documents = (preSelectedTargetUuids ?? []).map(uuid => fromUuidSync(uuid)).filter((d): d is TokenDocument.Implementation => d instanceof TokenDocument);
    this.setRecordValues("preSelected", new Map(documents.map((document, index) => [document, index + 1])));
  }

  /** A token's facts on the card besides its sets: its save row (UsageCardMessage), the damage tray's detail */
  setRecordFacts(document: TokenDocument.Implementation, facts: RecordFacts): void {
    if (document.id && document.uuid) this.#writeFacts(document.uuid, facts);
  }

  /** Rolls are written as the card's `message.rolls` */
  roll(key: string): Roll | undefined {
    return this.#cache.get(key) as Roll | undefined;
  }

  setRoll(key: string, roll: Roll | undefined): void {
    if (roll === undefined) this.#cache.delete(key);
    else this.#cache.set(key, roll);
    this.#persistRolls();
  }

  rolls(key: string): Roll[] | undefined {
    return this.#cache.get(key) as Roll[] | undefined;
  }

  setRolls(key: string, rolls: Roll[] | undefined): void {
    if (rolls === undefined) this.#cache.delete(key);
    else this.#cache.set(key, rolls);
    this.#persistRolls();
  }
}
