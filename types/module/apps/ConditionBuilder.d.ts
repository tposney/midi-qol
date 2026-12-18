interface ConditionBuilderOptions {
    value: string;
    label?: string;
    parent?: Actor | Item | null;
    /** Where the condition is: a rule's event ids, ["activity"] for an activity's or item's own (conditionPhraseDefs) */
    scope?: readonly string[];
    onSubmit: (value: string) => void;
}
/**
 * The builder's rows inline in another form: its rows (the builder's group template) drawn in `host`, `onChange`
 * given the expression after each edit. Nested groups, code rows and the add menu work as in the window. Resolves once
 * the rows are first drawn.
 */
export declare function mountConditionRows(host: HTMLElement, options: {
    value: string;
    label?: string;
    parent?: Actor | Item | null;
    scope?: readonly string[];
    onChange: (value: string) => void;
    keep?: {
        tree?: unknown;
    };
}): Promise<void>;
declare const ConditionBuilder_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class ConditionBuilder extends ConditionBuilder_base {
    #private;
    constructor(options: ConditionBuilderOptions);
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        form: {
            template: string;
            scrollable: string[];
        };
    };
    get title(): string;
    /** The expression the tree stands for */
    get value(): string;
    _prepareContext(options: foundry.applications.api.ApplicationV2.RenderOptions): Promise<import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.RenderContext & Record<string, unknown> & {
        words: string;
        expression: string;
        problem: string;
        canName: boolean;
    }>;
}
export {};
