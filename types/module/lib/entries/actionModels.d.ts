type Choices = () => Record<string, string>;
/** The item being edited: its activities and effects (set by the form while it draws) */
declare let edited: {
    activities: {
        id: string;
        name?: string;
    }[];
    effects: {
        id: string;
        name?: string;
    }[];
    actorItems: {
        identifier: string;
        name: string;
        uses: boolean;
    }[];
};
export declare function setEditedItem(item: typeof edited): void;
/**
 * Run with these as the edited item's activities and effects (a sentence worded outside a form: its ids named), then
 * put back what was there
 * @param item the parts known; the rest stay as they are
 * @param run what is worded
 */
export declare function withEditedItem<T>(item: Partial<typeof edited>, run: () => T): T;
export declare const actorItemChoices: Choices;
/** The actor's items that have uses (a cost spends them) */
export declare const actorItemUsesChoices: Choices;
/** The edited item's activities (a rule's own activity: what it costs) */
export declare const itemActivityChoices: Choices;
/** An effect reference in words: the edited item's effect by its id (its name), a status by its name, else as stored */
export declare function effectRefName(ref: string): string;
/** The models, made once Foundry's fields exist */
export declare function registerMidiActionModels(): void;
export {};
