type RulesDocument = (Item.Implementation | ActiveEffect.Implementation) & {
    update(data: object): Promise<unknown>;
};
/** The document's Midi QOL settings at its Rules part, the rule with this id open */
export declare function openRulesAt(doc: RulesDocument & {
    uuid: string;
}, id?: string): void;
/** Asks, naming what the rules can't say, then replaces the effect's OverTime changes by rules; opens its Rules part */
export declare function convertOvertimeAsked(effect: ActiveEffect.Implementation): Promise<boolean>;
/** Asks, naming the lines that stay in the table, then keeps the item's on-use macro lines as rules; opens its Rules part */
export declare function convertOnUseAsked(item: Item.Implementation): Promise<boolean>;
export declare function registerEntriesPart(): void;
export {};
