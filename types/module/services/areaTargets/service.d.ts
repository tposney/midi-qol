import { defineService } from "../../api/services.js";
export interface AreaTargetsQuery {
    /** The area: possibly unsaved (the one being placed) */
    region: RegionDocument.Implementation;
    /** The creatures that may be targeted, on the area's scene */
    candidates: readonly TokenDocument.Implementation[];
    /** The creature the area is from (its user), when known */
    source?: TokenDocument.Implementation;
    /** Walls stop the area (the Auto target setting's walls block choices) */
    wallsBlock: boolean;
    /** The Auto target action in force */
    autoTarget: string;
}
export interface AreaTargetsChange {
    add?: Iterable<string>;
    remove?: Iterable<string>;
}
export interface AreaTargetsProvider {
    /** The ids of the candidates in the area; undefined when it can't answer (midi's own test answers) */
    contains(query: AreaTargetsQuery): Iterable<string> | undefined;
}
export interface AreaTargetRule {
    /** Candidates to add to or remove from the answer (`inside`: the answer so far) */
    adjust(query: AreaTargetsQuery, inside: ReadonlySet<string>): AreaTargetsChange | undefined | void;
}
declare module "../../api/services.js" {
    interface MidiServices {
        areaTargets: AreaTargetsProvider;
        areaTargetRules: AreaTargetRule;
    }
}
/** midi's own provider: the one that answers when the provider in use can't */
export declare const MIDI_AREA_TARGETS = "midi-qol";
export declare let areaTargetsService: ReturnType<typeof defineService<AreaTargetsProvider>>;
export declare let areaTargetRulesService: ReturnType<typeof defineService<AreaTargetRule>>;
export declare function defineAreaTargetsService(): void;
/**
 * The answer: the provider's (midi's own when it can't answer), then every rule's change, last to first. Only
 * candidates are ever in it. A provider or rule that throws is reported and passed over.
 * @param provider the provider in use
 * @param own midi's own provider, asked when `provider` gives no answer
 * @param rules highest priority first
 */
export declare function combineAreaTargets(provider: AreaTargetsProvider | undefined, own: AreaTargetsProvider | undefined, rules: readonly AreaTargetRule[], query: AreaTargetsQuery, problem?: (message: string, err: unknown) => void): Set<string>;
/** The ids of the candidates the area contains */
export declare function areaTargetIds(query: AreaTargetsQuery): Set<string>;
