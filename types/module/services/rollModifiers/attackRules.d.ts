import { Workflow } from "../../Workflow.js";
import { type RollModifierContributor, type RollQuery } from "./service.js";
/**
 * The workflow of an attack query, with the attacker and its first target (its canvas Token, for the rules that need
 * the canvas, is `targetDocument.object`: null when it isn't drawn).
 */
export declare function attackContext(query: RollQuery): {
    workflow: Workflow;
    actor: Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>;
    targetDocument: TokenDocument;
} | undefined;
/** midi's attack rules, registered as providers of rollModifiers (midi-qol.<rule>). */
export declare const attackRollRules: Record<string, {
    label: string;
    contributor: RollModifierContributor;
    setBy?: readonly string[];
}>;
export declare function registerAttackRollRules(): void;
