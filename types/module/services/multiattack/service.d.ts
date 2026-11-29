import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { defineService } from "../../api/services.js";
export interface MultiattackState {
    /** Where the plan came from, for display ("registered", "gm", or the provider's own word) */
    source?: string;
    /** Attacks still to make, null when the plan doesn't count them */
    attacksLeft: number | null;
    made: number;
    complete: boolean;
    /** Activity uuids that may come next */
    allowed: string[];
    /** Activity uuids used so far */
    used: string[];
}
export interface MultiattackProvider {
    /** After any use is charged (the Multiattack itself, or an attack) */
    afterCharge?(workflow: Workflow): Promise<void> | void;
    /** True when this use costs no action (it is part of the creature's open Multiattack) */
    free?(query: {
        activity: Activity;
        actor: Actor.Implementation;
    }): boolean;
    /** When a use has completed (its targets, hits and damage are known) */
    completed?(workflow: Workflow): Promise<void> | void;
    /** The creature's open Multiattack, undefined when none is open */
    state?(actor: Actor.Implementation): MultiattackState | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        multiattack: MultiattackProvider;
    }
}
export declare let multiattackService: ReturnType<typeof defineService<MultiattackProvider>>;
/** Before `midi-qol.registerServices`, with midi's provider (passed in: run.ts imports this file's types) */
export declare function defineMultiattackService(midi: MultiattackProvider): void;
export declare function multiattackAfterCharge(workflow: Workflow): Promise<void>;
export declare function multiattackState(actor: Actor.Implementation): MultiattackState | undefined;
