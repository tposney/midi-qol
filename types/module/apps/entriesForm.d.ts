import type { Entry, EntryHome } from "../lib/entries/types.js";
import { type Fields, type Obj } from "./entriesFields.js";
import { type OutlineView } from "./entriesOutline.js";
/**
 * How a host's entries are shown; the host keeps it between draws. `open`: what was clicked in the sentences (its rule
 * is the one opened); the outline's folds and keys being added (OutlineView). "form" is the outline's old name.
 */
export interface EntriesView extends OutlineView {
    layout?: "outline" | "form" | "sentence";
    open?: string;
    focusNext?: {
        at?: string;
        field?: string;
        type?: string;
    };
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
    /** Called with the drawn rules after every draw (a host adding its own controls to them: the editor module's inspector) */
    arranged?(root: HTMLElement): void;
    /** The item's rules not shown here (another home's; the others, when one is shown): a rule here may name their choices */
    otherRules?(): unknown[];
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
