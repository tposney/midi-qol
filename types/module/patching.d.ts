import type { PromptResponses } from "./lib/promptCosts.js";
import type { IncomingRequest } from "./lib/requests.js";
import { MidiOptions } from "./utils.js";
import { PreComputedAdvantage } from "./apps/MidiRollChoiceDialog.js";
import { Activity, ActivityUseConfiguration, BasicRollConfig, RollDialogConfig, RollMessageConfig, RollProcessConfig } from "../globals.js";
import { RollModifierTracker } from "./lib/RollModifierTracker.js";
export declare const skipConcentrationActorUuids: Set<string | null>;
/**
 * The one-at-a-time semaphore midi runs an actor's wounded, unconscious and dead status work through; created when first asked for.
 * @param actorUuid the actor's uuid
 */
export declare function getActorWoundedSemaphore(actorUuid: string | null): foundry.utils.Semaphore;
/**
 * Resolves once midi's status work for the actor on this client is done: the wounded, unconscious and dead changes its
 * HP updates started (they run after the update resolves, on the active GM) and its queued fixed-id effect changes.
 * For a caller changing the actor's effects right after an HP change (a reset deleting every effect), which otherwise
 * races midi removing unconscious (MidiQOL.actorEffectsSettled).
 * @param actor the actor waited for; without one it resolves at once
 */
export declare function actorEffectsSettled(actor: Actor.Implementation | null | undefined): Promise<void>;
/** Throw a roll's dice as dnd5e evaluates it. `config`: the roll's process configuration, as its post-configuration hook reports it. */
export declare function throwDiceFor(config: object, show: (rolls: Roll[]) => Promise<void>): void;
export declare function initPatching(): void;
export declare function readyPatching(): void;
export declare let visionPatching: () => void;
export declare let itemPatching: () => void;
export declare let actorAbilityRollPatching: () => void;
/**
 * Wounded/dead status from the actor's current HP and vitality. The caller must hold the actor's semaphore
 * (getActorWoundedSemaphore).
 * @param actor the actor whose statuses are brought up to date
 */
export declare function processWoundedStatus(actor: Actor.Implementation): Promise<void>;
/** An activity's own save or check bonus as a roll's parts, as dnd5e's card buttons add it */
export declare function activityBonusRoll(activity: Activity | undefined, type: "save" | "check"): BasicRollConfig | undefined;
export interface Options {
    advantage: boolean | undefined;
    disadvantage: boolean | undefined;
    fastForward: boolean | undefined;
    fastForwardSet: boolean | undefined;
    parts: [] | undefined;
    chatMessage: boolean | undefined;
    rollToggle: boolean | undefined;
    other: boolean | undefined;
    autoRollAttack: boolean | undefined;
    autoRollDamage: boolean | undefined;
    fastForwardAttack: boolean | undefined;
    fastForwardDamage: boolean | undefined;
    fastForwardAbility: boolean | undefined;
    isMagicSave?: boolean;
    saveItemUuid?: string;
    saveItem?: Item;
    item?: Item;
    itemUuid?: string;
    simulate?: boolean;
    target?: number;
    rollType?: string;
}
export declare const defaultRollOptions: Options;
export declare function bonusCheck(actor: Actor.Implementation, result: Roll, category: string, detail?: string, messageData?: any, prompt?: {
    request?: IncomingRequest;
    withinRequest?: IncomingRequest;
    alsoFail?: boolean;
    responses?: PromptResponses;
    rollConfig?: {
        config: object;
        dialog: object;
        message: object;
    };
    /** A failed save's bonuses asked with its reactions: what the asking client dropped; `applied.reaction` is set when one costing the reaction was applied */
    told?: {
        droppedBonuses?: unknown;
        reactionSpent?: unknown;
    };
    applied?: {
        reaction?: boolean;
    };
}): Promise<Roll>;
export declare function addDiceTermModifiers(): void;
export declare function averageDice(roll: Roll): Roll<import("fvtt-types/utils").EmptyObject>;
export declare function rollSavingThrow(this: Actor.Implementation, wrapped: any, config?: RollProcessConfig, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>;
export declare function rollToolCheck(this: Actor.Implementation, wrapped: any, config?: RollProcessConfig, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>;
export declare function deathSaveHook(rolls: Roll[], { subject: actor }: {
    subject: Actor.Implementation;
}): void;
/** Three failed death saves (rolled, or from damage at 0 HP): midi's dead status replaces unconscious. */
export declare function applyFailedDeathSaves(actor: Actor.Implementation): Promise<void>;
/** Undoes applyFailedDeathSaves: the dead status goes and midi's usual 0 HP handling (unconscious) applies again. */
export declare function revertFailedDeathSaves(actor: Actor.Implementation): Promise<void>;
/**
 * Advantage and disadvantage for an ability save or check, from midi's flags (the actor's and the caster's `grants`),
 * dnd5e's roll modes, magic resistance for a magic save, and the roll modifier contributors.
 * @param actor the actor rolling
 * @param rollType "save" or "check"
 * @param abilityId the ability rolled
 * @param options the roll's midiOptions: `workflow` supplies the caster and the save item's school; `isMagicSave` checks magic resistance
 * @param tracker added to; a new one when not given
 * @param rollKind "concentration" adds the concentration flags and roll mode
 * @returns the tracker, and whether magic resistance or vulnerability applied
 */
export declare function computeAbilityAdvantage(actor: Actor.Implementation, rollType: string, abilityId: string, options: MidiOptions, tracker?: RollModifierTracker, rollKind?: string): Promise<{
    tracker: RollModifierTracker;
    magicResistance: boolean;
    magicVulnerability: boolean;
}>;
/**
 * The ability a check activity rolls each of its skills or tools with, as dnd5e's check buttons do (the activity's own,
 * else the skill's or tool's), with "spellcasting" resolved for the actor.
 */
export declare function checkActivityAbilities(activity: Activity | undefined, actor: Actor.Implementation | undefined | null): ((id: string) => string | undefined) | undefined;
/**
 * Advantage per ability, skill or tool id (`rollType` "save", "check", "skill" or "tool"): each a RollModifierTracker
 * with the advantage and the fail/success/max/min modifiers.
 */
export declare function buildPreComputedAdvantageMap(actor: Actor.Implementation, rollType: string, rollIds: string[], options: MidiOptions, ability?: string | ((id: string) => string | undefined)): Promise<Record<string, PreComputedAdvantage>>;
/**
 * Advantage and disadvantage for a skill check, from midi's skill flags and those of the ability it is rolled with (the
 * actor's and the caster's `grants`), dnd5e's roll modes, and the roll modifier contributors.
 * @param actor the actor rolling
 * @param skillId the skill rolled
 * @param options the roll's midiOptions: `workflow` supplies the caster
 * @param tracker added to; a new one when not given
 * @param ability the ability rolled with, when not the skill's own
 */
export declare function computeSkillAdvantage(actor: Actor.Implementation, skillId: string, options: MidiOptions, tracker?: RollModifierTracker, ability?: string): Promise<RollModifierTracker>;
/**
 * Advantage and disadvantage for a tool check, from midi's tool flags and those of the ability it is rolled with (the
 * actor's and the caster's `grants`), dnd5e's roll modes, and the roll modifier contributors.
 * @param actor the actor rolling
 * @param toolId the tool rolled
 * @param abilityId the ability rolled with
 * @param options the roll's midiOptions: `workflow` supplies the caster
 * @param tracker added to; a new one when not given
 */
export declare function computeToolAdvantage(actor: Actor.Implementation, toolId: string, abilityId: string, options: MidiOptions, tracker?: RollModifierTracker): Promise<RollModifierTracker>;
export declare function _prepareDerivedData(this: Actor.Implementation, wrapped: any, ...args: any[]): void;
export declare function actorPrepareData(this: Actor.Implementation, wrapped: any): void;
export declare function objectPrepareData(this: foundry.abstract.Document.Any, wrapped: () => void): void;
export declare function itemPrepareData(this: Item.Implementation, wrapped: any): void;
/**
 * The Incapacitated special duration: once the actor is incapacitated (the condition, one that brings it, or 0 hit
 * points) its effects with it end, and so do such enchantments on its items (an enchantment is its item's, not one of
 * the actor's applied effects)
 */
export declare function incapacitatedExpiry(actor: Actor.Implementation): Promise<void>;
/**
 * processWoundedStatus under the actor's semaphore (serialised with actorOnUpdate).
 * @deprecated Use processWoundedStatus directly for new code.
 */
export declare function checkWounded(actor: Actor.Implementation, _update: Actor.UpdateData, _options: Actor.Database.OnUpdateOptions, _user: string, _vitalityValue?: number): Promise<void>;
/**
 * The actor's combatants in the viewed combat. Looked up by the actor, never by its id: unlinked copies of one NPC
 * share an id, and Foundry looks an unlinked actor up by its token.
 */
export declare function actorCombatants(actor: Actor.Implementation): Combatant.Implementation[];
export declare function challengeConcentration(this: Actor.Implementation, wrapped: any, { dc, ability }?: {
    dc?: number | undefined;
    ability?: null | undefined;
}): Promise<any>;
export declare function checkDeleteTemplate(templateDocument: MeasuredTemplateDocument | RegionDocument.Implementation, options: any, user: string): Promise<void>;
export declare function doItemUse(this: Item.Implementation, wrapped: any, config?: ActivityUseConfiguration & {
    chooseActivity?: boolean;
}, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>;
export declare function processTraits(actor: Actor.Implementation): void;
