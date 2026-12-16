import { defineService } from "../../api/services.js";
export type LifeStatus = CONFIG.StatusEffect | ActiveEffect.Implementation;
export interface LifeStateProvider {
    /** Whether the creature is down */
    isDown(actor: Actor.Implementation): boolean;
    /**
     * The status that marks the creature while it is down (added when down, removed when not), and whether its
     * combatants are marked defeated too; undefined: midi adds no marker
     */
    downMarker(actor: Actor.Implementation): {
        status: LifeStatus;
        defeated: boolean;
    } | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        lifeState: LifeStateProvider;
    }
}
export declare let lifeStateService: ReturnType<typeof defineService<LifeStateProvider>>;
export declare function defineLifeStateService(): void;
/** The active provider's answer: whether the creature is down (false when no provider answers) */
export declare function lifeIsDown(actor: Actor.Implementation): boolean;
/** The active provider's marker for a down creature, if it has one */
export declare function lifeDownMarker(actor: Actor.Implementation): {
    status: LifeStatus;
    defeated: boolean;
} | undefined;
