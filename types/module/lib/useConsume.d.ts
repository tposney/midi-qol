/** What a use spends */
export interface UseConsume {
    action?: boolean;
    bonusAction?: boolean;
    reaction?: boolean;
    resources?: boolean | number[];
    spellSlot?: boolean;
}
interface ConsumeSource {
    consume?: boolean | UseConsume;
    midiOptions?: {
        isReaction?: boolean;
        workflowOptions?: {
            notAction?: boolean;
            notBonusAction?: boolean;
            notReaction?: boolean;
        };
    };
}
/**
 * The use's `consume` as a complete object, then midi's options. `false`: no part spent; `true` or a part not named: as
 * the use costs (dnd5e's defaults: a cast's linked spell spends no slot). `isReaction` (taken as the creature's
 * reaction): `{ reaction: true, action: false, bonusAction: false }`, a part the caller named kept; `notAction`,
 * `notBonusAction`, `notReaction`: that part `false`, neither checked nor spent.
 */
export declare function useConsume(usage: ConsumeSource): UseConsume;
export {};
