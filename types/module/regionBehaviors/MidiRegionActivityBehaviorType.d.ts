import type { ChoiceValue } from "../lib/choices.js";
import { V14RegionDocument } from "../../globals.js";
type MovementPoint = {
    x?: number;
    y?: number;
    elevation?: number;
    action?: string;
    width?: number;
    height?: number;
};
interface MovementData {
    origin: MovementPoint;
    passed: {
        waypoints: MovementPoint[];
    };
}
/**
 * `midi-qol.regionActivity`: what an area does to the tokens entering or leaving it, or on their turns in it. Once its
 * filters pass (who it affects, reach, line of effect) it raises the area's event for the rules of the activity that
 * placed it (`engine`; lib/entries/areaEvents.ts), then runs its own `rules`: the uses midi itself gives an area (an
 * over-time activity's, a barrier's side), each { trigger, action: "useActivity", targetUuid }. Effects applied while
 * inside are dnd5e's `applyActiveEffect` behaviour, created alongside (see `attachRegionActivityBehavior`).
 *
 * A region placed before areas had rules has neither `engine` nor anything but `rules`, effects among them.
 */
export declare class MidiRegionActivityBehaviorType extends foundry.data.regionBehaviors.RegionBehaviorType {
    static LOCALIZATION_PREFIXES: string[];
    static defineSchema(): {
        sourceItemUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.hint";
        }>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.hint";
        }>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceItemUuid.hint";
        }>>, {
            initial: undefined;
        }>>>;
        sourceActorUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.hint";
        }>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.hint";
        }>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.sourceActorUuid.hint";
        }>>, {
            initial: undefined;
        }>>>;
        rules: import("fvtt-types/src/foundry/common/data/fields.mjs").ArrayField<import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField<{
            readonly trigger: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.trigger.label";
            }, string, string, string>;
            readonly action: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.action.label";
            }, string, string, string>;
            readonly targetUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.targetUuid.label";
            }, string, string, string>;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.Internal.AssignmentType<{
            readonly trigger: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.trigger.label";
            }, string, string, string>;
            readonly action: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.action.label";
            }, string, string, string>;
            readonly targetUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.targetUuid.label";
            }, string, string, string>;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.DefaultOptions>, {
            trigger: string;
            action: string;
            targetUuid: string;
        }, {
            trigger: string;
            action: string;
            targetUuid: string;
        }>, {
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.Internal.AssignmentType<{
            readonly trigger: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.trigger.label";
            }, string, string, string>;
            readonly action: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.action.label";
            }, string, string, string>;
            readonly targetUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.targetUuid.label";
            }, string, string, string>;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.DefaultOptions>, {
            trigger: string;
            action: string;
            targetUuid: string;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").ArrayField.AssignmentType<import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.Internal.AssignmentType<{
            readonly trigger: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.trigger.label";
            }, string, string, string>;
            readonly action: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.action.label";
            }, string, string, string>;
            readonly targetUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
                readonly required: true;
                readonly blank: false;
                readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.targetUuid.label";
            }, string, string, string>;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").SchemaField.DefaultOptions>, {
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.rules.label";
        }>, {
            trigger: string;
            action: string;
            targetUuid: string;
        }[], {
            trigger: string;
            action: string;
            targetUuid: string;
        }, {
            trigger: string;
            action: string;
            targetUuid: string;
        }[]>;
        engine: import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField<{
            readonly initial: false;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.AssignmentType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: false;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: false;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: false;
        }>>>;
        activityUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "";
            readonly blank: true;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "";
            readonly blank: true;
        }>>>, string, string>;
        dispositionFilter: import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField<{
            readonly initial: -1;
            readonly choices: {
                readonly [-1]: "Enemies";
                readonly 0: "All";
                readonly 1: "Allies";
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.dispositionFilter.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.dispositionFilter.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: -1;
            readonly choices: {
                readonly [-1]: "Enemies";
                readonly 0: "All";
                readonly 1: "Allies";
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.dispositionFilter.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.dispositionFilter.hint";
        }>, number, number>;
        targetCondition: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "";
            readonly blank: true;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "";
            readonly blank: true;
        }>>>, string, string>;
        ownEffects: import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField<{
            readonly initial: false;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.AssignmentType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: false;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: false;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: false;
        }>>>;
        chosenUuids: import("fvtt-types/src/foundry/common/data/fields.mjs").ArrayField<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>>, {
            readonly initial: readonly [];
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").ArrayField.AssignmentType<import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>, {
            readonly initial: readonly [];
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>[], import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions>>, {
            initial: undefined;
        }>>[]>;
        damageType: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "";
            readonly blank: true;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "";
            readonly blank: true;
        }>>>, string, string>;
        castLevel: import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.castLevel.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.castLevel.label";
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.castLevel.label";
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.castLevel.label";
        }>>;
        excludeSource: import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField<{
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.excludeSource.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.AssignmentType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.excludeSource.label";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.excludeSource.label";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.excludeSource.label";
        }>>>;
        oncePerTurn: import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField<{
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.oncePerTurn.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.AssignmentType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.oncePerTurn.label";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.oncePerTurn.label";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.oncePerTurn.label";
        }>>>;
        activationEntry: import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField<{
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.AssignmentType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.hint";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.hint";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.activationEntry.hint";
        }>>>;
        moveDistance: import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDistance.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDistance.label";
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDistance.label";
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDistance.label";
        }>>;
        moveDirection: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "away";
            readonly choices: readonly ["away", "choose"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDirection.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<"choose" | "away", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "away";
            readonly choices: readonly ["away", "choose"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDirection.label";
        }>>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<"choose" | "away", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "away";
            readonly choices: readonly ["away", "choose"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDirection.label";
        }>>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<"choose" | "away", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "away";
            readonly choices: readonly ["away", "choose"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveDirection.label";
        }>>>>;
        moveTiming: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "start";
            readonly choices: readonly ["start", "end"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveTiming.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<"start" | "end", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "start";
            readonly choices: readonly ["start", "end"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveTiming.label";
        }>>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<"start" | "end", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "start";
            readonly choices: readonly ["start", "end"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveTiming.label";
        }>>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<"start" | "end", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "start";
            readonly choices: readonly ["start", "end"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.moveTiming.label";
        }>>>>;
        wallRestriction: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "none";
            readonly choices: readonly ["none", "light", "darkness", "sight", "sound", "move"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<"none" | "light" | "sight" | "sound" | "darkness" | "move", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "none";
            readonly choices: readonly ["none", "light", "darkness", "sight", "sound", "move"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.hint";
        }>>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<"none" | "light" | "sight" | "sound" | "darkness" | "move", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "none";
            readonly choices: readonly ["none", "light", "darkness", "sight", "sound", "move"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.hint";
        }>>>, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedInitializedType<"none" | "light" | "sight" | "sound" | "darkness" | "move", import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "none";
            readonly choices: readonly ["none", "light", "darkness", "sight", "sound", "move"];
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionActivity.FIELDS.wallRestriction.hint";
        }>>>>;
    };
    _passesDispositionFilter(token: TokenDocument.Implementation): boolean;
    sourceItemUuid: string;
    targetCondition: string;
    ownEffects: boolean;
    chosenUuids: string[];
    _passesTargetCondition(token: TokenDocument.Implementation): boolean;
    _isSourceToken(token: TokenDocument.Implementation): boolean;
    /** Extract a stable short key from an activity UUID. */
    _activityKeyFromUuid(activityUuid: string): string;
    /**
     * Once-per-turn tracking on the Combat document: it exists only in combat, survives reloads and goes with the combat.
     * Flag `flags.midi-qol.regionTriggers.{behaviorId}.{tokenId}-{activityKey}` = `"{round}.{turn}"`. The token, not its
     * actor: unlinked tokens of one actor share the actor's id. The behaviour id scopes entries to one cast.
     */
    _hasTriggeredThisTurn(token: TokenDocument.Implementation, activityUuid: string, turn?: string): boolean;
    _markTriggeredThisTurn(token: TokenDocument.Implementation, activityUuid: string, turn?: string): Promise<void>;
    /** `turn` ("round.turn") is the turn a turn event belongs to: turn end fires once the combat has moved on. `data`: the event's own fields */
    _executeRulesForTrigger(token: TokenDocument.Implementation, trigger: string, turn?: string, data?: Record<string, unknown>): Promise<boolean>;
    /**
     * A move a rule aborted at the area's edge: stopped, and the creature put back where it was before the step across.
     * The step back is not awaited: the stopped move's workflow waits on this handler, and a stopped move's resume never
     * settles (it is called only to release the pause).
     */
    static _turnBack(token: TokenDocument.Implementation, movement: MovementData, resume?: () => unknown): void;
    /** The area's use of an activity on a token: once a turn when the area says so */
    /** `at`: the activity's template placed there (its targets those inside), not used on the token */
    _useActivity(token: TokenDocument.Implementation, activityUuid: string, turn?: string, at?: {
        x: number;
        y: number;
    }): Promise<void>;
    region?: RegionDocument.Implementation;
    activityUuid: string;
    castLevel: number;
    /** The cast's choices (choices.<id>, kept on the region as on an effect): its rules read them, its uses are given them */
    get choices(): Record<string, ChoiceValue>;
    sourceActorUuid: string;
    activationEntry: boolean;
    moveDistance: number;
    moveDirection: "away" | "choose";
    moveTiming: "start" | "end";
    /** Core sends tokens already inside an entry right after activating a behavior, in the same synchronous pass. */
    _activating: boolean;
    static _onBehaviorActivated(this: MidiRegionActivityBehaviorType): void;
    /**
     * Core counts a token in the region's shape and band; a sphere or emanation also reaches only so far in 3D, and a floor
     * between the area's origin and the token blocks it.
     */
    _inReach(token: TokenDocument.Implementation): boolean;
    static _onTokenEnter(this: MidiRegionActivityBehaviorType, event: any): Promise<void>;
    static _onTokenExit(this: MidiRegionActivityBehaviorType, event: any): Promise<void>;
    /**
     * A token's move into or within the area (core's move-in / move-within events, the mover's client): `area.moved` with
     * the feet it travelled inside (event.travelled), teleports not counted. Only for an area with rules on it.
     */
    static _onTokenMoved(this: MidiRegionActivityBehaviorType, event: any): Promise<void>;
    /** Whether the area's turn events are for this creature: not its placer, of those it affects, a valid target in reach */
    _affects(token: TokenDocument.Implementation): boolean;
    /** Core's turn event for a creature in the area: what was judged as the turn began or ended is done (areaEvents.ts), else judged now */
    _onTokenTurn(event: any, trigger: "turnStart" | "turnEnd"): Promise<void>;
    static _onTokenTurnStart(this: MidiRegionActivityBehaviorType, event: any): Promise<void>;
    static _onTokenTurnEnd(this: MidiRegionActivityBehaviorType, event: any): Promise<void>;
    /** The copies of an effect this behaviour applied to an actor. */
    _appliedEffects(actor: Actor.Implementation, effectUuid: string): ActiveEffect.Implementation[];
    /** Applies an effect as dnd5e's apply-effect behaviour does (origin, changes resolved for the target), once per actor. */
    _applyEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void>;
    _removeEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void>;
    _triggerActivity(token: TokenDocument.Implementation, activityUuid: string, at?: {
        x: number;
        y: number;
    }): Promise<void>;
    /** Triggers of one activity within a moment, gathered: each caller waits for the one use that has them all */
    _batches: Map<string, {
        uuids: string[];
        done: Promise<void>;
    }>;
    _batchTrigger(key: string, tokenUuid: string, run: (uuids: string[]) => Promise<void>): Promise<void>;
    _dispatchTrigger(triggerData: {
        activityUuid: string;
        regionUuid?: string;
        targetUuids: string[];
        castLevel: number;
        sourceActorUuid: string;
        damageType?: string;
        choices?: Record<string, ChoiceValue>;
        templateLocation?: {
            x: number;
            y: number;
        };
    }): Promise<void>;
    static _executeTriggerActivity(data: {
        activityUuid: string;
        regionUuid?: string;
        targetUuids: string[];
        castLevel: number;
        sourceActorUuid: string;
        damageType?: string;
        choices?: Record<string, ChoiceValue>;
        templateLocation?: {
            x: number;
            y: number;
        };
    }): Promise<void>;
    static events: {
        behaviorActivated: typeof MidiRegionActivityBehaviorType._onBehaviorActivated;
        tokenEnter: typeof MidiRegionActivityBehaviorType._onTokenEnter;
        tokenExit: typeof MidiRegionActivityBehaviorType._onTokenExit;
        tokenMoveIn: typeof MidiRegionActivityBehaviorType._onTokenMoved;
        tokenMoveWithin: typeof MidiRegionActivityBehaviorType._onTokenMoved;
        tokenTurnStart: typeof MidiRegionActivityBehaviorType._onTokenTurnStart;
        tokenTurnEnd: typeof MidiRegionActivityBehaviorType._onTokenTurnEnd;
    };
}
/**
 * `preCreateActiveEffect`: dnd5e's region behaviours apply to every matching token, the caster included. When the
 * activity's midi region settings exclude the source, the caster's copy is not created, on entry or on re-application.
 */
export declare function excludeRegionSourceEffect(effect: ActiveEffect.Implementation, data: ActiveEffect.CreateData): boolean | void;
/** `combatTurnChange`: moves the regions whose behaviour moves them on the turn that just started or ended. */
export declare function moveRegionsOnTurnChange(combat: Combat.Implementation, previous: Combat.HistoryData | undefined, current: Combat.HistoryData): Promise<void>;
/**
 * Moves a region's shapes by `offset` (pixels): in grid-sized steps, so tokens the region passes over enter it as well as
 * those it ends on, or at once (`teleport`: only those where it arrives). Through the GM for a player.
 */
export declare function shiftRegion(region: V14RegionDocument, offset: {
    x: number;
    y: number;
}, { teleport }?: {
    teleport?: boolean;
}): Promise<void>;
export {};
