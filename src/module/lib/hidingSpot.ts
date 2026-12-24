import { MODULE_ID } from "../../midi-qol.js";
import { checkIncapacitated, createConditionData, evalAllConditions, sizeRankOf } from "../utils.js";
import { coverFor } from "../services/cover/service.js";
import { sensesModes } from "../services/perception/service.js";

/*
 * Where a creature can hide (2024 Hide): out of every enemy's sight, or behind three-quarters or total cover from it
 * (the cover service), or Heavily Obscured from it (it can't see you: darkness it can't see through, its senses).
 * A creature's features widen that, per enemy that sees it:
 *   flags.midi-qol.hide.dimLight      dim light or darkness where it stands is enough (Skulker, Mask of the Wild)
 *   flags.midi-qol.hide.behindLarger  a creature at least one size larger between it and the enemy is enough (Naturally Stealthy)
 *   flags.midi-qol.hide.plainSight    anywhere, even in an enemy's sight (Hide in Plain Sight, a GM's ruling)
 */

export type LightLevel = "bright" | "dim" | "dark";
type ElevatedPoint = { x: number, y: number, elevation: number };
interface LightSourceLike { active: boolean, data: { bright?: number, x?: number, y?: number }, testPoint(point: ElevatedPoint): boolean }

/** The light at a point: bright (global light or a light's bright radius), dim (a light's dim radius), else dark; inside darkness, dark */
export function lightLevelAt(point: ElevatedPoint): LightLevel {
  const effects = canvas?.effects as unknown as { lightSources?: Iterable<LightSourceLike>, testInsideDarkness(p: ElevatedPoint): boolean, testInsideLight(p: ElevatedPoint, options?: { condition?: (source: unknown) => boolean }): boolean } | undefined;
  if (!effects) return "bright";
  if (effects.testInsideDarkness(point)) return "dark";
  const global = (canvas?.environment as unknown as { globalLightSource?: unknown } | undefined)?.globalLightSource;
  if (global && effects.testInsideLight(point, { condition: source => source === global })) return "bright";
  let level: LightLevel = "dark";
  for (const source of effects.lightSources ?? []) {
    if (source === global || !source.active || !source.testPoint(point)) continue;
    const { x = 0, y = 0, bright = 0 } = source.data;
    if (bright > 0 && Math.hypot(point.x - x, point.y - y) <= bright) return "bright";
    level = "dim";
  }
  return level;
}

/** The light where a creature stands (its centre) */
export function lightLevelOf(token: TokenDocument.Implementation): LightLevel {
  return lightLevelAt(centre(token));
}

function centre(token: TokenDocument.Implementation): ElevatedPoint {
  const drawn = token.object?.center, size = canvas?.grid?.size ?? 100;
  return { x: drawn?.x ?? token.x + (token.width ?? 1) * size / 2, y: drawn?.y ?? token.y + (token.height ?? 1) * size / 2, elevation: token.elevation ?? 0 };
}

/** Whether a creature at least one size larger than the hider stands between the enemy and the hider */
function largerBetween(hider: TokenDocument.Implementation, enemy: TokenDocument.Implementation): boolean {
  const size = sizeRankOf(hider.actor);
  if (size === undefined) return false;
  const from = centre(enemy), to = centre(hider);
  const ray = new foundry.canvas.geometry.Ray(from, to);
  return (hider.parent?.tokens.contents ?? []).some(other => {
    if (other === hider || other === enemy || !other.actor || (sizeRankOf(other.actor) ?? -1) <= size) return false;
    const bounds = other.object?.bounds;
    return !!bounds && bounds.lineSegmentIntersects(ray.A, ray.B, { inside: true });
  });
}

export interface HidingSpot {
  /** Every enemy that sees the hider with nothing to hide behind (empty: it can hide) */
  seenBy: TokenDocument.Implementation[];
}

/**
 * Whether the creature can hide where it is: the enemies that see it with nothing to hide behind
 * @param hider the hiding creature's token
 */
export function hidingSpot(hider: TokenDocument.Implementation): HidingSpot {
  const actor = hider.actor;
  const conditionData = actor ? createConditionData({ actor }) : {};
  const allows = (flag: string) => !!actor && !!evalAllConditions(actor, `flags.${MODULE_ID}.hide.${flag}`, conditionData);
  if (allows("plainSight")) return { seenBy: [] };
  const dimLight = allows("dimLight") && lightLevelAt(centre(hider)) !== "bright";
  const behindLarger = allows("behindLarger");
  const seenBy = (hider.parent?.tokens.contents ?? []).filter(enemy => {
    if (enemy === hider || !enemy.actor || enemy.disposition * hider.disposition !== -1 || checkIncapacitated(enemy.actor, false)) return false;
    if (dimLight || !sensesModes(enemy, hider, { modes: "sight" }).length) return false;
    if (["threeQuarters", "total"].includes(coverFor(enemy, hider).level)) return false;
    return !(behindLarger && largerBetween(hider, enemy));
  });
  return { seenBy };
}
