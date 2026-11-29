import type { Entry, EntryHome } from "./types.js";
export interface Recipe {
    id: string;
    /** Where it makes sense */
    homes: readonly EntryHome[];
    entry: (home: EntryHome) => Omit<Entry, "id">;
}
/** midi's recipes and the modules' (entryRecipes), a module's replacing midi's of the same id */
export declare function recipesFor(home: EntryHome): Recipe[];
export declare function recipe(id: string): Recipe | undefined;
/** A module's recipe (or a replacement of one of midi's, by id) */
export declare function registerRecipe(added: Recipe): void;
