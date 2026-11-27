import type { Entry, EntryHome } from "./types.js";
import { contributedRecipes } from "./editorServices.js";

/*
 * Entry recipes (the entry editor's "Add from a recipe"): the patterns midi's own sample items use, each a starting
 * entry for where it is added. Data only: the editor gives the entry a free id and opens it for the blanks.
 * Labels: `midi-qol.Recipe.<id>.Label` / `.Hint`.
 */

export interface Recipe {
  id: string;
  /** Where it makes sense */
  homes: readonly EntryHome[];
  entry: (home: EntryHome) => Omit<Entry, "id">;
}

const recipes: Recipe[] = [];

/** midi's recipes and the modules' (entryRecipes), a module's replacing midi's of the same id */
export function recipesFor(home: EntryHome): Recipe[] {
  const added = contributedRecipes(home).filter(r => r.homes.includes(home));
  return [...recipes.filter(r => r.homes.includes(home) && !added.some(a => a.id === r.id)), ...added];
}

export function recipe(id: string): Recipe | undefined {
  return (["item", "activity", "effect"] as EntryHome[]).flatMap(home => contributedRecipes(home)).find(r => r.id === id) ?? recipes.find(r => r.id === id);
}

/** A module's recipe (or a replacement of one of midi's, by id) */
export function registerRecipe(added: Recipe): void {
  const at = recipes.findIndex(r => r.id === added.id);
  if (at >= 0) recipes[at] = added;
  else recipes.push(added);
}
