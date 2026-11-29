import { type BasicsFieldDef } from "../lib/entries/editorServices.js";
import { type ConfigField } from "../lib/entries/config.js";
import { type Basics, type BasicsWhere, type AreaGroup, type ActivityData, type CardText } from "../lib/entries/activityCard.js";
import { type Home, type EditorState } from "./entryEditorState.js";
export declare function effectEditorContext(ed: EditorState, h: Home): {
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
};
export declare function readChanges(ed: EditorState, data: Record<string, unknown>): void;
export declare function settingsFields(h: Home): ConfigField[];
/** The settings section: each field with the owner's value; `author`: also the fields as JSON (the form view) */
export declare function settingsContext(ed: EditorState, h: Home, author: boolean): {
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
/** The settings' fields read into the item's home */
export declare function readSettings(ed: EditorState, data: Record<string, unknown>): void;
/** The activity's own data as stored */
export declare function activitySource(ed: EditorState, h: Home): ActivityData;
/** The activity's data once converted to the roll the card chose (its own type: unchanged) */
export declare function convertedSource(ed: EditorState, h: Home): ActivityData;
/** The update the card's edits make to the activity (only what changed) */
export declare function cardUpdate(ed: EditorState, h: Home): Record<string, unknown>;
/** The activity as it will be once saved (converted to the chosen roll, then the card's edits) */
export declare function activityNow(ed: EditorState, h: Home): ActivityData;
/** Whether an activity's targeting is its spell's (dnd5e: a spell's activity without its own reads the spell's) */
export declare function targetingOnItem(h: Home): boolean;
/** The targeting chip's update: { activity, item } paths, or nothing when it wasn't edited */
export declare function targetingUpdates(ed: EditorState, h: Home): {
    activity: Record<string, unknown>;
    item: Record<string, unknown>;
};
/** Replaces the activity with its conversion (same id), with the card's edits, entries and choices */
export declare function saveConverted(ed: EditorState, h: Home, changes: Record<string, unknown>): Promise<void>;
export declare function cardText(ed: EditorState): CardText;
export declare function cardContext(ed: EditorState, h: Home, at: number): {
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
};
/** The item's on-use macros as phrases: "Then run the item's macro after active effects" */
export declare function onUseRows(ed: EditorState, at: number): {
    home: number;
    rows: {
        i: number;
        home: number;
        text: string;
        code: string | undefined;
    }[];
} | undefined;
/** The open on-use row's fields */
export declare function onUseFields(ed: EditorState): {
    index: number;
    name: string;
    macros: import("../api/public.js").FieldOption[];
    passes: {
        value: string;
        label: string;
        selected: boolean;
    }[];
} | undefined;
/** midi's properties of the activity that differ from their defaults, by their schema labels */
export declare function midiProperties(h: Home): string;
/** The open card's fields: a contributor's own, else midi's */
export declare function openFields(ed: EditorState, h: Home, data: ActivityData): {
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
    newEffect: {
        presets: {
            label: string;
            options: {
                selected: boolean;
                value: string;
                label: string;
            }[];
        }[];
        param: {
            label: string;
            value: string;
            isSelect: boolean;
            isNumber: boolean;
            options: {
                selected: boolean;
                value: string;
                label: string;
            }[];
        } | undefined;
        statuses: {
            selected: boolean;
            value: string;
            label: string;
        }[];
        effects: {
            selected: boolean;
            value: string;
            label: string;
        }[];
        isNew: boolean;
        name: string;
        duration: string;
        units: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        canRepeat: boolean;
        repeat: boolean;
    };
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
};
/** The open card's fields: what can be edited here (the rest on the activity's sheet) */
export declare function cardFields(ed: EditorState, h: Home, data: ActivityData): {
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
    newEffect: {
        presets: {
            label: string;
            options: {
                selected: boolean;
                value: string;
                label: string;
            }[];
        }[];
        param: {
            label: string;
            value: string;
            isSelect: boolean;
            isNumber: boolean;
            options: {
                selected: boolean;
                value: string;
                label: string;
            }[];
        } | undefined;
        statuses: {
            selected: boolean;
            value: string;
            label: string;
        }[];
        effects: {
            selected: boolean;
            value: string;
            label: string;
        }[];
        isNew: boolean;
        name: string;
        duration: string;
        units: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        canRepeat: boolean;
        repeat: boolean;
    };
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
};
/** The Then line's fields (Trigger Activity), as edited */
export declare function triggerContext(ed: EditorState, h: Home, data: ActivityData): {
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
/** The weapon's update for its damage edits (on the item) */
export declare function weaponUpdates(ed: EditorState, h: Home): Record<string, unknown>;
/** The "+ effect" form: a condition, one of the item's effects or a new one; how long; ends on a save */
export declare function newEffectContext(ed: EditorState, data: ActivityData): {
    presets: {
        label: string;
        options: {
            selected: boolean;
            value: string;
            label: string;
        }[];
    }[];
    param: {
        label: string;
        value: string;
        isSelect: boolean;
        isNumber: boolean;
        options: {
            selected: boolean;
            value: string;
            label: string;
        }[];
    } | undefined;
    statuses: {
        selected: boolean;
        value: string;
        label: string;
    }[];
    effects: {
        selected: boolean;
        value: string;
        label: string;
    }[];
    isNew: boolean;
    name: string;
    duration: string;
    units: {
        value: string;
        label: string;
        selected: boolean;
    }[];
    canRepeat: boolean;
    repeat: boolean;
};
/** The area's fields: whether it acts, attached to, who, once per turn; each group's (what it does, when) */
export declare function areaContext(ed: EditorState, data: ActivityData): {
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
};
/** The area's groups as edited so far (from the activity's rules the first time) */
export declare function areaGroupsOf(ed: EditorState, h: Home): AreaGroup[];
/** An activity's choices as rows of fields: id, label, what is chosen, how many, a list's options */
export declare function homeChoiceRows(home: Home): {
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
/** The choices' JSON after their fields (rows by index; keys the fields don't show kept) */
export declare function homeChoicesFromFields(data: Record<string, unknown>, json: string): string;
/** The area's update on save: the region behaviour, and a save activity made for it where a group asks for "a new save" */
export declare function areaUpdates(ed: EditorState, h: Home): {
    activity: Record<string, unknown>;
    newActivity?: Record<string, unknown>;
};
/** The activity's activation, duration, concentration and uses as dnd5e resolves them, and where each is kept */
export declare function basicsOf(h: Home): {
    current: Basics;
    where: BasicsWhere;
};
export declare function basicsEdited(ed: EditorState, h: Home): Basics;
export declare function basicsUpdatesOf(ed: EditorState, h: Home): {
    activity: Record<string, unknown>;
    item: Record<string, unknown>;
};
/** The registered basics fields (basicsFields service): read, as edited, worded */
export declare function basicsExtra(h: Home): {
    def: BasicsFieldDef;
    value: unknown;
    changed: boolean;
    text?: string;
}[];
/** "Action · Concentration, up to 1 minute · 3 uses per Long Rest", as dnd5e words each */
export declare function basicsText(b: Basics): string;
/** The basics chip's fields */
export declare function basicsContext(ed: EditorState, h: Home): {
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
/** The new effects a home's card made (not the item's own ones it picked), created on the item when saved */
export declare function createNewEffects(h: Home): Promise<void>;
/** The open card's fields read into its edits */
export declare function readCard(ed: EditorState, data: Record<string, unknown>): void;
