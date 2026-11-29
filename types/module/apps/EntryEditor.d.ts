import type { Entry } from "../lib/entries/types.js";
import { type OverlayMode } from "../lib/entries/overlays.js";
import { type ActivityBranch } from "../lib/entries/activityCard.js";
import { type EntryDocument, type View, type OverlayShow, effectSummary, canEditEntries, entriesOfDocument, EditorState } from "./entryEditorState.js";
export { effectSummary, canEditEntries, entriesOfDocument };
declare const EntryEditor_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/document-sheet.mjs").default>;
export declare class EntryEditor extends EntryEditor_base<foundry.abstract.Document.Any, foundry.applications.api.DocumentSheetV2.RenderContext<foundry.abstract.Document.Any>> {
    #private;
    /** Everything the editor holds: its parts (entryEditor*.ts) are functions of it */
    readonly ed: EditorState;
    /** `options.view`: the view to open in (else the user's last); `options.sheet`: the item's sheet (EntrySheet) */
    constructor(document: EntryDocument, options?: {
        view?: View;
        sheet?: boolean;
    } & Record<string, unknown>);
    /** Closing with unsaved changes asks first (`options.discard`: no question) */
    close(options?: Record<string, unknown>): Promise<void | this>;
    static DEFAULT_OPTIONS: foundry.applications.api.DocumentSheetV2.DefaultOptions;
    static PARTS: {
        editor: {
            template: string;
            scrollable: string[];
        };
    };
    get title(): string;
    /** Whether this is the item's sheet (EntrySheet) rather than an editor opened beside it */
    get isItemSheet(): boolean;
    /** An editor beside the sheet can be opened more than once for an item; the item's sheet once */
    _initializeApplicationOptions(options: Parameters<foundry.applications.api.DocumentSheetV2<foundry.abstract.Document.Any>["_initializeApplicationOptions"]>[0]): import("fvtt-types/src/foundry/client/applications/api/document-sheet.mjs").default.Configuration<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.Any, import("fvtt-types/src/foundry/client/applications/api/document-sheet.mjs").default.Any>;
    /** An editor beside the sheet keeps its drafts as they are: it isn't re-rendered when the item changes (the sheet is) */
    _onFirstRender(context: Parameters<foundry.applications.api.DocumentSheetV2<foundry.abstract.Document.Any>["_onFirstRender"]>[0], options: Parameters<foundry.applications.api.DocumentSheetV2<foundry.abstract.Document.Any>["_onFirstRender"]>[1]): Promise<void>;
    /** An overlay drawn as the item it makes, or its base, is read: only the overlay item itself is edited here */
    get isEditable(): boolean;
    /** The item view's parts: the editor, and each registered pane as its own (drawn alone when only it changes) */
    _configureRenderParts(options: any): Record<string, import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.HandlebarsTemplatePart>;
    _preparePartContext(partId: any, context: any, options: any): Promise<any>;
    /** A pane's own button */
    _onClickAction(event: PointerEvent, target: HTMLElement): void;
    _prepareContext(options: any): Promise<{
        json: string;
        entry: Entry;
        events: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        who: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        whoJson: string | undefined;
        near: {
            within: number | "reach";
            of: string;
            filter: string;
        } | undefined;
        offers: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        costFrom: string;
        limits: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        activities: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        rawDo: string;
        actionCards: {
            focusHidden: boolean;
        }[] | undefined;
        only: string | undefined;
        onlyAction: boolean;
        cardsShown: boolean;
        rawChoose: string;
        choice: {
            has: boolean;
            kinds: {
                value: string;
                label: string;
                selected: boolean;
            }[];
            isConditions: boolean;
            listOptions: {
                value: string;
                label: string;
                selected: boolean;
            }[] | undefined;
            isOption: boolean;
            optionsText: string;
            from: string;
            label: string;
            min: {};
            max: {};
            keeps: {
                value: string;
                label: string;
                selected: boolean;
            }[];
        } | undefined;
        problems: string[];
        warnings: string[];
        overtime: string | undefined;
        saveLabel: string;
        canSave: boolean;
        sentences: {
            home: number;
            label: string;
            single: boolean;
            effect: boolean;
            notice: string | undefined;
            ruleSentences: {
                lines: {
                    indent: number;
                    text: string;
                }[];
                options: string;
            }[];
            choices: string[];
            recipesOpen: boolean;
            recipes: {
                id: string;
                home: number;
                label: string;
                hint: string;
            }[] | undefined;
            card: {
                home: number;
                runByArea: boolean;
                onUse: {
                    home: number;
                    rows: {
                        i: number;
                        home: number;
                        text: string;
                        code: string | undefined;
                    }[];
                } | undefined;
                when: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                }[];
                branches: {
                    branch: ActivityBranch;
                    home: number;
                    label: string;
                    builtIn: {
                        home: number;
                        kind: import("../lib/entries/activityCard.js").BuiltInKind;
                        text: string;
                        field?: string;
                    }[];
                    nothing: boolean;
                    added: {
                        index: number;
                        problems: string[];
                        lines: {
                            indent: number;
                            parts: {
                                index: number;
                                home: number;
                                text: string;
                                kind?: import("../lib/entries/sentences.js").PartKind;
                                focus?: string;
                                code?: boolean;
                            }[];
                        }[];
                        expanded: boolean;
                    } | undefined;
                }[];
                basics: string | undefined;
                targeting: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                } | undefined;
                then: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                } | undefined;
                canTrigger: boolean;
                midi: string;
                region: {
                    text: string;
                    groups: {
                        text: string;
                        index: number;
                        home: number;
                    }[];
                    other: string[];
                    dnd5e: string[];
                    home: number;
                } | undefined;
                macros: {
                    sentence: string;
                    source: string;
                    name: string;
                    version?: string;
                    when: readonly string[];
                    atUse?: boolean;
                    own?: boolean;
                    notes?: string;
                    settings?: readonly {
                        label: string;
                        value: string;
                    }[];
                    code?: string;
                }[];
                open: {
                    newEffect: undefined;
                    sometimes: {
                        id: string;
                        home: number;
                        part: number;
                        label: string;
                    }[];
                    home: number;
                    area: {
                        lingers: boolean;
                        attach: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        who: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        once: boolean;
                    };
                    areaGroup: {
                        index: number;
                        kinds: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        isUse: boolean;
                        targets: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        triggers: {
                            value: string;
                            checked: boolean;
                            short: string;
                            hint: string;
                            icon: string;
                        }[] | undefined;
                    } | undefined;
                    target: {
                        presets: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        custom: boolean;
                        count: number | undefined;
                        range: string | number | undefined;
                        shapes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[] | undefined;
                        size: string | number | undefined;
                        width: string | number | undefined;
                        hasSize: boolean;
                        hasWidth: boolean;
                        hasRange: boolean;
                        canLinger: boolean;
                        lingers: boolean;
                        canSee: boolean;
                        mustSee: boolean;
                        canCondition: boolean;
                        condition: string;
                        seeHint: string;
                        who: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[] | undefined;
                        onItem: undefined;
                    } | undefined;
                    roll: {
                        kinds: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        attack: {
                            types: {
                                value: string;
                                label: string;
                                selected: boolean;
                            }[];
                            classes: {
                                value: string;
                                label: string;
                                selected: boolean;
                            }[];
                        } | undefined;
                    };
                    check: {
                        abilities: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        calculations: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        custom: boolean;
                        formula: string;
                    } | undefined;
                    save: {
                        abilities: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        calculations: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        custom: boolean;
                        formula: string;
                        onSave: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[] | undefined;
                    } | undefined;
                    parts: {
                        i: number;
                        formula: string;
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        scaling: {
                            modes: {
                                value: string;
                                label: string;
                                selected: boolean;
                            }[];
                            number: number;
                            on: boolean;
                        } | undefined;
                    }[] | undefined;
                    healing: {
                        formula: string;
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    effects: {
                        id: string;
                        name: string;
                        onSave: boolean;
                        canOnSave: boolean;
                        summary: {
                            statuses: string;
                            changes: string[];
                            duration: string;
                        } | undefined;
                        block: number;
                        hasBlock: boolean;
                    }[];
                    basics: {
                        activation: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        activationValue: string | number;
                        hasActivationValue: boolean;
                        units: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        durationValue: string;
                        scalar: boolean;
                        concentration: boolean;
                        uses: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        usesMax: string;
                        isRecharge: boolean;
                        hasMax: boolean;
                        extra: {
                            id: string;
                            label: string;
                            value: unknown;
                            checked: boolean;
                            isSelect: boolean;
                            isCheckbox: boolean;
                            isNumber: boolean;
                            options: {
                                selected: boolean;
                                value: string;
                                label: string;
                            }[];
                        }[];
                        recharge: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    };
                    onUse: {
                        index: number;
                        name: string;
                        macros: import("../api/public.js").FieldOption[];
                        passes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    weapon: {
                        includeBase: boolean;
                        formula: string;
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        versatile: boolean;
                        versatileFormula: string;
                        versatileTypes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    trigger: {
                        activities: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        to: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        rollAs: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        near: boolean;
                        within: number;
                        max: string;
                        dispositions: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        condition: string;
                        chain: string;
                        consume: boolean;
                        configure: boolean;
                    } | undefined;
                } | {
                    newEffect: undefined;
                    sometimes: {
                        id: string;
                        home: number;
                        part: number;
                        label: string;
                    }[];
                    home: number;
                    basics: {
                        activation: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        activationValue: string | number;
                        hasActivationValue: boolean;
                        units: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        durationValue: string;
                        scalar: boolean;
                        concentration: boolean;
                        uses: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        usesMax: string;
                        isRecharge: boolean;
                        hasMax: boolean;
                        extra: {
                            id: string;
                            label: string;
                            value: unknown;
                            checked: boolean;
                            isSelect: boolean;
                            isCheckbox: boolean;
                            isNumber: boolean;
                            options: {
                                selected: boolean;
                                value: string;
                                label: string;
                            }[];
                        }[];
                        recharge: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    };
                    onUse: {
                        index: number;
                        name: string;
                        macros: import("../api/public.js").FieldOption[];
                        passes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    contributed: {
                        field: string;
                        value: unknown;
                        checked: boolean;
                        options: {
                            selected: boolean;
                            value: string;
                            label: string;
                        }[];
                        isSelect: boolean;
                        isCheckbox: boolean;
                        isNumber: boolean;
                        name: string;
                        label: string;
                        type: "text" | "number" | "select" | "checkbox";
                    }[];
                } | undefined;
                popover: {
                    place: string | undefined;
                    fields: {
                        home: number;
                        noAdd: boolean;
                        sometimes: {
                            id: string;
                            home: number;
                            part: number;
                            label: string;
                        }[];
                    };
                } | undefined;
            } | undefined;
            effectSummary: {
                statuses: string;
                changes: string[];
                duration: string;
            } | undefined;
            settings: {
                spec?: string | undefined;
                problem?: string | undefined;
                fields: {
                    name: string;
                    value: unknown;
                    checked: boolean;
                    isSelect: boolean;
                    isCheckbox: boolean;
                    isNumber: boolean;
                    options: {
                        selected: boolean;
                        value: string;
                        label: string;
                    }[];
                    key: string;
                    label: string;
                    type: "select" | "number" | "text" | "checkbox";
                    default?: unknown;
                    byCreature?: Record<string, unknown>;
                    hint?: string;
                }[];
            } | undefined;
            automations: {
                title: string;
                source: string;
                name: string;
                version?: string;
                when: readonly string[];
                atUse?: boolean;
                own?: boolean;
                notes?: string;
                settings?: readonly {
                    label: string;
                    value: string;
                }[];
                code?: string;
            }[];
            sentences: {
                index: number;
                home: number;
                id: string;
                number: number;
                problems: string[];
                options: string;
                expanded: boolean;
                run: string | undefined;
                runMark: {
                    outcome: "cost" | "limit" | "condition" | "ran" | "declined";
                    ran: boolean;
                    time: string;
                    tip: string;
                } | undefined;
                lines: {
                    indent: number;
                    parts: {
                        index: number;
                        home: number;
                        text: string;
                        kind?: import("../lib/entries/sentences.js").PartKind;
                        focus?: string;
                        code?: boolean;
                    }[];
                }[];
                picker: {
                    label: string;
                    choices: {
                        condition: string | undefined;
                        index: number;
                        home: number;
                        setsWho: boolean;
                        selected: boolean;
                        event: string;
                        who?: string;
                        if?: string;
                        label: string;
                    }[];
                }[] | undefined;
            }[];
        }[] | undefined;
        behaviour: {
            resources: string | undefined;
            changed: {
                text: string;
            }[];
            header: {
                home: number;
                notice: string | undefined;
                ruleSentences: {
                    lines: {
                        indent: number;
                        text: string;
                    }[];
                    options: string;
                }[];
                choices: string[];
                settings: {
                    spec?: string | undefined;
                    problem?: string | undefined;
                    fields: {
                        name: string;
                        value: unknown;
                        checked: boolean;
                        isSelect: boolean;
                        isCheckbox: boolean;
                        isNumber: boolean;
                        options: {
                            selected: boolean;
                            value: string;
                            label: string;
                        }[];
                        key: string;
                        label: string;
                        type: "select" | "number" | "text" | "checkbox";
                        default?: unknown;
                        byCreature?: Record<string, unknown>;
                        hint?: string;
                    }[];
                } | undefined;
                automations: {
                    title: string;
                    source: string;
                    name: string;
                    version?: string;
                    when: readonly string[];
                    atUse?: boolean;
                    own?: boolean;
                    notes?: string;
                    settings?: readonly {
                        label: string;
                        value: string;
                    }[];
                    code?: string;
                }[];
                recipes: {
                    id: string;
                    home: number;
                    label: string;
                    hint: string;
                }[] | undefined;
            } | undefined;
            sections: {
                add: {
                    id: string;
                    label: string;
                    open: boolean;
                    choices: {
                        action: string;
                        label: string;
                        hint?: string;
                        kind?: string;
                        recipe?: string;
                        home?: number;
                        preset?: string;
                    }[];
                    shown: boolean;
                } | undefined;
                id: string;
                label: string;
                blocks: import("./entryEditorView.js").BlockContext[];
                rows: import("./entryEditorView.js").RowContext[];
                warning: string | undefined;
            }[];
            adds: {
                id: string;
                label: string;
                open: boolean;
                choices: {
                    action: string;
                    label: string;
                    hint?: string;
                    kind?: string;
                    recipe?: string;
                    home?: number;
                    preset?: string;
                }[];
                shown: boolean;
            }[];
            blankHome: number;
            macro: import("./entryEditorView.js").LaunchContext[];
        } | undefined;
        list: {
            label: string;
            home: number;
            active: boolean;
            single: boolean;
            entries: {
                index: number;
                home: number;
                id: string;
                on: string;
                selected: boolean;
                invalid: boolean;
                first: boolean;
                last: boolean;
            }[];
        }[];
        homeLabel: string | undefined;
        activityCard: {
            home: number;
            runByArea: boolean;
            onUse: {
                home: number;
                rows: {
                    i: number;
                    home: number;
                    text: string;
                    code: string | undefined;
                }[];
            } | undefined;
            when: {
                home: number;
                kind: import("../lib/entries/activityCard.js").BuiltInKind;
                text: string;
                field?: string;
            }[];
            branches: {
                branch: ActivityBranch;
                home: number;
                label: string;
                builtIn: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                }[];
                nothing: boolean;
                added: {
                    index: number;
                    problems: string[];
                    lines: {
                        indent: number;
                        parts: {
                            index: number;
                            home: number;
                            text: string;
                            kind?: import("../lib/entries/sentences.js").PartKind;
                            focus?: string;
                            code?: boolean;
                        }[];
                    }[];
                    expanded: boolean;
                } | undefined;
            }[];
            basics: string | undefined;
            targeting: {
                home: number;
                kind: import("../lib/entries/activityCard.js").BuiltInKind;
                text: string;
                field?: string;
            } | undefined;
            then: {
                home: number;
                kind: import("../lib/entries/activityCard.js").BuiltInKind;
                text: string;
                field?: string;
            } | undefined;
            canTrigger: boolean;
            midi: string;
            region: {
                text: string;
                groups: {
                    text: string;
                    index: number;
                    home: number;
                }[];
                other: string[];
                dnd5e: string[];
                home: number;
            } | undefined;
            macros: {
                sentence: string;
                source: string;
                name: string;
                version?: string;
                when: readonly string[];
                atUse?: boolean;
                own?: boolean;
                notes?: string;
                settings?: readonly {
                    label: string;
                    value: string;
                }[];
                code?: string;
            }[];
            open: {
                newEffect: undefined;
                sometimes: {
                    id: string;
                    home: number;
                    part: number;
                    label: string;
                }[];
                home: number;
                area: {
                    lingers: boolean;
                    attach: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    who: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    once: boolean;
                };
                areaGroup: {
                    index: number;
                    kinds: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    isUse: boolean;
                    targets: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    triggers: {
                        value: string;
                        checked: boolean;
                        short: string;
                        hint: string;
                        icon: string;
                    }[] | undefined;
                } | undefined;
                target: {
                    presets: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    custom: boolean;
                    count: number | undefined;
                    range: string | number | undefined;
                    shapes: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[] | undefined;
                    size: string | number | undefined;
                    width: string | number | undefined;
                    hasSize: boolean;
                    hasWidth: boolean;
                    hasRange: boolean;
                    canLinger: boolean;
                    lingers: boolean;
                    canSee: boolean;
                    mustSee: boolean;
                    canCondition: boolean;
                    condition: string;
                    seeHint: string;
                    who: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[] | undefined;
                    onItem: undefined;
                } | undefined;
                roll: {
                    kinds: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    attack: {
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        classes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                };
                check: {
                    abilities: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    calculations: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    custom: boolean;
                    formula: string;
                } | undefined;
                save: {
                    abilities: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    calculations: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    custom: boolean;
                    formula: string;
                    onSave: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[] | undefined;
                } | undefined;
                parts: {
                    i: number;
                    formula: string;
                    types: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    scaling: {
                        modes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        number: number;
                        on: boolean;
                    } | undefined;
                }[] | undefined;
                healing: {
                    formula: string;
                    types: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                } | undefined;
                effects: {
                    id: string;
                    name: string;
                    onSave: boolean;
                    canOnSave: boolean;
                    summary: {
                        statuses: string;
                        changes: string[];
                        duration: string;
                    } | undefined;
                    block: number;
                    hasBlock: boolean;
                }[];
                basics: {
                    activation: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    activationValue: string | number;
                    hasActivationValue: boolean;
                    units: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    durationValue: string;
                    scalar: boolean;
                    concentration: boolean;
                    uses: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    usesMax: string;
                    isRecharge: boolean;
                    hasMax: boolean;
                    extra: {
                        id: string;
                        label: string;
                        value: unknown;
                        checked: boolean;
                        isSelect: boolean;
                        isCheckbox: boolean;
                        isNumber: boolean;
                        options: {
                            selected: boolean;
                            value: string;
                            label: string;
                        }[];
                    }[];
                    recharge: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                };
                onUse: {
                    index: number;
                    name: string;
                    macros: import("../api/public.js").FieldOption[];
                    passes: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                } | undefined;
                weapon: {
                    includeBase: boolean;
                    formula: string;
                    types: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    versatile: boolean;
                    versatileFormula: string;
                    versatileTypes: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                } | undefined;
                trigger: {
                    activities: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    to: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    rollAs: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    near: boolean;
                    within: number;
                    max: string;
                    dispositions: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    condition: string;
                    chain: string;
                    consume: boolean;
                    configure: boolean;
                } | undefined;
            } | {
                newEffect: undefined;
                sometimes: {
                    id: string;
                    home: number;
                    part: number;
                    label: string;
                }[];
                home: number;
                basics: {
                    activation: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    activationValue: string | number;
                    hasActivationValue: boolean;
                    units: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    durationValue: string;
                    scalar: boolean;
                    concentration: boolean;
                    uses: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                    usesMax: string;
                    isRecharge: boolean;
                    hasMax: boolean;
                    extra: {
                        id: string;
                        label: string;
                        value: unknown;
                        checked: boolean;
                        isSelect: boolean;
                        isCheckbox: boolean;
                        isNumber: boolean;
                        options: {
                            selected: boolean;
                            value: string;
                            label: string;
                        }[];
                    }[];
                    recharge: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                };
                onUse: {
                    index: number;
                    name: string;
                    macros: import("../api/public.js").FieldOption[];
                    passes: {
                        value: string;
                        label: string;
                        selected: boolean;
                    }[];
                } | undefined;
                contributed: {
                    field: string;
                    value: unknown;
                    checked: boolean;
                    options: {
                        selected: boolean;
                        value: string;
                        label: string;
                    }[];
                    isSelect: boolean;
                    isCheckbox: boolean;
                    isNumber: boolean;
                    name: string;
                    label: string;
                    type: "text" | "number" | "select" | "checkbox";
                }[];
            } | undefined;
            popover: {
                place: string | undefined;
                fields: {
                    home: number;
                    noAdd: boolean;
                    sometimes: {
                        id: string;
                        home: number;
                        part: number;
                        label: string;
                    }[];
                };
            } | undefined;
        } | undefined;
        automations: {
            title: string;
            source: string;
            name: string;
            version?: string;
            when: readonly string[];
            atUse?: boolean;
            own?: boolean;
            notes?: string;
            settings?: readonly {
                label: string;
                value: string;
            }[];
            code?: string;
        }[] | undefined;
        settings: {
            spec?: string | undefined;
            problem?: string | undefined;
            fields: {
                name: string;
                value: unknown;
                checked: boolean;
                isSelect: boolean;
                isCheckbox: boolean;
                isNumber: boolean;
                options: {
                    selected: boolean;
                    value: string;
                    label: string;
                }[];
                key: string;
                label: string;
                type: "select" | "number" | "text" | "checkbox";
                default?: unknown;
                byCreature?: Record<string, unknown>;
                hint?: string;
            }[];
        } | undefined;
        effectEditor: {
            home: number;
            statuses: string;
            duration: string;
            endsLabel: string;
            ends: {
                value: string;
                label: string;
                selected: boolean;
            }[];
            changes: {
                i: number;
                key: string;
                value: string;
                name: string;
                types: {
                    value: string;
                    label: string;
                    selected: boolean;
                }[];
            }[];
        } | undefined;
        homeChoices: string | undefined;
        homeChoiceRows: {
            i: number;
            id: {};
            label: {};
            min: {};
            max: {};
            options: string;
            isOption: boolean;
            source: string;
            kinds: {
                value: string;
                label: string;
                selected: boolean;
            }[];
        }[] | undefined;
        homeChoicesProblem: string | undefined;
        ifPresets: {
            value: string;
            label: string;
        }[];
        paneWords: {
            when: string;
            if: string;
        } | undefined;
        canNameActions: boolean;
        canNameTrigger: boolean;
        paneOptions: {
            shown: Record<string, boolean>;
            add: {
                value: string;
                label: string;
            }[];
        } | undefined;
        hasEntry: boolean;
        jsonView: boolean;
        sentenceView: boolean;
        pane: {
            label: string;
            home: boolean;
            entry: boolean;
            at: number;
            index: number;
            first: boolean;
            last: boolean;
        } | undefined;
        sheetHead: {
            name: string;
            img: import("fvtt-types/src/foundry/common/data/fields.mjs").FilePathField.InitializedType<{
                categories: ["IMAGE"];
                initial: (data: unknown) => string;
            }>;
            description: string;
            enriched: string;
        } | undefined;
        overlay: {
            matches: string;
            base: string;
            baseChanged: boolean | undefined;
            editable: boolean;
            working: boolean;
            reach: string;
            limits: string[];
            count: number;
            shows: {
                value: OverlayShow;
                label: string;
                active: boolean;
            }[] | undefined;
            groups: {
                label: string;
                rows: {
                    index: number;
                    key: string;
                    label: string;
                    words: string;
                    code: boolean;
                }[];
            }[];
            parts: string[];
        } | undefined;
        itemOverlay: {
            label: string;
            stands: boolean;
            modes: {
                value: OverlayMode;
                label: string;
                selected: boolean;
            }[];
        } | undefined;
        addWhat: {
            open: boolean;
            kinds: {
                value: string;
                label: string;
                hint: string;
            }[];
        } | undefined;
        showRuns: boolean;
        views: {
            value: View;
            label: string;
            active: boolean;
        }[];
        document: import("fvtt-types/src/foundry/common/abstract/document.mjs").default.Any;
        source: object;
        fields: {};
        editable: boolean;
        rootId: string;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
    /**
     * Everything midi automates on the item, read-only (the item sheet's Automation section): its settings, entries,
     * macros and what was added to activities. An activity with nothing of midi's is left to dnd5e's own list.
     */
    summary(): {
        homes: {
            label: string;
            single: boolean;
            sentences: {
                index: number;
                home: number;
                id: string;
                number: number;
                problems: string[];
                options: string;
                expanded: boolean;
                run: string | undefined;
                runMark: {
                    outcome: "cost" | "limit" | "condition" | "ran" | "declined";
                    ran: boolean;
                    time: string;
                    tip: string;
                } | undefined;
                lines: {
                    indent: number;
                    parts: {
                        index: number;
                        home: number;
                        text: string;
                        kind?: import("../lib/entries/sentences.js").PartKind;
                        focus?: string;
                        code?: boolean;
                    }[];
                }[];
                picker: {
                    label: string;
                    choices: {
                        condition: string | undefined;
                        index: number;
                        home: number;
                        setsWho: boolean;
                        selected: boolean;
                        event: string;
                        who?: string;
                        if?: string;
                        label: string;
                    }[];
                }[] | undefined;
            }[];
            card: {
                home: number;
                runByArea: boolean;
                onUse: {
                    home: number;
                    rows: {
                        i: number;
                        home: number;
                        text: string;
                        code: string | undefined;
                    }[];
                } | undefined;
                when: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                }[];
                branches: {
                    branch: ActivityBranch;
                    home: number;
                    label: string;
                    builtIn: {
                        home: number;
                        kind: import("../lib/entries/activityCard.js").BuiltInKind;
                        text: string;
                        field?: string;
                    }[];
                    nothing: boolean;
                    added: {
                        index: number;
                        problems: string[];
                        lines: {
                            indent: number;
                            parts: {
                                index: number;
                                home: number;
                                text: string;
                                kind?: import("../lib/entries/sentences.js").PartKind;
                                focus?: string;
                                code?: boolean;
                            }[];
                        }[];
                        expanded: boolean;
                    } | undefined;
                }[];
                basics: string | undefined;
                targeting: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                } | undefined;
                then: {
                    home: number;
                    kind: import("../lib/entries/activityCard.js").BuiltInKind;
                    text: string;
                    field?: string;
                } | undefined;
                canTrigger: boolean;
                midi: string;
                region: {
                    text: string;
                    groups: {
                        text: string;
                        index: number;
                        home: number;
                    }[];
                    other: string[];
                    dnd5e: string[];
                    home: number;
                } | undefined;
                macros: {
                    sentence: string;
                    source: string;
                    name: string;
                    version?: string;
                    when: readonly string[];
                    atUse?: boolean;
                    own?: boolean;
                    notes?: string;
                    settings?: readonly {
                        label: string;
                        value: string;
                    }[];
                    code?: string;
                }[];
                open: {
                    newEffect: undefined;
                    sometimes: {
                        id: string;
                        home: number;
                        part: number;
                        label: string;
                    }[];
                    home: number;
                    area: {
                        lingers: boolean;
                        attach: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        who: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        once: boolean;
                    };
                    areaGroup: {
                        index: number;
                        kinds: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        isUse: boolean;
                        targets: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        triggers: {
                            value: string;
                            checked: boolean;
                            short: string;
                            hint: string;
                            icon: string;
                        }[] | undefined;
                    } | undefined;
                    target: {
                        presets: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        custom: boolean;
                        count: number | undefined;
                        range: string | number | undefined;
                        shapes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[] | undefined;
                        size: string | number | undefined;
                        width: string | number | undefined;
                        hasSize: boolean;
                        hasWidth: boolean;
                        hasRange: boolean;
                        canLinger: boolean;
                        lingers: boolean;
                        canSee: boolean;
                        mustSee: boolean;
                        canCondition: boolean;
                        condition: string;
                        seeHint: string;
                        who: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[] | undefined;
                        onItem: undefined;
                    } | undefined;
                    roll: {
                        kinds: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        attack: {
                            types: {
                                value: string;
                                label: string;
                                selected: boolean;
                            }[];
                            classes: {
                                value: string;
                                label: string;
                                selected: boolean;
                            }[];
                        } | undefined;
                    };
                    check: {
                        abilities: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        calculations: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        custom: boolean;
                        formula: string;
                    } | undefined;
                    save: {
                        abilities: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        calculations: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        custom: boolean;
                        formula: string;
                        onSave: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[] | undefined;
                    } | undefined;
                    parts: {
                        i: number;
                        formula: string;
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        scaling: {
                            modes: {
                                value: string;
                                label: string;
                                selected: boolean;
                            }[];
                            number: number;
                            on: boolean;
                        } | undefined;
                    }[] | undefined;
                    healing: {
                        formula: string;
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    effects: {
                        id: string;
                        name: string;
                        onSave: boolean;
                        canOnSave: boolean;
                        summary: {
                            statuses: string;
                            changes: string[];
                            duration: string;
                        } | undefined;
                        block: number;
                        hasBlock: boolean;
                    }[];
                    basics: {
                        activation: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        activationValue: string | number;
                        hasActivationValue: boolean;
                        units: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        durationValue: string;
                        scalar: boolean;
                        concentration: boolean;
                        uses: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        usesMax: string;
                        isRecharge: boolean;
                        hasMax: boolean;
                        extra: {
                            id: string;
                            label: string;
                            value: unknown;
                            checked: boolean;
                            isSelect: boolean;
                            isCheckbox: boolean;
                            isNumber: boolean;
                            options: {
                                selected: boolean;
                                value: string;
                                label: string;
                            }[];
                        }[];
                        recharge: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    };
                    onUse: {
                        index: number;
                        name: string;
                        macros: import("../api/public.js").FieldOption[];
                        passes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    weapon: {
                        includeBase: boolean;
                        formula: string;
                        types: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        versatile: boolean;
                        versatileFormula: string;
                        versatileTypes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    trigger: {
                        activities: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        to: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        rollAs: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        near: boolean;
                        within: number;
                        max: string;
                        dispositions: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        condition: string;
                        chain: string;
                        consume: boolean;
                        configure: boolean;
                    } | undefined;
                } | {
                    newEffect: undefined;
                    sometimes: {
                        id: string;
                        home: number;
                        part: number;
                        label: string;
                    }[];
                    home: number;
                    basics: {
                        activation: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        activationValue: string | number;
                        hasActivationValue: boolean;
                        units: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        durationValue: string;
                        scalar: boolean;
                        concentration: boolean;
                        uses: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                        usesMax: string;
                        isRecharge: boolean;
                        hasMax: boolean;
                        extra: {
                            id: string;
                            label: string;
                            value: unknown;
                            checked: boolean;
                            isSelect: boolean;
                            isCheckbox: boolean;
                            isNumber: boolean;
                            options: {
                                selected: boolean;
                                value: string;
                                label: string;
                            }[];
                        }[];
                        recharge: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    };
                    onUse: {
                        index: number;
                        name: string;
                        macros: import("../api/public.js").FieldOption[];
                        passes: {
                            value: string;
                            label: string;
                            selected: boolean;
                        }[];
                    } | undefined;
                    contributed: {
                        field: string;
                        value: unknown;
                        checked: boolean;
                        options: {
                            selected: boolean;
                            value: string;
                            label: string;
                        }[];
                        isSelect: boolean;
                        isCheckbox: boolean;
                        isNumber: boolean;
                        name: string;
                        label: string;
                        type: "text" | "number" | "select" | "checkbox";
                    }[];
                } | undefined;
                popover: {
                    place: string | undefined;
                    fields: {
                        home: number;
                        noAdd: boolean;
                        sometimes: {
                            id: string;
                            home: number;
                            part: number;
                            label: string;
                        }[];
                    };
                } | undefined;
            } | undefined;
            settings: {
                label: string;
                shown: string;
            }[] | undefined;
            automations: {
                title: string;
                source: string;
                name: string;
                version?: string;
                when: readonly string[];
                atUse?: boolean;
                own?: boolean;
                notes?: string;
                settings?: readonly {
                    label: string;
                    value: string;
                }[];
                code?: string;
            }[];
            effectSummary: {
                statuses: string;
                changes: string[];
                duration: string;
            } | undefined;
        }[];
        view?: undefined;
    } | {
        view: {
            sections: {
                blocks: import("./entryEditorView.js").BlockContext[];
                add: {
                    id: string;
                    label: string;
                    open: boolean;
                    choices: {
                        action: string;
                        label: string;
                        hint?: string;
                        kind?: string;
                        recipe?: string;
                        home?: number;
                        preset?: string;
                    }[];
                    shown: boolean;
                } | undefined;
                id: string;
                label: string;
                rows: import("./entryEditorView.js").RowContext[];
                warning: string | undefined;
            }[];
            macro: import("./entryEditorView.js").LaunchContext[];
            settings: {
                label: string;
                shown: string;
            }[];
            automations: {
                title: string;
                source: string;
                name: string;
                version?: string;
                when: readonly string[];
                atUse?: boolean;
                own?: boolean;
                notes?: string;
                settings?: readonly {
                    label: string;
                    value: string;
                }[];
                code?: string;
            }[];
            choices: string[];
        };
        homes?: undefined;
    } | undefined;
    /**
     * A document that can't be edited (a locked compendium's): Foundry disables every control of the form, buttons
     * included. The ones that only change what is shown stay usable, so it can still be read in any view.
     */
    _toggleDisabled(disabled: boolean): void;
    _onRender(context: object, options: object): Promise<void>;
}
/** M32d step 4: what "Offer as a roll bonus" asks for, as an entry on the activity (the activity its cost) */
export interface RollBonusOffer {
    label: string;
    rolls: string[];
    when: "before" | "after";
    for: "self" | "allies" | "enemies" | "anyone";
    range: number;
    effect: "add" | "reroll" | "advantage";
    formula: string;
}
export declare function rollBonusEntry(activityId: string, offer: RollBonusOffer, id: string): Entry;
/** Asks how the activity is offered as a roll bonus, adds that entry to it, and opens the editor on it */
export declare function offerAsRollBonus(activity: EntryDocument & {
    id?: string | null;
}): Promise<void>;
/** The editor's header button on item, effect and activity sheets (GMs and the document's owners) */
export declare function registerEntryEditorControls(): void;
/**
 * The entry editor as an item sheet ("Midi-QOL: Sentences" in Configure Sheet): an item set to it opens in the
 * sentence view, with its image, name and description above; dnd5e's sheet a button away.
 */
export declare class EntrySheet extends EntryEditor {
    #private;
    constructor(options: {
        document: Item.Implementation;
    } & Record<string, unknown>);
    /** The header's controls, with dnd5e's sheet */
    _getHeaderControls(): import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.HeaderControlsEntry[];
}
/** "Midi-QOL: Sentences" for every item type */
export declare function registerEntrySheet(): void;
