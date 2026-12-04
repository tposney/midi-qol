import { type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";
export declare const SEARCH_ID = "midi-qol.search";
export declare const SEARCH_SKILLS: readonly ["prc", "inv"];
export interface SearchCandidate {
    /** Unique in one search (for the messages) */
    id: string;
    /** Named in the messages once found ("Orc1", "a trap on the door") */
    label: string;
    dc: number;
    /** The skills that can find it (default: Perception) */
    skills?: string[];
    /** Where it is, held to Search's reach (range and sight); none: the contributor has checked it */
    target?: InteractionTarget;
    kind?: InteractionTargetKind;
    found(searcher: TokenDocument.Implementation, total: number): Promise<unknown> | unknown;
}
export interface SearchablesContributor {
    /** What could be found by this searcher (before reach and the roll) */
    candidates(searcher: TokenDocument.Implementation): SearchCandidate[];
}
declare module "../../api/services.js" {
    interface MidiServices {
        searchables: SearchablesContributor;
    }
}
export declare function defineSearchablesService(): void;
/** Everything a search by this searcher could find now: the contributors' candidates within Search's reach */
export declare function searchCandidates(searcher: TokenDocument.Implementation): SearchCandidate[];
export declare function runSearch(context: InteractionContext): Promise<false | undefined>;
/**
 * The hiding enemies a Search's total finds and misses, within Search's reach (the CAT Search macro)
 * @param searcher the searching creature's token
 * @param total the Search's roll total, compared with each hider's DC
 */
export declare function searchHidden(searcher: TokenDocument.Implementation, total: number): {
    found: TokenDocument.Implementation[];
    missed: TokenDocument.Implementation[];
};
export declare function registerSearchContributors(): void;
