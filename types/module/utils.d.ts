import { type PromptResponses } from "./lib/promptCosts.js";
import { type RangeCheckResult } from "./services/range/service.js";
import { type BonusPhase, type OfferedBonus, type RollBonusQuery } from "./services/rollBonuses/service.js";
import { DialogCountdown } from "./lib/dialogCountdown.js";
import type { EntryCover } from "./lib/entries/serviceEvents.js";
import type { AttackModifier } from "./Workflow.js";
import { TokenDocumentSet } from "./lib/tokenDocumentSet.js";
import { AttributionEntry, AttributionMap, AugmentedEvent, Workflow, WorkflowOptions, WorkflowRollOptions } from "./Workflow.js";
import { type IncomingRequest } from "./lib/requests.js";
import { type StandingChoice } from "./services/rollBonuses/standing.js";
import { Activity, ActivityUseConfiguration, CalcDamageOptions, MidiChangeData, DamageDescription, DamageListEntry, PreComputedAdvantageData, PreSetupDamageListEntry, RollDialogConfig, RollMessageConfig, TokenOrDocument, DND5ETargetDescriptor, SaveDetails } from "../globals.js";
import Token = foundry.canvas.placeables.Token;
import { AnyObject } from "fvtt-types/utils";
export type ReactionItemReference = {
    itemName: string;
    itemId: string;
    actionName: string;
    img: string;
    id: string;
    uuid: string;
} | String;
export type ReactionItem = {
    itemName: string;
    itemId: string;
    actionName: string;
    img: string;
    id: string;
    uuid: string;
    baseItem: Item;
} | Activity;
export declare function midiFlag(flag: string): string;
export declare function getDamageType(flavorString?: string): string | undefined;
/**
*  Modifies the provided damageItem! For use during the isDamaged macro passes.
*/
export declare function modifyDamageBy({ damageItem, value, multiplier, type, reason }: {
    damageItem: DamageListEntry;
    value: number;
    multiplier: number;
    type: string;
    reason?: string;
}): {};
export declare function createDamageDetail({ roll, activity, defaultType }: {
    roll: Roll | Roll[];
    activity: Activity | null;
    defaultType: string;
}): DamageDescription[];
/** Legacy (workflow.token, MidiQOL.getTokenForActor): the actor's canvas Token, or midi's stand-in when none is drawn. */
export declare function getOrCreateTokenForActor(actor?: Actor.Implementation | null): Token.Implementation | undefined;
export declare function getOrCreateTokenForActorAsSet(actor: Actor.Implementation): Set<Token.Implementation>;
/** The actor's damage multiplier for a damage type; 1 (healing -1) when damage immunities are not checked. */
export declare let getTraitMult: (actor: Actor.Implementation, dmgTypeString: string, item: Item.Implementation, damageProperties?: string[]) => number;
export declare function applyTokenDamage(damageDetail: DamageDescription[], totalDamage: number, theTargets: Set<TokenOrDocument>, item: Item.Implementation | null | undefined, saves: Set<TokenOrDocument>, options?: any): Promise<any[]>;
/**
 * Apply different damage/healing amounts to multiple targets, producing a single damage card.
 * Each entry specifies a token and its own damageDetail/totalDamage.
 * @param targetDamages Array of per-target damage specifications
 * @param item The item responsible for the damage (used for card display)
 * @param options Same options as applyTokenDamage (workflow, forceApply, updateOptions, etc.)
 */
export declare function applyTokenDamageMany(targetDamages: {
    token: TokenOrDocument;
    damageDetail: DamageDescription[];
    totalDamage: number;
}[], item: Item.Implementation | null | undefined, options?: any): Promise<any[]>;
/** Whether a damage detail heals: healing, or damage the target absorbs (Damage Absorption). Shared by the damage card's
 * figures and the damage's application so the two agree. */
export declare function detailHeals(d: DamageDescription): boolean;
export declare function calculateDamageAmounts(damageDetail: DamageDescription[]): {
    amount: number;
    temp: number;
    healing: number;
    vitality: number;
    tempMax: number;
};
/** What a damage detail does to these hit points, as midi applies it: the damage list's figures and the hit point update both come from here. */
export declare function hpChangeFromDetail(damageDetail: DamageDescription[], hp: {
    value: number;
    temp?: number | null;
    damage: number;
}): {
    totalDamage: number;
    change: number;
    temp: number;
    healing: number;
    vitality: number;
    tempMax: number;
    deltaTemp: number;
    deltaHP: number;
    newTempHP: number;
};
export declare function setupDamageDetails(actorDamage: PreSetupDamageListEntry, actor: Actor.Implementation): DamageListEntry | undefined;
/**
 * Shims, warning once, for damage entry fields renamed or dropped in 14.7.0, worked out from the entry's record.
 * Not enumerable, so copies and the card never carry them.
 */
export declare function withDeprecatedDamageFields<T extends DamageListEntry>(entry: T): T;
type TargetDamageRecord = Omit<PreSetupDamageListEntry, "options"> & {
    options?: CalcDamageOptions;
};
/**
 * A rebuilt use's damage lists as processDamageRoll leaves them (damageList: the last list; targetDamage: each target's
 * entries), for the targets (`only`: by uuid) no damage card records: worked out now from its stored rolls and the
 * targets as they are, so HP and resistances are today's. No hooks, macros or reactions; nothing applied.
 */
export declare function reconstructDamageLists(workflow: Workflow, only?: Set<string>): {
    damageList: DamageListEntry[];
    targetDamage: Record<string, DamageListEntry[]>;
};
/** The damage a use's rolls do to one target (dnd5e's calculation, midi's options); no reactions, nothing applied */
export declare function targetDamageRecord(workflow: Workflow, tokenDocument: TokenDocument.Implementation, totalDamage: number, hitTargets: TokenDocumentSet, defaultSaveMultiplier: number): TargetDamageRecord | undefined;
export declare function processDamageRoll(workflow: Workflow, defaultDamageType: string): Promise<void>;
export declare function getSaveMultiplierForActivity(activity: Activity): number;
/**
 * Whether an item's own damage is magical: a physical item's `magicAvailable` (false while attunement is missing or
 * under antimagic), anything else its Magical property. dnd5e gives every item `magicAvailable`, true for spells and
 * features, which would make all feature damage magical.
 */
export declare function itemMagicAvailable(item: Item.Implementation | null | undefined): boolean;
export declare function itemIsSpell(item: Item.Implementation | null | undefined): boolean;
/** Whether an item is magic for dnd5e's antimagic: a spell, or one with the Magical property */
export declare function itemIsMagical(item: Item.Implementation | null | undefined): boolean;
export declare const HEALING_BUTTON_KEY = "DND5E.HEAL.HealingButton.Full";
/**
 * A length in another unit (dnd5e's convertLength). No target unit keeps the value: dnd5e would pick the largest unit
 * that fits.
 */
export declare function convertLengthTo(value: number, from: string | undefined, to: string | undefined | null): number;
/**
 * Whether a calculated damage entry has an active change: on its type, on All Damage (modification), or on a
 * resistance matched by a filter, such as falling (`active.special`).
 */
export declare function damageActiveHas(damage: DamageDescription, flag: string): boolean;
/** The same for dnd5e 6.1's `potential` record (what would apply with nothing ignored or downgraded), or `active`. */
export declare function damageChangeHas(damage: DamageDescription, record: "active" | "potential", flag: string): boolean;
/**
 * Whether an activity is of a dnd5e activity type: that type, or one dnd5e 6.1 treats as it (`metadata.like`).
 * As `activity.isLike(type)`, but also for an activity's roll data (a roll's `data.activity`), which has no methods.
 */
export declare function isActivityType(activity: Activity | null | undefined, type: string): boolean;
export interface pcSaveOptions {
    flavor: string;
    requestId: string;
    GMprompt: any;
    isMagicSave: boolean;
    rollAbilities?: string[];
    rollSkills?: string[];
    rollTools?: string[];
    saveDetails: {
        advantage: boolean | undefined;
        disadvantage: boolean | undefined;
        isFriendly: boolean;
        isMagicSave: boolean;
        isConcentrationCheck: boolean | undefined;
        rollDC: number;
        saveItemUuid: string;
        workflowId: string;
        workflowUuid: string;
        workflowOptions: object;
        itemCardUuid: string;
    };
}
/**
 * Get the localized label for a tool from the compendium index.
 * dnd5e tools don't have a static `label` property like skills/abilities - their names come from compendium items.
 * @param toolId The tool identifier (e.g., "alchemist", "thief")
 * @returns The tool name, or the toolId as fallback if not found
 */
export declare function getToolLabel(toolId: string): string;
/**
 * Build an array of choice options for a multi-ability save/check dialog.
 * Each entry includes the ability ID, localized label, and formatted modifier string.
 */
export declare function buildRollChoices(actor: Actor.Implementation, rollType: "save" | "check" | "skill" | "tool", ids: string[], abilityFor?: (id: string) => string | undefined): {
    value: string;
    label: string;
    modifier: string;
}[];
export declare function selectBestRollChoice(rollChoices: {
    value: string;
    label: string;
    modifier: string;
}[], advantageMap?: Record<string, {
    hasAdvantage: boolean;
    hasDisadvantage: boolean;
}>): {
    value: string;
    label: string;
    modifier: string;
} | undefined;
export declare function requestPCSave(ability: string, rollType: string | undefined, player: string, actor: Actor.Implementation | null, options: pcSaveOptions): Promise<ChatMessage.Implementation | undefined> | undefined;
/**
 * A player's Active Defence roll, asked through the request core: their D20Roll dialog shows the requester's
 * deadline; on time-out or disconnect, or the GM's "roll for them" from the player list, `rollForThem` makes it.
 */
export declare function requestPCActiveDefence(player: User.Implementation, actor: Actor.Implementation, saveItemName: string, tokenUuid: string | undefined, options: {
    formula: string;
    bonus: number;
    coverBonus: number;
    rollOptions: any;
    rollForThem: () => Promise<Roll>;
    owner?: object;
}): Promise<Roll | {}>;
export declare var midiFlagTypes: Record<string, string>;
export declare function setupMidiFlagTypes(): void;
export declare function midiCustomEffect(target: foundry.abstract.DataModel.Any, change: MidiChangeData & {
    effect?: ActiveEffect.Implementation;
}, current: unknown, delta: unknown, changes: unknown): boolean;
/** Untargets the user's targets at 0 hit points; with `only`, just those of them (a finished workflow's targets). */
export declare function untargetDeadTokens(only?: Set<TokenOrDocument>): void;
export declare function replaceAtFields<T>(value: T, context: Record<string, string>, options?: {
    blankValue: string | number;
    maxIterations: number;
}): string | T;
/**
 * Run an effect's over-time entries now (MidiQOL.doOverTimeEffect): its turn start's (`startTurn`) or turn end's, or,
 * with `isActionSave`, the answer to a roll from an action save's card (`saveToUse`, `rollFlags`). Runs on the GM.
 */
export declare function doOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn?: boolean, options?: any): Promise<any>;
export declare function doActivityOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn?: boolean, options?: any): Promise<unknown>;
export declare function localActivityOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn?: boolean, options?: any): Promise<void>;
/** Structured representation of count action (saveCount/failCount) */
export interface CountAction {
    count: number;
    mode: "remove" | "permanent";
    consecutive: boolean;
    effectSpec?: string;
}
/** Result of resolving an ItemMacro specification */
export interface ResolvedItemMacro {
    item: Item.Implementation;
    macroData: Macro.CreateData;
}
/** Result of resolving an ActivityMacro specification */
export interface ResolvedActivityMacro {
    item: Item.Implementation;
    activity: Activity;
    macro: Macro.Implementation;
}
/**
 * Resolve an ItemMacro specification to an item and its macro data.
 * Supports: "ItemMacro", "ItemMacro.itemName", "ItemMacro.itemUuid"
 *
 * @param macroSpec - The macro specification string (e.g., "ItemMacro.Fireball")
 * @param context - Context for resolution
 * @param context.actor - Actor to search for items by name
 * @param context.originItem - Default item to use when spec is just "ItemMacro"
 * @returns The resolved item and macro data, or undefined if not found
 */
export declare function resolveItemMacro(macroSpec: string, context: {
    actor?: Actor.Implementation;
    originItem?: Item.Implementation;
}): Promise<ResolvedItemMacro | undefined>;
/**
 * Resolve an ActivityMacro specification to an activity and its macro.
 * Supports: "ActivityMacro", "ActivityMacro.uuid", "ActivityMacro.identifier", "ActivityMacro.name", "ActivityMacro-id"
 *
 * @param macroSpec - The macro specification string (e.g., "ActivityMacro.cast")
 * @param context - Context for resolution
 * @param context.originItem - Item to search for activities
 * @param context.originActivity - Default activity to use when spec is just "ActivityMacro"
 * @returns The resolved item, activity and macro, or undefined if not found
 */
export declare function resolveActivityMacro(macroSpec: string, context: {
    originItem?: Item.Implementation;
    originActivity?: Activity;
}): Promise<ResolvedActivityMacro | undefined>;
export interface OvertimeDetails {
    turn: "start" | "end";
    label: string;
    rollType: "save" | "check" | "skill" | "damage";
    rollTypeString: string;
    saveAbility: string[];
    saveAbilityString: string;
    saveDC: number;
    saveMagic: boolean;
    damageRoll?: string;
    damageType: string;
    damageBeforeSave: boolean;
    saveDamage: "nodamage" | "halfdamage" | "fulldamage";
    saveCount?: CountAction;
    failCount?: CountAction;
    actionSave?: "dialog" | "roll";
    applyCondition?: string;
    removeCondition?: string;
    allowIncapacitated: boolean;
    killAnim: boolean;
    macro?: string;
    itemName?: string;
    chatFlavor: string;
    rollMode?: string;
    fastForwardDamage: boolean;
    fastForwardAttack: boolean;
    autoRollAttack: boolean;
    autoRollDamage: boolean;
}
/** Parse a boolean from overtime spec string */
export declare function parseBool(value: string | undefined, defaultValue: boolean): boolean;
/**
 * Parse "N" or "N[-+]options" syntax into structured CountAction
 * @param value - The raw string value (e.g., "2", "2-", "2+", "2-petrified", "2+prone")
 * @param defaultMode - Default mode if no action specified ("remove" for saves, "permanent" for fails)
 */
export declare function parseCountAction(value: string, defaultMode: "remove" | "permanent"): CountAction;
/** Parameters for actionSave handler functions */
export interface ActionSaveContext {
    actor: Actor.Implementation;
    effect: ActiveEffect.Implementation;
    details: OvertimeDetails;
    owner: User.Implementation | null | undefined;
    messageFlavor: Record<string, string>;
}
/**
 * Handle actionSave="dialog" - prompts player with dialog to roll save
 * @returns true if effect should be processed further, false to skip
 */
export declare function handleActionSaveDialog(ctx: ActionSaveContext): Promise<boolean>;
/**
 * Handle actionSave="roll" response - process player's save roll
 * @returns effect.id if processing should stop, null to continue to next effect
 */
export declare function handleActionSaveRollResponse(ctx: ActionSaveContext, options: {
    saveToUse?: any;
    rollFlags?: any;
}, rollType: string[]): Promise<string | null | undefined>;
/**
 * Handle actionSave="roll" request - create roll request chat cards
 * @returns effect.id if processing should stop, undefined to continue
 */
export declare function handleActionSaveRollRequest(ctx: ActionSaveContext, changeTurnEnd: boolean): Promise<string | null | undefined>;
/** Parameters for building overtime item data */
interface OvertimeItemBuildContext {
    actor: Actor.Implementation;
    effect: ActiveEffect.Implementation;
    details: OvertimeDetails;
    label: string;
    isPermanent: boolean;
}
/**
 * Build item and activity data for overtime effect execution
 * @returns Object containing itemData and activityData ready for item creation
 */
export declare function buildOvertimeItemData(ctx: OvertimeItemBuildContext): Promise<{
    itemData: any;
    activityData: any;
}>;
/** Effect stack count - flags.dae.stacks, or EffectCounter's per-token counter when present. */
export declare function getEffectStackCount(effect: ActiveEffect.Implementation | undefined, token?: TokenOrDocument): number;
/**
 * Split an OverTime spec into its raw fields. A field is `key=` at the start or straight after a "," or "#"; its value
 * runs to the next such field, so commas and "#" inside formulas, conditions and text stay in the value. A value that
 * starts with a quote runs to the matching quote.
 */
export declare function splitOvertimeSpec(spec: string): Record<string, string>;
/** An OverTime spec string parsed into OvertimeDetails */
export declare function parseOvertimeDetails(specString: string, rollData: Record<string, any>, effectName: string): OvertimeDetails | null;
/**
 * Serialize overtime form data back to a comma-separated OverTime spec string.
 * Only emits fields that differ from defaults, keeping the string concise.
 */
export declare function serializeOvertimeDetails(data: Record<string, any>): string;
/**
 * Build activity data for save/check/skill rolls
 */
export declare function buildRollActivityData(details: OvertimeDetails): Record<string, any>;
export declare function overTimeRemoveConditionMet(removeCondition: string, rollData: any): Promise<boolean>;
/** One effect's over-time entries at its turn start or end, or answering an action save's roll (doOverTimeEffect) */
export declare function gmOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn?: boolean, options?: any): Promise<string | null>;
/**
 * A combatant's OverTime and ActivityOverTime effects at the start or end of its turn, driven by core's turn events,
 * which name the combatant rather than a position in the (possibly re-sorted) turn order.
 */
export declare function processTurnOverTime(combat: Combat.Implementation, combatant: Combatant.Implementation, startTurn: boolean): Promise<void>;
export declare function completeActivityUse(activityRef: Activity | string | undefined, usage?: ActivityUseConfiguration, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<Workflow | undefined>;
/**
 * Workflow macro data that crossed a socket carries its token sets as uuid arrays; give it back the workflow's
 * token sets (targets, hitTargets, failedSaves, ...). Other values pass through.
 */
export declare function restoreWorkflowTokenSets<T>(data: T): T;
export type MidiOptions = {
    activityId?: string;
    /** Rolled for a player by someone who can't act for them (a player, with no GM connected): no optional-bonus prompts */
    unattended?: boolean;
    /** A save asked through the request core: its roll is the one that claims the request */
    requestClaim?: string;
    /** The mode picked in the hub's inbox for a requested roll: applied as dnd5e's dialog applies its button */
    inboxMode?: "normal" | "advantage" | "disadvantage";
    cardNote?: SaveDetails["cardNote"];
    activityIdentifier?: string;
    advantage?: boolean;
    asUser?: User.Implementation | string;
    chatMessage?: boolean;
    checkGMstatus?: boolean;
    configureDialog?: boolean;
    critical?: number;
    disadvantage?: boolean;
    event?: AugmentedEvent;
    fastForward?: boolean;
    fastForwardAttack?: boolean;
    fastForwardDamage?: boolean;
    fastForwardSet?: boolean;
    fumble?: boolean | number;
    recomputeAdvantage?: boolean;
    ignoreUserTargets?: boolean;
    isConcentrationCheck?: boolean;
    isCritical?: boolean;
    isDummy?: boolean;
    isFumble?: boolean;
    isMagicSave?: boolean;
    isTriggered?: boolean;
    item?: Item.Implementation;
    itemCardUuid?: string;
    itemUuid?: string;
    noUseWarning?: boolean;
    parts?: string[];
    powerLevel?: number;
    proceedChecks?: {
        checkAoO?: boolean;
        checkBonusAction?: boolean;
        checkReaction?: boolean;
        none?: boolean;
    };
    rollAs?: Actor.Implementation | null;
    rollOptions?: WorkflowRollOptions;
    saveItem?: Item.Implementation;
    saveItemUuid?: string;
    saveActivityUuid?: string;
    /** A failed save's bonuses are asked later, with its saveFailed reactions (not in the roll) */
    failBonusesWithReactions?: boolean;
    simulate?: boolean;
    grantsActor?: Actor.Implementation;
    grantsToken?: TokenOrDocument;
    spellLevel?: number;
    target?: number;
    targets?: Set<TokenOrDocument>;
    targetsToUse?: Set<TokenOrDocument>;
    targetUuids?: string[];
    triggeredActivity?: boolean;
    addOptionalBonuses?: boolean;
    updateWorkflow?: boolean;
    workflow?: Workflow;
    workflowId?: string;
    workflowOptions?: WorkflowOptions;
    /** Multiple abilities available for a save/check (e.g., ["str", "dex"]) */
    rollAbilities?: string[];
    /** Multiple skills available for a skill check (e.g., ["ath", "acr"]) */
    rollSkills?: string[];
    /** Multiple tools available for a tool check (e.g., ["thief", "smith"]) */
    rollTools?: string[];
    /** Pre-computed advantage per choice; a roll is one type, so one map serves abilities, skills or tools */
    advantageByChoice?: Record<string, PreComputedAdvantageData>;
};
export declare function completeItemUse(itemRef: Item.Implementation | string, config?: ActivityUseConfiguration & {
    legacy?: boolean;
    chooseActivity?: boolean;
}, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>;
export declare function untargetAllTokens(combat: Combat.Implementation): void;
/** The actor's vitality item (a feature whose uses are the vitality pool), if any */
export declare function getVitalityItem(actor: Actor.Implementation | null | undefined): Item.Implementation | undefined;
/** The actor's current vitality; undefined without a vitality item */
export declare function getVitalityValue(actor: Actor.Implementation | null | undefined): number | undefined;
/** The actor's maximum vitality; undefined without a vitality item */
export declare function getVitalityMax(actor: Actor.Implementation | null | undefined): number | undefined;
/** Whether the actor has a vitality item */
export declare function hasVitalitySystem(actor: Actor.Implementation | null | undefined): boolean;
export declare function checkDefeated(actorRef: Actor.Implementation | TokenOrDocument | string): 0 | 1;
export declare function checkIncapacitated(actorRef?: Actor.Implementation | TokenOrDocument | string | null, logResult?: boolean, warning?: boolean): string | false;
export declare function logIncapacitatedCheckResult(actorName: string, status: string, logResult?: boolean, warning?: boolean): void;
export declare function checkDistance(t1: any, t2: any, distance: number, options?: {
    wallsBlock?: boolean;
    includeCover?: boolean;
}): boolean;
/** A token's shape (token.getShape()) as a PIXI.Polygon in world coordinates */
export declare function getTokenPerimeterPolygon(token: Token): PIXI.Polygon;
/** The closest point on a polygon's perimeter (world coordinates, closed or open) to (px, py) */
export declare function closestPointOnPerimeter(polygon: PIXI.Polygon, px: number, py: number): {
    x: number;
    y: number;
};
/** The closest points on two polygons' perimeters (world coordinates) */
export declare function closestPerimeterPoints(poly1: PIXI.Polygon, poly2: PIXI.Polygon): {
    p1: {
        x: number;
        y: number;
    };
    p2: {
        x: number;
        y: number;
    };
};
/** Options for wall collision checks */
export interface WallCollisionOptions {
    /** Source document for the collision check (typically token document) */
    source?: any;
    /** The wallsBlockRange setting value */
    wallsBlockRange: string;
    /** Pre-computed cover visibility (from external modules like levelsautocover) */
    coverVisible?: boolean;
    /** Origin point elevation (for Levels API) */
    originElevation?: number;
    /** Destination point elevation (for Levels API) */
    destElevation?: number;
    /** Origin top elevation (for Levels API) */
    originTopElevation?: number;
    /** Destination top elevation (for Levels API) */
    destTopElevation?: number;
}
/** A token's vision/targeting elevation, from its vision height flag or the setting */
export declare function getTokenVisionElevation(token: Token.Implementation, flagName: "visionSourceHeight" | "visionTargetHeight"): number;
/** A token's level, for collision tests: core tests the viewed level unless given one. */
export declare function collisionLevel(token: Token.Implementation | TokenDocument.Implementation | null | undefined): Level | null;
/** Whether walls (per the wallsBlockRange setting) or a region surface block the path from origin to dest */
export declare function checkWallCollision(origin: {
    x: number;
    y: number;
}, dest: {
    x: number;
    y: number;
}, options: WallCollisionOptions): boolean;
/** Whether two token shapes overlap: bounding boxes, then centroid containment (convex shapes) */
export declare function shapesOverlap(poly1: PIXI.Polygon, poly2: PIXI.Polygon): boolean;
/**
 * Whether the selected wall check's cover module says the target is walled off. Only AutoCover is asked, when walls
 * block and cover counts: its total cover follows movement walls. Simple Cover's and Alternative Token Cover's total
 * cover follows sight (a curtain would block an attack, a window wouldn't), so with them, as without a module, midi's
 * movement wall rays decide (`coverVisible` undefined).
 */
export declare function computeWallBlockPreCheck(t1: Token.Implementation, t2: Token.Implementation, wallsBlock: boolean, includeCover: boolean): {
    blocked: boolean;
    coverVisible?: boolean | undefined;
};
/** A point standing in for an attacker (a template's origin for Simple Cover) */
export type CoverPoint = {
    center: {
        x: number;
        y: number;
    };
    elevation?: number;
};
/** The target's test points for wall rays: its centre and two rings around it (as _canSenseModes) */
export declare function wallTestPoints(target: Token.Implementation): PIXI.Point[];
/**
 * Total cover from walls: every line from the attacker (or the point it stands for, a template's origin) to the
 * target's test points crosses a wall that blocks movement, or a surface. Whatever the wall check setting.
 */
export declare function wallsGiveTotalCover(attacker: Token.Implementation | CoverPoint, target: Token.Implementation): boolean;
/** Point-to-point distance on the scene's grid; a square grid proxy on gridless scenes with griddedGridless */
export declare function measurePointDistance(p1: {
    x: number;
    y: number;
}, p2: {
    x: number;
    y: number;
}): number;
export declare function rangeToSceneUnits(value: number | undefined | null, units: string | undefined | null): number;
/**
 * The committed position of a token, ignoring movement animation. `token.center` and `token.document.x` interpolate
 * while a move animates (`move()` resolves before arrival and `movement.state` reads "completed" throughout), so range
 * measured then would use a square passed through. `_source` holds the destination once the write lands, as core's
 * Token#checkCollision reads it; before that, and during a drag preview, it is the old position. Elevation, width and
 * height animate too, and in a background tab `token.x`/`token.y` read 0.
 */
export declare function tokenSourcePosition(tokenRef: any): {
    x: number;
    y: number;
    elevation: number;
    width: number;
    height: number;
};
/** Centre of a token at its committed position. */
export declare function tokenSourceCenter(tokenRef: any): {
    x: number;
    y: number;
};
/** Elevation of a token at its committed position. */
export declare const tokenSourceElevation: (tokenRef: any) => number;
/** The token whose space a token occupies: its mount's (followed to the outermost mount) under *Mounted creatures use their mount's space*. */
export declare function spaceToken(token: any): any;
/**
 * Whether range rules apply to an attack: a ranged attack, or a thrown melee weapon. Shared so the decision to check
 * and the meaning of a failure agree.
 */
export declare function isRangeCheckable(activity: Activity): boolean;
/**
 * The normal and long range of an activity, in its own units. An activity without its own range reports `range.value`
 * as the furthest usable distance (a weapon's long range), which would leave long-range disadvantage unreachable, so
 * the pair comes from the item. A spell has no long range, so its derived value agrees.
 */
export declare function activityRanges(activity: Activity): {
    normal: number;
    long: number;
};
/** Whether an activity's targets are in range: asks the range service's provider (midi's: midiActivityRange) */
export declare function checkActivityRange(activityIn: Activity, tokenRef: TokenOrDocument | string | undefined, targetsRef: Set<TokenOrDocument | string> | undefined, showWarning?: boolean): RangeCheckResult;
export declare const TOTAL_COVER: number;
export declare let THREE_QUARTERS_COVER: number;
export declare let HALF_COVER: number;
/** Initialize cover constants from CONFIG.DND5E.statusEffects. Call after dnd5e init. */
export declare function initCoverConstants(): void;
/** A position to evaluate cover from, in scene pixels, as `TokenDocument#x`/`y` are. */
export type CoverPosition = {
    x: number;
    y: number;
    elevation?: number;
};
/** The targets an activity that needs targets it can see is used against that its token can't see */
export declare function unseenTargets(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): TokenOrDocument[];
/** Warn about targets the activity needs to see and can't; false when *Targets you can see* is enforced and one isn't seen */
export declare function checkTargetsSeen(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): boolean;
/**
 * The targets with total cover, which can't be targeted: with *Cover calculation* set, the Total Cover status, or a cover
 * module's total cover. None with *Ignore total cover*.
 */
export declare function totalCoverTargets(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): TokenOrDocument[];
/** Warn about targets with total cover; false if there are any */
export declare function checkTotalCover(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): boolean;
/**
 * Check if an actor has the coverTotal status (impossible to hit). From `from`: not when one is inside the other, or
 * both inside the same creature (a swallowed creature's total cover is against those outside); and always when a
 * barrier to uses (of `activity`'s kind) stands between them
 */
export declare function hasCoverTotal(actor: Actor | null | undefined, from?: TokenOrDocument, activity?: Activity | null): boolean;
/** A target's effective cover bonus: the higher of dnd5e's status cover and the cover module's */
export declare function getCoverBonus(attacker: TokenOrDocument, target: TokenOrDocument, activity?: Activity): number;
/**
 * A view of a token as though it stood at `position`, to ask a cover backend about another square without moving it
 * (an update, visible, and wrong if anything throws). Geometry is overridden; everything else forwards to the real
 * token, as a backend may read any of it.
 */
export declare function tokenAtPosition(token: Token.Implementation, position: CoverPosition): Token.Implementation;
type AutoCoverTier = "none" | "half" | "threeQuarters" | "total";
/**
 * AutoCover's (levelsautocover 5.0.1+) cover tier from the attacker, or from `origin` (a template's), to the target:
 * undefined when AutoCover isn't in use or fails, so the caller carries on without it. A failure warns once.
 */
export declare function autoCoverTier(attacker: TokenOrDocument | undefined, target: TokenOrDocument, origin?: CoverPosition): AutoCoverTier | undefined;
/**
 * The raw cover bonus from the configured cover provider: no cover statuses, attack-specific reductions (Sharpshooter...)
 * or status reconciliation. `options.position` asks from a square the attacker is not on (scene pixels, top-left as
 * `TokenDocument#x`/`y`), answered by the same backend the attack will use.
 */
export declare function computeCoverBonus(attackerIn: TokenOrDocument | undefined, targetIn: TokenOrDocument, activity?: Activity, options?: {
    position?: CoverPosition;
    origin?: CoverPosition;
}): number;
/** A target's effective AC against an attack */
export interface TargetACResult {
    effectiveAC: number;
    baseAC: number;
    statusCoverBonus: number;
    moduleCoverBonus: number;
    appliedCoverDelta: number;
    effectiveCoverBonus: number;
    coverIgnored: boolean;
    targetACMod: number;
}
/**
 * Compute the effective AC for a target, reconciling status-based cover with module-computed
 * cover (status acts as minimum), applying attack-specific reductions (ignoreFullCover,
 * sharpShooter, spellSniper, ignoreCover), and incorporating targetACMod.
 */
export declare function computeTargetAC(attacker: Token, target: Token, activity: Activity | undefined, options?: {
    ignoreCover?: boolean;
    targetACMod?: number;
    /** What the use's entries say about this target's cover */
    entryCover?: EntryCover;
}): TargetACResult;
export type FastForwardRollType = "attack" | "damage" | "check" | "save" | "skill" | "tool";
export declare function isAutoFastForward(rollType: FastForwardRollType, { workflow, user }?: {
    workflow?: Workflow;
    user?: User;
}): boolean;
export declare function autoConsumeResource(workflow?: Workflow): string;
/** Consumption deltas from a ChatMessage (`system.deltas`) or a messageConfig (`data.system.deltas`). */
export declare function getConsumptionData(source: any): any;
export declare function getAutoRollDamage(workflow?: Workflow): string;
export declare function getAutoRollAttack(workflow?: Workflow): boolean;
/**
 * The roll type of a chat message, derived from dnd5e 6's message sub-type and system data, in the
 * vocabulary midi's callers compare against ("save", "death", "skill", "tool", "ability", ...).
 * Accepts a document or raw create data.
 */
export declare function dnd5eRollType(source: any): string | undefined;
/** What a chat-card save request asks for: the roll that answers it */
export type SaveRequestKind = {
    rollType: string;
    abilities: string[];
    skills: string[];
    tools: string[];
};
/**
 * Whether a dnd5e roll message answers a save request: the right kind of roll, and one of the requested abilities, skills
 * or tools (a choice allows any of them). A skill or tool is matched by itself: dnd5e lets it be rolled with another ability.
 */
export declare function rollAnswersRequest(message: ChatMessage.Implementation, kind: SaveRequestKind): boolean;
/** Whether a message is one of dnd5e's roll cards rather than an item/usage card */
export declare function isDnd5eRollMessage(source: any): boolean;
export declare function getRemoveAllButtons(activity?: Activity): boolean;
export declare function getRemoveAttackButtons(activity?: Activity): boolean;
export declare function getRemoveDamageButtons(activity?: Activity): boolean;
export declare function getReactionSetting(player?: User.Implementation | null): string;
export declare function getTokenPlayerName(token: TokenOrDocument, checkGM?: boolean): string | undefined;
export declare function getTokenPlayerNameForUser(user: User.Implementation, token: TokenOrDocument, checkGM?: boolean): string | undefined;
/**
 * The name the current user is shown for a token (or an actor's token) on a card: as stored for the GM and the
 * token's owners, otherwise as the name-hiding module (Anonymous, Hide NPC Names) or "Hide NPC names" has it.
 */
export declare function displayTokenName(uuid: string | undefined, name: string): string;
export declare function getSpeaker(actor: Actor.Implementation): ChatMessage.SpeakerData;
type FindNearbyOptions = {
    maxSize?: number;
    includeIncapacitated?: boolean;
    canSee?: boolean;
    isSeen?: boolean;
    includeToken?: boolean;
    relative?: boolean;
};
export declare function findNearbyCount(disposition: number | string | null | Array<string | number>, token: Token.Implementation | string, distance: number, options?: FindNearbyOptions): number;
/**
 * Tokens within `distance` of a token.
 * @param disposition A CONST.TOKEN_DISPOSITIONS value, a localized name (Friendly, Neutral, Hostile, Secret, all), an
 *   array of either, or null for any
 * @param tokenRef The token or its UUID
 * @param distance In scene units
 * @param options maxSize (width * height); includeIncapacitated; canSee: the found token must sense this one; isSeen:
 *   this token must sense it; includeToken; relative (default true): the disposition is relative to the token's, so
 *   HOSTILE from a hostile token finds friendly ones
 */
export declare function findNearby(disposition: number | string | null | Array<string | number>, tokenRef: Token.Implementation | string, distance: number, options?: FindNearbyOptions): Token[];
export declare function checkNearby(disposition: number | null | string, tokenRef: TokenOrDocument | string | undefined, distance: number, options?: FindNearbyOptions): boolean;
export declare function hasCondition(actorRef: Actor.Implementation | TokenOrDocument | string | undefined | null, condition: string): 0 | 1;
export declare function removeInvisibleCondition(tokenRef?: TokenOrDocument | string): Promise<void>;
export declare function removeHiddenCondition(tokenRef?: TokenOrDocument | string): Promise<void>;
export declare function removeTokenConditionEffect(token: Token.Implementation, condition: string): Promise<void>;
export declare function expireMyEffects(this: Workflow, effectsToExpire: string[]): Promise<void>;
export declare function expireRollEffect(this: Actor.Implementation, rolltype: string, abilityId: string, success?: boolean): Promise<void>;
/** The members that can be targets (with an actor, not a group…): every member of a token set, with a canvas token or not */
export declare function validTargetTokens(tokens?: Iterable<TokenOrDocument>): TokenDocumentSet;
/**
 * The user's targets, keeping those of `current` with no canvas token (on another level, reached through an opening in
 * a floor): they can't be the user's targets, so re-reading the user's must not drop them.
 */
export declare function userTargetsKeepingUndrawn(current?: Iterable<TokenOrDocument>): Set<TokenOrDocument>;
export declare function fromActorUuid(uuid?: string): Actor.Implementation | null;
export declare function actorFromUuid(uuid?: string): any;
/** A flags.midi-qol.optional bonus's buttons for a roll: its own selector's value and its `.all` value, labelled */
export declare function flagBonusButtons(actor: Actor.Implementation, flag: string, flagSelector: string, owner: object | undefined, item: Item | undefined): FlagBonusButton[];
export type FlagBonusButton = {
    icon: string;
    label: string;
    value: string;
    key: string;
};
/** What a bonus prompt provider's `open` is given (the dialog data midi's bonus code drives) */
export type BonusPromptData = RollModifyDialog["data"];
declare const RollModifyDialog_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class RollModifyDialog extends RollModifyDialog_base {
    rollExpanded: boolean;
    timeRemaining: number;
    countdown: DialogCountdown;
    aborted: boolean;
    data: {
        actor: Actor.Implementation;
        flags: string[];
        flagSelector: string;
        targetObject: any;
        title: string;
        content: HTMLElement | string;
        currentRoll: Roll;
        rollHTML: string;
        /** Filled in by the dialog */
        callback?: () => {};
        close: () => {};
        buttons?: any;
        rollMode: string | undefined;
        timeout: number;
        item: Item | undefined;
        flagOwners?: Record<string, any>;
        /** rollBonuses contributors' optional bonuses, shown after the flag buttons */
        candidates?: OfferedBonus[];
        onCandidate?: (dialog: RollModifyDialog, button: {
            candidate: OfferedBonus;
        }) => Promise<void>;
        /** Asked through the request core: shows the requester's deadline; closes when answered for the player */
        request?: IncomingRequest;
        /** Another part's rows shown after the bonuses (a failed save's reactions) */
        responses?: PromptResponses;
        /** The use whose roll it is (none for a roll outside a use) */
        workflow?: Workflow;
        /** The roll's bonus query and phase, passed to a bonus's configure */
        bonusQuery?: RollBonusQuery;
        bonusPhase?: BonusPhase;
    };
    constructor(data: any);
    static PARTS: {
        dialog: {
            id: string;
            classes: string[];
            template: string;
        };
    };
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    get title(): string;
    _onRender(context: any, options: any): Promise<void>;
    _prepareContext(options: any): Promise<{
        content: string | HTMLElement;
        buttons: any;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
    _onDiceRollClick(event: Event): void;
    _onClickButton(event: Event): void;
    submit(button: any): Promise<void>;
    close(): Promise<void | this>;
}
export declare function rollModeToMessageMode(rollMode?: string): string | undefined;
/** ChatMessage.getSpeaker for any actor or token: Foundry handles unsaved ones, fvtt-types only declares stored documents. */
export declare function speakerFor(options: {
    actor?: Actor.Implementation | null;
    token?: TokenDocument.Implementation | Token.Implementation | null;
    scene?: Scene.Implementation | null;
    alias?: string;
}): ChatMessage.SpeakerData;
/** Whether a message mode is one of Foundry 14's (CONFIG.ChatMessage.modes); a legacy roll-mode name is not. */
export declare function isMessageMode(mode: string | undefined): mode is ChatMessage.Mode;
/** A stored or legacy roll mode as a message mode; "roll", "default" and undefined give the core default */
export declare function toMessageMode(mode?: string): string;
export declare function toLegacyRollMode(mode?: string): string;
export declare function bonusDialog(bonusFlags: string[], flagSelector: string, showRoll: boolean, title: string, roll: Roll | undefined, rollType: string, options?: any): Promise<Roll | undefined>;
export declare function getOptionalCountRemainingShortFlag(actor: Actor.Implementation, flag: string, owner?: any): any;
export declare function getOptionalCountRemaining(actor: Actor.Implementation, flag: string, owner?: any): any;
export declare function removeEffectGranting(actor: Actor.Implementation, changeKey: string): Promise<any>;
export declare function hasEffectGranting(actor: Actor.Implementation, key: string, selector: string, owner?: any): {} | null;
export declare function maxCastLevel(actor: Actor.Implementation): any;
export declare const reactionTypes: {
    reaction: {
        prompt: string;
        triggerLabel: string;
    };
    reactiontargeted: {
        prompt: string;
        triggerLabel: string;
    };
    reactionhit: {
        prompt: string;
        triggerLabel: string;
    };
    reactionmissed: {
        prompt: string;
        triggerLabel: string;
    };
    reactioncritical: {
        prompt: string;
        triggerLabel: string;
    };
    reactionfumble: {
        prompt: string;
        triggerLabel: string;
    };
    reactionheal: {
        prompt: string;
        triggerLabel: string;
    };
    reactiondamage: {
        prompt: string;
        triggerLabel: string;
    };
    reactionpreattack: {
        prompt: string;
        triggerLabel: string;
    };
    reactionattacked: {
        prompt: string;
        triggerLabel: string;
    };
    reactionsave: {
        prompt: string;
        triggerLabel: string;
    };
    reactionsavefail: {
        prompt: string;
        triggerLabel: string;
    };
    reactionsavesuccess: {
        prompt: string;
        triggerLabel: string;
    };
    reactionmoved: {
        prompt: string;
        triggerLabel: string;
    };
    reactionopportunity: {
        prompt: string;
        triggerLabel: string;
    };
    reactioncast: {
        prompt: string;
        triggerLabel: string;
    };
};
export declare function reactionPromptFor(triggerType: string): string;
export declare function reactionTriggerLabelFor(triggerType: string): string;
export declare function doReactions(targetRef: TokenOrDocument | string, triggerTokenRef: string | null | undefined, triggeringRoll: Roll | null | undefined, triggerType: string, options?: any): Promise<{
    name?: string;
    uuid?: string;
    ac?: number;
    itemName?: string;
}>;
/** Several creatures' reactions asked of one user in one request (a section each), answered in order */
export declare function askReactionGroup(user: User.Implementation, sections: object[], about: {
    owner?: object;
    label: string;
}): Promise<ReactionResult[]>;
export type ReactionResult = {
    name?: string;
    uuid?: string;
    ac?: number;
    itemName?: string;
    itemUuid?: string;
    offerKey?: string;
    offerKeys?: string[];
    saveRoll?: string;
    saveSucceeded?: boolean;
};
/** A response offer as the reacting client sees it: chosen, its key goes back to the asking client */
export type ResponseOfferChoice = {
    key: string;
    label: string;
    img?: string;
    description?: string;
    badges?: string[];
    reaction?: boolean;
    standingKey?: string;
    canMatter?: boolean;
};
/** The offers a player is shown: those that can't change the outcome only with their Show every bonus offer on */
export declare function offersThatMatter(offers: ResponseOfferChoice[]): ResponseOfferChoice[];
/** The request type a reacting client answers (GMAction registers its handler) */
export declare const REACTIONS_REQUEST = "midi-qol.reactions";
/** Several creatures' reactions in one request (one prompt, a section each) */
export declare const REACTIONS_GROUP_REQUEST = "midi-qol.reactionGroup";
/** A player's Active Defence roll, asked through the request core (GMAction._D20Roll answers it) */
export declare const DEFENCE_REQUEST = "midi-qol.defence";
/** Optional bonuses after a failed save, asked of the actor's player through the request core (GMAction._bonusCheck) */
export declare const BONUS_REQUEST = "midi-qol.bonus";
/** A concentration roll asked of the concentrating creature's player through the request core (GMAction.rollConcentration) */
export declare const CONCENTRATION_REQUEST = "midi-qol.concentration";
export interface ReactionStandingRow {
    standingKey: string;
    label: string;
    choice: StandingChoice;
    askOnly: boolean;
}
/** The reaction prompt's rows by match key (an activity's uuid, an offer's key), with the creature's standing choices */
export declare function reactionStandingRows(actor: Actor.Implementation, activities: Activity[], offers: ResponseOfferChoice[]): {
    rows: Map<string, ReactionStandingRow>;
};
export declare function promptReactions(tokenUuid: string, reactionActivityList: ReactionItemReference[], triggerTokenUuid: string | undefined, reactionFlavor: string, triggerType: string, options?: any): Promise<any>;
export declare function playerFor(target?: TokenOrDocument | null): User | null | undefined;
export declare function playerForActor(actor?: Actor | null): User | undefined;
/**
 * A GM using an item for a creature whose token is on a scene they aren't viewing: other modules' reaction checks
 * (Gambit's Premades), animations and placement only look at the scene being viewed. View that scene first ("viewed"),
 * use it anyway ("use"), or don't ("cancel"); "here" when there is nothing to ask.
 */
export declare function confirmUseOffScene(actor: Actor.Implementation | null | undefined): Promise<"here" | "viewed" | "use" | "cancel">;
export declare function reactionDialog(actor: Actor.Implementation, triggerTokenUuid: string | undefined, reactionActivities: Activity[], rollFlavor: string, triggerType: string, options?: any): Promise<unknown>;
declare const ReactionDialog_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class ReactionDialog extends ReactionDialog_base {
    /** Closed because the GM answered for the player (not the player's own decline). */
    closedForGM?: boolean;
    startTime: number;
    endTime: number;
    countdown: DialogCountdown | undefined;
    timeRemaining: number;
    data: {
        actor: Actor.Implementation;
        /** The reacting token: its name titles the dialog */
        tokenUuid?: string;
        activities: Activity[];
        /** Offers (not whole activities): chosen, the asking client takes them */
        offers?: ResponseOfferChoice[];
        /** Each row's standing choice, by match key */
        standing?: {
            rows: Map<string, ReactionStandingRow>;
        };
        title: string;
        content: HTMLElement;
        callback: () => {};
        close: () => void;
        buttons: any;
        completed: boolean;
        timeout: number;
        timeRemaining: number;
        /** The request's display-only countdown; null: the request has no deadline; undefined: its own (a direct call) */
        countdown?: DialogCountdown | null;
    };
    constructor(data: any);
    static PARTS: {
        dialog: {
            id: string;
            classes: string[];
            template: string;
        };
    };
    _configureRenderParts(options: any): Record<string, import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.HandlebarsTemplatePart>;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    get title(): string;
    _onRender(context: any, options: any): Promise<void>;
    _prepareContext(options: any): Promise<{
        content: HTMLElement;
        entries: {
            standingKey?: string | undefined;
            standingLabel?: string | undefined;
            choice?: StandingChoice | undefined;
            choices?: {
                value: StandingChoice;
                label: string;
            }[] | undefined;
            id: string;
            img: any;
            label: string;
            tooltip: any;
            badges: any;
            exclusive: string | undefined;
            checked: boolean;
        }[];
        skipLabel: string;
        timeRemaining: number;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
    _onClickButton(event: Event): Promise<void | this> | undefined;
    submit(button: any): Promise<void>;
    close(): Promise<void | this>;
}
/** The actor's concentration effect, for `itemRef` (an item, its uuid or its name) if given; undefined if none */
export declare function getConcentrationEffect(actor?: Actor.Implementation | null, itemRef?: Item.Implementation | string): ActiveEffect.Implementation | undefined;
export declare function evalReactionActivationCondition(workflow: Workflow, condition: string | undefined | boolean, target: TokenOrDocument, options?: any): Promise<boolean>;
export declare function evalActivationCondition(workflow: Workflow | undefined, condition: string | undefined | boolean, target?: TokenOrDocument, options?: any): Promise<boolean>;
export declare function typeOrRace(entity: TokenOrDocument | Actor | string): string;
/** An actor's size as dnd5e's actorSizes `numerical` (undefined: none known) */
export declare function sizeRankOf(actor: Actor | null | undefined): number | undefined;
export declare function sizeNumeric(size: string): number | undefined;
export declare function raceOrType(entity: TokenOrDocument | Actor | string): string;
/**
 * The damage types of damage rolls, else of an activity: written to `rollData` (damageTypes, defaultDamageType) when
 * given, else returned.
 */
export declare function collectDamageTypes(damageRolls?: {
    options?: {
        type?: string;
    };
    parts?: string[];
}[], activity?: Activity, rollData?: {
    damageTypes?: {
        [key: string]: boolean;
    };
    defaultDamageType?: {
        [key: string]: boolean;
    };
    [key: string]: any;
}): void | {
    damageTypes: {
        [key: string]: boolean;
    };
    defaultDamageType?: {
        [key: string]: boolean;
    };
};
export declare function createConditionData(data: {
    workflow?: Workflow;
    target?: TokenOrDocument | Actor | string;
    actor?: Actor.Implementation | null;
    item?: Item | string;
    extraData?: any;
    activity?: Activity;
    tokenUuid?: string;
    targetUuid?: string;
    options?: any | undefined;
    token?: TokenOrDocument;
    effect?: ActiveEffect.Implementation;
    /** The creature whose condition this is, when it isn't the one using the activity: a reactor, an effect's bearer */
    self?: TokenOrDocument | Actor.Implementation;
    /** The creature whose use applied the effect the condition is on, when the caller knows it (else `effect`'s origin) */
    origin?: Actor.Implementation;
}): any;
export declare function evalAllConditionsAsync(actorRef: TokenOrDocument | Actor | string | undefined | null, flag: string, conditionData: AnyObject, errorReturn?: any): Promise<any>;
export declare function evalAllConditions(actorRef: TokenOrDocument | Actor | string, flag: string, conditionData: any, errorReturn?: any): any;
/**
 * An actor's magic resistance (advantage) and vulnerability (disadvantage): custom traits, the Magic Resistance feature
 * and midi's flags (`rollAbility` for the ability's own). `conditionData` is created when not given.
 */
export declare function checkMagicResistanceAndVulnerability(actor: Actor.Implementation | undefined | null, rollAbility?: string | null, conditionData?: ReturnType<typeof createConditionData>): Promise<{
    advantage: boolean | undefined;
    disadvantage: boolean | undefined;
    magicResistance: boolean;
    magicVulnerability: boolean;
}>;
export declare function evalCondition(condition: string | number | boolean | undefined, conditionData: any, options?: any): any | Promise<any>;
export declare function computeTemplateShapeDistance(templateDocument: MeasuredTemplateDocument): {
    shape: undefined;
    distance: number;
} | {
    shape: import("fvtt-types/src/types/augments/pixi.mjs").Polygon | import("fvtt-types/src/types/augments/pixi.mjs").Rectangle | import("fvtt-types/src/types/augments/pixi.mjs").Circle;
    distance: number;
};
export declare function notificationNotify(wrapped: any, ...args: any[]): any;
export declare function enableNotifications(enable: boolean): void;
export declare function getStatusName(statusId: string | undefined): string;
export declare function getWoundedStatus(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | CONFIG.StatusEffect | null | undefined;
export declare function getUnconsciousStatus(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | CONFIG.StatusEffect | null | undefined;
export declare function getDeadStatus(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | CONFIG.StatusEffect | null | undefined;
export declare function getVitalityDeadStatus(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | CONFIG.StatusEffect | null | undefined;
export declare function isInCombat(actor: Actor.Implementation): boolean;
/** Spend the action (a facade over the economy ledger's turn window) */
export declare function setActionUsed(actor: Actor.Implementation): Promise<void>;
/** Spend a reaction (a facade over the economy ledger); `active` false closes the window */
export declare function setReactionUsed(actor: Actor.Implementation, active?: boolean): Promise<void>;
/** Spend a bonus action (a facade over the economy ledger) */
export declare function setBonusActionUsed(actor: Actor.Implementation): Promise<void>;
/**
 * The action back: `force` closes the turn window now (a rest, a macro); otherwise its own expiry ends it (turn start,
 * combat end), as the reaction and bonus action markers' do: deleting it here as well races core's expiry, which fails
 * the whole expiry batch. An older world's stored action flag is cleared either way.
 */
export declare function removeActionUsed(actor: Actor.Implementation, force?: boolean): Promise<any>;
export declare function removeReactionUsed(actor: Actor.Implementation, force?: boolean): Promise<void>;
export declare function hasUsedAction(actor: Actor.Implementation): boolean;
export declare function hasUsedReaction(actor: Actor.Implementation): boolean;
/** dnd5e 6.1's No Reactions marker (an empty effect from its effects compendium), by its source or icon */
export declare function hasNoReactionsMarker(actor: Actor.Implementation | null | undefined): boolean;
export declare function hasUsedAnyReaction(actor: Actor.Implementation): boolean;
export declare function setupOptionalBonusResets(): void;
export declare function hasUsedBonusAction(actor: Actor.Implementation): boolean;
export declare function removeBonusActionUsed(actor: Actor.Implementation, force?: boolean): Promise<void>;
/** On the turn events (core's active GM): after DAE and core have had their go at expiring the markers */
export declare function setupMarkerChecks(): void;
export declare function needsReactionCheck(actor: Actor.Implementation): boolean;
export declare function needsAOOCheck(actor: Actor.Implementation): boolean;
export declare function needsBonusActionCheck(actor: Actor.Implementation): boolean;
export declare function asyncHooksCallAll(hook: string, ...args: any[]): Promise<boolean | undefined>;
/**
 * Call a cancellable midi hook with all standard variants:
 * base, .item.uuid, .activity.uuid, and premades equivalents.
 * Returns false if any hook returns false (short-circuits).
 */
export declare function callActivityHooks(activity: {
    uuid: string | null;
    item: {
        uuid: string | null;
    };
}, hookName: string, ...args: any[]): Promise<boolean>;
export declare function asyncHooksCall(hook: string, ...args: any[]): Promise<boolean | undefined>;
/** An AttributionMap (type -> source -> displayName) as AttributionEntry[] */
export declare function attributionMapToArray(map: AttributionMap): AttributionEntry[];
/** Stores a roll's attributions (type -> source -> displayName) on `roll.options.attributions`, for its tooltip */
export declare function addAttribution(roll: Roll, attributions: AttributionMap): void;
/** The localized title for a d20 advantage mode (-1 disadvantage, 0 normal, 1 advantage) */
export declare function getAdvantageModeTitle(mode: number | null | undefined): string;
/**
 * A save roll as the saves section shows it: the roll, prefixed with the ability, skill or tool chosen when the target
 * had a choice. Shared so the card rebuilds it from `message.rolls` rather than storing it.
 */
export declare function renderSaveRollHTML(roll: Roll | undefined): Promise<string>;
/**
 * The attribution info icon for a roll, from the entries `addAttribution` stored on it, so it is made at render time
 * rather than stored on the card.
 */
export declare function renderRollAttributionIcon(roll: Roll | undefined): Promise<string>;
/** The attribution tooltip's HTML for an AttributionMap, with an optional title ("Advantage") */
export declare function renderAttributionTooltip(attributions: AttributionMap, title?: string): Promise<string>;
export declare function midiRenderRoll(roll: Roll): Promise<string>;
export declare function midiRenderAttackRoll(roll: Roll, options?: any): Promise<string>;
export declare function midiRenderDamageRoll(roll: Roll, options?: any): Promise<string>;
export declare function midiRenderOtherDamageRoll(roll: Roll, options?: any): Promise<string>;
export declare function midiRenderBonusDamageRoll(roll: Roll, options?: any): Promise<string>;
export declare function midiRenderFormulaRoll(roll: Roll, options?: any): Promise<string>;
/**
 * A damage section's rolls rendered as one block. Follows dnd5e's `CONFIG.DND5E.aggregateDamageDisplay`:
 * `aggregateDamageRolls` merges the rolls by damage type and each merged roll's `aggregateTerms()` gives its breakdown,
 * so one formula, one total and one icon per damage type.
 */
export declare function midiRenderAggregatedDamageRolls(rolls: Roll[], template: string, options?: any): Promise<string>;
export declare function midiRenderDamageRolls(rolls: Roll[], options?: any): Promise<string>;
export declare function midiRenderOtherDamageRolls(rolls: Roll[], options?: any): Promise<string>;
export declare function midiRenderBonusDamageRolls(rolls: Roll[], options?: any): Promise<string>;
/**
 * The attack roll's tooltip: a chip for every term after the d20 (its value and the label it was rolled with:
 * Strength, Proficiency, Flanking, …, the Roll Bonus with the effects behind it), after whether the d20 had advantage
 * or disadvantage, which alone is coloured (its sources are in the attribution tooltip).
 */
export declare function rollTermChips(roll: Roll, modifiers?: AttackModifier[], reasonIcon?: (m: AttackModifier, cls: string) => string, describeReason?: (m: AttackModifier) => string): string;
export declare function midiRenderTemplateRoll(roll: Roll | undefined, template: string, options?: any): Promise<string>;
export declare function getFlankingEffect(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | null | undefined;
export declare function getFlankedEffect(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | null | undefined;
export declare function getReactionEffect(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | undefined;
export declare function getBonusActionEffect(): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | undefined;
export declare function getChanges(actorOrItem: Actor.Implementation | Item.Implementation, key: string): any[];
/** `forceVision` checks a token without sight as if it had sight, whatever *Force vision when checking* is set to. */
export interface SenseOptions {
    forceVision?: boolean;
}
export declare function canSense(tokenEntity: TokenOrDocument | string, targetEntity: TokenOrDocument | string, validModes?: Array<string>, options?: SenseOptions): boolean;
export declare function canSenseModes(tokenEntity: TokenOrDocument | string, targetEntity: TokenOrDocument | string, validModes?: Array<string>, options?: SenseOptions): Array<string>;
export declare function setupCheckVision(): void;
export declare function _canSenseModes(token: Token.Implementation, target: Token.Implementation, validModesParam?: Array<string>, options?: SenseOptions): Array<string>;
/**
 * Whether the observer could see any of these points: its sight detection modes (darkvision, light, see invisibility,
 * blindsight...) and vision-providing lights, as for a token there, but with nothing there, so a hiding or invisible
 * creature at the point doesn't matter. Darkness it can't see through blocks it; so do walls. A token without sight
 * sees everything (midi's rule) unless Force vision when checking (optionalRules.invisVision) is on.
 */
export declare function canSeePoints(observerRef: TokenOrDocument, points: Array<{
    x: number;
    y: number;
    elevation?: number;
}>, options?: {
    level?: string;
    modes?: string[];
}): boolean;
/** The detection modes that are sight (and blindsight, which midi counts as sight) */
export declare function sightModeIds(): string[];
/** Legacy (MidiQOL.tokenForActor): the actor's drawn canvas Token. midi's code uses tokenOf(tokenFor(actor)) */
export declare function tokenForActor(actor: Actor.Implementation | string | undefined | null): Token.Implementation | undefined;
export declare function doConcentrationCheck(actor: Actor.Implementation, saveDC: number): Promise<any>;
export declare function displayDSNForRoll(rolls?: Roll | Roll[], rollType?: string, defaultRollMode?: string, saveDisplay?: string, actor?: Actor.Implementation | null): Promise<void>;
export declare function DSNMarkDiceDisplayed(rolls: Roll | Roll[]): void;
export declare function isReactionItem(item?: Item.Implementation): boolean;
export declare function getCriticalDamage(): string;
/**
 * Whether a token can be a target. An object's stand-in (hidden, standing in for a door or tile)
 * counts for an explicit target list (`standIns`: the user's targets, a use's targets) and for a use that can target
 * objects (`activity`: its target affects objects, or an attack under the attack-objects rule); not for a scan with
 * neither (nearby creatures, flanking, another module's aura), so it isn't picked up as a creature.
 *   MidiQOL.isTargetable(token, { activity })
 */
export declare function isValidTarget(target: TokenOrDocument, { standIns, activity }?: {
    standIns?: boolean;
    activity?: Activity;
}): boolean;
export declare function validRollAbility(rollType: string, ability: string): string | undefined;
export declare function hasWallBlockingCondition(target: TokenOrDocument): boolean;
export declare function getActor(actorRef?: Actor.Implementation | TokenOrDocument | string | null): Actor.Implementation | undefined | null;
/** Legacy (MidiQOL.getTokenDocument): midi's code uses tokenFor */
export declare function getTokenDocument(tokenRef?: Actor.Implementation | TokenOrDocument | string | null): TokenDocument.Implementation | undefined;
/** Legacy (MidiQOL.getToken): a canvas Token as given, else tokenOf(tokenFor(ref)), which midi's code uses */
export declare function getToken(tokenRef?: Actor.Implementation | TokenOrDocument | string | null): Token.Implementation | undefined;
export declare function getPlaceable(tokenRef?: Actor.Implementation | TokenOrDocument | string | foundry.canvas.placeables.PlaceableObject | undefined): foundry.canvas.placeables.PlaceableObject | undefined | null;
export declare function calcTokenCover(attacker: TokenOrDocument, target: TokenOrDocument, origin?: CoverPosition): number;
/** A token's image on midi's target lists: its actor's portrait for a character with Use Player Portrait; a video as a still */
export declare function tokenPortrait(document: TokenDocument.Implementation): Promise<string>;
/** A still of a video, from Foundry's cache of the thumbnails it made */
export declare function videoThumbnail(src: string): Promise<string>;
export declare function getTokenName(entity?: TokenOrDocument | null): string;
export declare function getTokenNameExact(entity?: TokenOrDocument): string | undefined;
/** fvtt-types' BaseGrid#measurePath accepts nothing: measure with the core grid class the grid is */
export declare function measureGridPath(grid: foundry.grid.BaseGrid, waypoints: Canvas.Point[]): foundry.grid.BaseGrid.MeasurePathResult | undefined;
/** canvas.grid behaving as a SquareGrid, for griddedGridless measurement on gridless scenes */
export declare function createSquareGridProxy(): foundry.grid.BaseGrid;
export declare function getActivityAutoTargetAction(activity?: Activity): string;
export declare function getAoETargetType(activity: Activity): string;
export declare function activityHasAutoPlaceTemplate(activity: Activity): boolean;
/**
 * Whether a use of the activity targets its user: its target is Self, or it has no target and no area, a range of
 * Self, and is a utility or healing activity. dnd5e's SRD gives such spells (Mirror Image, Blur, False Life) no
 * target at all. An attack, save or damage activity with a range of Self is left alone: it is for the creature just
 * hit (Divine Smite, Searing Smite, Ensnaring Strike).
 */
export declare function activityTargetsSelf(activity: Activity | undefined | null): boolean;
export declare function activityHasEmanationNoTemplate(activity: Activity): boolean;
/** Add bonusRoll to roll. Dice-free rolls are evaluated here; rolls with dice must already be rolled (see addRollToAsync). */
export declare function addRollTo(roll: Roll, bonusRoll: Roll | Roll.Evaluated<Roll.Any>): Roll;
/** Add bonusRoll to roll, rolling either one first if it has not been evaluated. */
export declare function addRollToAsync(roll: Roll, bonusRoll: Roll | Roll.Evaluated<Roll.Any>): Promise<Roll>;
export declare function chooseEffect({ actor, token, item, workflow, options }: {
    actor: Actor.Implementation;
    token: Token.Implementation;
    item: Item.Implementation;
    workflow: Workflow;
    options?: {
        chooseAll?: boolean;
        timeout?: number;
    };
}): Promise<false | (ActiveEffect.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> & ActiveEffect<any>) | undefined>;
export declare function canSee(tokenEntity: TokenOrDocument, targetEntity: TokenOrDocument, options?: SenseOptions): boolean;
export declare function sumRolls(rolls?: Array<Roll> | undefined, countHealing?: "ignore" | "negative" | "positive" | "negativeIgnoreTemp" | "positiveIgnoreTemp"): number;
export declare const updatesCache: {};
/** Drop template indentation. One space, not none, so inline elements aren't run together. */
export declare const compactHTML: (html: string) => string;
/** Compact midi's card markup. Idempotent. The item description is authored prose, so left alone. */
export declare function compactCardContent(content: string): string;
/** Queue changes for a card's next write: only what changes the card or its queued changes */
export declare function queueUpdate(document: ChatMessage.Implementation, updates: ChatMessage.UpdateData): void;
/**
 * Write `updates` and the card's queued changes. A workflow queues its card's changes while a state runs and writes them
 * once (Workflow#performThrottledUpdate).
 */
export declare function throttledUpdate(document: ChatMessage.Implementation, updates: ChatMessage.UpdateData): Promise<ChatMessage<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.Any | undefined>;
/**
 * A card about to be deleted, by any client-side delete (ChatMessageMidi._preDeleteOperation): its write in flight lands
 * first, its queued writes are dropped and no new ones sent
 */
export declare function settleCardWrites(uuid: string): Promise<void>;
/** The card is gone: stop holding writes for it */
export declare function forgetDeletingCard(uuid: string): void;
export declare function getUpdatesCache(uuid: string | undefined | null): any;
export declare function addUpdatesCache(uuid: string | undefined | null, updates: any): void;
export declare function clearUpdatesCache(uuid: string | undefined | null): void;
/** A card as it will be once its queued changes are written: the stored card when none are queued */
export declare function getCachedDocument(uuid: string | undefined | null): ChatMessage<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined;
export declare function isEffectExpired(effect: ActiveEffect.Implementation): boolean;
/**
 * End effects by a special duration (or another midi expiry): each goes to DAE's expireEffect, which deletes it or
 * suppresses it (disabled, kept) as its Expiry Mode and DAE's Special Duration Expiry Action say.
 */
export declare function expireEffects(actor: Actor.Implementation, effects: ActiveEffect.Implementation[], options: any): Promise<any>;
/** Remove effects: applied effects and enchantments are deleted, an item's own (transfer) effects disabled. */
export declare function deleteAppliedEffects(actor: Actor.Implementation, effects: ActiveEffect.Implementation[], options?: Record<string, unknown>): Promise<{
    deleted: string[];
    disabled: ActiveEffect[];
    itemEffects: ActiveEffect[];
}>;
export declare function processConcentrationRequestMessage(message: ChatMessage.Implementation, _html: HTMLElement, _data: unknown): Promise<void>;
export declare function setRollOperatorEvaluated(roll: Roll): Roll<import("fvtt-types/utils").EmptyObject> | undefined;
export declare function doSyncRoll(roll: Roll, source: string | undefined): Roll.Evaluated<Roll<import("fvtt-types/utils").EmptyObject>>;
/** A roll's total worked out again after its dice results were changed in place */
export declare function refreshRollTotal<T extends Roll>(roll: T): T;
export declare function addDependent(document: foundry.abstract.Document.Any, dependent: foundry.abstract.Document.Any): Promise<any>;
export declare function addConcentrationDependent(actorRef: TokenOrDocument | Actor.Implementation | string, dependent: foundry.abstract.Document.Any, item?: Item.Implementation): Promise<any>;
export declare function getAppliedEffects(actor: Actor.Implementation | null | undefined, { includeEnchantments }: {
    includeEnchantments: boolean;
}): ActiveEffect.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
export declare function getCEEffectByName(name: string): ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | null | undefined;
export declare function CEAddEffectWith(options: {
    uuid: string | null | undefined;
    effectName?: string;
    effectId?: string;
    origin?: any;
    effectData?: any;
    overlay: boolean;
}): Promise<ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[] | undefined>;
export declare function CERemoveEffect(options: {
    effectName: string;
    uuid: string | null | undefined;
    effectId?: string;
    origin?: string | null;
}): Promise<void | undefined>;
export declare function CEToggleEffect(options: {
    effectName?: string;
    uuid: string;
    effectId?: string;
    origin?: string | null;
    overlay?: boolean;
}): Promise<void | undefined>;
export declare function CEHasEffectApplied(options: {
    effectName: string;
    uuid: string | null | undefined;
    effectId?: string;
    origin?: string;
}): boolean;
export declare function getActivityDefaultDamageType(workflow: Workflow): string;
export declare function activityHasAreaTarget(activity?: Activity): boolean;
/**
 * The areas placed, of what expectedTemplateCount counts: dnd5e places a spell's several areas (a wall's panels) as one
 * region with a shape each.
 */
export declare function placedTemplateCount(uuids?: readonly string[]): number;
/** The templates a use of the activity places by hand: none when it has no area or places its own */
export declare function expectedTemplateCount(activity?: Activity): number;
export interface ConvertedDuration {
    type: "turns" | "seconds" | "none";
    seconds: number | undefined;
    rounds: number | undefined;
    turns: number | undefined;
}
/** An activity/item duration as an effect duration: seconds for world time, rounds or turns for combat */
export declare function convertDuration(durationData: {
    units: string;
    value: number;
} | undefined, inCombat: boolean): ConvertedDuration;
export declare function getSaveRollModeFor(abilityId: string): "public" | "gm" | "blind";
export declare function getCheckRollModeFor(abilityId: string): "public" | "gm" | "blind";
/** Whether `action`'s keybinding (midi-qol's by default, or another namespace's such as dnd5e's) is held for `event`. */
export declare function areMidiKeysPressed(event: AugmentedEvent | undefined, action: string, namespace?: string): boolean;
/** `filter`: which of the creatures in range it may take (the activity's target condition) */
export declare function setRangedTargets(tokenToUse: Token.Implementation, targetDetails: Activity["target"], filter?: (token: TokenOrDocument) => boolean): boolean;
export declare function updateUserTargets(targetIds: (string | null | undefined)[]): void;
/** Set by libWrapper patches in patching.ts around user-initiated targeting actions. */
export declare let _userInitiatedTarget: boolean;
export declare function setUserInitiatedTarget(value: boolean): void;
export declare function clearTargetSave(): void;
/** From the targetToken hook: a hand retarget (click, right-click, box select) discards the saved targets */
export declare function onUserManualTarget(user: User): void;
export declare function getItemFromEffectOrigin(origin: string, alreadyVisited?: string[]): Item.Implementation | undefined;
export interface EqualOp {
    type: "equal";
    text: string;
}
export interface InsertOp {
    type: "insert";
    text: string;
}
export interface DeleteOp {
    type: "delete";
    text: string;
}
export interface ReplaceOp {
    type: "replace";
    text: string;
    from: string;
}
export type DiffOp = EqualOp | InsertOp | DeleteOp | ReplaceOp;
export interface DiffOptions {
    ignoreWhitespace?: boolean;
    ignoreNewlines?: boolean;
}
export declare function diffStringsFull(a: string, b: string, options?: DiffOptions): DiffOp[];
export declare function coalesceOps(ops: DiffOp[]): DiffOp[];
export declare function getTargetDescriptor<T extends DND5ETargetDescriptor>(uuid: string, targetDescriptors: Array<T> | undefined): T | undefined;
export declare const throttledScrollBottom: () => void;
/** Runs `fn` after midi's earlier fixed-id effect changes for the actor (concurrent ones fail). `fn` must not queue for the same actor. */
export declare function queueActorEffects<T>(actor: Actor.Implementation, fn: () => Promise<T>): Promise<T>;
export declare function trackPendingDeletes(): void;
/** Deletes the actor's effect `id` if present; another caller deleting it first counts as done. */
export declare function deleteEffectIfPresent(actor: Actor.Implementation, id: string | null): Promise<void>;
/** Creates an effect keeping its fixed id; another caller creating it first counts as done. */
export declare function createEffectWithId(actor: Actor.Implementation, data: ActiveEffect.CreateData, options?: {
    midiLedger?: boolean;
}): Promise<void>;
/** actor.toggleStatusEffect, queued; losing a race with another module counts as done. */
export declare function toggleStatus(actor: Actor.Implementation | null | undefined, statusId: string, options?: Actor.ToggleStatusEffectOptions): Promise<ActiveEffect.Implementation | boolean | undefined>;
/**
 * Apply a status to an actor as the condition itself (the document the token HUD creates), not an effect carrying it.
 * `specialDuration` adds to the status's own; `prepare` sets the rest (origin, dependency). A creature that already
 * has the status keeps it.
 */
export declare function applyStatusCondition(actor: Actor.Implementation | null | undefined, statusId: string, { specialDuration, prepare }?: {
    specialDuration?: string[];
    prepare?: (effectData: ActiveEffect.CreateData) => void;
}): Promise<void>;
/**
 * The use's targets as the message's targets (dnd5e's TargetsField descriptors), so dnd5e's use and rolls describe the
 * use's targets rather than reading the player's (automated uses don't write game.user.targets). Targets the
 * caller put in the message stay.
 */
export declare function setMessageTargets<M extends object>(message: M, workflow: {
    targets?: TokenDocumentSet;
} | undefined): M;
export {};
