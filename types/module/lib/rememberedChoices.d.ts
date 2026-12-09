export interface RememberedChoice {
    key: string;
    value: unknown;
    /** The question, as the window lists it */
    label: string;
    /** The answer, as the window lists it */
    valueLabel?: string;
    /** Used without asking (the prompt's checkbox); false: only offered first. Older entries (none) were chosen to be */
    auto?: boolean;
}
/** A remembered choice used without asking */
export declare const isAutoChoice: (choice: RememberedChoice | undefined) => choice is RememberedChoice;
/** The choices used without asking (the windows that list them) */
export declare const autoChoices: (actor: Actor.Implementation | null | undefined) => RememberedChoice[];
export declare function rememberedChoices(actor: Actor.Implementation | null | undefined): RememberedChoice[];
export declare function rememberedChoice(actor: Actor.Implementation | null | undefined, key: string): RememberedChoice | undefined;
/** Remembers the answers (one write; none when nothing changed) */
export declare function rememberChoices(actor: Actor.Implementation, choices: RememberedChoice[]): Promise<void>;
export declare function rememberChoice(actor: Actor.Implementation, choice: RememberedChoice): Promise<void>;
/** Ask each time again: the answer is kept, offered first */
export declare function forgetChoice(actor: Actor.Implementation, key: string): Promise<void>;
/** The key of an activity's declared choice: its item, the activity and the choice's id */
export declare function activityChoiceKey(activity: {
    id?: string | null;
    item?: {
        id?: string | null;
    };
} | undefined, choiceId: string): string;
/** The key of a bonus's damage type choice */
export declare function bonusDamageTypeKey(bonusKey: string): string;
/** The "Remember this choice" checkbox a prompt shows for a question */
export declare function rememberCheckbox(name: string): string;
