import { MODULE_ID } from "../../midi-qol.js";
import type { TokenOrDocument } from "../../globals.js";
import type { AttributionMap, WorkflowOptions } from "../Workflow.js";
import { attributionMap, attributionTriples, cardMidi, cardPreSelected, RECORD_SETS, recordList, recordPath, recordPathOfUuid, rollTypeOf, STATE_KEYS,
  type RecordFacts, type RecordSet, type StateKey } from "./cardState.js";
import { mergeDamageRules } from "./damageRules.js";
import { eventModifiers } from "./rollKeys.js";
import { TokenDocumentSet } from "./tokenDocumentSet.js";
import { decodeWorkflowOptions } from "./workflowOptionsCodec.js";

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
      else if (key === "damageMessages") this.#cache.set(key, Object.fromEntries((value as { key: string, id: string }[]).map(({ key, id }) => [key, id])));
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
    const attribution = Object.fromEntries(records.filter(record => record.saveAttribution?.length)
      .map(record => [record.uuid, attributionMap(record.saveAttribution) as AttributionMap]));
    if (!foundry.utils.isEmpty(attribution)) this.#cache.set("saveAttribution", attribution);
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
    this.#loadDamageMessages(this.#cache.get("damageMessages") as Record<string, string> | undefined);
  }

  /** The damage contributions read back from their messages (loadDamageMessages), for the workflow's ledger */
  loadedContributions: DamageContribution[] = [];

  /**
   * The use's damage from its contributions' messages: the card holds none of the damage they do. A deleted message
   * takes its damage with it; the card's rolls are left for damage never in a message. Copies: the messages' rolls are
   * theirs. A contribution's untargeted rolls were also bonus damage.
   */
  #loadDamageMessages(ids: Record<string, string> | undefined): void {
    const entries = Object.entries(ids ?? {});
    if (!entries.length) return;
    const messages = entries.map(([key, id]) => [key, game.messages?.get(id)] as const);
    const copy = (rolls: Roll[]) => rolls.map(roll => Roll.fromJSON(JSON.stringify(roll)) as Roll);
    const rollsOf = (key: string) => copy((messages.find(([k]) => k === key)?.[1]?.rolls ?? []) as Roll[]);
    const own: Record<string, string> = { activity: "damageRolls", other: "otherDamageRolls", bonus: "bonusDamageRolls" };
    for (const [key, field] of Object.entries(own)) {
      if (!ids?.[key]) continue;
      const rolls = rollsOf(key);
      if (rolls.length) this.#cache.set(field, rolls);
      else this.#cache.delete(field);
    }
    this.loadedContributions = messages.filter(([key, message]) => !own[key] && message).map(([key, message]) => ({
      key, role: String(foundry.utils.getProperty(message!, `flags.${MODULE_ID}.damage.role`) ?? "module"), rolls: rollsOf(key)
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
    const members = new Set(this.tokenSet(field).documents);
    // Compared with what was last written, not the cached set: callers change that in place before assigning it
    const written = `written.${field}`;
    const before = (this.#cache.get(written) as Set<string> | undefined) ?? new Set<string>();
    const leaves: Record<string, unknown> = {};
    const mark = (document: TokenDocument.Implementation, value: boolean) => {
      const at = recordPath(document);
      if (!at) return;
      // A record is created whole, so it always gets its uuid
      Object.assign(leaves, { [`${at}.uuid`]: document.uuid, [`${at}.${field}`]: value });
    };
    for (const document of members) mark(document, true);
    // By uuid: a token deleted since has no document, and its record must still lose the mark
    const memberUuids = new Set([...members].map(document => document.uuid));
    for (const uuid of before) {
      const at = memberUuids.has(uuid) ? undefined : recordPathOfUuid(uuid);
      if (at) leaves[`${at}.${field}`] = false;
    }
    // As syncTokenSets compares (the set's uuids): midi's stand-in for an actor with no token has none and no record
    this.#cache.set(written, new Set(this.tokenSet(field).uuids));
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
      const written = (this.#cache.get(`written.${field}`) as Set<string> | undefined) ?? new Set<string>();
      if (now.size !== written.size || [...now].some(uuid => !written.has(uuid))) this.setTokenSet(field, current);
    }
  }

  setClass(name: string): void {
    if (this.#cache.get("workflowClass") === name) return;
    this.#cache.set("workflowClass", name);
    this.#write({ "system.midi.state.workflowClass": name });
  }

  /** The flow the workflow follows: written with the card's next flush */
  setFlow(id: string | undefined): void {
    if (!id || this.#cache.get("flow") === id) return;
    this.#cache.set("flow", id);
    this.#write({ "system.midi.state.flow": id });
  }

  /** The step the workflow is in: written with the card's next flush */
  setStep(id: string | undefined): void {
    if (!id || this.#cache.get("step") === id) return;
    this.#cache.set("step", id);
    this.#write({ "system.midi.state.step": id });
  }

  /** The records' save attribution, keyed by token uuid as the workflow uses it */
  saveAttribution(): Record<string, AttributionMap> {
    return (this.#cache.get("saveAttribution") as Record<string, AttributionMap> | undefined) ?? {};
  }

  setSaveAttribution(attribution: Record<string, AttributionMap>): void {
    this.#cache.set("saveAttribution", attribution);
    for (const [uuid, map] of Object.entries(attribution)) {
      const document = fromUuidSync(uuid);
      if (document instanceof TokenDocument) this.setRecordFacts(document, { saveAttribution: attributionTriples(map) });
    }
  }

  /** The hits rows: each token's row facts; a token whose row went (a re-rolled attack) has its row cleared */
  setHitRows(rows: [TokenDocument.Implementation, RecordFacts][]): void {
    const shown = new Set(rows.map(([document]) => document.uuid));
    const before = (this.#cache.get("hitRows") as Set<string> | undefined) ?? new Set();
    for (const uuid of before) {
      const document = fromUuidSync(uuid);
      if (!shown.has(uuid) && document instanceof TokenDocument) this.setRecordFacts(document, { hitClass: null });
    }
    // A null clears a value a previous row had; a new row needs none
    for (const [document, facts] of rows)
      this.setRecordFacts(document, document.uuid && before.has(document.uuid) ? facts : Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== null)));
    this.#cache.set("hitRows", shown);
  }

  /** A per-token value on the records for the tokens given, cleared from tokens that had one */
  setRecordValues(field: typeof RECORD_VALUES[number], values: Map<TokenDocument.Implementation, true | number>): void {
    const key = `recordValues.${field}`;
    const before = (this.#cache.get(key) as Set<string> | undefined) ?? new Set();
    const now = new Set<string>();
    for (const [document, value] of values) {
      if (document.uuid) now.add(document.uuid);
      this.setRecordFacts(document, { [field]: value });
    }
    for (const uuid of before) {
      const document = fromUuidSync(uuid);
      if (!now.has(uuid) && document instanceof TokenDocument) this.setRecordFacts(document, { [field]: field === "preSelected" ? null : false });
    }
    this.#cache.set(key, now);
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
    if (!document.id) return;
    const uuid = document.uuid;
    if ("saveAttribution" in facts && uuid) {
      const attribution = { ...this.saveAttribution() };
      if (facts.saveAttribution?.length) attribution[uuid] = attributionMap(facts.saveAttribution) as AttributionMap;
      else delete attribution[uuid];
      this.#cache.set("saveAttribution", attribution);
    }
    const at = recordPath(document);
    if (!at) return;
    const leaves: Record<string, unknown> = { [`${at}.uuid`]: document.uuid };
    for (const [key, value] of Object.entries(facts)) if (value !== undefined) leaves[`${at}.${key}`] = value;
    this.#write(leaves);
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
