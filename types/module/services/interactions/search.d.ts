import type { Activity } from "../../../globals.js";
import { type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";
export declare const SEARCH_ID = "midi-qol.search";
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
/**
 * The searcher's own Search item (system.identifier `search`): the check activity for the skill it searches with, among
 * the item's allowed ones (searchSkills); none: the interaction's own roll; false: the choice was cancelled
 */
export declare function searchActivity(context: InteractionContext): Promise<Activity | null | false>;
export declare function runSearch(context: InteractionContext): Promise<false | undefined>;
/**
 * A Search's result: what the searcher's total finds with this skill among everything within Search's reach, revealed
 * once the GM confirms (the setting); the finds announced, the misses told to the GM only
 * @param subject the searching creature's token
 * @param skill the skill searched with (prc, inv)
 * @param total the check's total
 */
export declare function resolveSearch(subject: TokenDocument.Implementation, skill: string, total: number): Promise<{
    found: SearchCandidate[];
    missed: SearchCandidate[];
}>;
export declare function registerSearchContributors(): void;
