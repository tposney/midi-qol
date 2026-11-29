export interface ChangeOffer {
    /** Label: `midi-qol.ItemView.Sometimes.<id>` */
    id: string;
    /** The chip it is offered on: a damage part, the targets line, the basics line */
    chip: "part" | "target" | "basics";
    /** When the change can still be made */
    on: "use.configure" | "use.targeted";
    /** What the rule starts as (`die`: the damage part's die) */
    change(die?: number): Record<string, unknown>;
}
/** The next die up, d12 at most */
export declare const nextDie: (die?: number) => number;
export declare const CHANGE_OFFERS: readonly ChangeOffer[];
/** The offers for an open card field ("part.0", "target", "basics"; "all": every one) */
export declare function changeOffersFor(field: string | undefined): ChangeOffer[];
