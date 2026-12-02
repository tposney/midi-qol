import type { Entry, EntryHome } from "./types.js";
import { contributedRecipes } from "./editorServices.js";

/*
 * Entry recipes (the entry editor's "Add from a recipe"): the patterns midi's own sample items use, each a starting
 * entry for where it is added. Data only: the editor gives the entry a free id and opens it for the blanks.
 * Labels: the recipe's own `label` / `hint`, else `midi-qol.Recipe.<id>.Label` / `.Hint`.
 */

export interface Recipe {
  id: string;
  /** Where it makes sense */
  homes: readonly EntryHome[];
  entry: (home: EntryHome) => Omit<Entry, "id">;
  /** Its name and line in the editor (lang keys or text): a module's own; else `midi-qol.Recipe.<id>.Label` / `.Hint` */
  label?: string;
  hint?: string;
}

const word = (key: string) => game.i18n?.has(key) ? game.i18n.localize(key) : key;
/** A recipe's name in the editor */
export const recipeLabel = (r: Recipe) => r.label ? word(r.label) : game.i18n?.has(`midi-qol.Recipe.${r.id}.Label`) ? word(`midi-qol.Recipe.${r.id}.Label`) : r.id;
/** A recipe's line in the editor */
export const recipeHint = (r: Recipe) => r.hint ? word(r.hint) : game.i18n?.has(`midi-qol.Recipe.${r.id}.Hint`) ? word(`midi-qol.Recipe.${r.id}.Hint`) : "";

const recipes: Recipe[] = [];

/** midi's recipes and the modules' (entryRecipes), a module's replacing midi's of the same id */
export function recipesFor(home: EntryHome): Recipe[] {
  const added = contributedRecipes(home).filter(r => r.homes.includes(home));
  return [...recipes.filter(r => r.homes.includes(home) && !added.some(a => a.id === r.id)), ...added];
}

export function recipe(id: string): Recipe | undefined {
  return (["item", "activity", "effect", "object"] as EntryHome[]).flatMap(home => contributedRecipes(home)).find(r => r.id === id) ?? recipes.find(r => r.id === id);
}

/** Take recipes away again (a vocabulary unloaded) */
export function removeRecipes(ids: readonly string[]): void {
  for (const id of ids) { const at = recipes.findIndex(r => r.id === id); if (at >= 0) recipes.splice(at, 1); }
}

/** A module's recipe (or a replacement of one of midi's, by id) */
export function registerRecipe(added: Recipe): void {
  const at = recipes.findIndex(r => r.id === added.id);
  if (at >= 0) recipes[at] = added;
  else recipes.push(added);
}
