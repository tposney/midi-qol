export interface ItemDropHolder {
    actor: Actor.Implementation;
    token?: TokenDocument.Implementation;
}
export interface ItemDropProvider {
    /** The holder's items let go of; true when done */
    drop(items: Item.Implementation[], holder: ItemDropHolder): Promise<boolean>;
}
declare module "../api/services.js" {
    interface MidiServices {
        itemDrop: ItemDropProvider;
    }
}
/** Unequipped and out of the creature's hands (a stored hand set; one seeded from equipment follows the unequip) */
export declare function letGo(items: Item.Implementation[], { actor }: ItemDropHolder): Promise<boolean>;
/** The items dropped by the active provider (midi's: let go of) */
export declare function dropItems(items: Item.Implementation[], holder: ItemDropHolder): Promise<boolean>;
export declare function registerItemDrop(): void;
export declare const itemDropApi: {
    drop: typeof dropItems;
    letGo: typeof letGo;
};
