/**
 * Per observer: a hiding target is hidden from an enemy viewer that can see, unless (passive) it beats the hide DC
 * @param forRules midi's rules asking (canSee): Hiding counts only with a per observer choice; the map always
 */
export declare function perObserverHidden(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation, forRules?: boolean): boolean;
export declare function registerHiddenAdvantageRule(): void;
