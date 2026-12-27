import { answererFor, configLabel } from "../utils.js";
import { askUser, registerRequestHandler, type AskSpec, type IncomingRequest } from "./requests.js";

/*
 * Asking someone a form through the request core (MidiQOL.requests.askOwner / answerForm): built where the use runs,
 * shown on the asked client as a dialog with the request's countdown, closed when answered for them (the GM from the
 * player list), and listed in the hub's inbox; with inline choices, answered in the hub while it runs. Read there by
 * the form's registered reader. Offers, choices, confirmations and pickers all ask this way.
 */

export const OWNER_FORM_REQUEST = "midi-qol.ownerForm";

export interface OwnerFormReader {
  /** The answer from the form and the button pressed */
  read(form: HTMLFormElement, action: string): unknown;
  /** Wiring once the dialog is drawn */
  render?(element: HTMLElement): void;
}

const readers = new Map<string, OwnerFormReader>();

export function registerOwnerForm(id: string, reader: OwnerFormReader) {
  readers.set(id, reader);
}

/** The form's values (FormDataExtended), for a plain form */
export const FIELDS_FORM = "fields";
/** The button pressed (its action), for a question answered by its buttons */
export const ACTION_FORM = "action";
/** As ACTION_FORM, each button's action a document's uuid: its image shown on the button */
export const DOCUMENT_BUTTONS_FORM = "documentButtons";

export interface FormButton { action: string, label: string, default?: boolean }

export interface FormSpec {
  title: string;
  content: string;
  buttons: FormButton[];
  /** The registered reader (default: the button pressed) */
  form?: string;
  /** Answered in the hub while it runs: each a value the answer can be (the hub's Dialog… shows the form instead) */
  inline?: { hint?: string, choices: { value: string, label: string }[] };
  /** The dialog's classes and position */
  classes?: string[];
  position?: { width?: number, top?: number };
}

/** Yes / No buttons, Yes the default */
export const yesNo = (): FormButton[] => [
  { action: "yes", label: game.i18n?.localize("Yes") ?? "Yes", default: true },
  { action: "no", label: game.i18n?.localize("No") ?? "No" }
];

export interface OwnerAsk<T> extends Omit<AskSpec<T | null>, "type" | "data" | "actorUuid" | "label">, FormSpec {
  /** Who is asked (default: answererFor the actor) */
  user?: User.Implementation | null;
  /** Not a form: a request of another registered handler, with its data (a pick in the target confirmation) */
  request?: { type: string, data: object };
}

/**
 * The answer of the actor's owner (or `ask.user`): the reader's value (or an inline choice's), null when the dialog was
 * closed, the fallback on a time-out or with no one to ask, a GM's choice from the player list
 * @param actor the creature asked about (its player answers, else the preferred GM)
 * @param ask the form, and the request's deadline, fallback and GM choices
 */
export async function askOwner<T>(actor: Actor.Implementation | null | undefined, ask: OwnerAsk<T>): Promise<T | null> {
  const user = ask.user ?? answererFor(actor);
  if (!user) return ask.fallback();
  const { form, title, content, buttons, inline, classes, position, user: _user, request: other, ...spec } = ask;
  // A GM answering from the player list: the request's own answers, else its default or closed (as the player closing it)
  const gmChoices = spec.gmChoices ?? {
    default: { label: "midi-qol.PlayerWaits.Choice.default", value: spec.fallback },
    close: { label: "midi-qol.PlayerWaits.Choice.close", value: () => null }
  };
  const request = askUser<T | null>(user, { ...spec, gmChoices, type: other?.type ?? OWNER_FORM_REQUEST, data: other?.data ?? { form, title, content, buttons, inline, classes, position } satisfies FormSpec,
    actorUuid: actor?.uuid ?? undefined, label: title });
  try { return (await request.settled).value as T | null; }
  catch { return ask.fallback(); }
}

/**
 * On the asked client: the hub's inline choice when offered, else the dialog with the request's countdown, closed when
 * the request is answered for them; the answer, or null (closed, answered elsewhere). Without a request: just the dialog.
 * @param spec the form
 * @param request the incoming request it answers
 */
export async function answerForm(spec: FormSpec, request?: IncomingRequest): Promise<unknown> {
  const reader = readers.get(spec.form ?? ACTION_FORM);
  if (!reader) return null;
  if (request && spec.inline) {
    const inline = await request.present({ title: spec.title, hint: spec.inline.hint, none: false, choices: spec.inline.choices });
    if (inline !== undefined) return !inline.length || request.settledHow || !await request.claim() ? null : inline[0];
  }
  const countdown = request?.countdown();
  let dialog: foundry.applications.api.DialogV2 | undefined;
  request?.onSettled(() => { void dialog?.close(); });
  const answer = await foundry.applications.api.DialogV2.wait({
    window: { title: spec.title },
    ...(spec.classes ? { classes: spec.classes } : {}),
    ...(spec.position ? { position: spec.position } : {}),
    content: spec.content,
    buttons: spec.buttons.map(button => ({ ...button,
      callback: (_event: Event, element: HTMLButtonElement) => element.form ? reader.read(element.form, button.action) : button.action })),
    rejectClose: false,
    render: (_event: Event, app: foundry.applications.api.DialogV2) => {
      dialog = app;
      countdown?.attach(app.element);
      showIconSelects(app.element);
      reader.render?.(app.element);
    }
  });
  if (request && (request.settledHow || !await request.claim())) return null;
  return answer ?? null;
}

/** A form's option; `img` shown beside its label */
export interface FormOption { value: string, label: string, img?: string }

/** A damage type as an option, with dnd5e's icon for it */
export function damageTypeOption(value: string): FormOption {
  const icon = (CONFIG.DND5E.damageTypes[value] as { icon?: string } | undefined)?.icon;
  return { value, label: configLabel("damage", value), ...(icon ? { img: icon } : {}) };
}

/** A select whose options show their icons, in the list and closed (a customizable select; other browsers show the labels) */
export function iconSelect(name: string, options: FormOption[], selected?: unknown): string {
  const escape = foundry.utils.escapeHTML;
  const icons = options.some(option => option.img);
  const list = options.map(option => `<option value="${escape(option.value)}"${option.value === selected ? " selected" : ""}>`
    + `${option.img ? `<img src="${escape(option.img)}" alt="">` : ""}<span>${escape(option.label)}</span></option>`).join("");
  return `<select name="${escape(name)}"${icons ? ` class="midi-qol-icon-select"><button></button>` : ">"}${list}</select>`;
}

/** Once the dialog is drawn: each icon select's button shows the chosen option (Foundry's dialog content drops `selectedcontent`) */
export function showIconSelects(element: HTMLElement) {
  for (const select of Array.from(element.querySelectorAll<HTMLSelectElement>("select.midi-qol-icon-select"))) {
    const button = select.querySelector(":scope > button");
    if (!button || button.querySelector("selectedcontent")) continue;
    button.append(document.createElement("selectedcontent"));
    // Filled on a change of value
    const value = select.value;
    select.value = "";
    select.value = value;
  }
}

export function registerOwnerForms() {
  registerOwnerForm(FIELDS_FORM, { read: form => new foundry.applications.ux.FormDataExtended(form).object });
  registerOwnerForm(ACTION_FORM, { read: (_form, action) => action });
  registerOwnerForm(DOCUMENT_BUTTONS_FORM, { read: (_form, action) => action, render: element => {
    for (const button of Array.from(element.querySelectorAll<HTMLButtonElement>(".form-footer button[data-action]"))) {
      const document = fromUuidSync(button.dataset.action ?? "") as { img?: string | null, name?: string } | null;
      if (!document?.img) continue;
      const img = window.document.createElement("img");
      img.src = document.img;
      button.querySelector("span")?.setAttribute("data-tooltip", document.name ?? "");
      button.prepend(img);
    }
  } });
  registerRequestHandler(OWNER_FORM_REQUEST, (data: FormSpec, request: IncomingRequest) => answerForm(data, request));
}
