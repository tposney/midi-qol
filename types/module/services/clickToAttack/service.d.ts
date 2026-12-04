import type { Activity } from "../../../globals.js";
/** The player's own choice (a user setting, so the GM can set it for them in the Turn HUD window) */
export declare const CLICK_TO_ATTACK_SETTING = "clickToAttackOn";
/** The table allows click to attack (midi's world setting) */
export declare const clickToAttackAllowed: () => boolean;
/** Click to attack for this user: allowed by the table, and the player hasn't turned it off */
export declare const clickToAttackEnabled: () => boolean;
/** The player's choice (init) */
export declare function registerClickToAttackSetting(): void;
/** A use a click on a token targets: an attack, save, damage or healing whose prepared target (dnd5e's: the item's
 * unless the activity overrides it) has no area and isn't the user or a space, and whose prepared range isn't Self */
export declare function clicksTarget(activity: Activity | null | undefined): activity is Activity;
/**
 * The actor's default attack: its last, else its first equipped weapon's
 * @param actor the attacker; without one there is no default
 */
export declare function defaultAttack(actor: Actor.Implementation | null | undefined): Activity | undefined;
/**
 * Waits for a click on a token to attack it with this activity (`attackMode`: dnd5e's, e.g. offhand)
 * @param activity the activity the click uses
 * @param options `attackMode`: dnd5e's attack mode for the attack
 */
export declare function primeAttack(activity: Activity, { attackMode }?: {
    attackMode?: string;
}): boolean;
/** A HUD's use of an activity: with Click to attack on, a use on a creature (an attack, a save...) with no target
 * waits for a click on one */
export declare function useOrPrime(activity: Activity & {
    use?(usage?: object): Promise<unknown>;
}, usage?: object): Promise<void>;
export declare function cancelPrimed(): void;
/**
 * The attack against the target: midi's use, with the target as its only one
 * @param activity the activity used
 * @param target the token attacked
 * @param options `attackMode`: dnd5e's attack mode for the attack
 */
export declare function attackTarget(activity: Activity, target: TokenDocument.Implementation, { attackMode }?: {
    attackMode?: string;
}): Promise<import("../../Workflow.js").Workflow | undefined>;
/**
 * A left click on a token (patching.ts's Token._onClickLeft wrapper asks first; libWrapper allows midi one wrapper per
 * method): the primed attack, or Alt+click's default attack. True when the click was taken (the token's own click then
 * doesn't happen).
 */
export declare function clickToAttackTakes(token: Token.Implementation, event: {
    altKey?: boolean;
    interactionData?: {
        originalEvent?: {
            altKey?: boolean;
        };
    };
} & object): boolean;
export declare function setupClickToAttack(): void;
/** Click to attack: prime a use for the next clicked token, cancel it, check the setting, and attack a token with a creature's default attack. */
export declare const clickToAttackApi: {
    prime: typeof primeAttack;
    cancel: typeof cancelPrimed;
    enabled: () => boolean;
    allowed: () => boolean;
    defaultAttack: typeof defaultAttack;
    attack: typeof attackTarget;
};
