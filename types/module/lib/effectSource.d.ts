/**
 * The item an effect came from and the item effect it copies, never by name: an item's own effect is its own source;
 * an applied copy has dnd5e's record (`system.origin`: its activity and the effect profile), else its `origin` (an
 * item, an activity, or a concentration effect whose origin is the spell); a rule's copy has midi's `fromEffect`
 */
export declare function effectSource(effect: ActiveEffect.Implementation): {
    item?: Item.Implementation;
    effectId?: string;
};
/**
 * One of an item's effects as a rule names it: by id, else by name (hand-written rules; an enchantment's rider copy,
 * which dnd5e gives a new id)
 */
export declare function itemEffect(item: Item.Implementation | null | undefined, ref: unknown): ActiveEffect.Implementation | undefined;
/** `hasEffect`'s ref: an item identifier, or `{ item?, effect?, origin? }` (identifier, source effect id, the copy's origin) */
export type EffectRef = string | {
    item?: string;
    effect?: string;
    origin?: string;
};
export declare function matchesEffect(effect: ActiveEffect.Implementation, ref: EffectRef): boolean;
/** The creature's applied effects matching `ref` */
export declare function effectsMatching(actor: Actor.Implementation | null | undefined, ref: EffectRef): ActiveEffect.Implementation[];
