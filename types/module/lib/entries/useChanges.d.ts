import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import type { EntryAction } from "./types.js";
/**
 * `{ effect: "apply" | "remove", what, to? }`: `what` a status id, an effect on the entry's item (its id or name), or
 * for remove `{ origin: "this item" }` (the effects the entry's item applied). `to` as `for` (default "self"), or
 * "anyone" (every creature on the scene). The copy ends with `dependsOn` ("concentration", one of the item's effects
 * the use's actor has from it, or a status the use's actor has) or `dependsOnItem` (the identifier of the user's item whose effect the creature given the
 * copy has); `expiry: "useEnd"` with the use. A copy records the item effect it was made from (`fromEffect`).
 */
/** The use is over (its Cleanup step, finished or aborted): the effects it applied until it ends are removed */
export declare function endUseEffects(workflow: Workflow): Promise<void>;
/**
 * The condition ends on the actor (lib/entries/conditionRemoval.ts): every effect of its own that carries the status,
 * not only dnd5e's bare status effect. An item's transfer effect is the item's and is left. `whole`: an effect that
 * carries more (another status, changes that are not the condition's own) ends too, in place of losing just the status.
 */
export declare function endCondition(actor: Actor.Implementation, statusId: string, { whole, reason }?: {
    whole?: boolean;
    reason?: string;
}): Promise<boolean>;
/** Actions run for a use as its activity's own (a drawn table row of the activity's table) */
export declare function runActivityActions(workflow: Workflow, id: string, list: readonly EntryAction[]): Promise<string[]>;
/**
 * The owner's items an enchantment may go on: those named (identifiers, base items or names, comma separated), or with
 * "*" every item the activity may enchant (dnd5e's restrictions)
 */
export declare function ownItems(actor: Actor.Implementation, wanted: string, activity?: Activity): Item.Implementation[];
export declare const ANY_ITEM = "*";
/**
 * An enchant activity's enchantment (by name, default the first that applies at its level) put on an item of the
 * actor's, without dnd5e's drop, replacing one the activity put there before; several items that fit: the user picks.
 * It ends with an effect the activity's item put on the actor (dnd5e's dependentOn). False: no such item or enchantment.
 */
export declare function placeEnchantment(activity: Activity, actor: Actor.Implementation, wanted: string, effectName?: string): Promise<boolean>;
/** An enchant activity that names the user's item to enchant (its `enchantItem`): placed as its effects are applied */
export declare function placeOwnEnchantment(workflow: Workflow): Promise<void>;
export declare function registerUseChanges(): void;
