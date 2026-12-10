export interface AutomationNote {
    /** Whose automation: a module's name */
    source: string;
    /** Which automation: the macro's identifier or name */
    name: string;
    version?: string;
    /** When its code runs, in words */
    when: readonly string[];
    /** Its code runs as part of using the item (drawn as a step of each activity's card), not on other events */
    atUse?: boolean;
    /** The item's own macro (no module to name) */
    own?: boolean;
    /** Not code: where an installed automation came from (`name` says so; `when` is empty) */
    installed?: boolean;
    notes?: string;
    settings?: readonly {
        label: string;
        value: string;
    }[];
    /** Its code, when the document holds it (an item macro) */
    code?: string;
}
export interface EntryAutomationsContributor {
    describe(document: object): readonly AutomationNote[] | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        entryAutomations: EntryAutomationsContributor;
    }
}
export declare function defineEntryAutomationsService(): void;
/** Every reader's notes for a document */
export declare function automationNotes(document: object): AutomationNote[];
export declare function registerMidiAutomationReaders(): void;
