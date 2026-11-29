import type { InteractionTarget } from "./registry.js";
type UseActivity = {
    type?: string;
    target?: {
        affects?: {
            type?: string;
        };
    };
} | undefined;
export interface ObjectTargetsProvider {
    /** A use that may target objects though its target doesn't say so (a rule: any attack) */
    applies?(activity: UseActivity): boolean;
    /** The stand-in tokens this use adds to its targets (the user's targeted object's) */
    standIns?(activity: UseActivity, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation[]> | TokenDocument.Implementation[];
}
export interface InteractionTargetProvider {
    /** The user's non-token target for the subject's interactions, if any */
    target(subject?: TokenDocument.Implementation): InteractionTarget | undefined;
}
/** Who may use an object and from how far, over each interaction's own rule */
export interface ObjectAccess {
    /** Only the GM is offered its interactions */
    gmOnly?: boolean;
    /** Feet a creature must be within to use it, for every interaction on it */
    range?: number;
}
export interface InteractionAccessProvider {
    /** The object's access (never asked for a creature) */
    access(target: InteractionTarget, kind: string): ObjectAccess | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        objectTargets: ObjectTargetsProvider;
        interactionTarget: InteractionTargetProvider;
        interactionAccess: InteractionAccessProvider;
    }
}
export declare const STAND_IN_FLAG = "standInFor";
export declare function defineObjectSurface(): void;
/** Whether a use may target objects: its target affects objects, or a provider's rule says so */
export declare function useTargetsObjects(activity: UseActivity): boolean;
/** The stand-ins a use adds to its targets */
export declare function useStandIns(activity: UseActivity, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation[]>;
/** What an interaction of the subject acts on: the provider's target, else the user's first token target */
export declare function interactionTarget(subject: TokenDocument.Implementation | undefined): InteractionTarget | undefined;
/** An object's access; a creature has none (its token's data doesn't limit Help or Grapple) */
export declare function objectAccess(target: InteractionTarget | undefined, kind: string): ObjectAccess | undefined;
export {};
