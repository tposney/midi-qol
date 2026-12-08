import { type Cancellable } from "../api/contracts.js";
export interface ConcentrationCheckPoint extends Cancellable {
    readonly actor: Actor.Implementation;
    /** The save's DC; may be changed */
    dc: number;
}
export interface DeathSavePoint extends Cancellable {
    readonly actor: Actor.Implementation;
}
/** `effect`: the reaction window as it will be once spent */
export interface ReactionSpendPoint extends Cancellable {
    readonly actor: Actor.Implementation;
    readonly effect: ActiveEffect.Implementation;
}
export interface OpportunityPoint extends Cancellable {
    /** The creature leaving the reactor's reach, and the creature that would attack */
    readonly mover: TokenDocument.Implementation;
    readonly reactor: TokenDocument.Implementation;
    readonly movementAction: string;
    /** The mover attacked the reactor this turn */
    readonly attackedThisTurn: boolean;
}
/** The DC to ask at, or undefined when a handler cancelled the save */
export declare function runConcentrationCheck(actor: Actor.Implementation, dc: number): Promise<number | undefined>;
/** False when a handler cancelled the death save */
export declare function runDeathSave(actor: Actor.Implementation): Promise<boolean>;
/** False when a handler kept the reaction from being spent */
export declare function runReactionSpend(actor: Actor.Implementation, effect: ActiveEffect.Implementation): Promise<boolean>;
/** False when a handler says the move doesn't provoke */
export declare function runOpportunity(about: Pick<OpportunityPoint, "mover" | "reactor" | "movementAction" | "attackedThisTurn">): Promise<boolean>;
