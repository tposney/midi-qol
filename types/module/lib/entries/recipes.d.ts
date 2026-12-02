import type { Entry, EntryHome } from "./types.js";
export interface Recipe {
    id: string;
    /** Where it makes sense */
    homes: readonly EntryHome[];
    entry: (home: EntryHome) => Omit<Entry, "id">;
    /** Its name and line in the editor (lang keys or text): a module's own; else `midi-qol.Recipe.<id>.Label` / `.Hint` */
    label?: string;
    hint?: string;
}
/** A recipe's name in the editor */
export declare const recipeLabel: (r: Recipe) => string;
/** A recipe's line in the editor */
export declare const recipeHint: (r: Recipe) => string;
/** midi's recipes and the modules' (entryRecipes), a module's replacing midi's of the same id */
export declare function recipesFor(home: EntryHome): Recipe[];
export declare function recipe(id: string): Recipe | undefined;
/** Take recipes away again (a vocabulary unloaded) */
export declare function removeRecipes(ids: readonly string[]): void;
/** A module's recipe (or a replacement of one of midi's, by id) */
export declare function registerRecipe(added: Recipe): void;
