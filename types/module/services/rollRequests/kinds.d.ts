import type { RollMode } from "./types.js";
export interface RollKindOptions {
    /** The ability, skill or tool chosen (a kind with choices) */
    choice?: string;
    mode: RollMode;
    dc?: number;
    /** dnd5e's dialog configuration ({ configure: false }: no dialog) */
    dialog?: Record<string, unknown>;
    /** dnd5e's message configuration ({ create: false }: no message) */
    message?: Record<string, unknown>;
    /** Merged into the roll's configuration (midi's options) */
    config?: Record<string, unknown>;
}
export interface RollKind {
    label: string;
    /** Which part of a request's choices it rolls (a save: abilities); none: it takes no choice */
    choiceFrom?: "abilities" | "skills" | "tools";
    /** The roll, on whichever client rolls it */
    roll(actor: Actor.Implementation, options: RollKindOptions): Promise<Roll[] | Roll | null>;
    /** The key midi's roll modifiers read (advantage.<key>); default the kind's id */
    modifierKey?: string;
    /** A die formula, for adapters that can roll only a formula */
    formula?(actor: Actor.Implementation, choice?: string): string;
}
/** Register (or replace) a kind of roll */
export declare function registerRollKind(id: string, kind: RollKind): () => void;
export declare function rollKind(id: string): RollKind | undefined;
export declare function rollKindIds(): string[];
/** midi's own kinds: dnd5e's rolls */
export declare function registerMidiRollKinds(): void;
