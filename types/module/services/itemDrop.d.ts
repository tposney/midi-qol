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
/** midi's own drop: unequipped (the creature keeps them) */
export declare function letGo(items: Item.Implementation[], { actor }: ItemDropHolder): Promise<boolean>;
/** The items dropped by the active provider (midi's: let go of), then out of the creature's hands whichever dropped them */
export declare function dropItems(items: Item.Implementation[], holder: ItemDropHolder): Promise<boolean>;
export declare function registerItemDrop(): void;
export declare const itemDropApi: {
    drop: typeof dropItems;
    letGo: typeof letGo;
};
