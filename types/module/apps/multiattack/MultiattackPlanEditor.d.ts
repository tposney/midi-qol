import { type MultiattackPlan } from "../../lib/multiattack.js";
declare const MultiattackPlanEditor_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class MultiattackPlanEditor extends MultiattackPlanEditor_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
            scrollable: string[];
        };
        footer: {
            template: string;
        };
    };
    actor: Actor.Implementation;
    constructor(actor: Actor.Implementation, plan: MultiattackPlan | undefined);
    static open(actor: Actor.Implementation): Promise<MultiattackPlanEditor>;
    get title(): string;
    _prepareContext(options: any): Promise<{
        scope: string;
        options: {
            index: number;
            groups: {
                index: number;
                count: string;
                choices: {
                    selected: boolean;
                    value: string;
                    label: string;
                }[];
            }[];
            extra: {
                index: number;
                ifAvailable: boolean;
                choices: {
                    selected: boolean;
                    value: string;
                    label: string;
                }[];
            }[];
            limits: {
                index: number;
                max: number;
                choices: {
                    selected: boolean;
                    value: string;
                    label: string;
                }[];
            }[];
            condition: string;
        }[];
        replace: {
            index: number;
            n: string;
            choices: {
                selected: boolean;
                value: string;
                label: string;
            }[];
            of: {
                selected: boolean;
                value: string;
                label: string;
            }[];
        }[];
        notes: string;
        preview: import("./planView.js").PlanView;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
}
/** The Multiattack feature's sheet: the plan in use, where it came from, Edit / Confirm / Reset (GM only) */
export declare function registerMultiattackSection(): void;
export {};
