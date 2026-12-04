export type RegistryChangeType = "track" | "untrack" | "clear" | "deleteDependents";
/** Passed to the `midi-qol.dependentsRegistryChanged` hook. */
export interface RegistryChangeEvent {
    type: RegistryChangeType;
    parentUuid?: string;
    dependentUuid?: string;
}
/**
 * Documents whose `flags.dnd5e.dependentOn` names a parent that is not an ActiveEffect (dnd5e's DependentsRegistry
 * covers those). midi's delete hooks delete the dependents when the parent is deleted.
 */
export declare class MidiDependentsRegistry {
    #private;
    /**
     * The dependents of a document (or UUID) that still exist.
     * @param document the parent document, or its UUID
     */
    static get(document: foundry.abstract.Document.Any | string): foundry.abstract.Document.Any[];
    static track(parentUuid: string, dependent: foundry.abstract.Document.Any): void;
    static untrack(parentUuid: string, dependent: foundry.abstract.Document.Any): void;
    /**
     * Delete all dependents of a deleted parent.
     * @param parentUuid UUID of the deleted parent
     */
    static deleteDependents(parentUuid: string): Promise<void>;
    static clear(): void;
    static getAll(): Array<{
        parentUuid: string;
        dependentUuids: string[];
    }>;
    /** Number of parents tracked. */
    static get size(): number;
}
interface MixinDocumentInstance {
    uuid: string;
    name: string;
    flags: Record<string, any>;
    prepareData(): void;
    _onCreate(data: object, options: object, userId: string): void;
    _preUpdate(changed: object, options: object, user: User): Promise<any>;
    _onUpdate(changed: object, options: object, userId: string): void;
    _onDelete(options: object, userId: string): void;
}
/**
 * Tracks a document's `flags.dnd5e.dependentOn` in MidiDependentsRegistry, so one flag works whatever the parent is
 * (dnd5e deletes dependents of ActiveEffects itself).
 * @mixin
 */
export declare function MidiDependentDocumentMixin<T extends new (...args: any[]) => MixinDocumentInstance>(Base: T): {
    new (...args: any[]): {
        /** @inheritDoc */
        prepareData(): void;
        /** @inheritDoc */
        _onCreate(data: object, options: object, userId: string): void;
        /** @inheritDoc */
        _preUpdate(changed: object, options: object, user: User): Promise<any>;
        /** @inheritDoc */
        _onUpdate(changed: object, options: object, userId: string): void;
        /** @inheritDoc */
        _onDelete(options: object, userId: string): void;
        uuid: string;
        name: string;
        flags: Record<string, any>;
    };
} & T;
/** The item, actor effect or item effect at `path` (e.g. "Item.<id>.ActiveEffect.<id>") inside an actor. */
export declare function actorEmbeddedByPath(actor: Actor.Implementation | null | undefined, path: string): Item.Implementation | ActiveEffect.Implementation | undefined;
/**
 * A copied token, actor or scene keeps its embedded ids but gets a new UUID, so a dependentOn that pointed inside the
 * original still does. Returns the same item or effect's UUID in the copy (actorUuid), or undefined if the flag
 * doesn't point into another copy of it. A token's actor only re-points flags into another token: its base actor's
 * items depend on the base actor.
 */
export declare function repointedDependentOn(flag: unknown, actorUuid: string | null, isToken: boolean, has: (path: string) => boolean): string | undefined;
type DependentSource = {
    _id?: string | null;
    flags?: {
        dnd5e?: {
            dependentOn?: string;
        };
    } | null;
    effects?: DependentSource[] | null;
};
/** Re-point dependentOn flags in a copied actor (or token's actor) at its own items and effects. */
export declare function repointCopiedDependents(actor: Actor.Implementation | null | undefined): Promise<void>;
/** As repointCopiedDependents, for an unlinked token's delta before the token is created (midi's teleport). */
export declare function repointCopiedDependentsSource(delta: {
    items?: DependentSource[] | null;
    effects?: DependentSource[] | null;
} | null | undefined, actorUuid: string, has: (path: string) => boolean): void;
/** Whether an unlinked token's delta has a dependentOn anywhere, so its actor is worth building to re-point it. */
export declare function tokenHasDependents(token: TokenDocument.Implementation): boolean;
export {};
