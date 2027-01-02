import { type ActionProvider, type GenericActionContext, type GenericActionTarget, type GenericActionTargetKind } from "./registry.js";
export declare const SEARCH_ID = "midi-qol.search";
/**
 * A status a module may define (CONFIG.statusEffects): searching that takes time. While it is defined, Search out of
 * combat gives the searcher this status and no check now. The status is the module's whole account of it (how long it
 * lasts, what ends it early, and its own rules that search as its time passes or when it has run out).
 */
export declare const SEARCHING = "searching";
export interface SearchCandidate {
    /** Unique in one search (for the messages) */
    id: string;
    /** Named in the messages once found ("Orc1", "a trap on the door") */
    label: string;
    dc: number;
    /** The skills that can find it (default: Perception) */
    skills?: string[];
    /** Where it is, held to Search's reach (range and sight); none: the contributor has checked it */
    target?: GenericActionTarget;
    kind?: GenericActionTargetKind;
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
/**
 * Search with the creature's own Search item (midi's, CPR's): the check for the skill it searches with is the roll and
 * its use charges its cost. What the total finds is the action's, whatever the item does. Not for a search that takes time.
 */
export declare const searchWithItem: ActionProvider;
export declare function runSearch(context: GenericActionContext): Promise<false | undefined>;
/**
 * A status an effect may carry (an area's, a GM's): its creature is Lightly Obscured. The Search changes nothing for it:
 * the GM is told, and rules which of the finds stand.
 */
export declare const LIGHTLY_OBSCURED = "lightlyObscured";
/**
 * A Search's result: what the searcher's total finds with this skill among everything within Search's reach, revealed
 * once the GM confirms (the setting); the finds announced, the misses told to the GM only
 * @param subject the searching creature's token
 * @param skill the skill searched with (prc, inv)
 * @param total the check's total
 * @param quiet only what is found is said (one of many checks)
 */
export declare function resolveSearch(subject: TokenDocument.Implementation, skill: string | Record<string, number>, total?: number, quiet?: boolean): Promise<{
    found: SearchCandidate[];
    missed: SearchCandidate[];
}>;
export declare function registerSearchContributors(): void;
