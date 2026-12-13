import { reveals } from "../services/revealPolicy/service.js";
import { tokenFor } from "./tokenResolver.js";
import { queryUser, registerMidiQuery } from "./midiQueries.js";
import type { Cue } from "./cues.js";
import { narrowAC, narrowHP, type HPRange } from "./knowledgeRanges.js";

/*
 * What the party knows about each kind of creature (its base actor's name), learned in combat. midi's own, whichever
 * combatRecord provider records events: kept in a world compendium only the GM can open (`world.midi-qol-creature-knowledge`,
 * one entry), learned and written by the active GM. Players get what they may know of it from the GM (on connecting
 * and after each write), filtered per player by the reveal policy.
 *
 * Learned from midi's cues and effects, in a started combat:
 * - AC: a range from attack totals (not natural 20s or 1s);
 * - saves seen, uses seen;
 * - damage resistances, immunities, vulnerabilities: rolled against applied, when no save changed it, and only those
 *   that are the creature's own (ownTrait): a temporary effect's halving or doubling is not its kind's;
 * - HP: from kills of creatures first damaged at full HP, with nothing unseen changing their HP since: more than the
 *   damage seen before the killing blow, at most that plus the killing blow's. Kills of one kind narrow the range; one
 *   that contradicts it means the kind's HP varies (rolled), and the range then spans every kill;
 * - condition immunities: a status an effect brought that the creature is immune to.
 */

export interface Knowledge {
  /** The kind, as known ("Orc") */
  name: string;
  /** From hits and misses: its AC is at least / at most this */
  ac?: { atLeast?: number, atMost?: number };
  /** From kills: its HP is at least / at most this */
  hp?: { atLeast: number, atMost: number, kills: number };
  saves?: { ability: string, seen: number, succeeded: number }[];
  resists?: string[];
  immune?: string[];
  vulnerable?: string[];
  conditionImmune?: string[];
  /** Attacks, spells and features seen used */
  uses?: string[];
  /** Anything else recorded (what the GM grants) */
  notes?: string[];
}

export interface KindRecord {
  name: string;
  atLeast?: number;
  atMost?: number;
  hp?: HPRange;
  saves: Record<string, { seen: number, succeeded: number }>;
  resists: string[];
  immune: string[];
  vulnerable: string[];
  conditionImmune?: string[];
  uses: string[];
  notes?: string[];
}

const PACK_NAME = "midi-qol-creature-knowledge";
const ENTRY_ID = "midiKnowledge000";
const FLAG = "knowledge";
const SEND = "midiCreatureKnowledge";
const ASK = "midiCreatureKnowledgeAsk";
const HEALING = new Set(["healing", "temphp"]);

let kinds: Record<string, KindRecord> = {};
/** A player's: what the GM sent, by kind name */
let known: Record<string, Knowledge> = {};
/** What was last written, per slug: only kinds that differ are written again */
const written = new Map<string, string>();
/** Per token, this combat: damage the party saw it take, HP it lost, whether its HP is still all accounted for */
const tallies = new Map<string, { seen: number, lost: number, valid: boolean }>();

const slug = (name: string) => name.slugify({ strict: true }) || "kind";
const isRecorder = () => !!game.users?.activeGM?.isSelf;
const pack = () => game.packs?.get(`world.${PACK_NAME}`) as CompendiumCollection<"JournalEntry"> | undefined;

async function entry(create: boolean): Promise<JournalEntry.Implementation | null> {
  let p = pack();
  if (!p && create && game.user?.isGM) {
    // Named from its label: world.midi-qol-creature-knowledge
    p = await foundry.documents.collections.CompendiumCollection.createCompendium({ label: "Midi QOL: creature knowledge", type: "JournalEntry" });
    await p.configure({ ownership: { PLAYER: "NONE", TRUSTED: "NONE", ASSISTANT: "OWNER" } });
  }
  if (!p) return null;
  const doc = p.index.has(ENTRY_ID) ? await p.getDocument(ENTRY_ID) as JournalEntry.Implementation : null;
  if (doc || !create) return doc;
  const created = await JournalEntry.create({ _id: ENTRY_ID, name: "Creature knowledge" }, { pack: p.collection, keepId: true });
  return created instanceof JournalEntry ? created : null;
}

const stored = (doc: JournalEntry.Implementation | null) => (foundry.utils.getProperty(doc ?? {}, `flags.midi-qol.${FLAG}`) ?? {}) as Record<string, KindRecord>;
const write = (doc: JournalEntry.Implementation, records: Record<string, KindRecord | foundry.data.operators.ForcedDeletion>) =>
  doc.update({ [`flags.midi-qol.${FLAG}`]: records } as JournalEntry.UpdateData);
const byName = (records: Record<string, KindRecord>) => Object.fromEntries(Object.values(records).map(k => [k.name, foundry.utils.deepClone(k)]));

async function load() {
  const records = stored(await entry(false));
  written.clear();
  for (const [key, kind] of Object.entries(records)) written.set(key, JSON.stringify(kind));
  kinds = byName(records);
}

/** Write the kinds that changed (the active GM), then send each player what it may know */
async function save(): Promise<boolean> {
  const changed: Record<string, KindRecord> = {};
  for (const kind of Object.values(kinds)) {
    const key = slug(kind.name), json = JSON.stringify(kind);
    if (written.get(key) !== json) { changed[key] = kind; written.set(key, json); }
  }
  if (!Object.keys(changed).length) return false;
  const doc = await entry(true);
  if (doc) await write(doc, changed);
  sendAll();
  return true;
}
let saveTimer: ReturnType<typeof setTimeout> | undefined;
/** A short wait gathers a use's changes into one write */
const saveSoon = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (isRecorder()) void save(); }, 2000);
};

const baseActor = (name: string) => game.actors?.getName(name) ?? undefined;

/** A kind's record as `viewer` may know it */
function knowledgeFor(kind: KindRecord, viewer: User.Implementation, actor: Actor.Implementation | undefined): Knowledge {
  const hits = viewer.isGM || reveals({ subject: "hitResult", user: viewer, target: actor });
  const traits = viewer.isGM || reveals({ subject: "resistances", user: viewer, target: actor });
  // A range kept from before narrowAC restarted contradicted ones: not shown
  const contradicted = Number.isFinite(kind.atLeast) && Number.isFinite(kind.atMost) && kind.atLeast! > kind.atMost!;
  const ac = hits && !contradicted && (kind.atLeast !== undefined || kind.atMost !== undefined)
    ? { ...(Number.isFinite(kind.atLeast) ? { atLeast: kind.atLeast } : {}), ...(Number.isFinite(kind.atMost) ? { atMost: kind.atMost } : {}) } : undefined;
  return {
    name: kind.name,
    ...(ac ? { ac } : {}),
    ...(kind.hp ? { hp: { atLeast: kind.hp.atLeast, atMost: kind.hp.atMost, kills: kind.hp.kills } } : {}),
    saves: Object.entries(kind.saves).map(([ability, s]) => ({ ability, ...s })),
    resists: traits ? [...kind.resists] : [],
    immune: traits ? [...kind.immune] : [],
    vulnerable: traits ? [...kind.vulnerable] : [],
    conditionImmune: traits ? [...(kind.conditionImmune ?? [])] : [],
    uses: [...kind.uses],
    notes: [...(kind.notes ?? [])]
  };
}

const allFor = (viewer: User.Implementation) =>
  Object.fromEntries(Object.values(kinds).map(kind => [kind.name, knowledgeFor(kind, viewer, baseActor(kind.name))]));

function sendTo(user: User.Implementation) {
  if (user.isSelf || !user.active) return;
  queryUser(user, SEND, allFor(user)).catch(err => console.warn(`midi-qol | creature knowledge to ${user.name} failed`, err));
}
const sendAll = () => { for (const user of game.users ?? []) sendTo(user); };

const kindName = (actor: Actor.Implementation | undefined | null) => {
  if (!actor) return undefined;
  const base = actor.isToken ? game.actors?.get(actor.id ?? "") : actor;
  return base?.name ?? actor.name ?? undefined;
};
const actorOf = (uuid: string | undefined) => (uuid ? (fromUuidSync(uuid, { strict: false }) as TokenDocument.Implementation | null)?.actor : undefined) ?? undefined;
const combatOf = (tokenUuid: string | undefined) => tokenUuid
  ? game.combats?.find(c => c.started && c.combatants.some(x => x.token?.uuid === tokenUuid)) ?? undefined : undefined;
/** Learned in combat only (a creature in a started combat), never of the party's creatures */
const kindOf = (actor: Actor.Implementation | undefined) => {
  if (!actor || actor.hasPlayerOwner) return undefined;
  const token = tokenFor(actor);
  if (!combatOf(token?.uuid ?? undefined)) return undefined;
  const name = kindName(actor);
  if (!name) return undefined;
  return kinds[name] ??= { name, saves: {}, resists: [], immune: [], vulnerable: [], conditionImmune: [], uses: [] };
};
const add = (list: string[], value: string) => { if (list.includes(value)) return false; list.push(value); return true; };

/** What is known about the creature of `tokenUuid`, as this user may know it */
export function creatureKnowledge(tokenUuid: string): Knowledge | undefined {
  const name = kindName(actorOf(tokenUuid));
  if (!name) return undefined;
  if (!game.user?.isGM) return known[name];
  const kind = kinds[name];
  return kind ? knowledgeFor(kind, game.user, baseActor(name)) : undefined;
}

/**
 * Whether a damage trait is the creature's own: in its own data, or given by a lasting effect of its own (an item's
 * passive effect), not by a temporary one. Unknown data (another system's): taken as its own.
 */
export function ownTrait(actor: Actor.Implementation, trait: "di" | "dr" | "dv", type: string): boolean {
  const source: unknown = foundry.utils.getProperty(actor, `_source.system.traits.${trait}.value`);
  if (!Array.isArray(source)) return true;
  if (source.includes(type)) return true;
  const key = `system.traits.${trait}.value`;
  for (const effect of actor.appliedEffects ?? []) {
    if (effect.isTemporary) continue;
    const changes = ((effect as { system?: { changes?: { key?: string, value?: unknown }[] } }).system?.changes ?? (effect as { changes?: { key?: string, value?: unknown }[] }).changes ?? []);
    if (changes.some(change => change.key === key && String(change.value ?? "").split(/[,;\s]+/).includes(type))) return true;
  }
  return false;
}

/** The HP a damage outcome shows: a kill of a creature whose HP was all seen narrows its kind's range */
function learnHP(kind: KindRecord, target: string, actor: Actor.Implementation, d: NonNullable<Cue["outcomes"][number]["damage"]>): boolean {
  const hp = (actor.system as { attributes?: { hp?: { value: number, max: number, effectiveMax?: number } } }).attributes?.hp;
  if (!hp) return false;
  const max = hp.effectiveMax ?? hp.max;
  const lost = (d.hp ?? 0) - (d.healed ?? 0);
  const before = hp.value + lost;
  const seen = Object.entries(d.applied).reduce((sum, [type, n]) => HEALING.has(type) ? sum : sum + n, 0) - (d.temp ?? 0) - (d.healed ?? 0);
  const tally = tallies.get(target) ?? { seen: 0, lost: 0, valid: true };
  // Not at full HP when first seen, or something unseen changed its HP since (regeneration, damage outside a use, an edit)
  if (before !== max - tally.lost) tally.valid = false;
  let learned = false;
  if (d.droppedToZero && tally.valid && seen > 0) {
    kind.hp = narrowHP(kind.hp, tally.seen + 1, tally.seen + seen);
    learned = true;
  }
  tally.seen += seen;
  tally.lost += lost;
  if (d.droppedToZero) tallies.delete(target);
  else tallies.set(target, tally);
  return learned;
}

function onCue(cue: Cue) {
  if (!isRecorder()) return;
  let learned = false;
  if (cue.cue === "use.start") {
    const item = cue.itemName ?? (cue.item ? (fromUuidSync(cue.item, { strict: false }) as { name?: string } | null)?.name : undefined);
    const kind = item ? kindOf(actorOf(cue.source)) : undefined;
    if (kind && add(kind.uses, item!)) learned = true;
  }
  const attack = cue.cue.startsWith("attack.") && cue.cue !== "attack.roll" && once(cue, "attack");
  const saves = cue.cue.startsWith("save.") && once(cue, cue.part ? `saves:${cue.part}` : "saves");
  // Once per use, from whichever comes first. The use's end too: damage a creature is immune to all of raises no
  // damage.applied (nothing was applied), and that is when its immunity shows
  const damage = (cue.cue === "damage.applied" || cue.cue === "heal.applied" || cue.cue === "use.end") && once(cue, "damage");
  for (const outcome of (attack || saves || damage) ? cue.outcomes : []) {
    const actor = actorOf(outcome.target);
    const kind = kindOf(actor);
    if (!kind || !actor) continue;
    if (attack && outcome.attack) {
      const a = outcome.attack;
      if (a.total !== undefined && !a.critical && !a.fumble) { narrowAC(kind, a.hit, a.total); learned = true; }
    }
    if (saves && outcome.save?.ability) {
      const entry = kind.saves[outcome.save.ability] ??= { seen: 0, succeeded: 0 };
      entry.seen += 1;
      if (outcome.save.success) entry.succeeded += 1;
      learned = true;
    }
    if (damage && outcome.damage) {
      const d = outcome.damage;
      if (learnHP(kind, outcome.target, actor, d)) learned = true;
      if (!outcome.save?.success) for (const [type, rolled] of Object.entries(d.rolled)) {
        if (rolled <= 0 || HEALING.has(type)) continue;
        const applied = d.applied[type] ?? 0;
        // Only what is the creature's own: damage a passing effect (a spell's, a test's) halved or doubled says
        // nothing about its kind
        if (applied === 0) learned = (ownTrait(actor, "di", type) && add(kind.immune, type)) || learned;
        else if (applied * 2 <= rolled) learned = (ownTrait(actor, "dr", type) && add(kind.resists, type)) || learned;
        else if (applied >= rolled * 2) learned = (ownTrait(actor, "dv", type) && add(kind.vulnerable, type)) || learned;
      }
    }
  }
  if (learned) saveSoon();
}

/** A use's parts once: its attack, saves and damage cues carry every target */
const seenParts = new Set<string>();
function once(cue: Cue, part: string) {
  const key = `${cue.useId ?? ""}|${part}`;
  if (!cue.useId || seenParts.has(key)) return false;
  seenParts.add(key);
  return true;
}

/** A status the creature is immune to: dnd5e keeps the effect but not the status */
function onEffect(effect: ActiveEffect.Implementation) {
  if (!isRecorder()) return;
  const actor = effect.parent;
  if (!(actor instanceof Actor)) return;
  const immune = (actor.system as { traits?: { ci?: { value?: Set<string> } } }).traits?.ci?.value;
  if (!immune?.size) return;
  const kind = kindOf(actor);
  if (!kind) return;
  let learned = false;
  for (const status of effect.statuses ?? []) if (immune.has(status)) learned = add(kind.conditionImmune ??= [], status) || learned;
  if (learned) saveSoon();
}

/** For midi's tools and tests: the stored records, and records merged in (the active GM) */
export const knowledgeStore = {
  ownTrait,
  records: () => foundry.utils.deepClone(kinds),
  kindName: (tokenUuid: string) => kindName(actorOf(tokenUuid)),
  async merge(records: Record<string, KindRecord | null>) {
    if (!isRecorder()) throw new Error("midi-qol | creature knowledge is written by the active GM");
    const removed: Record<string, foundry.data.operators.ForcedDeletion> = {};
    for (const [name, record] of Object.entries(records)) {
      if (record) kinds[name] = foundry.utils.deepClone({ ...record, name });
      else { delete kinds[name]; removed[slug(name)] = new foundry.data.operators.ForcedDeletion(); written.delete(slug(name)); }
    }
    const doc = Object.keys(removed).length ? await entry(true) : null;
    if (doc) await write(doc, removed);
    if (!await save()) sendAll();
  }
};

export function registerCreatureKnowledge() {
  registerMidiQuery(SEND, (sent: Record<string, Knowledge>) => { known = sent ?? {}; });
  registerMidiQuery(ASK, function (this: { socketdata: { userId?: string } }) {
    const user = game.users?.get(this.socketdata.userId ?? "");
    return user && isRecorder() ? allFor(user) : {};
  });
  Hooks.on("midi-qol.cue", onCue);
  Hooks.on("midi-qol.cueReceived", onCue);
  Hooks.on("createActiveEffect", onEffect);
  Hooks.on("deleteCombat", (combat: Combat.Implementation) => {
    for (const c of combat.combatants) if (c.token?.uuid) tallies.delete(c.token.uuid);
  });
  // GMs read the store; other GMs follow the recorder's writes
  Hooks.on("updateJournalEntry", (doc: JournalEntry.Implementation) => {
    if (doc.id === ENTRY_ID && doc.pack === pack()?.collection && game.user?.isGM && !isRecorder()) kinds = byName(stored(doc));
  });
  Hooks.on("userConnected", (user: User.Implementation, connected: boolean) => { if (connected && isRecorder()) sendTo(user); });
  Hooks.once("ready", async () => {
    if (game.user?.isGM) {
      await load();
      if (isRecorder()) sendAll();
      return;
    }
    const gm = game.users?.activeGM;
    if (gm) known = (await queryUser(gm, ASK).catch(() => ({}))) ?? {};
  });
}
