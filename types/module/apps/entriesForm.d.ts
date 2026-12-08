import type { Entry, EntryHome } from "../lib/entries/types.js";
import { type Fields, type Obj } from "./entriesFields.js";
/** How a host's entries are shown; the host keeps it between draws */
/** `more`: the More folds the reader opened, by where their action is */
export interface EntriesView {
    layout?: "form" | "sentence";
    open?: string;
    more?: Set<string>;
}
export interface EntriesHost {
    /** The stored list (the host's source data) */
    get(): unknown;
    set(entries: Entry[]): Promise<unknown>;
    home: EntryHome;
    /** The activities and effects of the item edited (activity and effect fields' choices) */
    activities?: {
        id: string;
        name?: string;
        identifier?: string;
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
    /** The events a rule here may be on (an object's triggers); none: every registered event. A rule's own stay offered */
    events?: readonly string[];
    view?: EntriesView;
    /** The item's settings (lib/entries/config.ts configSchema): drawn first, a change saved by `save` */
    settings?: {
        fields: Fields;
        values(): Obj;
        save(key: string, value: unknown): Promise<unknown>;
    };
}
/**
 * The entries of one document, edited in `container`
 * @param container the element the editor is drawn in
 * @param host reads and stores the list (`get`, `set`) and says what the editor offers
 */
export declare function mountEntries(container: HTMLElement, host: EntriesHost): void;
