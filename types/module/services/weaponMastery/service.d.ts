export declare const WEAPON_MASTERY = "weaponMastery";
export declare const MIDI_MASTERY = "midi-qol";
export declare const CAT_MASTERY = "cat";
export interface WeaponMasteryProvider {
}
declare module "../../api/services.js" {
    interface MidiServices {
        weaponMastery: WeaponMasteryProvider;
    }
}
export declare function defineWeaponMasteryService(): void;
/** midi's masteries are chosen while CAT's still apply (its setting turned back on by hand) */
export declare const masteriesOverlap: () => boolean;
