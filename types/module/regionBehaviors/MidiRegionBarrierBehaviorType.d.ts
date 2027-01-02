import { type BarrierSide, type BarrierTrace } from "../lib/barrierGeometry.js";
type Region = RegionDocument.Implementation & {
    polygons?: {
        points: number[];
    }[];
    levels?: Iterable<string>;
};
/** The walls a region's barrier made */
export declare function barrierWalls(region: Region): WallDocument.Implementation[];
/** The area beside a region's barrier that one of its sides affects */
export declare function barrierSideRegions(region: Region): RegionDocument.Implementation[];
export declare class MidiRegionBarrierBehaviorType extends foundry.data.regionBehaviors.RegionBehaviorType {
    static LOCALIZATION_PREFIXES: string[];
    static defineSchema(): {
        move: import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField<{
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.AssignmentType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.hint";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.hint";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.InitializedType<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").BooleanField.DefaultOptions, {
            readonly initial: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.move.hint";
        }>>>;
        sight: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sight.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sight.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sight.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sight.hint";
        }>>>, string, string>;
        sound: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sound.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sound.label";
        }>>>, string, string>;
        direction: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "both";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.direction.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.direction.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "both";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.direction.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.direction.hint";
        }>>>, string, string>;
        trace: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "auto";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.trace.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.trace.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "auto";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.trace.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.trace.hint";
        }>>>, string, string>;
        side: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.side.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.side.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.side.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.side.hint";
        }>>>, string, string>;
        sideDepth: import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sideDepth.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sideDepth.label";
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sideDepth.label";
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sideDepth.label";
        }>>;
        sideActivityUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "";
            readonly blank: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sideActivityUuid.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "";
            readonly blank: true;
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.sideActivityUuid.label";
        }>>>, string, string>;
        sourceItemUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly initial: "";
            readonly blank: true;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly initial: "";
            readonly blank: true;
        }>>>, string, string>;
        sourceActorUuid: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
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
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly integer: true;
            readonly min: 0;
        }>>;
        uses: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.uses.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.uses.hint";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "none";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.uses.label";
            readonly hint: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.uses.hint";
        }>>>, string, string>;
        usesDirection: import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "both";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.usesDirection.label";
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly blank: false;
            readonly initial: "both";
            readonly choices: {
                [k: string]: string;
            };
            readonly label: "BEHAVIOR.TYPES.midi-qol.regionBarrier.FIELDS.usesDirection.label";
        }>>>, string, string>;
        objectAC: import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField<{
            readonly initial: 0;
            readonly min: 0;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: 0;
            readonly min: 0;
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
        }>>;
        objectHP: import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField<{
            readonly initial: 0;
            readonly min: 0;
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.AssignmentType<{
            readonly initial: 0;
            readonly min: 0;
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
        }>, import("fvtt-types/src/foundry/common/data/fields.mjs").NumberField.InitializedType<{
            readonly initial: 0;
            readonly min: 0;
        }>>;
    };
    move: boolean;
    sight: string;
    sound: string;
    direction: string;
    trace: BarrierTrace;
    side: BarrierSide;
    sideDepth: number;
    sideActivityUuid: string;
    sourceItemUuid: string;
    sourceActorUuid: string;
    castLevel: number;
    uses: string;
    usesDirection: string;
    objectAC: number;
    objectHP: number;
    /** The wall data for the region as it is now */
    _wallData(): WallDocument.CreateData[];
    /** The region beside the walls that the chosen side affects, as the barrier's region is now (none without a side) */
    _sideData(): RegionDocument.CreateData | undefined;
    /** The region's walls made again from its shapes (none left when the behaviour is no longer active) */
    _redraw(active: boolean, onlyIfChanged?: boolean): Promise<unknown>;
    static _onActivated(this: MidiRegionBarrierBehaviorType): Promise<void>;
    static _onDeactivated(this: MidiRegionBarrierBehaviorType): Promise<void>;
    static _onRegionBoundary(this: MidiRegionBarrierBehaviorType): Promise<void>;
    static events: {
        behaviorActivated: typeof MidiRegionBarrierBehaviorType._onActivated;
        behaviorDeactivated: typeof MidiRegionBarrierBehaviorType._onDeactivated;
        regionBoundary: typeof MidiRegionBarrierBehaviorType._onRegionBoundary;
    };
    /**
     * Walls must not outlive their region: a deleted region's go with it (its behaviours are deleted, not deactivated,
     * with it), and at ready any left by a removal no GM was there for are cleared.
     */
    static registerHooks(): void;
}
export {};
