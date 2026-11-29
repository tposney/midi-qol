import { MODULE_ID } from "../../../midi-qol.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { configSettings } from "../../settings.js";
import { register } from "../../api/services.js";
import { useTargetsObjects } from "./objectSurface.js";
import { lockableFor, lockableOf, updateLockable } from "./locks.js";
import { isWorldTargetable, tileBox, worldTarget, type WorldTarget } from "./worldTarget.js";
import { partOf, partPath } from "./record.js";
import { addConfigPart, compactRow, configForm, CONFIG_PARTS, numberInput, statusLine } from "./configSection.js";

/*
 * M9 stage 1b (plan ~/Documents/midi-next-M9-world-interactions-plan-2026-11-29.md, 3e A, decided 2026-11-29): attacking
 * an object. Walls, doors and tiles are impervious unless configured (user, 2026-11-29): an attackable placeable carries
 * an object profile (its record's object part, record.ts: AC, hit points, damage threshold, damage modification, resistances,
 * immunities, vulnerabilities, what happens at 0 HP; the "Attackable object" fields of its config), or a module's
 * default for its kind (MidiQOL.objects.registerDefaults). A use that may target objects (its target affects objects, or any attack with the optional rule)
 * adds the user's world target's stand-in to its targets: a hidden, unlinked NPC token of midi's object actor at the
 * placeable, carrying the profile, so attack rolls, dnd5e's damage calculation (threshold and modification included)
 * and the damage card work unchanged. Its HP is written back to the profile; at 0 HP the object breaks (a lock holder
 * opens with its lock broken; "destroy" deletes the placeable) and the stand-in goes. A stand-in lasts while some user
 * has its object as world target, so damage applied later from the card still reaches it.
 */

export interface ObjectProfile {
  name?: string;
  ac: number;
  hp: { value?: number, max: number };
  /** Damage threshold: a hit dealing less does nothing */
  dt?: number;
  /** Damage modification (dnd5e's traits.dm): one amount for the chosen types ("all": every damage type), as the
   * config saves it; by type ({ slashing: -5 }); or as text ("-5": all damage; "slashing: -5, piercing: -3") */
  dm?: DamageModification | Record<string, number> | string;
  di?: string[]; dr?: string[]; dv?: string[];
  /** At 0 HP: open (a lock holder: open, lock broken), destroy (deleted), none */
  onZero?: "open" | "destroy" | "none";
  /** false: never attackable, whatever its kind's default */
  attackable?: boolean;
  /** A preset (2024 DMG, Breaking Objects): the material gives the AC, the size the hit points; "custom": ac and hp */
  material?: ObjectMaterial | "custom";
  size?: ObjectSize;
}

/** 2024 DMG Object Armor Class by material */
export const OBJECT_MATERIALS = { cloth: 11, glass: 13, wood: 15, stone: 17, iron: 19, mithral: 21, adamantine: 23 } as const;
export type ObjectMaterial = keyof typeof OBJECT_MATERIALS;
/** 2024 DMG Object Hit Points by size, fragile or resilient */
export const OBJECT_SIZES = { tinyFragile: 2, tinyResilient: 5, smallFragile: 3, smallResilient: 10, mediumFragile: 4, mediumResilient: 18, largeFragile: 5, largeResilient: 27 } as const;
export type ObjectSize = keyof typeof OBJECT_SIZES;

export interface DamageModification { types?: string[], amount?: number }

export interface ObjectDefaults {
  applies(doc: WorldTarget): boolean;
  profile(doc: WorldTarget): ObjectProfile;
}

const STAND_IN = "standInFor";
const ACTOR_FLAG = "objectActor";
const OBJECT_IMMUNE = ["poison", "psychic"];
const defaults = new Map<string, ObjectDefaults>();

export function registerObjectDefaults(id: string, definition: ObjectDefaults): () => void {
  defaults.set(id, definition);
  return () => { defaults.delete(id); };
}

const storedProfile = (doc: unknown) => partOf<Partial<ObjectProfile>>(doc, "object");
/** The fields set (a config saved with empty fields leaves nulls, "" and []: those don't override a default) */
const setFields = (value: unknown): unknown => {
  if (Array.isArray(value) || value === null || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(value)) {
    const kept = setFields(v);
    if (kept === null || kept === undefined || kept === "" || (Array.isArray(kept) && !kept.length) || (typeof kept === "object" && !Array.isArray(kept) && !Object.keys(kept as object).length)) continue;
    out[key] = kept;
  }
  return out;
};

/** Its object profile: its kind's default under its own flag; none when it isn't attackable */
export function objectProfile(ref: unknown): ObjectProfile | undefined {
  if (!isWorldTargetable(ref)) return undefined;
  const own = withPreset(setFields(storedProfile(ref)) as Partial<ObjectProfile> | undefined);
  if (own?.attackable === false) return undefined;
  const base = [...defaults.values()].find(d => d.applies(ref))?.profile(ref);
  if (!base && (typeof own?.ac !== "number" || typeof own?.hp?.max !== "number")) return undefined;
  const profile = foundry.utils.mergeObject(foundry.utils.deepClone(base ?? {}), own ?? {}, { inplace: false }) as ObjectProfile;
  profile.hp = { max: profile.hp.max, value: Math.clamp(profile.hp.value ?? profile.hp.max, 0, profile.hp.max) };
  // Objects are immune to poison and psychic damage: none chosen, those
  if (!profile.di?.length) profile.di = [...OBJECT_IMMUNE];
  profile.dm = modificationByType(profile.dm, damageTypeIds());
  return profile;
}

/** A preset's AC and hit points over the fields (a material other than custom, a size) */
function withPreset(own: Partial<ObjectProfile> | undefined): Partial<ObjectProfile> | undefined {
  if (!own) return own;
  const material = own.material && own.material !== "custom" ? OBJECT_MATERIALS[own.material] : undefined;
  const size = own.material && own.material !== "custom" && own.size ? OBJECT_SIZES[own.size] : undefined;
  if (material === undefined) return own;
  return { ...own, ac: material, hp: { ...(own.hp ?? {}), max: size ?? OBJECT_SIZES.mediumResilient } };
}

/** "slashing: -5, piercing: -3" as damage modification by type */
export function parseModification(text: string, allTypes: string[] = []): Record<string, number> {
  const out: Record<string, number> = {};
  for (const part of text.split(/[,;]/)) {
    const bare = part.trim().match(/^([+-]?\d+)$/);
    if (bare) { for (const type of allTypes) out[type] = Number(bare[1]); continue; }
    const match = part.trim().match(/^([a-z]+)\s*[:=]?\s*([+-]?\d+)$/i);
    if (match) {
      const type = match[1].toLowerCase();
      if (type === "all") for (const each of allTypes) out[each] = Number(match[2]);
      else out[type] = Number(match[2]);
    }
  }
  return out;
}

/** Damage modification in any of its forms as an amount by damage type ("all" or no types chosen: every type) */
export function modificationByType(dm: ObjectProfile["dm"], allTypes: string[]): Record<string, number> {
  if (!dm) return {};
  if (typeof dm === "string") return parseModification(dm, allTypes);
  if ("amount" in dm || "types" in dm) {
    const { types = [], amount } = dm as DamageModification;
    if (typeof amount !== "number" || !amount) return {};
    const chosen = !types.length || types.includes("all") ? allTypes : types;
    return Object.fromEntries(chosen.map(type => [type, amount]));
  }
  return dm as Record<string, number>;
}

const damageTypeIds = () => Object.keys((CONFIG as unknown as { DND5E: { damageTypes: Record<string, unknown> } }).DND5E.damageTypes);

/** The rule (on by default: any attack, weapon or spell, may target an object; user, 2026-11-29) */
const attackTargetsObjects = (activity: { type?: string } | undefined) => configSettings.optionalRules.attackObjects !== false && activity?.type === "attack";

export const isObjectStandIn = (token: unknown): boolean =>
  token instanceof TokenDocument && !!(token.getFlag(MODULE_ID as never, STAND_IN as never) as string | undefined);
export const standInObject = (token: TokenDocument.Implementation): WorldTarget | undefined => {
  const doc = fromUuidSync(token.getFlag(MODULE_ID as never, STAND_IN as never) as unknown as string);
  return isWorldTargetable(doc) ? doc : undefined;
};
const standInOf = (doc: WorldTarget): TokenDocument.Implementation | undefined =>
  doc.parent?.tokens.find(t => t.getFlag(MODULE_ID as never, STAND_IN as never) === doc.uuid) as TokenDocument.Implementation | undefined;

function objectLabel(doc: WorldTarget): string {
  if (doc instanceof WallDocument) return game.i18n?.localize("midi-qol.Objects.door") ?? "Door";
  return game.i18n?.localize("midi-qol.Objects.object") ?? "Object";
}

/** Where the stand-in stands: a wall's middle, 2 px towards the attacker (a point on the wall is behind it) */
function centreOf(doc: WorldTarget, from?: { x: number, y: number }): { x: number, y: number, elevation: number } {
  if (doc instanceof WallDocument) {
    const [x0, y0, x1, y1] = doc.c;
    const bottom = (doc as unknown as { wall?: { bottom?: number } }).wall?.bottom;
    const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    let nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    if (from && (from.x - mid.x) * nx + (from.y - mid.y) * ny < 0) { nx = -nx; ny = -ny; }
    return { x: mid.x + nx * 2, y: mid.y + ny * 2, elevation: Number.isFinite(bottom) ? bottom! : 0 };
  }
  if (doc instanceof TileDocument) { const box = tileBox(doc); return { x: box.x + box.width / 2, y: box.y + box.height / 2, elevation: doc.elevation ?? 0 }; }
  const bounds = (doc as unknown as { bounds?: { x: number, y: number, width: number, height: number } }).bounds;
  const bottom = (doc as unknown as { elevation?: { bottom?: number } }).elevation?.bottom;
  return { x: (bounds?.x ?? 0) + (bounds?.width ?? 0) / 2, y: (bounds?.y ?? 0) + (bounds?.height ?? 0) / 2, elevation: Number.isFinite(bottom) ? bottom! : 0 };
}

/** The profile as the stand-in's actor data (the token's delta) */
function standInSystem(profile: ObjectProfile) {
  return {
    attributes: { ac: { calc: "flat", flat: profile.ac }, hp: { value: profile.hp.value, max: profile.hp.max, ...(profile.dt ? { dt: profile.dt } : {}) } },
    traits: {
      di: { value: profile.di ?? [] }, dr: { value: profile.dr ?? [] }, dv: { value: profile.dv ?? [] },
      dm: { amount: Object.fromEntries(Object.entries(typeof profile.dm === "object" ? profile.dm : {}).map(([type, n]) => [type, String(n)])) }
    },
    details: { type: { value: "custom", custom: game.i18n?.localize("midi-qol.Objects.object") ?? "Object" } }
  };
}

/** midi's object actor (the stand-ins' base), made once (GM) */
async function objectActor(): Promise<Actor.Implementation | undefined> {
  const existing = game.actors?.find(a => !!a.getFlag(MODULE_ID as never, ACTOR_FLAG as never));
  if (existing) return existing as Actor.Implementation;
  const [actor] = await Actor.implementation.createDocuments([{
    name: game.i18n?.localize("midi-qol.Objects.actorName") ?? "Midi-QOL: object stand-in", type: "npc", img: "icons/svg/door-closed.svg",
    prototypeToken: { actorLink: false }, flags: { [MODULE_ID]: { [ACTOR_FLAG]: true } }
  }] as never);
  return actor as Actor.Implementation | undefined;
}

/** GMAction objectStandIn: the placeable's stand-in, made if needed (only for an attackable placeable) */
export async function gmObjectStandIn(uuid: string, from?: { x: number, y: number }): Promise<string | undefined> {
  const doc = fromUuidSync(uuid);
  const profile = objectProfile(doc);
  if (!profile || !isWorldTargetable(doc)) return undefined;
  const existing = standInOf(doc);
  if (existing) return existing.uuid ?? undefined;
  const actor = await objectActor();
  const scene = doc.parent;
  if (!actor || !scene) return undefined;
  const size = scene.grid.size;
  const at = centreOf(doc, from);
  const [token] = await scene.createEmbeddedDocuments("Token", [{
    actorId: actor.id, actorLink: false, name: profile.name ?? objectLabel(doc), texture: { src: "icons/svg/door-closed.svg" },
    x: at.x - size / 2, y: at.y - size / 2, elevation: at.elevation, width: 1, height: 1,
    hidden: true, disposition: CONST.TOKEN_DISPOSITIONS.NEUTRAL,
    displayName: CONST.TOKEN_DISPLAY_MODES.NONE, displayBars: CONST.TOKEN_DISPLAY_MODES.NONE, sight: { enabled: false },
    delta: { system: standInSystem(profile) },
    flags: { [MODULE_ID]: { [STAND_IN]: doc.uuid } }
  }] as never);
  return (token as TokenDocument.Implementation | undefined)?.uuid ?? undefined;
}

/** The stand-in a use by this user adds to its targets: its world target's, when the use may target objects */
export async function useStandIn(activity: { type?: string, target?: { affects?: { type?: string } } } | undefined, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation | undefined> {
  if (configSettings.interactions === false) return undefined;
  const target = worldTarget();
  if (!target || !objectProfile(target) || (subject && target.parent !== subject.parent)) return undefined;
  const targetUuid = target.uuid ?? "";
  const size = subject?.parent?.grid.size ?? 100;
  const from = subject ? { x: subject.x + (subject.width * size) / 2, y: subject.y + (subject.height * size) / 2 } : undefined;
  const uuid = game.user?.isGM ? await gmObjectStandIn(targetUuid, from) : await unTimedExecuteAsGM("objectStandIn", { uuid: targetUuid, from }) as string | undefined;
  const token = uuid ? fromUuidSync(uuid) : undefined;
  if (!(token instanceof TokenDocument)) return undefined;
  await drawn(token as TokenDocument.Implementation);
  return token as TokenDocument.Implementation;
}

/** A new stand-in's canvas token drawn (up to 2 s): targeting one mid-draw throws in core's target arrows */
async function drawn(token: TokenDocument.Implementation) {
  if (token.parent !== canvas?.scene) return;
  for (let waited = 0; waited < 2000; waited += 50) {
    const object = token.object as { targetArrows?: unknown } | null;
    if (object?.targetArrows) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

/** The object at 0 HP: a lock holder opens with its lock broken, "destroy" deletes it (on the active GM) */
async function breakObject(doc: WorldTarget, profile: ObjectProfile) {
  const onZero = profile.onZero ?? "open";
  if (onZero === "destroy") await doc.delete();
  else if (onZero === "open") {
    const prefix = lockableOf(doc);
    const def = prefix ? lockableFor(prefix) : undefined;
    if (prefix && def) {
      const opened = def.stateChanges?.(doc, "open") ?? { [partPath("lock", "state")]: "open" };
      await updateLockable(prefix, doc, { ...opened, [partPath("lock", "broken")]: true, [partPath("lock", "spiked")]: false });
    }
  }
  Hooks.callAll("midi-qol.objectBroken", doc, profile);
}

/** A stand-in's hit points changed: written back to its object; at 0 the object breaks and the stand-in goes */
async function onStandInHp(token: TokenDocument.Implementation) {
  const doc = standInObject(token);
  const profile = doc && objectProfile(doc);
  const hp = (token.actor?.system as { attributes?: { hp?: { value?: number } } } | undefined)?.attributes?.hp?.value;
  if (!doc || !profile || typeof hp !== "number" || hp === profile.hp.value) return;
  if (doc.parent && !doc.parent.getEmbeddedCollection(doc.documentName).has(doc.id!)) return;
  await (doc as unknown as { update(changes: object): Promise<unknown> }).update({ [partPath("object", "hp.value")]: Math.max(0, hp) });
  if (hp <= 0) {
    await token.delete();
    await breakObject(doc, profile);
  }
}

/** Stand-ins whose object is no active user's world target (or is gone) are removed (on the active GM) */
let sweepTimer: ReturnType<typeof setTimeout> | undefined;
export function sweepStandIns(delay = 500) {
  if (!game.user?.isActiveGM) return;
  clearTimeout(sweepTimer);
  sweepTimer = setTimeout(async () => {
    const held = new Set(game.users?.filter(u => u.active).map(u => worldTarget(u)?.uuid).filter(Boolean));
    for (const scene of game.scenes ?? []) {
      const stale = scene.tokens.filter(t => isObjectStandIn(t) && !held.has(t.getFlag(MODULE_ID as never, STAND_IN as never) as unknown as string));
      if (stale.length) await scene.deleteEmbeddedDocuments("Token", stale.map(t => t.id!));
    }
  }, delay);
}

/** The object profile's fields in a wall's or tile's config (GM): empty AC or HP, impervious */
function onRenderObjectConfig(app: { document?: WorldTarget }, html: HTMLElement) {
  const doc = app.document;
  if (!doc || !game.user?.isGM || configSettings.interactions === false || html.querySelector("[data-midi-object]")) return;
  const form = configForm(html);
  if (!form) return;
  const own = storedProfile(doc) ?? {};
  const fields = foundry.applications.fields;
  const say = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(`midi-qol.Objects.Field.${key}`, data) : game.i18n?.localize(`midi-qol.Objects.Field.${key}`)) ?? key;
  const name = (path: string) => partPath("object", path);
  const fieldset = document.createElement("fieldset");
  fieldset.dataset.midiObject = "true";
  // A preset (material and size) unless the stored AC/HP are its own (custom)
  const material = own.material ?? (typeof own.ac === "number" || typeof own.hp?.max === "number" ? "custom" : "wood");
  const materialSelect = fields.createSelectInput({ name: name("material"), value: material,
    options: [...Object.entries(OBJECT_MATERIALS).map(([value, ac]) => ({ value, label: say("materialOption", { material: say(`materials.${value}`), ac: String(ac) }) })),
      { value: "custom", label: say("materials.custom") }] });
  const sizeSelect = fields.createSelectInput({ name: name("size"), value: own.size ?? "mediumResilient",
    options: Object.entries(OBJECT_SIZES).map(([value, hp]) => ({ value, label: say("sizeOption", { size: say(`sizes.${value}`), hp: String(hp) }) })) });
  const custom = compactRow(say("custom"), [say("ac"), numberInput(name("ac"), own.ac)], [say("hpMax"), numberInput(name("hp.max"), own.hp?.max)]);
  const showCustom = () => { const isCustom = materialSelect.value === "custom"; custom.hidden = !isCustom; sizeSelect.disabled = isCustom; };
  materialSelect.addEventListener("change", showCustom);
  fieldset.append(fields.createFormGroup({ label: say("material"), input: materialSelect }), fields.createFormGroup({ label: say("size"), input: sizeSelect }), custom);
  showCustom();

  // The rest, folded: threshold, reduction, damage traits, what happens at 0 HP
  const damageTypes = Object.entries((CONFIG as unknown as { DND5E: { damageTypes: Record<string, { label: string }> } }).DND5E.damageTypes)
    .map(([value, { label }]) => ({ value, label: game.i18n?.localize(label) ?? label }));
  const types = (path: "di" | "dr" | "dv") => fields.createMultiSelectInput({ name: name(path), options: damageTypes, value: own[path] ?? [] });
  // One amount for the chosen types; a stored by-type or text form is shown as its first amount over its types
  const byType = modificationByType(own.dm, damageTypeIds());
  const dmAmount = Object.values(byType)[0];
  const dmTypes = Object.keys(byType).length === damageTypeIds().length ? ["all"] : Object.keys(byType);
  const dmTypesInput = fields.createMultiSelectInput({ name: name("dm.types"), value: dmTypes,
    options: [{ value: "all", label: say("dmAll") }, ...damageTypes] });
  const dmAmountInput = numberInput(name("dm.amount"), dmAmount, "-5");
  dmAmountInput.removeAttribute("min");
  const more = document.createElement("details");
  const summary = document.createElement("summary");
  const immune = (own.di?.length ? own.di : OBJECT_IMMUNE).map(t => damageTypes.find(d => d.value === t)?.label ?? t).join(", ");
  summary.textContent = say("more", { immune });
  more.append(summary,
    compactRow(say("reduction"), [say("dt"), numberInput(name("dt"), own.dt)], [say("dm"), dmAmountInput]),
    fields.createFormGroup({ label: say("dmTypes"), hint: say("dmHint"), input: dmTypesInput }),
    fields.createFormGroup({ label: say("di"), hint: say("diHint"), input: types("di") }),
    fields.createFormGroup({ label: say("dr"), input: types("dr") }),
    fields.createFormGroup({ label: say("dv"), input: types("dv") }),
    fields.createFormGroup({ label: say("onZero"), input: fields.createSelectInput({ name: name("onZero"), value: own.onZero ?? "open",
      options: (["open", "destroy", "none"] as const).map(value => ({ value, label: say(`onZero${value.capitalize()}`) })) }) }));
  fieldset.append(more);

  // What has happened to it: its hit points (kept on the flag, hp.value), repaired by the GM
  const profile = objectProfile(doc);
  if (profile && typeof own.hp?.value === "number" && own.hp.value < profile.hp.max) {
    fieldset.append(statusLine(say("hpStatus", { value: String(profile.hp.value), max: String(profile.hp.max) }),
      { label: say("repair"), onClick: () => (doc as unknown as { update(c: object): Promise<unknown> }).update({ [name("hp.value")]: null }) }));
  }
  const on = !!own.material || typeof own.ac === "number" || typeof own.hp?.max === "number";
  addConfigPart(form, CONFIG_PARTS.object, { fieldset, label: say("toggle"), hint: say("hint"), on });
}

export function setupObjects() {
  register("objectTargets", "midi-qol.objects", {
    applies: attackTargetsObjects,
    standIns: async (activity, subject) => { const token = await useStandIn(activity, subject); return token ? [token] : []; }
  }, { label: "Midi-QOL: attackable objects" });
  for (const hook of ["renderWallConfig", "renderTileConfig"] as const)
    Hooks.on(hook, (app, html) => onRenderObjectConfig(app as never, html as HTMLElement));
  const onActor = (actor: Actor.Implementation, changes: object) => {
    if (!game.user?.isActiveGM || !actor.isToken || !foundry.utils.hasProperty(changes, "system.attributes.hp")) return;
    const token = actor.token as TokenDocument.Implementation | null;
    if (token && isObjectStandIn(token)) void onStandInHp(token).catch(err => console.error("midi-qol | object stand-in", err));
  };
  Hooks.on("updateActor", (actor, changes) => onActor(actor as Actor.Implementation, changes));
  Hooks.on("midi-qol.worldTargetChanged", () => sweepStandIns());
  Hooks.on("userConnected", () => sweepStandIns(2000));
  Hooks.once("ready", () => sweepStandIns(3000));
}

export const objectsApi = {
  profile: objectProfile,
  registerDefaults: registerObjectDefaults,
  isStandIn: isObjectStandIn,
  standInObject,
  targetsObjects: useTargetsObjects
};
