import type { ChoiceValue } from "../lib/choices.js";
import { withChoiceValues } from "../lib/entries/namedValues.js";
import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { MODULE_ID, i18n, error } from "../../midi-qol.js";
import { queryUser } from "../lib/midiQueries.js";
import { completeActivityUse, fromActorUuid, isValidTarget, itemIsMagical, measureGridPath, playerForActor, answererFor } from "../utils.js";
import { preferredActiveGM, unTimedExecuteAsGM } from "../GMAction.js";
import { V14RegionDocument, Activity } from "../../globals.js";
import { lineOfEffectClear, withinAreaReach } from "../activities/activityHelpers.js";
import { meetsTargetCondition } from "../lib/targetFilter.js";
import { AREA_MOVED, areaActivity, areaDocument, areaEntries, areaTurnJudged, raiseAreaEvent } from "../lib/entries/areaEvents.js";
import { isForcedAction } from "../services/economy/movement.js";

const { ArrayField, BooleanField, NumberField, SchemaField, StringField } = foundry.data.fields;

type MovementPoint = { x?: number, y?: number, elevation?: number, action?: string, width?: number, height?: number };
interface MovementData { origin: MovementPoint, passed: { waypoints: MovementPoint[] } }
type RegionSegment = { type: number, from: { x: number, y: number, elevation: number }, to: { x: number, y: number, elevation: number }, action?: string };

/** A teleport (core's blink and displace): the move never passed the area's edge */
const isTeleport = (movement?: MovementData) => !!(CONFIG.Token.movement.actions as Record<string, { teleport?: boolean }>)[movement?.passed.waypoints.at(-1)?.action ?? ""]?.teleport;

/** The feet a move travelled inside the region (entering it and within it; not a teleport), measured by the grid between token centres */
function distanceInside(token: TokenDocument.Implementation, region: RegionDocument.Implementation, movement: MovementData): number {
  const segmentize = (token as unknown as { segmentizeRegionMovementPath(region: RegionDocument.Implementation, waypoints: MovementPoint[]): RegionSegment[] }).segmentizeRegionMovementPath;
  const segments = segmentize.call(token, region, [movement.origin, ...movement.passed.waypoints]);
  const actions = CONFIG.Token.movement.actions as Record<string, { teleport?: boolean }>;
  const centre = (p: RegionSegment["from"]) => (token as unknown as { getCenterPoint(p: object): { x: number, y: number, elevation: number } }).getCenterPoint(p);
  const grid = token.parent?.grid ?? canvas?.grid;
  if (!grid) return 0;
  let feet = 0;
  for (const segment of segments) {
    if (segment.type === CONST.REGION_MOVEMENT_SEGMENTS.EXIT || actions[segment.action ?? ""]?.teleport) continue;
    feet += measureGridPath(grid, [centre(segment.from), centre(segment.to)])?.distance ?? 0;
  }
  return Math.round(feet * 1000) / 1000;
}

/** Tokens midi is putting back after a rule aborted their move across an area's edge */
const turningBack = new WeakSet<TokenDocument.Implementation>();

/**
 * `midi-qol.regionActivity`: what an area does to the tokens entering or leaving it, or on their turns in it. Once its
 * filters pass (who it affects, reach, line of effect) it raises the area's event for the rules of the activity that
 * placed it (`engine`; lib/entries/areaEvents.ts), then runs its own `rules`: the uses midi itself gives an area (an
 * over-time activity's, a barrier's side), each { trigger, action: "useActivity", targetUuid }. Effects applied while
 * inside are dnd5e's `applyActiveEffect` behaviour, created alongside (see `attachRegionActivityBehavior`).
 *
 * A region placed before areas had rules has neither `engine` nor anything but `rules`, effects among them.
 */
// @ts-expect-error fvtt-types RegionBehaviorType generic constraints
export class MidiRegionActivityBehaviorType extends foundry.data.regionBehaviors.RegionBehaviorType {

  static LOCALIZATION_PREFIXES = [
    `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity`,
    "BEHAVIOR.TYPES.base"
  ];

  static defineSchema() {
    return {
      sourceItemUuid: new StringField({
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.sourceItemUuid.label`,
        hint: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.sourceItemUuid.hint`,
      }),
      sourceActorUuid: new StringField({
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.sourceActorUuid.label`,
        hint: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.sourceActorUuid.hint`,
      }),
      rules: new ArrayField(new SchemaField({
        trigger: new StringField({ required: true, blank: false,
          label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.rules.trigger.label` }),
        action: new StringField({ required: true, blank: false,
          label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.rules.action.label` }),
        targetUuid: new StringField({ required: true, blank: false,
          label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.rules.targetUuid.label` }),
      }), {
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.rules.label`,
      }),
      // Raises the area's events for the placing activity's rules
      engine: new BooleanField({ initial: false }),
      // The activity that placed the area (its rules are the area's)
      activityUuid: new StringField({ initial: "", blank: true }),
      dispositionFilter: new NumberField({
        initial: -1,
        choices: { [-1]: "Enemies", [0]: "All", [1]: "Allies" },
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.dispositionFilter.label`,
        hint: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.dispositionFilter.hint`,
      }),
      // Which creatures its rules affect, beyond the disposition (the area activity's target condition), and those the
      // caster chose before the cast (`target.chosen`)
      targetCondition: new StringField({ initial: "", blank: true }),
      ownEffects: new BooleanField({ initial: false }),
      chosenUuids: new ArrayField(new StringField(), { initial: [] }),
      // The damage type its uses roll a part with several types as: the cast chose it once
      damageType: new StringField({ initial: "", blank: true }),
      castLevel: new NumberField({
        initial: 0,
        integer: true,
        min: 0,
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.castLevel.label`,
      }),
      excludeSource: new BooleanField({
        initial: true,
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.excludeSource.label`,
      }),
      oncePerTurn: new BooleanField({
        initial: true,
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.oncePerTurn.label`,
      }),
      activationEntry: new BooleanField({
        initial: true,
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.activationEntry.label`,
        hint: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.activationEntry.hint`,
      }),
      moveDistance: new NumberField({ initial: 0, min: 0,
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.moveDistance.label` }),
      moveDirection: new StringField({ initial: "away", choices: ["away", "choose"],
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.moveDirection.label` }),
      moveTiming: new StringField({ initial: "start", choices: ["start", "end"],
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.moveTiming.label` }),
      wallRestriction: new StringField({
        initial: "none",
        choices: ["none", ...CONST.EDGE_RESTRICTION_TYPES],
        label: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.wallRestriction.label`,
        hint: `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.FIELDS.wallRestriction.hint`,
      }),
    };
  }

  _passesDispositionFilter(token: TokenDocument.Implementation): boolean {
    const self = this as any;
    const filter = self.dispositionFilter as number;
    if (filter === 0) return true;

    const sourceActorUuid = self.sourceActorUuid as string;
    const sourceActor = sourceActorUuid ? fromActorUuid(sourceActorUuid) : null;
    const sourceToken = sourceActor ? tokenOf(tokenFor(sourceActor)) : null;
    if (!sourceToken) return true;

    const sourceDisposition = sourceToken.document.disposition;
    const tokenDisposition = token.disposition;

    if (filter === 1) return tokenDisposition === sourceDisposition;
    if (filter === -1) return tokenDisposition !== sourceDisposition;
    return true;
  }

  declare sourceItemUuid: string;
  declare targetCondition: string;
  declare ownEffects: boolean;
  declare chosenUuids: string[];

  _passesTargetCondition(token: TokenDocument.Implementation): boolean {
    if (!this.targetCondition) return true;
    const region = (this as unknown as { region?: RegionDocument.Implementation }).region;
    // @ts-expect-error no dnd5e types
    const activityUuid: string | undefined = region?.flags.dnd5e?.activity;
    const activity = areaDocument(region, activityUuid) as Activity | undefined;
    const item = areaDocument(region, this.sourceItemUuid) as Item.Implementation | undefined;
    return meetsTargetCondition(this.targetCondition, token, { activity: activity ?? undefined, item: item ?? undefined,
      actor: fromActorUuid(this.sourceActorUuid), chosen: this.chosenUuids });
  }

  _isSourceToken(token: TokenDocument.Implementation): boolean {
    const self = this as any;
    if (!self.excludeSource) return false;
    const sourceActorUuid = self.sourceActorUuid as string;
    if (!sourceActorUuid) return false;
    return token.actor?.uuid === sourceActorUuid;
  }

  /** Extract a stable short key from an activity UUID. */
  _activityKeyFromUuid(activityUuid: string): string {
    const parts = activityUuid.split(".");
    return parts[parts.length - 1] || activityUuid;
  }

  /**
   * Once-per-turn tracking on the Combat document: it exists only in combat, survives reloads and goes with the combat.
   * Flag `flags.midi-qol.regionTriggers.{behaviorId}.{tokenId}-{activityKey}` = `"{round}.{turn}"`. The token, not its
   * actor: unlinked tokens of one actor share the actor's id. The behaviour id scopes entries to one cast.
   */
  _hasTriggeredThisTurn(token: TokenDocument.Implementation, activityUuid: string, turn?: string): boolean {
    if (!activityUuid) return false;
    const combat = game.combat;
    if (!combat?.active) return false;
    const behaviorId = (this as any).parent?.id ?? "";
    const activityKey = this._activityKeyFromUuid(activityUuid);
    const flagPath = `regionTriggers.${behaviorId}.${token.id}-${activityKey}`;
    // @ts-expect-error dynamic flag key
    const lastValue = combat.getFlag(MODULE_ID, flagPath) as string | undefined;
    if (!lastValue) return false;
    return lastValue === (turn ?? `${combat.round}.${combat.turn}`);
  }

  async _markTriggeredThisTurn(token: TokenDocument.Implementation, activityUuid: string, turn?: string): Promise<void> {
    if (!activityUuid) return;
    const combat = game.combat;
    if (!combat?.active) return;
    const behaviorId = (this as any).parent?.id ?? "";
    const activityKey = this._activityKeyFromUuid(activityUuid);
    const flagPath = `regionTriggers.${behaviorId}.${token.id}-${activityKey}`;
    // @ts-expect-error dynamic flag key
    await combat.setFlag(MODULE_ID, flagPath, turn ?? `${combat.round}.${combat.turn}`);
  }

  /** `turn` ("round.turn") is the turn a turn event belongs to: turn end fires once the combat has moved on. `data`: the event's own fields */
  async _executeRulesForTrigger(token: TokenDocument.Implementation, trigger: string, turn?: string, data?: Record<string, unknown>): Promise<boolean> {
    const self = this as any;
    const rules = self.rules as Array<{trigger: string, action: string, targetUuid: string}>;
    const actor = token.actor;
    if (!actor) return false;

    if (self.engine) {
      try { if (await raiseAreaEvent(this, token, trigger, turn, data)) return true; }
      catch (err) { console.error(`MidiRegionActivity._executeRulesForTrigger | error running the area's rules:`, trigger, err); }
    }
    for (const rule of rules) {
      if (rule.trigger !== trigger) continue;
      try {
        switch (rule.action) {
          case "useActivity":
            await this._useActivity(token, rule.targetUuid, turn);
            break;
          // A region placed before areas had rules: its effects at other events than entry
          case "applyEffect":
            await this._applyEffect(token, rule.targetUuid);
            break;
          case "removeEffect":
            await this._removeEffect(token, rule.targetUuid);
            break;
        }
      } catch (err) {
        console.error(`MidiRegionActivity._executeRulesForTrigger | error executing rule:`, rule, err);
      }
    }
    return false;
  }

  /**
   * A move a rule aborted at the area's edge: stopped, and the creature put back where it was before the step across.
   * The step back is not awaited: the stopped move's workflow waits on this handler, and a stopped move's resume never
   * settles (it is called only to release the pause).
   */
  static _turnBack(token: TokenDocument.Implementation, movement: MovementData, resume?: () => unknown): void {
    token.stopMovement();
    void resume?.();
    const back = movement.passed.waypoints.at(-2) ?? (movement as { origin?: { x: number, y: number, elevation?: number } }).origin;
    if (!back) return;
    void (async () => {
      if (token.rendered) await (token.object as { movementAnimationPromise?: Promise<unknown> } | null)?.movementAnimationPromise;
      // The step back undoes the step across: it is not an entry or an exit of its own
      turningBack.add(token);
      try { await token.move([{ x: back.x, y: back.y, elevation: back.elevation, action: "displace" }] as never, { animate: false } as never); }
      finally { turningBack.delete(token); }
    })().catch(err => console.error("midi-qol | turning a move back at an area's edge", err));
  }

  /** The area's use of an activity on a token: once a turn when the area says so */
  /** `at`: the activity's template placed there (its targets those inside), not used on the token */
  async _useActivity(token: TokenDocument.Implementation, activityUuid: string, turn?: string, at?: { x: number, y: number }): Promise<void> {
    const oncePerTurn = (this as unknown as { oncePerTurn: boolean }).oncePerTurn;
    if (oncePerTurn && this._hasTriggeredThisTurn(token, activityUuid, turn)) return;
    // Marked first: the activity's workflow can outlast the turn (a save), and its end must not trigger it again.
    if (oncePerTurn) await this._markTriggeredThisTurn(token, activityUuid, turn);
    await this._triggerActivity(token, activityUuid, at);
  }

  declare region?: RegionDocument.Implementation;
  declare activityUuid: string;
  declare castLevel: number;
  /** The cast's choices (choices.<id>, kept on the region as on an effect): its rules read them, its uses are given them */
  get choices(): Record<string, ChoiceValue> {
    return ((this.region?.getFlag(MODULE_ID, "choices") ?? {}) as Record<string, ChoiceValue>);
  }
  declare sourceActorUuid: string;
  declare activationEntry: boolean;
  declare moveDistance: number;
  declare moveDirection: "away" | "choose";
  declare moveTiming: "start" | "end";

  /** Core sends tokens already inside an entry right after activating a behavior, in the same synchronous pass. */
  _activating = false;

  static _onBehaviorActivated(this: MidiRegionActivityBehaviorType): void {
    this._activating = true;
    queueMicrotask(() => this._activating = false);
  }

  /**
   * Core counts a token in the region's shape and band; a sphere or emanation also reaches only so far in 3D, and a floor
   * between the area's origin and the token blocks it.
   */
  _inReach(token: TokenDocument.Implementation): boolean {
    const region = (this as unknown as { region?: RegionDocument.Implementation }).region;
    return region ? withinAreaReach(region, token) && lineOfEffectClear(region, token) : true;
  }

  static async _onTokenEnter(this: MidiRegionActivityBehaviorType, event: any): Promise<void> {
    if (this._activating && !this.activationEntry) return;
    if (!event.user.isSelf) return;
    const { token, movement } = event.data;
    if (turningBack.has(token)) return;
    const actor = token.actor;
    if (!actor) return;

    if (this._isSourceToken(token)) return;
    if (!this._passesDispositionFilter(token)) return;
    if (!this._passesTargetCondition(token)) return;
    if (!isValidTarget(token)) return;
    if (!this._inReach(token)) return;

    const resumeMovement = movement ? token.pauseMovement() : undefined;
    let aborted = false;
    try {
      // `event.moved`: it moved in, not there as the area appeared (Glyph of Warding sets off on being stepped onto);
      // `event.forced`: pushed or teleported in, not its own move. An `abort` turns the move back (Magic Circle).
      // `event.appeared`: there as the area appeared; neither: the area came onto it (Antilife Shell's barrier moved)
      aborted = await this._executeRulesForTrigger(token, "entry", undefined, { moved: !!movement, appeared: this._activating, forced: !!movement && isForcedAction(movement.passed.waypoints.at(-1)?.action, token), teleported: isTeleport(movement) });
    } finally {
      if (aborted && movement) MidiRegionActivityBehaviorType._turnBack(token, movement, resumeMovement ?? undefined);
      else await resumeMovement?.();
    }
  }

  static async _onTokenExit(this: MidiRegionActivityBehaviorType, event: any): Promise<void> {
    if (!event.user.isSelf) return;
    const { token, movement } = event.data;
    if (turningBack.has(token)) return;

    const resumeMovement = movement ? token.pauseMovement() : undefined;
    let aborted = false;
    try {
      aborted = await this._executeRulesForTrigger(token, "exit", undefined, { moved: !!movement, forced: !!movement && isForcedAction(movement.passed.waypoints.at(-1)?.action, token), teleported: isTeleport(movement) });
    } finally {
      if (aborted && movement) MidiRegionActivityBehaviorType._turnBack(token, movement, resumeMovement ?? undefined);
      else await resumeMovement?.();
    }
  }

  /**
   * A token's move into or within the area (core's move-in / move-within events, the mover's client): `area.moved` with
   * the feet it travelled inside (event.travelled), teleports not counted. Only for an area with rules on it.
   */
  static async _onTokenMoved(this: MidiRegionActivityBehaviorType, event: any): Promise<void> {
    if (!event.user.isSelf) return;
    const { token, movement } = event.data as { token: TokenDocument.Implementation, movement?: MovementData };
    const region = (this as unknown as { region?: RegionDocument.Implementation }).region;
    if (!movement || !region || !token.actor || !(this as unknown as { engine?: boolean }).engine) return;
    const activity = areaActivity(this);
    if (!activity || !areaEntries(activity).some(f => [f.entry.on].flat().includes(AREA_MOVED))) return;
    if (this._isSourceToken(token)) return;
    if (!this._passesDispositionFilter(token)) return;
    if (!this._passesTargetCondition(token)) return;
    if (!isValidTarget(token)) return;
    if (!this._inReach(token)) return;
    const distance = distanceInside(token, region, movement);
    if (!(distance > 0)) return;
    const action = movement.passed.waypoints.at(-1)?.action;
    const resumeMovement = token.pauseMovement();
    try {
      await this._executeRulesForTrigger(token, "moved", undefined, { travelled: distance, forced: isForcedAction(action, token) });
    } finally {
      await resumeMovement?.();
    }
  }

  /** Whether the area's turn events are for this creature: not its placer, of those it affects, a valid target in reach */
  _affects(token: TokenDocument.Implementation): boolean {
    return !!token.actor && !this._isSourceToken(token) && this._passesDispositionFilter(token) && this._passesTargetCondition(token)
      && isValidTarget(token) && this._inReach(token);
  }

  /** Core's turn event for a creature in the area: what was judged as the turn began or ended is done (areaEvents.ts), else judged now */
  async _onTokenTurn(event: any, trigger: "turnStart" | "turnEnd"): Promise<void> {
    if (!preferredActiveGM()?.isSelf) return;
    const { token } = event.data;
    const turn = `${event.data.round}.${event.data.turn}`;
    if (areaTurnJudged(this, token, trigger, turn) || this._affects(token)) await this._executeRulesForTrigger(token, trigger, turn);
  }

  static async _onTokenTurnStart(this: MidiRegionActivityBehaviorType, event: any): Promise<void> {
    await this._onTokenTurn(event, "turnStart");
  }

  static async _onTokenTurnEnd(this: MidiRegionActivityBehaviorType, event: any): Promise<void> {
    await this._onTokenTurn(event, "turnEnd");
  }

  /** The copies of an effect this behaviour applied to an actor. */
  _appliedEffects(actor: Actor.Implementation, effectUuid: string): ActiveEffect.Implementation[] {
    const behaviorUuid = (this as unknown as { behavior?: RegionBehavior.Implementation }).behavior?.uuid;
    return actor.effects.filter(effect => {
      const applied = effect.flags[MODULE_ID]?.regionRule;
      return !!behaviorUuid && applied?.behavior === behaviorUuid && applied.effect === effectUuid;
    });
  }

  /** Applies an effect as dnd5e's apply-effect behaviour does (origin, changes resolved for the target), once per actor. */
  async _applyEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void> {
    const actor = token.actor;
    const { behavior, region } = this as unknown as { behavior?: RegionBehavior.Implementation, region?: RegionDocument.Implementation };
    const effect = areaDocument(region, effectUuid);
    if (!actor || !behavior || !(effect instanceof ActiveEffect) || this._appliedEffects(actor, effectUuid).length) return;
    const data = effect.toObject();
    // @ts-expect-error _id is required on the source
    delete data._id;
    data.transfer = false;
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.regionRule`, { behavior: behavior.uuid, effect: effectUuid });
    // The cast's choices go with it, so its rules read them as the area's do (Magic Circle's creature types)
    if (Object.keys(this.choices).length) foundry.utils.setProperty(data, `flags.${MODULE_ID}.choices`, this.choices);
    // @ts-expect-error no dnd5e-types
    const activityUuid: string | undefined = region?.flags.dnd5e?.activity;
    if (data.system.origin) {
      // @ts-expect-error origin is required on the source
      delete data.origin;
      // @ts-expect-error no dnd5e-types
      data.system.origin = { activity: activityUuid, behavior: behavior.uuid, item: region?.flags.dnd5e?.item };
    } else data.origin = behavior.uuid;
    const origin = areaDocument(region, activityUuid) ?? null;
    // The cast's choices in its changes (@choices.<id>: Hallow's damage type)
    for (const change of data.system.changes ?? []) if (typeof change.value === "string") change.value = withChoiceValues(change.value, { choices: this.choices });
    // @ts-expect-error no dnd5e-types
    data.system.changes = await ActiveEffect.implementation.forApplication(data.system.changes, origin, actor);
    if (game.user?.isGM) await actor.createEmbeddedDocuments("ActiveEffect", [data]);
    else await unTimedExecuteAsGM("createEffects", { actorUuid: actor.uuid, effects: [data], options: {} });
  }

  async _removeEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void> {
    const actor = token.actor;
    if (!actor) return;
    // The copies this behaviour applied, and those of its region's apply-effect behaviours
    const region = (this as unknown as { region?: RegionDocument.Implementation }).region;
    const effectBehaviors = new Set<string>();
    for (const behavior of region?.behaviors ?? []) if (String(behavior.type) === "dnd5e.applyActiveEffect") effectBehaviors.add(behavior.uuid);
    const ids = [
      ...this._appliedEffects(actor, effectUuid),
      ...actor.effects.filter(e => !!e.origin && effectBehaviors.has(e.origin) && e._stats?.duplicateSource === effectUuid)
    ].map(e => e.id).filter((id): id is string => !!id);
    if (!ids.length) return;
    if (game.user?.isGM) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
    else await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: ids, options: {} });
  }

  async _triggerActivity(token: TokenDocument.Implementation, activityUuid: string, at?: { x: number, y: number }): Promise<void> {
    const self = this as any;
    const castLevel = self.castLevel as number;
    const sourceActorUuid = self.sourceActorUuid as string;

    const tokenUuid = token.uuid;
    if (!activityUuid || !tokenUuid) return;
    // dnd5e 6.1's antimagic status: a magical area does nothing to a creature inside an antimagic area
    const region = (this as unknown as { region?: RegionDocument.Implementation }).region;
    const sourceItem = (areaDocument(region, activityUuid) as { item?: Item.Implementation } | undefined)?.item;
    if (itemIsMagical(sourceItem) && token.actor?.statuses.has("antimagic")) return;
    // Another item's activity (a stored spell) at its own level, not the area's cast level
    const ownLevel = sourceItem && sourceItem !== (areaActivity(this) as { item?: Item.Implementation } | undefined)?.item
      ? Number((sourceItem.system as { level?: number }).level) || castLevel : castLevel;

    // Creatures triggering it together (all those inside as the area appears, turns ending together) are one use: one
    // card, one roll, and one question (Careful Spell's creatures chosen among them all)
    await this._batchTrigger(activityUuid, tokenUuid, targetUuids => this._dispatchTrigger({
      activityUuid,
      regionUuid: region?.uuid ?? undefined,
      targetUuids,
      castLevel: ownLevel,
      sourceActorUuid,
      damageType: (self.damageType as string | undefined) || undefined,
      ...(Object.keys(this.choices ?? {}).length ? { choices: this.choices } : {}),
      ...(at ? { templateLocation: at } : {}),
    }));
  }

  /** Triggers of one activity within a moment, gathered: each caller waits for the one use that has them all */
  _batches = new Map<string, { uuids: string[], done: Promise<void> }>();
  _batchTrigger(key: string, tokenUuid: string, run: (uuids: string[]) => Promise<void>): Promise<void> {
    let batch = this._batches.get(key);
    if (!batch) {
      const uuids: string[] = [];
      const done = new Promise<void>(resolve => setTimeout(resolve, 100)).then(() => { this._batches.delete(key); return run(uuids); });
      batch = { uuids, done };
      this._batches.set(key, batch);
    }
    if (!batch.uuids.includes(tokenUuid)) batch.uuids.push(tokenUuid);
    return batch.done;
  }

  async _dispatchTrigger(triggerData: { activityUuid: string, regionUuid?: string, targetUuids: string[], castLevel: number, sourceActorUuid: string, damageType?: string, choices?: Record<string, ChoiceValue>, templateLocation?: { x: number, y: number } }): Promise<void> {
    const sourceActorUuid = triggerData.sourceActorUuid;

    // Run on the source actor's player owner (chat author, speaker, rolls) if one is active, else the GM
    const sourceActor = sourceActorUuid ? fromActorUuid(sourceActorUuid) : null;
    const asUser = sourceActor ? playerForActor(sourceActor) : undefined;

    if (asUser?.active && asUser.id === game.user?.id) {
      await MidiRegionActivityBehaviorType._executeTriggerActivity(triggerData);
    } else if (asUser?.active) {
      await queryUser(asUser, "midiRegionTriggerActivity", triggerData);
    } else if (game.user?.isGM) {
      await MidiRegionActivityBehaviorType._executeTriggerActivity(triggerData);
    } else {
      await unTimedExecuteAsGM("midiRegionTriggerActivity", triggerData);
    }
  }

  static async _executeTriggerActivity(data: {
    activityUuid: string;
    regionUuid?: string;
    targetUuids: string[];
    castLevel: number;
    sourceActorUuid: string;
    damageType?: string;
    choices?: Record<string, ChoiceValue>;
    templateLocation?: { x: number, y: number };
  }): Promise<void> {
    const region = data.regionUuid ? fromUuidSync(data.regionUuid, { strict: false }) as RegionDocument.Implementation | null : null;
    const activity = areaDocument(region, data.activityUuid);
    if (!activity) {
      error(`MidiRegionActivity: activity ${data.activityUuid} not found`);
      return;
    }

    const targetTokens: Set<Token.Implementation> = new Set();
    for (const uuid of data.targetUuids) {
      const tokenDoc = fromUuidSync(uuid) as TokenDocument.Implementation | null;
      const token = tokenDoc?.object ?? (tokenDoc ? tokenOf(tokenFor(tokenDoc)) : null);
      if (token) targetTokens.add(token);
    }
    if (!targetTokens.size && !data.templateLocation) return;
    // What the area ends with: the effects this use applies end with it too
    const dependsOn: unknown = region ? foundry.utils.getProperty(region, "flags.dnd5e.dependentOn") : undefined;

    // Already on the right client (_dispatchTrigger)
    await completeActivityUse(activity as any, {
      // The area's use: the cast paid for it, and a spell taking effect from it lasts with no one concentrating
      consume: { action: true, resources: true, spellSlot: false },
      concentration: { begin: false, end: null },
      midiOptions: {
        // Placed at a point: the template's targets, not the creatures that set it off
        ...(data.templateLocation ? { templateLocation: data.templateLocation } : { targetsToUse: targetTokens }),
        spellLevel: data.castLevel || undefined,
        checkGMstatus: false,
        workflowOptions: { noProvokeReaction: true, autoConsumeResource: "both", areaTargets: true, ...(data.damageType ? { damageTypeChoice: data.damageType } : {}),
          ...(data.choices ? { choices: data.choices } : {}), ...(typeof dependsOn === "string" && dependsOn ? { areaDependsOn: dependsOn } : {}) },
      },
    }, {
      configure: false,
    }, {
      create: true,
    });
  }

  static events = {
    [CONST.REGION_EVENTS.BEHAVIOR_ACTIVATED]: this._onBehaviorActivated,
    [CONST.REGION_EVENTS.TOKEN_ENTER]: this._onTokenEnter,
    [CONST.REGION_EVENTS.TOKEN_EXIT]: this._onTokenExit,
    [CONST.REGION_EVENTS.TOKEN_MOVE_IN]: this._onTokenMoved,
    [CONST.REGION_EVENTS.TOKEN_MOVE_WITHIN]: this._onTokenMoved,
    [CONST.REGION_EVENTS.TOKEN_TURN_START]: this._onTokenTurnStart,
    [CONST.REGION_EVENTS.TOKEN_TURN_END]: this._onTokenTurnEnd,
  };
}

/**
 * `preCreateActiveEffect`: dnd5e's region behaviours apply to every matching token, the caster included. When the
 * activity's midi region settings exclude the source, the caster's copy is not created, on entry or on re-application.
 */
export function excludeRegionSourceEffect(effect: ActiveEffect.Implementation, data: ActiveEffect.CreateData): boolean | void {
  // @ts-expect-error no dnd5e-types
  const behaviorUuid: string | null | undefined = data?.system?.origin?.behavior ?? data?.origin;
  if (typeof behaviorUuid !== "string" || !behaviorUuid.includes(".RegionBehavior.")) return;
  const behavior = fromUuidSync(behaviorUuid) as RegionBehavior.Implementation | null;
  if (!behavior || String(behavior.type) !== "dnd5e.applyActiveEffect") return;
  const region = behavior.parent;
  // @ts-expect-error no dnd5e-types
  const activity = fromUuidSync(region?.flags.dnd5e?.activity) as Activity | null;
  const settings = activity?.regionBehavior as { enabled?: boolean, excludeSource?: boolean } | undefined;
  // Set by midi on the behaviours it creates; otherwise the activity's midi region settings decide.
  const excludeSource = behavior.flags[MODULE_ID]?.excludeSource ?? (settings?.enabled && settings.excludeSource);
  if (!excludeSource) return;
  // @ts-expect-error no dnd5e-types
  const originToken = fromUuidSync(region?.flags.dnd5e?.origin) as TokenDocument.Implementation | null;
  const caster = originToken?.actor ?? activity?.actor;
  if (caster && effect.parent?.uuid === caster.uuid) return false;
}

// Moving a region each turn

const COMPASS: Record<string, { x: number, y: number, label: string }> = {
  nw: { x: -1, y: -1, label: "↖" }, n: { x: 0, y: -1, label: "↑" }, ne: { x: 1, y: -1, label: "↗" },
  w: { x: -1, y: 0, label: "←" }, away: { x: 0, y: 0, label: "" }, e: { x: 1, y: 0, label: "→" },
  sw: { x: -1, y: 1, label: "↙" }, s: { x: 0, y: 1, label: "↓" }, se: { x: 1, y: 1, label: "↘" },
};

/** Asks which way to move: a compass direction, away from the caster, or not at all. */
async function chooseMoveDirection(region: V14RegionDocument, distance: number, units: string): Promise<string | null> {
  const buttons = Object.entries(COMPASS).map(([action, { label }]) => ({
    action, label: action === "away" ? i18n("midi-qol.REGION_BEHAVIOR.move.away") : label,
  }));
  buttons.push({ action: "stay", label: i18n("midi-qol.REGION_BEHAVIOR.move.stay") });
  const { DialogV2 } = foundry.applications.api;
  const choice = await DialogV2.wait({
    window: { title: region.name },
    classes: ["midi-qol-move-region"],
    position: { width: 260 },
    content: `<p>${i18n("midi-qol.REGION_BEHAVIOR.move.prompt").replace("{distance}", `${distance} ${units}`)}</p>`,
    buttons,
    rejectClose: false,
  });
  return typeof choice === "string" && choice !== "stay" ? choice : null;
}

/** `combatTurnChange`: moves the regions whose behaviour moves them on the turn that just started or ended. */
export async function moveRegionsOnTurnChange(combat: Combat.Implementation, previous: Combat.HistoryData | undefined, current: Combat.HistoryData) {
  if (!previous || current.round === null || previous.round === null) return;
  // Only forward: no moves when the GM steps back.
  if ((current.round ?? 0) < (previous.round ?? 0) || (current.round === previous.round && (current.turn ?? 0) <= (previous.turn ?? 0))) return;
  const scene = combat.scene ?? canvas?.scene;
  for (const region of (scene?.regions ?? []) as Iterable<V14RegionDocument>) {
    if (region.attachment?.token) continue;
    for (const behavior of region.behaviors) {
      if (behavior.disabled || String(behavior.type) !== `${MODULE_ID}.regionActivity`) continue;
      const system = behavior.system as unknown as MidiRegionActivityBehaviorType;
      const { moveDistance, moveDirection, moveTiming } = system;
      if (!(moveDistance > 0)) continue;
      const combatantId = moveTiming === "end" ? previous.combatantId : current.combatantId;
      const combatant = combatantId ? combat.combatants.get(combatantId) : undefined;
      const actor = combatant?.actor;
      if (!actor || actor.uuid !== system.sourceActorUuid) continue;
      const mover = moveDirection === "choose" ? answererFor(actor) : preferredActiveGM();
      if (!mover?.isSelf) continue;
      const casterToken = combatant?.token;
      if (!casterToken) continue;
      let direction: string | null = "away";
      if (moveDirection === "choose") direction = await chooseMoveDirection(region, moveDistance, scene!.grid.units);
      if (!direction) continue;
      let unit = COMPASS[direction];
      if (direction === "away") {
        const from = casterToken.getCenterPoint();
        const to = region.bounds.center;
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        if (length < 1) {
          ui.notifications?.warn(i18n("midi-qol.REGION_BEHAVIOR.move.noDirection").replace("{name}", region.name));
          continue;
        }
        unit = { x: (to.x - from.x) / length, y: (to.y - from.y) / length, label: "" };
      } else {
        const length = Math.hypot(unit.x, unit.y);
        unit = { x: unit.x / length, y: unit.y / length, label: "" };
      }
      await moveRegion(region, unit, moveDistance);
    }
  }
}

/** Moves in grid-sized steps, so tokens the region passes over enter it as well as those it ends on. */
async function moveRegion(region: V14RegionDocument, unit: { x: number, y: number }, distance: number) {
  const scene = region.parent!;
  const pixels = distance * scene.dimensions.distancePixels;
  await shiftRegion(region, { x: unit.x * pixels, y: unit.y * pixels });
}

/**
 * Moves a region's shapes by `offset` (pixels): in grid-sized steps, so tokens the region passes over enter it as well as
 * those it ends on, or at once (`teleport`: only those where it arrives). Through the GM for a player.
 */
export async function shiftRegion(region: V14RegionDocument, offset: { x: number, y: number }, { teleport = false }: { teleport?: boolean } = {}) {
  const scene = region.parent!;
  const length = Math.hypot(offset.x, offset.y);
  if (length < 1) return;
  const stepPixels = scene.grid.size || length;
  const steps = teleport ? 1 : Math.max(1, Math.ceil(length / stepPixels - 1e-6));
  const start = region.shapes.map(s => s.origin);
  for (let i = 1; i <= steps; i++) {
    const step = { x: offset.x * i / steps, y: offset.y * i / steps };
    const shapes = region.shapes.map((shape, j) => {
      const moved = shape.clone({}, { parent: scene });
      moved.move({ x: start[j].x + step.x, y: start[j].y + step.y });
      return moved._source;
    });
    if (game.user?.isGM) await region.update({ shapes });
    else await unTimedExecuteAsGM("setupRegion", { regionUuid: region.uuid, update: { shapes } });
    // Let the tokens' region membership catch up, so each step's entries fire.
    if (i < steps) await new Promise(resolve => setTimeout(resolve, 250));
  }
}
