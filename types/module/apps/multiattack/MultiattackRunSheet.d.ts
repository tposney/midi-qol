declare const MultiattackRunSheet_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class MultiattackRunSheet extends MultiattackRunSheet_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
            scrollable: string[];
        };
    };
    actor: Actor.Implementation;
    constructor(actor: Actor.Implementation);
    /** Opens (or brings up) the creature's run sheet */
    static show(actor: Actor.Implementation): MultiattackRunSheet;
    static refresh(actor: Actor.Implementation | null | undefined): void;
    get title(): string;
    _prepareContext(options: any): Promise<{
        closed: boolean;
        gm: boolean;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    } | {
        closed: boolean;
        gm: boolean;
        aboutOpen: boolean;
        source: string;
        provider: string | undefined;
        guess: boolean;
        skipped: string[];
        view: import("./planView.js").PlanView | undefined;
        uses: {
            name: string;
            targets: string;
            result: string;
            damage: string | number;
        }[];
        attacksLeft: number | undefined;
        next: {
            uuid: string;
            img: import("fvtt-types/src/foundry/common/data/fields.mjs").FilePathField.InitializedType<{
                categories: ["IMAGE"];
                initial: (data: unknown) => string;
            }>;
            label: string;
        }[];
        done: boolean;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
    _onRender(context: any, options: any): Promise<void>;
    _onClose(options: any): void;
}
export declare function setupMultiattackSheet(): void;
export {};
