import { MODULE_ID } from "../../midi-qol.js";
import { checkRule, configSettings } from "../settings.js";
import { hideForm, isHiddenFrom } from "../services/perception/service.js";
import { applyStatusCondition, getSpeaker } from "../utils.js";
import { deleteDocuments } from "../GMAction.js";
import { addCardNote } from "./cardNotes.js";
import { hidingSpot } from "./hidingSpot.js";
import { tokenFor } from "./tokenResolver.js";
import { Workflow } from "../Workflow.js";
import { effectSourceItem } from "./effectSource.js";

/**
 * Hiding: dnd5e's Hiding condition (the fixed-id status effect) carrying midi's data: its DC (flags.midi-qol.hidden.dc;
 * none, as from the token HUD, is DC 15). What it does is the perception service's hideForm (midi's: the Hidden setting):
 *
 * - The Invisible condition (the 2024 rules): the hide carries the Invisible status too, so the map and midi's rules
 *   treat the hider as any Invisible creature, for every other creature alike, its allies included. A hide made by
 *   something else (the token HUD, CPR's Hide, a macro) is given the status as it is created.
 * - Per observer: Hiding works as Invisible towards the creatures that don't perceive the hider. While Foundry (or
 *   midi's canSee) tests whether a token detects another, a hiding target reports Invisible to that observer, so every
 *   detection mode treats it as it treats Invisible. A hider is perceived by itself, its allies (same disposition), a
 *   token without sight unless Force vision when checking gives it sight, and, with "perObserverPassive", by a creature
 *   whose passive Perception is at least the hide's DC. The two patches that do it are registered the first time
 *   hiding is per observer, and pass every call straight on while it isn't.
 */

let observer: TokenDocument.Implementation | undefined;
let registered = false;
let perObserver = false;

/** Hiding is a matter of who looks */
export const hidesPerObserver = (): boolean => hideForm() === "perObserver";

/**
 * A detection mode's visibility test run as the vision source's token, for the per-observer hidden status
 * (DetectionMode#testVisibility: lib/obscuringAreas.ts holds midi's one wrapper of it)
 */
export function testAsObserver<T>(visionSource: { object?: unknown } | undefined, run: () => T): T {
  if (!perObserver) return run();
  const previous = observer;
  observer = visionSource?.object instanceof foundry.canvas.placeables.Token ? visionSource.object.document : undefined;
  try {
    return run();
  } finally {
    observer = previous;
  }
}

/**
 * The per observer patches: registered the first time hiding is per observer, and doing nothing but pass the call on
 * while it isn't (never unregistered: libWrapper finds a wrapper by its target's path, and the token document class
 * that path names can have been replaced since)
 */
function applyPerObserverPatches() {
  perObserver = hidesPerObserver();
  if (!perObserver || registered) return;
  registered = true;
  globalThis.libWrapper.register(MODULE_ID, "CONFIG.Token.documentClass.prototype.hasStatusEffect",
    function (this: TokenDocument.Implementation, wrapped: Function, statusId: string) {
      const result = wrapped(statusId);
      if (result || !observer || statusId !== CONFIG.specialStatusEffects.INVISIBLE) return result;
      return hiddenFrom(this, observer);
    }, "WRAPPER");
}

export function initHiding() {
  applyPerObserverPatches();
  Hooks.on("midi-qol.ConfigSettingsChanged", applyPerObserverPatches);
  registerHidingHooks();
}

export const HIDING = "hiding";
export const DEFAULT_DC = 15;
const INVISIBLE = () => CONFIG.specialStatusEffects.INVISIBLE;

export function hidingConditionId(): string | undefined {
  const id = CONFIG.statusEffects.find(se => se.id === HIDING)?._id;
  return typeof id === "string" ? id : undefined;
}

/**
 * The creature's hide: its Hiding condition
 * @param actor the creature
 */
export function hidingCondition(actor: Actor.Implementation | null | undefined) {
  const id = hidingConditionId();
  return id ? actor?.effects.get(id) : undefined;
}

/**
 * The hide's DC, if the creature has a Hiding condition
 * @param actor the creature
 */
export function hiddenDC(actor: Actor.Implementation | null | undefined): number | undefined {
  const condition = hidingCondition(actor);
  return condition ? condition.flags?.[MODULE_ID]?.hidden?.dc ?? DEFAULT_DC : undefined;
}

export function passivePerception(actor: Actor.Implementation | null | undefined): number {
  // @ts-expect-error no dnd5e types
  return actor?.system.skills?.prc?.passive ?? 0;
}

/**
 * Whether a hiding target is hidden from `viewer`: the perception service's answer (per observer hiding; false when a
 * hide is the Invisible condition)
 * @param target the hiding creature's token
 * @param viewer the token looking for it
 */
export function hiddenFrom(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation): boolean {
  return isHiddenFrom(target, viewer);
}

/*
 * A hide is dnd5e's Hiding status with midi's data on it: the find DC (the Stealth total) and the card it was made on
 * (a uuid). Whoever applies it (midi's hide action or generic action, CPR's generic hide, a macro), a hide with a DC is held
 * to where the creature stands as it is created (hidingSpot, the Hide Requirement setting) and the GM is told of it.
 * It ends on the hider's attack roll (DAE's 1Attack), a spell it casts with a Verbal component, or being found (Search).
 * A hide without a DC (the token HUD) is the GM's: never checked or reported.
 */

export type HideRequirement = "enforce" | "tell" | "off";
interface HiddenData { dc?: number, card?: string, checked?: boolean }
const hiddenData = (effect: ActiveEffect.Implementation) => effect.flags?.[MODULE_ID]?.hidden as HiddenData | undefined;

const say = (key: string, data: Record<string, string> = {}) => game.i18n?.format(`midi-qol.Hiding.${key}`, data) ?? key;
const gmIds = () => game.users!.filter(u => u.isGM).map(u => u.id!);
const ownerIds = (actor: Actor.Implementation) => game.users!.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id!);
const names = (tokens: TokenDocument.Implementation[]) => tokens.map(t => t.name).join(", ");

async function post(actor: Actor.Implementation, html: string, card: string | undefined, whisper: string[]) {
  const note = card ? await addCardNote(card, html, { whisper }) : undefined;
  if (!note) await ChatMessage.create({ speaker: getSpeaker(actor), content: html, whisper });
}

/** The card of the use that is applying a hide made without one (CPR's): its item's running workflow here */
function useCard(effect: ActiveEffect.Implementation): string | undefined {
  const source = effectSourceItem(effect);
  return source ? Workflow.runningFor(source)?.itemCardUuid : undefined;
}

/**
 * Whether the creature's hide is refused where it stands: with the requirement enforced and an enemy seeing it, its
 * owners are told why; with it reported, the GM is told and the hide goes ahead
 */
function refused(actor: Actor.Implementation, card: string | undefined): boolean {
  const mode = (configSettings.hideRequirement ?? "enforce") as HideRequirement;
  const token = mode === "off" ? undefined : tokenFor(actor);
  if (!token) return false;
  const { seenBy } = hidingSpot(token);
  if (!seenBy.length) return false;
  const data = { name: actor.name ?? "", seen: names(seenBy) };
  if (mode === "enforce") {
    void post(actor, `<p>${say("Refused", data)}</p>`, card, ownerIds(actor));
    return true;
  }
  void post(actor, `<p>${say("Seen", data)}</p>`, card, gmIds());
  return false;
}

async function deleteEffectsOf(actor: Actor.Implementation, ids: string[]) {
  await deleteDocuments(actor, "ActiveEffect", ids);
}

/**
 * Ends a hide
 * @param actor the hiding creature; nothing is done for one not hiding
 */
export async function endHide(actor: Actor.Implementation | null | undefined): Promise<void> {
  const condition = hidingCondition(actor);
  if (actor && condition?.id) await deleteEffectsOf(actor, [condition.id]);
}

/**
 * The creature hides with this DC to find it, if it can hide where it stands (else false): an earlier hide ends first
 * @param actor the creature that hides
 * @param dc the DC to find it, stored on the condition
 * @param options `card`: the uuid of the card the hide was made on, where it is reported
 */
export async function markHidden(actor: Actor.Implementation, dc: number, options: { card?: string } = {}): Promise<boolean> {
  if (refused(actor, options.card)) return false;
  await endHide(actor);
  await applyStatusCondition(actor, HIDING, {
    specialDuration: ["1Attack"],
    prepare: data => {
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.hidden.dc`, dc);
      if (hideForm() === "invisible") data.statuses = [...new Set([...(Array.isArray(data.statuses) ? data.statuses as string[] : []), HIDING, INVISIBLE()])];
      // Held to where it stands already (refused above): not checked again as it is created
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.hidden.checked`, true);
      if (options.card) foundry.utils.setProperty(data, `flags.${MODULE_ID}.hidden.card`, options.card);
    }
  });
  return true;
}

/** The GM's note of a hide: its DC, and the enemies it doesn't fool (and why) */
async function reportHide(effect: ActiveEffect.Implementation, dc: number) {
  const actor = effect.parent as Actor.Implementation;
  const token = tokenFor(actor);
  // Who it doesn't fool: only where hiding is a matter of who looks
  const perceive = token && hidesPerObserver() ? token.parent!.tokens.filter(t => !!t.actor && t.disposition * token.disposition === -1 && !hiddenFrom(token, t)) : [];
  const why = (t: TokenDocument.Implementation) => t.sight.enabled ? say("Passive", { value: String(passivePerception(t.actor)) }) : say("NoVision");
  const perceivers = perceive.length ? ` ${say("PerceivedBy", { list: perceive.map(t => `${t.name} (${why(t)})`).join(", ") })}` : "";
  await post(actor, `<p>${say("Hidden", { name: actor.name ?? "", dc: String(dc) })}${perceivers}</p>`, hiddenData(effect)?.card ?? useCard(effect), gmIds());
}

const isHide = (effect: ActiveEffect.Implementation) => effect.parent instanceof Actor && effect.id === hidingConditionId();

export function registerHidingHooks() {
  // A hide made while the setting was changed without its hook (a macro writing configSettings): every client
  Hooks.on("createActiveEffect", effect => { if (isHide(effect as ActiveEffect.Implementation)) applyPerObserverPatches(); });
  // A hide made elsewhere (CPR's, a macro's) is held to where the creature stands as it is created
  Hooks.on("preCreateActiveEffect", (effect, _data, _options, userId) => {
    const created = effect as ActiveEffect.Implementation;
    if (userId !== game.user?.id || !isHide(created)) return;
    // The Invisible choice: any hide is the Invisible condition too, whoever makes it (the token HUD, CPR's Hide)
    if (hideForm() === "invisible" && !created.statuses.has(INVISIBLE())) created.updateSource({ statuses: [...created.statuses, INVISIBLE()] });
    const hidden = hiddenData(created);
    if (hidden?.dc === undefined || hidden.checked) return;
    if (refused(created.parent as Actor.Implementation, hidden.card ?? useCard(created))) return false;
  });
  Hooks.on("createActiveEffect", (effect, _options, userId) => {
    const created = effect as ActiveEffect.Implementation;
    const dc = isHide(created) ? hiddenData(created)?.dc : undefined;
    if (userId === game.user?.id && dc !== undefined) void reportHide(created, dc);
  });
  // A spell with a Verbal component ends the caster's hide
  Hooks.on("dnd5e.postUseActivity", activity => {
    const item = activity?.item as Item.Implementation | undefined;
    // @ts-expect-error no dnd5e-types
    if (item?.type !== "spell" || !item.system.properties?.has("vocal")) return true;
    const actor = activity.actor as Actor.Implementation | null;
    if (hidingCondition(actor)?.isOwner) void endHide(actor);
    return true;
  });
}
