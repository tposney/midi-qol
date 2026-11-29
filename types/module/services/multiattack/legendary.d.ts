/** The presenter's own clean-up when a newer offer comes (stale ones dropped) */
export declare function setOfferCloser(close: (() => void) | undefined): void;
/** An offer for the GM: a creature's legendary or lair choices; the answer the activity chosen, or none */
export interface LegendaryOffer {
    actor: Actor.Implementation;
    title: string;
    reason: string;
    choices: {
        uuid: string;
        label: string;
        cost?: number;
    }[];
}
/** The chosen activity's uuid, undefined for none, or OFFER_DIALOG: the presenter gave it up (the hub closed), the dialog asks */
type OfferPresenter = (offer: LegendaryOffer) => Promise<string | undefined>;
export declare const OFFER_DIALOG = "midi-qol.offerDialog";
/** Where the offers are shown instead of a dialog (midi's hub while it runs for the GM); none: the dialog */
export declare function setOfferPresenter(next: OfferPresenter | undefined): void;
export declare function setupLegendary(): void;
/** The turn model's view: dnd5e's legendary action count, for a creature that has them */
export declare function legendaryState(actor: Actor.Implementation): {
    max: number;
    value: number;
} | undefined;
export {};
