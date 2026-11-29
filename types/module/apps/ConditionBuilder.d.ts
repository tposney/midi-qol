interface ConditionBuilderOptions {
    value: string;
    label?: string;
    parent?: Actor | Item | null;
    onSubmit: (value: string) => void;
}
declare const ConditionBuilder_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
/**
 * A condition built from phrases (lib/entries/conditionPhrases.ts): a group is a box whose rows share one "and" or
 * "or", nested groups are nested boxes, and a piece no phrase fits is a row of expression. It writes the expression.
 */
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
    _prepareContext(options: foundry.applications.api.ApplicationV2.RenderOptions): Promise<import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.RenderContext & {
        tree: Record<string, unknown>;
        groups: {
            label: string;
            phrases: {
                value: string;
                label: string;
            }[];
        }[];
        codeValue: string;
        words: string;
        expression: string;
        problem: string;
        canName: boolean;
    }>;
}
export {};
