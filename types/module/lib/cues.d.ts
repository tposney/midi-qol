import type { Workflow } from "../Workflow.js";
import { type TargetOutcome } from "./outcomes.js";
export interface ViewerPreferences {
    /** Sounds' volume, 0-1 */
    volume: number;
    /** Show animations: false, no visual presenter plays here (where the use runs, a broadcasting one leaves this user out) */
    visuals: boolean;
    reducedMotion: boolean;
}
export type ChannelOverride = "default" | "none" | {
    playlist: string;
    sound: string;
} | string;
export interface Cue {
    cue: string;
    /** The use's id (the workflow), none for a cue outside a use */
    useId?: string;
    /** Within a use, a part counted on its own (an automation's save during the use: its card note's id) */
    part?: string;
    /** The user whose client raised it (a presenter that broadcasts, Sequencer's, plays only there) */
    raisedBy?: string;
    /** Token document uuids */
    source?: string;
    targets: string[];
    outcomes: TargetOutcome[];
    activity?: string;
    item?: string;
    /** The item's name at the use (the item may be gone when the cue is read: a consumed potion) */
    itemName?: string;
    /** The ammunition item's uuid */
    ammunition?: string;
    /** The use's attack roll: its kept die, total and advantage mode (dnd5e's: 1 advantage, -1 disadvantage) */
    attackRoll?: {
        natural?: number;
        total?: number;
        advantageMode?: number;
    };
    /** A cue outside a use: the creature's actor uuid (it may have no token) */
    actor?: string;
    tags: {
        kind?: string;
        attack?: string;
        school?: string;
        damageTypes: string[];
        spellLevel?: number;
        actionType?: string;
        defaultDamageType?: string;
    };
    /** What midi's sound lookup keys on */
    sound: {
        actorType?: string;
        itemType?: string;
        subtype?: string;
        baseItem?: string;
    };
    templates: string[];
    critical?: boolean;
    fumble?: boolean;
    /** A private use's (whispered or blind card): the only users who get its cues; undefined: everyone */
    audience?: string[];
    /** The users who may see its visual presentation (a presenter that broadcasts limits itself to them); undefined: everyone */
    visualAudience?: string[];
    /** This client's player's preferences, set where the cue is presented */
    viewer?: ViewerPreferences;
    /** The use's override per channel ("none": nothing on that channel) */
    presentation?: Partial<Record<"visual" | "sound" | "text", ChannelOverride>>;
}
/** A use's cue as data */
export declare function cueFor(workflow: Workflow, cue: string): Cue;
/**
 * A cue as `user` may know it, undefined if they get none (a private use's). A hidden source is left out unless they
 * may learn a hidden attacker; a hidden target is left out unless they own it; a target's damage by type (its
 * resistances) and its hit points lost or gained only where the reveal policy lets them learn those.
 * @param cue the cue as raised
 * @param user the user it is cut down for; a GM gets it whole
 */
export declare function cueForViewer(cue: Cue, user: User.Implementation): Cue | undefined;
/**
 * Present on this client and send to the other active clients
 * @param cue the cue
 * @param cardUuid the use's card: the cue goes with its next write (unless sent at once)
 */
export declare function raiseCue(cue: Cue, cardUuid?: string): void;
/**
 * The step pass hook: before damage and effects, the wait (capped; the GM's Wait for animations, off at 0) for what the
 * use's visual presenters have played, unless its rolls (attack's, else damage's) are auto fast-forwarded;
 * undefined when there is nothing to wait for (the pass then adds no await)
 */
export declare function stepPresentationWait(workflow: Workflow, prePost: "pre" | "post", step: string | undefined): Promise<void> | undefined;
/** The step pass hook (Workflow's engine host): the cues of this pass */
export declare function raiseStepCues(workflow: Workflow, prePost: "pre" | "post", step: string | undefined): void;
/** A cue outside a use (a creature dropped to 0 hit points, a death save, a concentration save), with its outcome */
export declare function raiseCreatureCue(cue: string, token: TokenDocument.Implementation | undefined, extra?: {
    actor?: Actor.Implementation;
    outcome?: Omit<TargetOutcome, "target" | "effects">;
}): void;
export declare function registerCues(): void;
