import { all, defineService, get, reportServiceProblem } from "../../api/services.js";
import type { GenericActionTarget } from "./registry.js";

/*
 * Object interactions: midi's side. midi has no object behaviour of its own (doors, locks, traps, attackable objects,
 * world targets are a module's: Midi QOL World); it asks these services, and does nothing when none is provided:
 *   objectTargets (contributors): whether a use may target objects beyond what its target says, and the tokens that
 *     stand in for the objects it targets (added to the use's targets);
 *   genericActionTarget (single): what the user's generic actions act on when it isn't a token (a door, a tile);
 *     its provider calls the hook midi-qol.genericActionTargetChanged(user) when that changes;
 *   genericActionAccess (single): an object's own limits on who may use it and from how far, over each generic action's.
 * A stand-in is a token whose actor is not a creature and names the object whose rules it runs (lib/rulesDocument.ts;
 * the provider's own actor type): midi's targeting counts it only in an explicit target list or for a use that targets
 * objects, hidden or not (utils isValidTarget, _canSenseModes), and it gets no wounded or dead marker.
 */

type UseActivity = { type?: string, target?: { affects?: { type?: string } } } | undefined;

export interface ObjectTargetsProvider {
  /** A use that may target objects though its target doesn't say so (a rule: any attack) */
  applies?(activity: UseActivity): boolean;
  /** The stand-in tokens this use adds to its targets (the user's targeted object's) */
  standIns?(activity: UseActivity, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation[]> | TokenDocument.Implementation[];
}
export interface GenericActionTargetProvider {
  /** The user's non-token target for the subject's generic actions, if any */
  target(subject?: TokenDocument.Implementation): GenericActionTarget | undefined;
}

/** Who may use an object and from how far, over each generic action's own rule */
export interface ObjectAccess {
  /** Only the GM is offered its generic actions */
  gmOnly?: boolean;
  /** Feet a creature must be within to use it, for every generic action on it */
  range?: number;
}
export interface GenericActionAccessProvider {
  /** The object's access (never asked for a creature) */
  access(target: GenericActionTarget, kind: string): ObjectAccess | undefined;
}

declare module "../../api/services.js" {
  interface MidiServices { objectTargets: ObjectTargetsProvider, genericActionTarget: GenericActionTargetProvider, genericActionAccess: GenericActionAccessProvider }
}

const OBJECT_TARGETS = ["object", "creatureOrObject", "any"];

export function defineObjectSurface() {
  defineService<ObjectTargetsProvider>("objectTargets", { step: "targeting", kind: "contributors", label: "midi-qol.Services.Name.objectTargets", description: "midi-qol.Services.About.objectTargets", failed: { applies: () => false, standIns: () => [] } });
  defineService<GenericActionTargetProvider>("genericActionTarget", { kind: "single", label: "midi-qol.Services.Name.genericActionTarget", description: "midi-qol.Services.About.genericActionTarget" });
  defineService<GenericActionAccessProvider>("genericActionAccess", { kind: "single", label: "midi-qol.Services.Name.genericActionAccess", description: "midi-qol.Services.About.genericActionAccess" });
}

function contributors(): ObjectTargetsProvider[] {
  try { return all<ObjectTargetsProvider>("objectTargets"); } catch { return []; }
}

/** Whether a use may target objects: its target affects objects, or a provider's rule says so */
export function useTargetsObjects(activity: UseActivity): boolean {
  const type = activity?.target?.affects?.type;
  if (type && OBJECT_TARGETS.includes(type)) return true;
  return contributors().some(provider => {
    try { return !!provider.applies?.(activity); }
    catch (err) { reportServiceProblem("objectTargets", "a provider", "applies() failed", err); return false; }
  });
}

/** The stand-ins a use adds to its targets */
export async function useStandIns(activity: UseActivity, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation[]> {
  if (!useTargetsObjects(activity)) return [];
  const out: TokenDocument.Implementation[] = [];
  for (const provider of contributors()) {
    try { out.push(...(await provider.standIns?.(activity, subject) ?? [])); }
    catch (err) { reportServiceProblem("objectTargets", "a provider", "standIns() failed", err); }
  }
  return out;
}

/** What a generic action of the subject acts on: the provider's target, else the user's first token target */
export function genericActionTarget(subject: TokenDocument.Implementation | undefined): GenericActionTarget | undefined {
  let provided: GenericActionTarget | undefined;
  try { provided = get<GenericActionTargetProvider>("genericActionTarget")?.target(subject); }
  catch (err) { reportServiceProblem("genericActionTarget", "active provider", "target() failed", err); }
  if (provided) return provided;
  return [...(game.user?.targets ?? [])].map(t => t.document as TokenDocument.Implementation).find(t => t !== subject);
}

/** An object's access; a creature has none (its token's data doesn't limit Help or Grapple) */
export function objectAccess(target: GenericActionTarget | undefined, kind: string): ObjectAccess | undefined {
  if (!target || kind === "creature") return undefined;
  try { return get<GenericActionAccessProvider>("genericActionAccess")?.access(target, kind); }
  catch (err) { reportServiceProblem("genericActionAccess", "active provider", "access() failed", err); return undefined; }
}
