/** Whether the actor stands in for an object: not a creature, and its data names whose rules it runs */
export declare function isObjectStandIn(actor: Actor.Implementation | null | undefined): boolean;
/** The document whose rules the actor runs: the one its data names (none when that is gone), else the actor itself */
export declare function rulesDocumentOf(actor: Actor.Implementation): foundry.abstract.Document.Any | undefined;
