import type { ResponseContributor } from "./service.js";
/**
 * The named triggers an item's reactions name in their conditions (`reaction === "isCrit"`): of the activities
 * midiItemReactions would offer (a reaction activation, not a cast's cached spell item), with a cast's spell's and a
 * forward's activity's conditions, as it reads them
 */
export declare function namedReactionLabels(item: Item.Implementation): string[];
/**
 * Whether one of these creatures has a reaction that names the trigger label: from the responders registry (items
 * are on it under the triggers they name, added as they are prepared), so the usual answer, nobody, costs a lookup
 */
export declare function namesReactionTrigger(actors: readonly (Actor.Implementation | null | undefined)[], label: string): boolean;
/** Whether anything at all is on the registry for the trigger (before looking for who is near) */
export declare function anyNamesReactionTrigger(label: string): boolean;
/** Items are on the registry under the named triggers their reactions name */
export declare function registerNamedReactions(): void;
export declare const midiItemReactions: ResponseContributor;
