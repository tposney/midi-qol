import { type AskSpec, type IncomingRequest } from "./requests.js";
export declare const OWNER_FORM_REQUEST = "midi-qol.ownerForm";
export interface OwnerFormReader {
    /** The answer from the form and the button pressed */
    read(form: HTMLFormElement, action: string): unknown;
    /** Wiring once the dialog is drawn */
    render?(element: HTMLElement): void;
}
export declare function registerOwnerForm(id: string, reader: OwnerFormReader): void;
/** The form's values (FormDataExtended), for a plain form */
export declare const FIELDS_FORM = "fields";
/** The button pressed (its action), for a question answered by its buttons */
export declare const ACTION_FORM = "action";
/** As ACTION_FORM, each button's action a document's uuid: its image shown on the button */
export declare const DOCUMENT_BUTTONS_FORM = "documentButtons";
export interface FormButton {
    action: string;
    label: string;
    default?: boolean;
}
export interface FormSpec {
    title: string;
    content: string;
    buttons: FormButton[];
    /** The registered reader (default: the button pressed) */
    form?: string;
    /** Answered in the hub while it runs: each a value the answer can be (the hub's Dialog… shows the form instead) */
    inline?: {
        hint?: string;
        choices: {
            value: string;
            label: string;
        }[];
    };
    /** The dialog's classes and position */
    classes?: string[];
    position?: {
        width?: number;
        top?: number;
    };
}
/** Yes / No buttons, Yes the default */
export declare const yesNo: () => FormButton[];
export interface OwnerAsk<T> extends Omit<AskSpec<T | null>, "type" | "data" | "actorUuid" | "label">, FormSpec {
    /** Who is asked (default: answererFor the actor) */
    user?: User.Implementation | null;
    /** Not a form: a request of another registered handler, with its data (a pick in the target confirmation) */
    request?: {
        type: string;
        data: object;
    };
}
/**
 * The answer of the actor's owner (or `ask.user`): the reader's value (or an inline choice's), null when the dialog was
 * closed, the fallback on a time-out or with no one to ask, a GM's choice from the player list
 * @param actor the creature asked about (its player answers, else the preferred GM)
 * @param ask the form, and the request's deadline, fallback and GM choices
 */
export declare function askOwner<T>(actor: Actor.Implementation | null | undefined, ask: OwnerAsk<T>): Promise<T | null>;
/**
 * On the asked client: the hub's inline choice when offered, else the dialog with the request's countdown, closed when
 * the request is answered for them; the answer, or null (closed, answered elsewhere). Without a request: just the dialog.
 * @param spec the form
 * @param request the incoming request it answers
 */
export declare function answerForm(spec: FormSpec, request?: IncomingRequest): Promise<unknown>;
/** A form's option; `img` shown beside its label */
export interface FormOption {
    value: string;
    label: string;
    img?: string;
}
/** A damage type as an option, with dnd5e's icon for it */
export declare function damageTypeOption(value: string): FormOption;
/** A select whose options show their icons, in the list and closed (a customizable select; other browsers show the labels) */
export declare function iconSelect(name: string, options: FormOption[], selected?: unknown): string;
/** Once the dialog is drawn: each icon select's button shows the chosen option (Foundry's dialog content drops `selectedcontent`) */
export declare function showIconSelects(element: HTMLElement): void;
export declare function registerOwnerForms(): void;
