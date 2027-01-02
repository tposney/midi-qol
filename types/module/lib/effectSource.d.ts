import type { Activity } from "../../globals.js";
import { type EffectFilter, type EffectFacts as FilterFacts } from "./entries/effectFilter.js";
/** An item's identifier as dnd5e reads it (`item.identifier`): the stored one, else its name's slug (a hand-made item stores none) */
export declare function itemIdentifier(item: Item.Implementation | null | undefined): string | undefined;
/** An effect on an item that is the item's own (worn, or a template it applies), not an applied enchantment */
export declare function isOwnItemEffect(effect: ActiveEffect.Implementation): effect is ActiveEffect.Implementation & {
    parent: Item.Implementation;
};
/** The activity that applied an effect (dnd5e's system.origin, DAE's flags.dae.activity), while it still exists */
export declare function applyingActivity(effect: ActiveEffect.Implementation): Activity | undefined;
/**
 * The item an effect came from: an item's own effect, the item it is linked to, else its own item; else the activity that applied it; else the item its
 * origin leads to (an item, an activity, or a concentration effect whose origin is the spell)
 */
export declare function effectSourceItem(effect: ActiveEffect.Implementation): Item.Implementation | undefined;
/** The creature an effect came from: its source item's actor, else the actor (or token's actor) its origin names */
export declare function effectSourceActor(effect: ActiveEffect.Implementation): Actor.Implementation | undefined;
/** The item an effect came from and the item effect it copies (dnd5e's profile, or a rule's copy's midi `fromEffect`) */
export declare function effectSource(effect: ActiveEffect.Implementation): {
    item?: Item.Implementation;
    effectId?: string;
};
/**
 * One of an item's effects as a rule names it: by id, else by name (hand-written rules; an enchantment's rider copy,
 * which dnd5e gives a new id)
 */
export declare function itemEffect(item: Item.Implementation | null | undefined, ref: unknown): ActiveEffect.Implementation | undefined;
/**
 * `hasEffect`'s ref: an item identifier, `{ item?, effect?, origin? }` (identifier, source effect id, the copy's origin),
 * or an effect filter (`{ statuses?, fromTypes?, ... }`: an effect removal would end it; Hallow's ward)
 */
export type EffectRef = string | {
    item?: string;
    effect?: string;
    origin?: string;
} | EffectFilter;
/** What an effect on `actor` is, for a filter */
export declare function effectFilterFacts(effect: ActiveEffect.Implementation, actor: Actor.Implementation): FilterFacts;
export declare function matchesEffect(effect: ActiveEffect.Implementation, ref: EffectRef): boolean;
/** The creature's applied effects matching `ref` */
export declare function effectsMatching(actor: Actor.Implementation | null | undefined, ref: EffectRef): ActiveEffect.Implementation[];
/**
 * The item an effect's origin leads to. `bearer`: the actor with the effect, whose own copy stands in for an origin left inside the compendium it was imported from.
 * @param origin the origin uuid: an item's, or an activity's or effect's, which is followed to its item
 * @param alreadyVisited origins already followed; one met again gives undefined, so a loop of origins ends
 * @param bearer the actor with the effect; its item with the same id answers for a compendium origin
 */
export declare function getItemFromEffectOrigin(origin: string, alreadyVisited?: string[], bearer?: Actor.Implementation | null): Item.Implementation | undefined;
