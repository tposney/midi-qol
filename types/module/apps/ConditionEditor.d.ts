interface ConditionEditorOptions {
    value: string;
    key: string;
    effect?: ActiveEffect;
    label?: string;
    parent: Actor | Item | null;
    /** Where the condition is: a rule's event ids, ["activity"] for an activity's or item's own (a rule isn't given bare `reaction`) */
    scope?: readonly string[];
    onSubmit: (value: string) => void;
    onCancel: () => void;
}
type Completion = {
    type: string;
    detail?: string;
    info?: string;
    children?: Record<string, Completion>;
};
/**
 * What entries, reactions and tags add to a condition (lib/entries/conditionData.ts, lib/reactionReach.ts), the tags
 * from their registry so a module's are offered as soon as it registers them.
 */
export declare function entryCompletions(): Record<string, Completion>;
/** Whether the condition is a rule's: its scope is the rule's events (an activity's or item's own names "activity"; a flag's has none) */
export declare const isRuleScope: (scope?: readonly string[]) => boolean;
declare const ConditionEditor_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class ConditionEditor extends ConditionEditor_base {
    #private;
    originalValue: string;
    flagKey: string;
    effect: ActiveEffect | undefined;
    label: string | undefined;
    parentDoc: Actor | Item | null;
    scope: readonly string[] | undefined;
    onSubmitCallback: (value: string) => void;
    onCancelCallback: () => void;
    submitted: boolean;
    constructor(editorOptions: ConditionEditorOptions, appOptions?: Partial<foundry.applications.api.ApplicationV2.Configuration>);
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        form: {
            template: string;
        };
    };
    get title(): string;
    _prepareContext(options: foundry.applications.api.ApplicationV2.RenderOptions): Promise<Record<string, any>>;
    _onRender(context: Record<string, any>, options: foundry.applications.api.ApplicationV2.RenderOptions): Promise<void>;
    /** The names a condition may read: what the autocomplete offers, and JavaScript's own; undefined without the autocomplete module */
    static knownNames(parent?: Actor | Item | null, scope?: readonly string[]): Set<string> | undefined;
    get hasUnsavedChanges(): boolean;
    close(options?: foundry.applications.api.ApplicationV2.ClosingOptions): Promise<this | void>;
    _preClose(options: any): Promise<void>;
}
export {};
