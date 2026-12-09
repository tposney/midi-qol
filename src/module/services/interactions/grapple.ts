import { getDistance } from "../distance/service.js";
import { askOwner } from "../../lib/askOwner.js";
import { MODULE_ID } from "../../../midi-qol.js";
import { insideOf, registerCarried } from "./carried.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { rollBy } from "../../lib/entries/activityActions.js";
import { tokenFor, combatOfToken } from "../../lib/tokenResolver.js";
import { configSettings } from "../../settings.js";
import { applyStatusCondition, queueActorEffects } from "../../utils.js";
import { canAttack, spendAttack } from "../economy/cost.js";
import { isForcedAction } from "../economy/movement.js";
import { meleeReach } from "../economy/reach.js";
import { forcedMovement } from "../forcedMovement/service.js";
import { withMonksMovementAllowed } from "../../../workarounds/monksTokenBar.js";
import { interactionEvent, registerInteraction, type InteractionContext } from "./registry.js";

/*
 * Grapple and Shove (2024: each replaces one attack). The target saves Str or Dex (its better) against
 * 8 + Str mod + prof. A grapple is dnd5e's Grappled status on the target (recording grappler and DC) and a Grappling
 * effect on the grappler, each `dependentOn` the other: dnd5e's dependents registry works across actors (an entry on
 * another actor counts only when its origin is the parent effect), so ending either ends both. It ends on escape,
 * release, the grappler incapacitated, or the two out of the grappler's reach. The grappler's moves drag the creature,
 * each foot costing flags.midi-qol.movement.dragCost more unless it is Tiny or two sizes smaller. With CAT active and
 * chosen, CAT's grapple (and Escape) is used instead.
 */

const SIZES = ["tiny", "sm", "med", "lg", "huge", "grg"];
const sizeOf = (actor: Actor.Implementation | null | undefined) => SIZES.indexOf(String((actor?.system as { traits?: { size?: string } } | undefined)?.traits?.size ?? "med"));
const say = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(`midi-qol.Interactions.${key}`, data) : game.i18n?.localize(`midi-qol.Interactions.${key}`)) ?? key;

interface GrappleMark { by: string, dc: number }
const statusId = (id: string) => CONFIG.statusEffects.find(s => s.id === id)?._id as string | undefined;
// The grapple's effect: one with midi's mark (a creature's item can apply its own Grappled), else the status
const grappledEffect = (actor: Actor.Implementation | null | undefined) => {
  const marked = actor?.effects.find(e => !!foundry.utils.getProperty(e, `flags.${MODULE_ID}.grapple`));
  if (marked) return marked;
  const id = statusId("grappled");
  return id ? actor?.effects.get(id) : undefined;
};
const markOf = (actor: Actor.Implementation | null | undefined) => foundry.utils.getProperty(grappledEffect(actor) ?? {}, `flags.${MODULE_ID}.grapple`) as GrappleMark | undefined;
const grapplingEffects = (actor: Actor.Implementation | null | undefined) =>
  (actor?.effects.contents ?? []).filter(e => foundry.utils.getProperty(e, `flags.${MODULE_ID}.grappling`)) as ActiveEffect.Implementation[];
/** The tokens the creature is grappling (midi's grapples) */
export function grappledBy(token: TokenDocument.Implementation): TokenDocument.Implementation[] {
  return grapplingEffects(token.actor).map(e => fromUuidSync(String(foundry.utils.getProperty(e, `flags.${MODULE_ID}.grappling.target`))) as TokenDocument.Implementation | null).filter((t): t is TokenDocument.Implementation => !!t);
}

/** 8 + Strength modifier + proficiency bonus */
export function grappleDC(actor: Actor.Implementation): number {
  const system = actor.system as { abilities?: { str?: { mod?: number } }, attributes?: { prof?: number } };
  return 8 + (system.abilities?.str?.mod ?? 0) + (system.attributes?.prof ?? 0);
}

const inCombat = (token: TokenDocument.Implementation) => !!combatOfToken(token);
const useCAT = () => {
  const chosen = configSettings.grappleProvider ?? "auto";
  const cat = typeof (globalThis as { cat?: { utils?: { tokenUtils?: { grapple?: unknown } } } }).cat?.utils?.tokenUtils?.grapple === "function";
  return cat && (chosen === "cat" || chosen === "auto");
};

/** The common checks for Grapple and Shove: an enemy within reach, no more than one size larger, an attack left */
function targetReason({ subject, target }: InteractionContext): string | undefined {
  const creature = (target as TokenDocument.Implementation).actor;
  if (sizeOf(creature) > sizeOf(subject.actor) + 1) return say("Grapple.tooBig");
  if (inCombat(subject) && subject.actor && !canAttack(subject.actor)) return say("Grapple.noAttack");
  return undefined;
}

async function saveAgainst(subject: TokenDocument.Implementation, target: TokenDocument.Implementation, label: string): Promise<boolean | undefined> {
  const dc = grappleDC(subject.actor!);
  return rollBy(target.actor!, "save", { ability: ["str", "dex"], dc } as never, {}, `${target.name}: ${label} (DC ${dc})`);
}

async function grapple(context: InteractionContext) {
  const { subject } = context;
  const target = context.target as TokenDocument.Implementation;
  if (inCombat(subject)) await spendAttack(subject.actor!);
  if (useCAT()) {
    const cat = (globalThis as unknown as { cat: { utils: { tokenUtils: { grapple(source: TokenDocument.Implementation, target: TokenDocument.Implementation, options: object): Promise<unknown> } } } }).cat;
    return cat.utils.tokenUtils.grapple(subject, target, { rules: "2024", checkSize: true });
  }
  const saved = await saveAgainst(subject, target, say("Grapple.name"));
  if (saved !== false) return;
  const actor = target.actor!, grappler = subject.actor!;
  const grappledUuid = `${actor.uuid}.ActiveEffect.${statusId("grappled")}`;
  const [holding] = await grappler.createEmbeddedDocuments("ActiveEffect", [{
    name: say("Grapple.grappling", { name: target.name ?? "" }), img: "systems/dnd5e/icons/svg/statuses/grappled.svg", origin: grappler.uuid, transfer: false,
    flags: { [MODULE_ID]: { grappling: { target: target.uuid } }, dnd5e: { dependentOn: grappledUuid } }
  } as never]);
  await applyStatusCondition(actor, "grappled", { prepare: data => {
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.grapple`, { by: subject.uuid ?? "", dc: grappleDC(grappler) } satisfies GrappleMark);
    if (holding?.uuid) foundry.utils.setProperty(data, "flags.dnd5e.dependentOn", holding.uuid);
    data.origin = grappler.uuid;
  } });
}

async function shove(context: InteractionContext) {
  const { subject } = context;
  const target = context.target as TokenDocument.Implementation;
  let mode = context.options.mode as string | undefined;
  if (mode !== "push" && mode !== "prone") {
    mode = await askOwner<string>(subject.actor, { user: game.user, kind: "choice", title: say("Shove.name"),
      content: `<p>${say("Shove.which", { name: target.name ?? "" })}</p>`,
      buttons: [{ action: "push", label: say("Shove.push"), default: true }, { action: "prone", label: say("Shove.prone") }],
      timeoutMs: 0, fallback: () => "push" }) ?? undefined;
  }
  if (mode !== "push" && mode !== "prone") return false;
  if (inCombat(subject)) await spendAttack(subject.actor!);
  const saved = await saveAgainst(subject, target, say("Shove.name"));
  if (saved !== false) return;
  if (mode === "push") await forcedMovement.push(target, { from: subject, distance: 5 });
  else await applyStatusCondition(target.actor!, "prone");
}

/**
 * Ends the creature's grapple on it (its Grappled; the grappler's Grappling goes with it). Through the actor's effect
 * queue: a grappler's move drags the creature, and both moves may end it at once
 */
export async function endGrapple(actor: Actor.Implementation): Promise<void> {
  await queueActorEffects(actor, async () => {
    const effect = grappledEffect(actor);
    if (!effect?.id || !markOf(actor)) return;
    if (actor.isOwner) await actor.deleteEmbeddedDocuments("ActiveEffect", [effect.id]);
    else await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: [effect.id], options: {} });
  });
}

/** Escape: Athletics or Acrobatics (your better) against the grapple's DC */
async function escape(context: InteractionContext) {
  const { subject } = context;
  const actor = subject.actor!;
  const mark = markOf(actor);
  if (!mark) return false;
  const skills = (actor.system as { skills?: Record<string, { total?: number }> }).skills ?? {};
  const skill = (skills.ath?.total ?? 0) >= (skills.acr?.total ?? 0) ? "ath" : "acr";
  const rolls = await (actor as unknown as { rollSkill(config: object, dialog?: object): Promise<{ total?: number }[] | null> })
    .rollSkill({ skill, target: mark.dc, event: interactionEvent(context) });
  const total = rolls?.[0]?.total;
  if (total === undefined) return false;
  if (total >= mark.dc) await endGrapple(actor);
}

async function release({ subject }: InteractionContext) {
  for (const target of grappledBy(subject)) if (target.actor) await endGrapple(target.actor);
}

type Waypoint = { x?: number, y?: number, action?: string, [key: string]: unknown };
interface PlannedMove { method?: string, origin?: { x: number, y: number }, passed?: { waypoints?: readonly Waypoint[] }, pending?: { waypoints?: readonly Waypoint[] }, autoRotate?: boolean, showRuler?: boolean, constrainOptions?: object }

/**
 * The grappler's own move is refused and made again as one move of it and its dragged creatures (Scene#moveTokens, one
 * update), each taking the same path with the forced action. Made here when this user owns them all (so Ctrl+Z works),
 * else by the GM; the movement budget was already checked on this client (movement.ts).
 */
function onPreMove(token: TokenDocument.Implementation, move: PlannedMove, options: { midiDrag?: boolean, midiOpportunity?: object }): boolean | void {
  if (options.midiDrag || ["undo", "paste", "config"].includes(move.method ?? "")) return;
  const waypoints = [...(move.passed?.waypoints ?? []), ...(move.pending?.waypoints ?? [])];
  if (!waypoints.length || waypoints.some(w => isForcedAction(w.action, token))) return;
  // Those inside it (swallowed, engulfed) go too, through walls and tokens
  const inside = insideOf(token);
  const dragged = [...new Set([...grappledBy(token).filter(t => t.parent === token.parent), ...inside])];
  if (!dragged.length || !token.parent) return;
  const origin = move.origin ?? { x: token._source.x, y: token._source.y };
  const fields = ["x", "y", "elevation", "level", "action", "snapped", "explicit", "checkpoint"];
  const own = waypoints.map(w => Object.fromEntries(fields.filter(k => w[k] !== undefined).map(k => [k, w[k]])));
  const instructions: Record<string, object> = {
    [token.id ?? ""]: { waypoints: own, method: move.method, autoRotate: move.autoRotate, showRuler: move.showRuler, constrainOptions: move.constrainOptions }
  };
  for (const target of dragged) {
    const dx = target._source.x - origin.x, dy = target._source.y - origin.y;
    instructions[target.id ?? ""] = { waypoints: own.map(w => ({ ...w, x: Number(w.x ?? origin.x) + dx, y: Number(w.y ?? origin.y) + dy, action: "forced" })), autoRotate: false, showRuler: false,
      ...(inside.includes(target) ? { constrainOptions: { ignoreWalls: true, ignoreTokens: true } } : {}) };
  }
  const moveOptions = { midiDrag: true, ...(options.midiOpportunity ? { midiOpportunity: options.midiOpportunity } : {}) };
  const scene = token.parent;
  void (async () => {
    if ([token, ...dragged].every(t => t.isOwner)) await withMonksMovementAllowed([token, ...dragged].map(t => t.id),
      () => (scene as unknown as { moveTokens(i: object, o?: object): Promise<unknown> }).moveTokens(instructions, moveOptions));
    else await unTimedExecuteAsGM("moveTokensTogether", { sceneUuid: scene.uuid, instructions, options: moveOptions });
  })().catch(err => console.error("midi-qol | dragging a grappled creature", err));
  return false;
}

/** Out of reach (a teleport, forced movement, a drag a wall stopped), the grapple ends */
async function onMoved(token: TokenDocument.Implementation, _movement: unknown, user: User.Implementation | undefined) {
  if (!user?.isSelf) return;
  for (const target of grappledBy(token))
    if (target.actor && getDistance(token, target) > meleeReach(token.actor) + 1e-6) await endGrapple(target.actor);
  const mark = markOf(token.actor);
  const grappler = mark ? tokenFor(mark.by) : undefined;
  if (mark && grappler && token.actor && getDistance(grappler, token) > meleeReach(grappler.actor) + 1e-6) await endGrapple(token.actor);
}

/** Extra feet per foot of dragging: flags.midi-qol.movement.dragCost, default 1, never below 0 (override 0: Fast Wrestler) */
export function dragCostOf(actor: Actor.Implementation | null | undefined): number {
  const stored = foundry.utils.getProperty(actor ?? {}, `flags.${MODULE_ID}.movement.dragCost`);
  const value = stored === undefined || stored === null || stored === "" ? 1 : Number(stored);
  return Number.isFinite(value) ? Math.max(0, value) : 1;
}

/** The creatures whose drag costs the grappler extra: those it grapples, unless Tiny or two sizes smaller */
export function costlyDrags(token: TokenDocument.Implementation): TokenDocument.Implementation[] {
  return grappledBy(token).filter(t => sizeOf(t.actor) !== 0 && sizeOf(t.actor) > sizeOf(token.actor) - 2);
}

/** Extra feet per foot of the token's own move for the creatures it drags (0 when none costs extra) */
export function dragCostFor(token: TokenDocument.Implementation): number {
  return costlyDrags(token).length ? dragCostOf(token.actor) : 0;
}

function onPreUpdate(token: TokenDocument.Implementation, changed: { _movementHistory?: { cost?: number | null, action?: string }[] }, options: { isUndo?: boolean }) {
  if (options.isUndo || !changed._movementHistory) return;
  const perFoot = dragCostFor(token);
  if (!perFoot) return;
  const fresh = changed._movementHistory.slice(token._source._movementHistory.length);
  if (!fresh.length || fresh.some(w => isForcedAction(w.action, token))) return;
  const cost = fresh.reduce((sum, w) => sum + (Number.isFinite(w.cost) ? Number(w.cost) : 0), 0);
  fresh[0].cost = (fresh[0].cost ?? 0) + cost * perFoot;
}

/**
 * A Grappled effect a creature's item applied (a monster's grabbing attack) becomes that creature's grapple: marked with
 * its token and the escape DC (the item's Escape Check, else 8 + Str + prof), and the grappler given its Grappling,
 * so dragging, Escape, Let go and the grapple's end work as for the Grapple interaction. midi's own and CAT's are left.
 */
async function adoptItemGrapple(effect: ActiveEffect.Implementation) {
  const actor = effect.parent as Actor.Implementation;
  const flags = effect.flags as Record<string, Record<string, unknown> | undefined>;
  if (!effect.statuses.has("grappled") || flags[MODULE_ID]?.grapple || flags.cat || !effect.origin) return;
  let origin: unknown = fromUuidSync(effect.origin, { strict: false });
  while (origin && !(origin instanceof Item) && (origin as { parent?: unknown }).parent) origin = (origin as { parent?: unknown }).parent;
  const item = origin instanceof Item ? origin as Item.Implementation : undefined;
  const grappler = item?.actor as Actor.Implementation | null | undefined;
  if (!item || !grappler || grappler === actor) return;
  const target = actor.getDependentTokens({ concreteOnly: true })[0] as TokenDocument.Implementation | undefined;
  const scene = target?.parent;
  const grapplerToken = (grappler.token ?? grappler.getDependentTokens({ concreteOnly: true }).find(t => t.parent === scene)) as TokenDocument.Implementation | undefined;
  if (!target || !grapplerToken?.uuid) return;
  type CheckLike = { type?: string, name?: string, check?: { dc?: { value?: number } } };
  const checks = [...((item.system as { activities?: Iterable<CheckLike> }).activities ?? [])].filter(a => a.type === "check" && Number(a.check?.dc?.value) > 0);
  const escape = checks.find(a => /escape/i.test(a.name ?? "")) ?? checks[0];
  const dc = Number(escape?.check?.dc?.value) || grappleDC(grappler);
  const [holding] = await grappler.createEmbeddedDocuments("ActiveEffect", [{
    name: say("Grapple.grappling", { name: target.name ?? "" }), img: "systems/dnd5e/icons/svg/statuses/grappled.svg", origin: grappler.uuid, transfer: false,
    flags: { [MODULE_ID]: { grappling: { target: target.uuid } }, dnd5e: { dependentOn: effect.uuid } }
  } as never]);
  const update: Record<string, unknown> = { [`flags.${MODULE_ID}.grapple`]: { by: grapplerToken.uuid, dc } satisfies GrappleMark };
  // Ends with the grappler's hold, unless it already depends on something (the item's concentration)
  if (holding?.uuid && !(flags.dnd5e as { dependentOn?: unknown } | undefined)?.dependentOn) update["flags.dnd5e.dependentOn"] = holding.uuid;
  await effect.update(update);
}

/** The grappler incapacitated: its grapples end (on the active GM). A creature's item's Grappled becomes its grapple */
async function onEffectCreated(effect: ActiveEffect.Implementation) {
  if (!game.user?.isActiveGM || !(effect.parent instanceof Actor)) return;
  await adoptItemGrapple(effect);
  const actor = effect.parent as Actor.Implementation;
  if (!actor.statuses.has("incapacitated") || !grapplingEffects(actor).length) return;
  for (const token of actor.getDependentTokens({ concreteOnly: true }) as TokenDocument.Implementation[])
    for (const target of grappledBy(token)) if (target.actor) await endGrapple(target.actor);
}

export function registerGrappleInteractions() {
  registerInteraction("midi-qol.grapple", { label: "midi-qol.Interactions.Grapple.name", hint: "midi-qol.Interactions.Grapple.hint", icon: "fa-solid fa-hands-holding",
    targets: "creature", range: "reach", sight: false, reachSetting: false, run: grapple, priority: 45,
    available: context => markOf((context.target as TokenDocument.Implementation).actor) ? say("Grapple.already") : targetReason(context) });
  registerInteraction("midi-qol.shove", { label: "midi-qol.Interactions.Shove.name", hint: "midi-qol.Interactions.Shove.hint", icon: "fa-solid fa-hand-back-fist",
    targets: "creature", range: "reach", sight: false, reachSetting: false, run: shove, priority: 44, available: targetReason });
  registerInteraction("midi-qol.escape", { label: "midi-qol.Interactions.Escape.name", hint: "midi-qol.Interactions.Escape.hint", icon: "fa-solid fa-person-running",
    targets: "self", cost: { action: 1 }, run: escape, priority: 60, relevant: ({ subject }) => !!markOf(subject.actor) });
  registerInteraction("midi-qol.release", { label: "midi-qol.Interactions.Release.name", hint: "midi-qol.Interactions.Release.hint", icon: "fa-solid fa-hand",
    targets: "self", run: release, priority: 59, relevant: ({ subject }) => grappledBy(subject).length > 0 });
  Hooks.on("preMoveToken", (token, move, options) => onPreMove(token, move as unknown as PlannedMove, options as never));
  Hooks.on("moveToken", (token, movement, _operation, user) => { void onMoved(token, movement as never, user as User.Implementation | undefined); });
  Hooks.on("preUpdateToken", (token, changed, options) => onPreUpdate(token, changed as never, options as never));
  Hooks.on("createActiveEffect", effect => { void onEffectCreated(effect as ActiveEffect.Implementation); });
  registerCarried();
}
