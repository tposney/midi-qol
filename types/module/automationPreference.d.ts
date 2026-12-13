export type AutomationPreference = "midi" | "cat";
/**
 * Lists what the choice changes, and on the GM's yes applies it
 * @param prefer midi's automation or CAT's where both do the same job
 * @returns whether anything changed
 */
export declare function applyAutomationPreference(prefer: AutomationPreference): Promise<boolean>;
