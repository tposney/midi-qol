import { Workflow } from "../../Workflow.js";
import { type RollModifierContributor, type RollQuery } from "./service.js";
/**
 * The workflow of an attack query, with the attacker and its first target: as a TokenDocument (proposal section 18), and
 * its canvas Token for the rules that need the canvas (sight, distance, Perceptive), undefined when it isn't drawn.
 */
export declare function attackContext(query: RollQuery): {
    workflow: Workflow;
    actor: Actor<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>;
    targetDocument: TokenDocument;
    firstTarget: Token | undefined;
} | undefined;
/** midi's attack rules, registered as providers of rollModifiers (midi-qol.<rule>). */
export declare const attackRollRules: Record<string, {
    label: string;
    contributor: RollModifierContributor;
}>;
export declare function registerAttackRollRules(): void;
