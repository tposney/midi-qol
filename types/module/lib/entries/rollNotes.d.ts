import type { Workflow } from "../../Workflow.js";
import type { ActionRun } from "./engine.js";
export declare const ENTRY_ROLL_NOTE_KIND = "midi-qol.entryRoll";
/** What followed: a creature moved */
type Outcome = {
    uuid: string;
    name: string;
    move: "push" | "pull" | "slide";
    distance: number;
    units: string;
};
/**
 * The note for a save or check an entry makes at a use's event, on that use's card; none without a card
 * @param run the action run (its use, entry and label)
 * @param kind save or check
 * @param spec the ability or skill, and the DC as evaluated
 * @param actors who rolls
 * @param label the entry's label
 */
export declare function startRollNote(run: ActionRun, kind: "save" | "check", spec: {
    ability?: string | string[];
    skill?: string | string[];
    dc?: number;
}, actors: Actor.Implementation[], label: string): Promise<ChatMessage.Implementation | undefined>;
/**
 * The note for a save or check made during a use, on its card
 * @param workflow the use; none: no note
 * @param key what makes the save within the use (a rule's id, an added activity's id)
 * @param kind save or check
 * @param spec the ability or skill, and the DC as evaluated
 * @param actors who rolls
 * @param label its label
 */
export declare function startUseRollNote(workflow: Workflow | undefined, key: string, kind: "save" | "check", spec: {
    ability?: string | string[];
    skill?: string | string[];
    dc?: number;
}, actors: Actor.Implementation[], label: string): Promise<ChatMessage.Implementation | undefined>;
/** Message data making an actor's roll one of the note's own */
export declare const rollNoteMessageData: (note: ChatMessage.Implementation, actor: Actor.Implementation) => {
    system: {
        origin: string | null;
    };
    flags: {
        "midi-qol": {
            cardNote: {
                role: string | undefined;
            };
        };
    };
};
/** The note's link for a roll made through a roll request (the player's dialog, or rolled for them) */
export declare const rollNoteSaveDetails: (note: ChatMessage.Implementation, actor: Actor.Implementation) => {
    itemCardUuid: string;
    cardNote: {
        role: string;
    };
};
/**
 * Each roller's result, once rolled, on the note; for a save, midi's save cues too (save.failed / save.succeeded, as a
 * use's own saves), so the combat record learns it: the creature's saves of that ability
 */
export declare function finishRollNote(note: ChatMessage.Implementation | undefined, results: Map<Actor.Implementation, boolean | undefined>, run?: {
    context: {
        workflow?: Workflow;
    };
}): Promise<void>;
/**
 * A creature moved after an entry's save or check (a push, a pull), added to that entry's note in this use; nothing
 * without one
 * @param run the action run that moved it
 * @param token who moved
 * @param move push, pull or slide
 * @param distance how far, in the scene's units
 */
export declare function addRollNoteMove(run: ActionRun, token: TokenDocument.Implementation, move: Outcome["move"], distance: number): Promise<void>;
export declare function setupEntryRollNotes(): void;
export {};
