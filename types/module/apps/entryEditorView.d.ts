import { entrySentence } from "../lib/entries/sentences.js";
import { type Home, type Draft, type EditorState } from "./entryEditorState.js";
/**
 * The registered rule's entries that act for a home (the item's, an activity's or an effect's by role), as sentences
 * to read: they are not stored on the item, so they aren't edited here.
 */
export declare function ruleSentences(ed: EditorState, h: Home, activities: Parameters<typeof entrySentence>[1]["activities"]): {
    lines: {
        indent: number;
        text: string;
    }[];
    options: string;
}[];
/** Where an item's automation comes from when not from the item: a registered rule in use, or one its own automation keeps out */
export declare function ruleNotice(ed: EditorState, h: Home): string | undefined;
/** The pane's section leads: the entry's trigger and condition as the sentence says them */
export declare function paneWords(ed: EditorState, draft: Draft, home: Home): {
    when: string;
    if: string;
};
/** Every home's entries as sentences, each part naming its home, its entry and the form field that edits it */
export declare function sentences(ed: EditorState): {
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
            branch: import("../lib/entries/activityCard.js").ActivityBranch;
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
}[];
/**
 * Other automation on a home's document (entryAutomations) that isn't a step of using the item: auras, combat, rests.
 * A macro run during a use is drawn in each activity's card instead (an item without activities keeps it here).
 */
/**
 * The item by how each behaviour starts (lib/entries/behaviour.ts): uses with what is added at their steps and the
 * activities they launch nested in them, reactions, triggers, roll bonuses, effects. Each row is its home's own
 * sentence (its chips edit it as ever), placed by the model. Undefined for a document that isn't an item's.
 */
/** The sentence view's rows, built once: the item placed by its behaviour model, or (no item) each home's list */
export declare function viewContext(ed: EditorState): {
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
                branch: import("../lib/entries/activityCard.js").ActivityBranch;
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
            blocks: BlockContext[];
            rows: RowContext[];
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
        macro: LaunchContext[];
    } | undefined;
};
/** The behaviour view's rows and blocks (exported: they are in behaviourContext's return type, so declarations can name them) */
export type LaunchContext = {
    lead: string;
    name: string;
    note: string;
    block?: BlockContext;
};
export type RowContext = ReturnType<typeof sentences>[number]["sentences"][number] & {
    rowKind: string;
    replaces: boolean;
    launches: LaunchContext[];
    mark?: string;
};
export type BlockContext = Record<string, unknown> & {
    rows: RowContext[];
    launches: LaunchContext[];
    mark?: string;
    changed?: {
        text: string;
    }[];
    card?: Record<string, unknown> & {
        stepsBefore?: RowContext[];
        stepsAfter?: RowContext[];
    };
};
export declare function behaviourContext(ed: EditorState, homes: ReturnType<typeof sentences>): {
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
        blocks: BlockContext[];
        rows: RowContext[];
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
    macro: LaunchContext[];
} | undefined;
/** The item's pools on one line: its uses, how they come back, what spends them, and what its rows spend of other pools */
export declare function resourcesLine(ed: EditorState): string | undefined;
export declare function automations(ed: EditorState, h: Home): {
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
/** The macros run during this activity's use: the item's and the activity's own, as steps of its card */
export declare function cardMacros(ed: EditorState, h: Home): {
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
/**
 * M32d step 3: an effect's OverTime and ActivityOverTime changes as the entries midi reads them as (read only: their
 * values are worked out against the bearer as they are read, so a saved copy would fix them; conversion is M24's)
 */
export declare function overtimeShown(ed: EditorState): string | undefined;
