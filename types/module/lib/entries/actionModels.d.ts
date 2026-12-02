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
export declare const actorItemChoices: Choices;
/** The actor's items that have uses (a cost spends them) */
export declare const actorItemUsesChoices: Choices;
/** The edited item's activities (a rule's own activity: what it costs) */
export declare const itemActivityChoices: Choices;
/** The models, made once Foundry's fields exist */
export declare function registerMidiActionModels(): void;
export {};
