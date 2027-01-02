import { Activity, ActivityUseConfiguration, RollMessageConfig, TokenOrDocument } from "../../globals.js";
import { Workflow } from "../Workflow.js";
import { TargetConfirmationOptions, type TargetPick } from "../apps/TargetConfirmation.js";
import type { IncomingRequest } from "../lib/requests.js";
import { MidiOptions } from "../utils.js";
import Token = foundry.canvas.placeables.Token;
export declare function attachTokenOptions(selected: string): {
    value: string;
    label: string;
    selected: boolean;
}[];
export declare function templateOriginOptions(selected: string): {
    value: string;
    label: string;
    selected: boolean;
}[];
/** Whether the enforceSingleWeaponTarget setting applies to the activity: never to an area, emanation or explicit count. */
export declare function shouldEnforceSingleTarget(activity: Activity): boolean;
export declare function removeFlanking(actor: Actor.Implementation): Promise<void>;
export declare function setDamageRollMinTerms(rolls?: Roll[]): void;
export declare function doActivityReactions(activity: Activity, workflow: Workflow): Promise<{
    name?: string;
    uuid?: string;
    ac?: number;
}[]>;
export declare function preActivityConsumptionHook(activity: Activity, usageConfig: ActivityUseConfiguration, messageConfig: RollMessageConfig): boolean;
export declare function activityConsumptionHook(activity: Activity, usageConfig: ActivityUseConfiguration, messageConfig: RollMessageConfig, updates: unknown): boolean;
/**
 * Whether an activity's target count is a formula (not a plain number or blank), so target confirmation waits until
 * after the consumption dialog. Read from `_source` (the activity's when `target.override`, else the item's):
 * prepareFinalData has already evaluated the formula.
 */
export declare function activityHasScaledTargetCount(activity: Activity): boolean;
/**
 * Whether a use of the activity asks the player to confirm its targets: the use's `targetConfirmation`, the activity's
 * own setting, else the Target Confirmation settings checked against the use's targets.
 * @param activity the activity being used
 * @param options the use's midiOptions: its `workflowOptions` and `targetsToUse` (else the user's targets are read)
 */
export declare function requiresTargetConfirmation(activity: Activity, options: MidiOptions): boolean;
export declare function preTemplateTargets(activity: Activity, options: MidiOptions): Promise<boolean>;
export declare function postTemplateConfirmTargets(activity: Activity, options: MidiOptions, workflow: Workflow): Promise<boolean>;
/**
 * Shows the Target Confirmation dialog for the activity, with the token targeting tool active and the actor's sheet
 * minimised, and waits for it to close. Returns true when the targets are confirmed.
 * @param activity the activity being used
 * @param options the dialog's options, with the use's `workflowOptions`
 */
export declare function resolveTargetConfirmation(activity: Activity, options?: TargetConfirmationOptions): Promise<boolean>;
/**
 * The tokens picked for `pick` in the Target Confirmation dialog (uuids), the user's own targets put back after; null
 * when cancelled. On an asked client `request` is the request it answers.
 */
export declare function pickTargets(pick: TargetPick, request?: IncomingRequest): Promise<string[] | null>;
/** Post the item's card, as dnd5e's own "display card" does. */
export declare function showItemInfo(this: Item.Implementation): Promise<ChatMessage.Implementation | undefined>;
export declare function isAoETargetable(targetToken: TokenOrDocument, options?: {
    selfToken?: TokenOrDocument | string | null | undefined;
    ignoreSelf?: boolean;
    AoETargetType?: string;
    autoTarget?: string;
}): boolean;
/**
 * midi's flags for an activity template region: the marker `isTemplateRegion` tests, the caster token and, with
 * `constrainTemplatePlacement`, the range limit `preCreateRegion` enforces. The same for a region placed interactively
 * (`dnd5e.createMeasuredTemplate`) or by `createActivityTemplateRegions`.
 */
export declare function midiTemplateFlags(activity: any): Record<string, unknown>;
type Band = {
    bottom: number;
    top: number | null;
    topInclusive: boolean;
};
/**
 * An area's band before it is kept within its level, and the height its lines of effect start from (flags.midi-qol.reach):
 * what a creature on another level, or behind a floor inside the level, is measured against.
 */
type Reach = {
    bottom: number;
    top: number | null;
    from: number;
};
/** How far a sphere or emanation reaches, for the exact test inside its band (flags.midi-qol.area). */
export type AreaReach = {
    kind: "sphere";
    radius: number;
    centre: number;
} | {
    kind: "emanation";
    radius: number;
    feet: number;
    head: number;
};
/**
 * The elevation band (kept within the level) and reach of an activity's template region, for the region data; undefined
 * for a flat area. `tokenId` is the token the area follows or emanates from, else its caster's.
 */
export declare function templateElevation(activity: any, shape: any, levelId?: string, tokenId?: string): {
    elevation: Band;
    area?: AreaReach;
    reach: Reach;
} | undefined;
/** An elevation another module gave a template region, kept within its level. */
export declare function clampTemplateElevation(elevation: Band, levelId?: string): Band;
/** The band of a midi-banded region that follows a token, from the token as it is now, kept within its level. */
export declare function attachedRegionBand(region: RegionDocument.Implementation): {
    elevation: Band;
    area?: AreaReach;
    reach: Reach;
} | undefined;
/**
 * Line of effect through floors: the straight line from the area's origin to the middle of the token's space must not
 * pass through a surface that stops movement (as walls count as total cover only when they stop movement), in the
 * area's level or the token's. An opening in a floor lets it through. True when the scene has no such surfaces.
 */
export declare function lineOfEffectClear(region: RegionDocument.Implementation, token: TokenDocument.Implementation): boolean;
/**
 * Whether an area reaches a token: within the area's band or, on another level, its reach (only where the scene's floors
 * have openings), within a sphere's or emanation's true reach, and with a clear line of effect through any floors.
 * The 2D shape and walls are tested separately.
 */
export declare function areaReachesToken(region: RegionDocument.Implementation, token: TokenOrDocument): boolean;
/**
 * Creatures on other levels that an activity's areas reach through openings in the floors. Core doesn't draw tokens on
 * a level other than the one viewed, so they can't be the user's targets: they are added to the workflow's.
 */
export declare function computeOffLevelTemplateTargets(activity: Activity | undefined, templates: (RegionDocument.Implementation | string)[]): TokenDocument.Implementation[];
/**
 * Whether a token in an area's shape and band is within the area's reach in 3D: a sphere's from its centre, an
 * emanation's from its token's space. Only height is limited: a token level with the centre is inside wherever the 2D
 * shape includes it, so grid-based shapes keep their corner squares.
 */
export declare function withinAreaReach(region: RegionDocument.Implementation, token: TokenDocument.Implementation): boolean;
/**
 * Whether a region is a template: one midi marked when an activity placed it, or one created
 * through Foundry's MeasuredTemplate compatibility layer. `flags.dnd5e.activity` is not a test —
 * dnd5e sets it on any region that belongs to an activity.
 */
export declare function isTemplateRegion(region: unknown): boolean;
/**
 * Creates template Regions for an activity at known positions, without the placement UI (TrapWorkflow, auto-placed
 * templates): dnd5e's `TemplatePlacement.fromActivity` only places interactively. The region data mirrors what
 * fromActivity builds, so the result is indistinguishable from a hand-placed one. Sizes go through dnd5e's
 * `convertLength`, from the activity's units to the scene's, then to pixels.
 */
export declare function createActivityTemplateRegions(activity: any, placements: {
    x: number;
    y: number;
    direction?: number;
    token?: TokenDocument.Implementation;
    centred?: boolean;
}[], extraFlags?: Record<string, unknown>): Promise<RegionDocument.Stored[]>;
/**
 * The tokens inside the templates, as `computeTargetsFromTemplates`, made the user's targets.
 * @param templates the templates: placeables, documents, Regions or UUIDs
 * @param selfTokenRef the using creature's token, for dispositions and `ignoreSelf`
 * @param ignoreSelf leave out the self token
 * @param AoETargetType which dispositions count, relative to the self token ("any", "ally", "enemy", "notAlly"...)
 * @param autoTarget the Auto target action; default midi's setting
 */
export declare function selectTargetsFromTemplates(templates: (foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument | RegionDocument.Implementation | string)[], selfTokenRef?: TokenOrDocument | string | null | undefined, ignoreSelf?: boolean, AoETargetType?: string, autoTarget?: string): Token.Implementation[];
/**
 * The tokens an activity's templates target, by the activity's own settings: auto-target action,
 * AoE target type, "-self" and target count. Undefined when the activity does not auto-target.
 */
export declare function computeActivityTemplateTargets(activity: Activity | undefined, templates: Parameters<typeof computeTargetsFromTemplates>[0]): Token.Implementation[] | undefined;
/**
 * The tokens inside a template (a MeasuredTemplate placeable or document, a RegionDocument, or a UUID), without
 * setting game.user.targets; Region-based (testPoint) when there is no placeable. Handles WalledTemplates and
 * VolumetricTemplates; the latter's computeRegion3d may change game.user.targets, but the returned array is the result.
 */
export declare function computeTargetsFromTemplate(template: foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument | RegionDocument.Implementation | string, selfTokenRef?: TokenOrDocument | string | null | undefined, ignoreSelf?: boolean, AoETargetType?: string, autoTarget?: string): Token.Implementation[];
/**
 * The point a Region's area spreads from, for wall and cover checks. Not every shape has x/y: an emanation keeps
 * its position on its base token (dnd5e 6's self-centred areas), a polygon in its points; reading them as 0 measured
 * from the scene's corner.
 */
export declare function regionShapeOrigin(regionDoc: RegionDocument.Implementation): {
    x: number;
    y: number;
} | undefined;
/**
 * Where an area spreads from, for the cover of a save against it: its shape's origin, at the height its lines of effect
 * start from (a sphere's centre, the middle of the caster's space for an area that starts from its caster, the base of
 * a cylinder or cube). A cube that starts from its caster has the caster on one of its faces: none, the caster is the
 * origin.
 */
export declare function regionCoverOrigin(region: RegionDocument.Implementation, activity?: Activity): {
    x: number;
    y: number;
    elevation: number;
} | undefined;
/** midi's part in area targeting: its own test, its adapter for Levels Volumetric Templates, and the cone's point as a rule */
export declare function registerAreaTargetContributors(): void;
/**
 * The valid target tokens inside any of the templates, without changing the user's targets.
 * @param templates the templates: placeables, documents, Regions or UUIDs
 * @param selfTokenRef the using creature's token, for dispositions and `ignoreSelf`
 * @param ignoreSelf leave out the self token
 * @param AoETargetType which dispositions count, relative to the self token ("any", "ally", "enemy", "notAlly"...)
 * @param autoTarget the Auto target action (walls block, ignore defeated or incapacitated); default midi's setting
 */
export declare function computeTargetsFromTemplates(templates: (foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument | RegionDocument.Implementation | string)[], selfTokenRef?: TokenOrDocument | string | null | undefined, ignoreSelf?: boolean, AoETargetType?: string, autoTarget?: string): Token.Implementation[];
/** The selected tokens in the scene, else the user's character's tokens. */
export declare function getSceneTargets(): Token.Implementation[];
export {};
