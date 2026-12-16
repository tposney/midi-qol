import { defineService } from "../../api/services.js";
export interface TargetACQuery {
    attacker: TokenDocument.Implementation;
    target: TokenDocument.Implementation;
    activity?: unknown;
    /** The use, at its hit check (not for a preview or the roll dialog) */
    workflow?: unknown;
}
export interface TargetACContribution {
    delta: number;
    label: string;
    /** An image for the card's icon (else a shield) */
    img?: string;
}
export interface TargetACContributor {
    for(query: TargetACQuery): TargetACContribution | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        targetAC: TargetACContributor;
    }
}
export declare let targetACService: ReturnType<typeof defineService<TargetACContributor>>;
export declare function defineTargetACService(): void;
/** Every contributor's change to the target's AC (non-zero, finite deltas only) */
export declare function targetACContributions(query: TargetACQuery): TargetACContribution[];
