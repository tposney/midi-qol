import type { GenericActionTarget } from "./registry.js";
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
export interface GenericActionTargetProvider {
    /** The user's non-token target for the subject's generic actions, if any */
    target(subject?: TokenDocument.Implementation): GenericActionTarget | undefined;
}
/** Who may use an object and from how far, over each generic action's own rule */
export interface ObjectAccess {
    /** Only the GM is offered its generic actions */
    gmOnly?: boolean;
    /** Feet a creature must be within to use it, for every generic action on it */
    range?: number;
}
export interface GenericActionAccessProvider {
    /** The object's access (never asked for a creature) */
    access(target: GenericActionTarget, kind: string): ObjectAccess | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        objectTargets: ObjectTargetsProvider;
        genericActionTarget: GenericActionTargetProvider;
        genericActionAccess: GenericActionAccessProvider;
    }
}
export declare function defineObjectSurface(): void;
/** Whether a use may target objects: its target affects objects, or a provider's rule says so */
export declare function useTargetsObjects(activity: UseActivity): boolean;
/** The stand-ins a use adds to its targets */
export declare function useStandIns(activity: UseActivity, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation[]>;
/** What a generic action of the subject acts on: the provider's target, else the user's first token target */
export declare function genericActionTarget(subject: TokenDocument.Implementation | undefined): GenericActionTarget | undefined;
/** An object's access; a creature has none (its token's data doesn't limit Help or Grapple) */
export declare function objectAccess(target: GenericActionTarget | undefined, kind: string): ObjectAccess | undefined;
export {};
