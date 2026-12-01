import type { Entry, EntryHome } from "../lib/entries/types.js";
export interface EntriesHost {
    /** The stored list (the host's source data) */
    get(): unknown;
    set(entries: Entry[]): Promise<unknown>;
    home: EntryHome;
    /** The activities and effects of the item edited (activity and effect fields' choices) */
    activities?: {
        id: string;
        name?: string;
    }[];
    effects?: {
        id: string;
        name?: string;
    }[];
    /** The document a condition's builder reads its data from */
    conditionParent?: Actor.Implementation | Item.Implementation | null;
    /** One rule shown (an editor's pane): no buttons adding, removing or moving rules */
    single?: boolean;
    /** The input to focus once drawn: a stored value's place (`at`, `field`), or an action's type (`type`: its path) */
    focus?: {
        at?: string;
        field?: string;
        type?: string;
    };
    /** What the rules are on (the condition builder's title) */
    label?: string;
    /** The actor whose items item fields offer (the edited item's owner) */
    actor?: Actor.Implementation | null;
}
/** The entries of one document, edited in `container` */
export declare function mountEntries(container: HTMLElement, host: EntriesHost): void;
