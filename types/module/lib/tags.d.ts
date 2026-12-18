import type { Workflow } from "../Workflow.js";
export type TagValue = boolean | number | string | ReadonlySet<string> | undefined;
export type TagGroup = "use" | "target" | "relation" | "result" | string;
export interface TagContext {
    workflow: Workflow;
    /** The target's TokenDocument, for a target, relation or result tag */
    target?: TokenDocument.Implementation;
    /** The condition data the tag is being read from, when it is read from a condition */
    data?: Record<string, unknown>;
}
export interface TagDefinition {
    group: TagGroup;
    label: string;
    kind: "snapshot" | "derived";
    /** Needs a target */
    perTarget?: boolean;
    compute: (context: TagContext) => TagValue;
    /** Its value from condition data alone, where there is no use (a vocabulary's fact) */
    fromData?: (data: Record<string, unknown>) => TagValue;
}
interface RegisteredTag extends TagDefinition {
    name: string;
    source: string;
}
/** One stored snapshot (a list: tag names and uuids have dots, which an update reads as a path) */
export interface TagSnapshot {
    tag: string;
    target: string;
    value: boolean | number | string | string[] | null;
    set?: boolean;
}
export declare function registerTag(name: string, definition: TagDefinition, source?: string): void;
/** A source's tags removed (a vocabulary reloaded) */
export declare function unregisterTags(source: string): void;
export declare function tagDefinition(name: string): Readonly<RegisteredTag> | undefined;
export declare function tagNames(): string[];
/** Tags a module replaced: midi's or another module's (for the TroubleShooter) */
export declare function replacedTags(): readonly {
    name: string;
    source: string;
    by: string;
}[];
/** The use has reached the point its snapshot tags are fixed at: its attack roll, saves or damage roll */
export declare function useResolved(workflow: Workflow): boolean;
/**
 * A tag's value for a use (and target); undefined for an unknown tag or one that needs a target it wasn't given
 * @param workflow the use
 * @param name the tag's registered name (`target.size`)
 * @param target the target's TokenDocument, for a tag about one
 * @param data the condition data the tag is read from, passed to its function
 */
export declare function tagValue(workflow: Workflow, name: string, target?: TokenDocument.Implementation, data?: Record<string, unknown>): TagValue;
/** The statuses a use's effects apply, with the riders dnd5e applies with them (unconscious adds prone) */
export declare function useStatuses(activity: Workflow["activity"] | undefined): Set<string>;
/** The use as conditions read it (`use`): its raw Workflow is the condition's `workflow` */
export declare function useView(workflow: Workflow): Record<string, unknown>;
/**
 * The tags as condition data: `tags.target.size`, `tags.use.properties.has("hvy")`; each worked out when read.
 * Names are `group.name`; a deeper name (`my-module.marked.by`) nests.
 * @param workflow the use
 * @param target the target's TokenDocument, for the tags about one
 * @param data the condition data the tags are read from, passed to their functions
 */
export declare function tagsView(workflow: Workflow, target?: TokenDocument.Implementation, data?: Record<string, unknown>): Record<string, unknown>;
/** The tags that need no use, for a condition read outside one */
export declare function dataTagsView(data: Record<string, unknown>): Record<string, unknown>;
/** The identifiers of the user's items whose effects the target has (an effect's origin: the item, or one of its activities) */
/** A creature's active effects that one of `user`'s items applied, with that item's identifier (Gut Shot, Hunter's Mark) */
export declare function effectsFromUserItems(creature: Actor.Implementation | null | undefined, user: Actor.Implementation | null | undefined): {
    effect: ActiveEffect.Implementation;
    identifier: string;
}[];
export declare function registerMidiTags(): void;
export {};
