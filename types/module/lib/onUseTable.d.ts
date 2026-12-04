import { type OnUseLine } from "./entries/onUseRules.js";
type Holder = Actor.Implementation | Item.Implementation;
interface OwnMacroActivity {
    macro?: {
        command?: string;
    };
}
/** A document's lines, read only: which macros a pass runs */
export declare class OnUseTable {
    readonly items: readonly OnUseLine[];
    constructor(items?: readonly OnUseLine[]);
    /** The macros of a pass, and those of every pass ("all") */
    getMacros(pass: string | undefined): string;
    /** The macros stored under exactly this pass (not "all") */
    getMacrosOnly(pass: string): string;
    has(pass: string): boolean;
    /**
     * A blank macro name is the item's own macro: the used activity's (`activityMacroName`) if it has one, else the
     * item's; with neither the line is dropped
     */
    withOwn(item: Item.Implementation | undefined, activity: OwnMacroActivity | undefined, activityMacroName?: string): OnUseTable;
    and(other: OnUseTable): OnUseTable;
    toString(): string;
}
/** The document's on-use lines: its stored ones, then its effects' */
export declare function onUseTable(holder: Holder | null | undefined): OnUseTable;
/** The document was prepared again: its lines are read afresh when next asked for */
export declare function forgetOnUseTable(holder: Holder): void;
export {};
