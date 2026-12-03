export declare const STEP_HOOKS_SINCE: "14.20.0";
export declare const STEP_HOOKS_UNUSED_UNTIL: "14.21.0";
export declare const STEP_HOOKS_USED_UNTIL: "14.24.0";
/** The release a step hook is removed in; `name` is `pre<Step>` / `post<Step>` */
export declare function stepHookUntil(name: string, premades?: boolean): string;
/** Called as a step's hooks are about to be: warns once per hook that something listens to (`suffixes`: the item, activity and use ids a hook may be narrowed to) */
export declare function warnStepHooks(name: string, suffixes: (string | null | undefined)[], listening: (hook: string) => boolean): void;
/**
 * Where a use's attack, its damage and the use itself are done, by the pass of its point (`use.<pass>`): the hook
 * called there (deprecated: midi's handler on the point) and the fact raised after it. What replaces the hook like for
 * like is the point (waited for, the workflow in hand): most listeners do awaited work there. The fact is for those
 * that only observe.
 */
export declare const COMPLETIONS: Readonly<{
    readonly attackRollComplete: {
        readonly hook: "midi-qol.AttackRollComplete";
        readonly fact: "use.attackRolled";
    };
    readonly damageRollComplete: {
        readonly hook: "midi-qol.DamageRollComplete";
        readonly fact: "use.damageRolled";
    };
    readonly rollComplete: {
        readonly hook: "midi-qol.RollComplete";
        readonly fact: "use.completed";
    };
}>;
export type CompletionPass = keyof typeof COMPLETIONS;
/** As warnStepHooks, for a completion place's hook: these go in 14.24.0 */
export declare function warnCompletionHook(pass: CompletionPass, suffixes: (string | null | undefined)[], listening: (hook: string) => boolean): void;
