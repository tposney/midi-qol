interface ConditionBuilderOptions {
    value: string;
    label?: string;
    parent?: Actor | Item | null;
    onSubmit: (value: string) => void;
}
declare const ConditionBuilder_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
/**
 * A condition built from phrases (lib/entries/conditionPhrases.ts), as filter builders draw one: a group is a box
 * whose rows are joined by one "and" or "or" (shown between them: click to switch the group), a group inside a group
 * a box inside it, the negative inside a phrase's own wording. A piece no phrase fits is a row of expression. What it
 * writes is the expression, as ever.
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
