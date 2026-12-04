export type ChecklistPhase = "start" | "end";
export interface ChecklistItem {
    label: string;
    /** "pending": runs or waits now; "ending": ends soon; "limit": limits what it can do; "unused": not used this turn; "held": readied or concentrating */
    kind: "pending" | "ending" | "limit" | "unused" | "held";
    icon?: string;
    detail?: string;
    phase: ChecklistPhase;
}
export type ChecklistContributor = (actor: Actor.Implementation, phase: ChecklistPhase) => Omit<ChecklistItem, "phase">[] | undefined;
export declare function registerChecklistContributor(id: string, contributor: ChecklistContributor, options?: {
    priority?: number;
}): () => void;
/**
 * The checklist for a creature at a phase (both when none is given)
 * @param actor the creature
 * @param phase `start` or `end` of its turn
 */
export declare function checklistFor(actor: Actor.Implementation, phase?: ChecklistPhase): ChecklistItem[];
export declare function setupChecklist(): void;
export declare const checklistApi: {
    for: typeof checklistFor;
    register: typeof registerChecklistContributor;
    contributors: () => string[];
};
