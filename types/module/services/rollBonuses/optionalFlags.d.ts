import { type OfferedBonus, type RollBonusQuery } from "./service.js";
export declare const OPTIONAL_FLAGS_CONTRIBUTOR = "midi-qol.optionalFlags";
/** A flag's candidate: its flag (both values withdrawn when one is used), its name, where its data is and whether it shows its roll */
export interface FlagCandidateFields {
    flagKey: string;
    flagLabel: string;
    flagOwner: object;
    displayRoll?: boolean;
}
export type FlagBonusButton = {
    icon: string;
    label: string;
    value: string;
    key: string;
};
/** A flag's buttons for a roll: its own selector's value and its `.all` value, labelled */
export declare function flagBonusButtons(actor: Actor.Implementation, flag: string, flagSelector: string, owner: object | undefined, item: Item | undefined): FlagBonusButton[];
/** Whether a flag still has a use left (`count` and `countAlt`) */
export declare function flagHasUses(actor: Actor.Implementation, flagKey: string, owner?: object): boolean;
/** The flag fields of an offered bonus, when it is a flag's */
export declare function flagFields(candidate: OfferedBonus): FlagCandidateFields | undefined;
/** The roll data a roll's bonuses evaluate with: a use's own rolls its activity's, any other roll its roller's */
export declare function bonusRollData(query: RollBonusQuery): object;
/** Whether the roll's before and after are shown: the Display Bonus Rolls setting, or a flag offered that asks for it */
export declare function showsBonusRolls(candidates: readonly OfferedBonus[]): boolean;
export declare function registerOptionalFlagBonuses(): void;
