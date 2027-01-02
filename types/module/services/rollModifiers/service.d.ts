import type { Activity } from "../../../globals.js";
import { defineService } from "../../api/services.js";
import type { Workflow } from "../../Workflow.js";
import type { RollModifierTracker } from "../../lib/RollModifierTracker.js";
import { RollKind, RollModifier } from "../../rules/rollModifiers.js";
export type { RollKind, RollModifier, RollModifierEffect } from "../../rules/rollModifiers.js";
export interface RollQuery {
    kind: RollKind;
    actor: Actor.Implementation;
    /** The roller's token, when midi knows it (attacks). */
    token?: TokenDocument.Implementation;
    /** For an attack: the target it is checked against (the first target). */
    target?: TokenDocument.Implementation;
    activity?: Activity;
    item?: Item.Implementation;
    ability?: string;
    skill?: string;
    tool?: string;
    /** The roll's mode as it stands when a contributor is asked (flags, dnd5e's roll modes, earlier contributors); set by collectRollModifiers */
    mode?: "advantage" | "disadvantage" | "normal";
    /** The workflow the roll belongs to, if any. */
    workflow?: Workflow;
    /** A save or check a rule makes: the uuid of the effect whose rule asked for it */
    against?: string;
    /**
     * A preview (MidiQOL.preview): the use has not started and won't from this; its workflow is a stand-in with the
     * actor, token, item, activity, targets, sight, long range and flanking. Answer as for the real use, or nothing.
     */
    preview?: boolean;
}
export interface RollModifierContributor {
    for(query: RollQuery): readonly RollModifier[] | undefined | Promise<readonly RollModifier[] | undefined>;
}
declare module "../../api/services.js" {
    interface MidiServices {
        rollModifiers: RollModifierContributor;
    }
}
export declare let rollModifiersService: ReturnType<typeof defineService<RollModifierContributor>>;
export declare function defineRollModifiersService(): void;
/** Asks every contributor about the roll and puts their answers on the tracker. A contributor that throws is skipped. */
export declare function collectRollModifiers(query: RollQuery, tracker: RollModifierTracker): Promise<void>;
