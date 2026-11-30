import { i18n, MODULE_ID, specialDurationChoices } from "../../midi-qol.js";
import type { ActionField } from "../lib/entries/engine.js";
import type { Entry, EntryHome } from "../lib/entries/types.js";
import type { OverlaySummary } from "../lib/entries/overlays.js";
import type { OverlayMarks } from "../lib/entries/overlayMerge.js";
import type { OnUseRow, CardEdits } from "../lib/entries/activityCard.js";

/* The entry editor's types and what an open editor holds (EntryEditor.ts) */

/** The item an entry document belongs to (itself, an activity's, an item effect's); none for an effect on an actor */
export function entryRoot(document: EntryDocument): Item.Implementation | undefined {
  const parent = (document as { parent?: unknown }).parent;
  return isActivity(document) ? document.item : document instanceof Item ? document as Item.Implementation
    : parent instanceof Item ? parent as Item.Implementation : undefined;
}

/** An activity, item or effect: what the editor reads and writes (method-style update, so a document's own fits) */
export interface EntryDocument {
  uuid: string | null;
  name?: string | null;
  isOwner?: boolean;
  update(data: object): Promise<unknown>;
  delete?(): Promise<unknown>;
  getFlag?(scope: string, key: string): unknown;
}

/** The same entries three ways: read as sentences, as a form, as JSON */
export type View = "sentence" | "form" | "json";

/** The views offered; "form" is still accepted when opening: the sentence view with its pane open */
export const VIEWS: readonly View[] = ["sentence", "json"];

export type OverlayShow = "result" | "changes" | "base" | "overlay";

export const OVERLAY_SHOWS: readonly OverlayShow[] = ["result", "changes", "base", "overlay"];

/**
 * One document of the window: the item, one of its activities or one of its effects. `stored`: its entries as they
 * were read (only a changed home is written); an activity's `choices`: its midiChoices as JSON.
 */
export type Home = { document: EntryDocument, kind: EntryHome, label: string,
  /** An activity or effect to delete when the editor saves */
  removed?: boolean, runByArea?: boolean, drafts: Draft[], stored: string, choices?: string, choicesStored?: string, choicesProblem?: string, card?: CardEdits, cardValues?: Record<string, unknown>,
  /** The item's automation settings: the owner's values and the fields (JSON) as edited, and as read */
  settings?: { values: Record<string, unknown>, stored: string, spec: string, specStored: string, problem?: string },
  /** An effect's changes as edited (key, type, value; their other fields kept), where they are stored, and as read */
  changes?: { rows: Record<string, unknown>[], path: string, stored: string, ends: string[], endsStored: string } };

export type Draft = { entry: Entry, raw: { do: string, choose: string, json?: string }, problems: string[] };

export const NEAR = "near";

export const VERB_KIND = "verb:";

/** Actions whose then / else run on their roll's result */
export const BRANCHING = new Set(["save", "check"]);

/** A use's steps that come before its outcomes (the hit or miss, the saves' results): drawn above a card's branches */
export const BEFORE_OUTCOMES = new Set(["use.configure", "use.targeted", "use.attack", "use.saves"]);

/** Every card's own condition */
export const CONDITION_FIELD: ActionField = { path: "if", label: "midi-qol.EntryEditor.Field.if", type: "condition" };

/** Events that mean something only on an effect (its ending, its origin's turn) */

export const WHO_CHOICES = ["", "this", "self", "origin", NEAR];

/** An effect's changes as stored, and where (dnd5e 6 / Foundry 14: system.changes; before: changes) */
export function changesOf(effect: ActiveEffect.Implementation): { rows: Record<string, unknown>[], path: string, stored: string, ends: string[], endsStored: string } {
  const source = effect._source as { system?: { changes?: unknown[] }, changes?: unknown[] };
  const path = Array.isArray(source.system?.changes) ? "system.changes" : "changes";
  const rows = foundry.utils.deepClone((path === "system.changes" ? source.system!.changes : source.changes) ?? []) as Record<string, unknown>[];
  // What else ends it: DAE's special durations
  const ends = [...((effect._source.flags as { dae?: { specialDuration?: string[] } } | undefined)?.dae?.specialDuration ?? [])];
  return { rows, path, stored: JSON.stringify(rows), ends, endsStored: JSON.stringify(ends) };
}

export const CHANGE_MODES: Record<string, string> = { "0": "custom", "1": "×", "2": "+", "3": "≤", "4": "≥", "5": "=", custom: "custom", multiply: "×", add: "+", downgrade: "≤", upgrade: "≥", override: "=" };

/** A change's key as the system labels its field (an item's for an enchantment or an item's effect, else an actor's), else the key */
export function changeLabel(effect: ActiveEffect.Implementation, key: string): string {
  const path = key.replace(/^system\./, "");
  if (path === key) return key;
  type Model = { schema?: { getField(path: string): { label?: string } | undefined } };
  const onItem = (effect.type as string) === "enchantment";
  const models = Object.values((onItem ? CONFIG.Item.dataModels : CONFIG.Actor.dataModels) as unknown as Record<string, Model>);
  for (const model of models) {
    const label = model.schema?.getField(path)?.label;
    if (label) return i18n(label);
  }
  return path;
}

/** What an effect does while it lasts: its statuses, its changes, how long */
export function effectSummary(document: unknown): { statuses: string, changes: string[], duration: string } | undefined {
  if (!(document instanceof ActiveEffect)) return undefined;
  const effect = document as ActiveEffect.Implementation & { system?: { changes?: unknown[] }, duration?: { label?: string } };
  const statuses = [...effect.statuses].map(id => {
    const status = CONFIG.statusEffects.find(s => s.id === id);
    return status?.name ? i18n(status.name) : id;
  }).join(", ");
  const raw = (effect.system?.changes ?? (effect as { changes?: unknown[] }).changes ?? []) as { key?: string, mode?: number, type?: string, value?: unknown }[];
  const changes = raw.filter(c => c.key).map(c => `${changeLabel(effect, c.key!)} ${CHANGE_MODES[String(c.type ?? c.mode ?? "2")] ?? ""} ${String(c.value ?? "")}`.replace(/\s+/g, " ").trim());
  // Only an effect that has a duration says how long ("None" says nothing)
  const lasting = effect._source.duration as { value?: number | null, rounds?: number | null, seconds?: number | null, turns?: number | null } | undefined;
  // With what else ends it (DAE's special durations, by their labels)
  const special = ((effect.flags as { dae?: { specialDuration?: string[] } }).dae?.specialDuration ?? []).map(id => specialDurationChoices[id] ?? id);
  const duration = [lasting?.value || lasting?.rounds || lasting?.seconds || lasting?.turns ? effect.duration?.label ?? "" : "",
    ...(special.length ? [i18n("midi-qol.EntryEditor.Effect.Until").replace("{what}", special.join(", "))] : [])].filter(Boolean).join(", ");
  return statuses || changes.length || duration ? { statuses, changes, duration } : undefined;
}

/** Whether the user may edit a document's entries: GMs; its owners when the world allows players */
export function canEditEntries(document: { isOwner?: boolean } | null | undefined): boolean {
  if (!document) return false;
  return !!game.user?.isGM || (!!document.isOwner && !!game.settings.get(MODULE_ID, "EntryEditorPlayers"));
}

export const OFFERS = ["", "always", "ask", "reaction", "toggle", "casting"];

export const LIMITS = ["", "turn", "round", "use", "effect", "day", "total"];

/** Whether a document keeps its entries in `midiEntries` (an activity), else in its midi flags */
export function isActivity(document: EntryDocument): document is EntryDocument & { midiEntries?: unknown[], item?: Item.Implementation } {
  return "midiEntries" in document || (document as { documentName?: string }).documentName === "Activity";
}

/**
 * A module's documents that hold entries elsewhere (Midi QOL World's objects: a placeable's record): the editor reads
 * and saves them at `path`, as the home kind "object". `typeOf`: the object's type for its triggers (registerTriggers
 * "object.<type>").
 *   MidiQOL.entries.registerHome("my-module.objects", { claims: doc => doc instanceof TileDocument, path: "flags.my-module.entries", typeOf: () => "tile" });
 */
export interface EntryHomeProvider {
  claims(document: unknown): boolean;
  /** Where the document's entries are, from the document (`flags.midi-qol-world.interactable.entries`) */
  path: string;
  /** Its type ("door", "region"): the editor offers the triggers registered for object.<type> and object */
  typeOf?(document: unknown): string | undefined;
}
const homeProviders = new Map<string, EntryHomeProvider>();
export function registerEntryHome(id: string, provider: EntryHomeProvider): () => void {
  homeProviders.set(id, provider);
  return () => { homeProviders.delete(id); };
}
/** The provider whose documents these are, if any */
export function entryHomeOf(document: unknown): EntryHomeProvider | undefined {
  for (const provider of homeProviders.values()) {
    try { if (provider.claims(document)) return provider; } catch { /* a provider's error: not its document */ }
  }
  return undefined;
}

export function entriesOfDocument(document: EntryDocument): Entry[] {
  const provider = entryHomeOf(document);
  const list = provider ? foundry.utils.getProperty(document, provider.path) : isActivity(document) ? document.midiEntries : document.getFlag?.(MODULE_ID, "entries");
  return Array.isArray(list) ? foundry.utils.deepClone(list) as Entry[] : [];
}

/**
 * What an open editor holds: its homes and their drafts, what is selected and open, an overlay's base. The editor's
 * parts (entryEditor*.ts) are functions of it.
 */
export class EditorState {
  /** The item's documents that can hold entries (or the one document, for an effect on an actor) */
  homes: Home[] = [];
  /** The home being edited */
  at = 0;
  root: Item.Implementation | undefined;
  selected = 0;
  /** Sentence view: each entry's last recorded run is shown */
  showRuns = false;
  /** Saved: closing needs no question */
  saved = false;
  /** Sentence view: the selected entry's form is open under its sentence */
  expanded = false;
  /** The home whose recipes are shown (sentence view) */
  recipes: number | undefined;
  view: View = "sentence";
  /** The entry whose trigger picker is open (sentence view) */
  picker: number | undefined;
  /** A field to put the cursor in after the next render (a sentence's part clicked) */
  focus: string | undefined;
  /** Sentence view: the part of the open entry a chip opened (who, if, choose, action:<path>); the rest is hidden */
  only: string | undefined;
  /** The pane's closed-by-default sections the user has opened */
  /** Optional fields chosen from an "Add an option" list and not yet filled in, of the entry in the pane */
  revealed = new Set<string>();
  revealedFor: Draft | undefined;
  /** The activity home whose card's fields are open */
  cardOpen: number | undefined;
  /** Which of them: a chip's field shown in place, under the line it is on ("all": the whole block) */
  cardField: string | undefined;
  cardPlace: string | undefined;
  /** The item's on-use macros as edited (every activity's use runs them) */
  onUse: { rows: OnUseRow[], stored: string } | undefined;
  /** "+ add what it does" open */
  addWhatOpen = false;
  /** The section whose "+" menu is open (uses, reactions, triggers, bonuses, effects) */
  sectionMenu: string | undefined;
  /** The side pane open on the current home's own parts (its choices, settings, an effect's changes) */
  pane = false;
  /**
   * An overlay item opened: drawn as the item it makes (its base with it applied, what it adds and changes marked),
   * read-only. `show`: that, only what it changes, its base alone, or the overlay item itself (as stored, editable).
   */
  overlay: { item: Item.Implementation, base?: Item.Implementation, marks?: OverlayMarks, summary?: OverlaySummary, show: OverlayShow, resolved: boolean } | undefined;
  /** The "+ effect" form as filled in so far */
  effectForm: { what: string, name: string, duration: string, units: string, repeat: boolean, param: string } = { what: "", name: "", duration: "", units: "", repeat: false, param: "" };

  get jsonView() { return this.view === "json"; }

  get document(): EntryDocument { return this.homes[this.at].document; }
  get drafts(): Draft[] { return this.homes[this.at].drafts; }

  /** The entry's own choice of targets while its action cards are built (For / To can name it) */
  cardsChoice: { id: string, name: string, kind: string } | undefined;

  /** The sheet's header edits: name, image, description */
  sheetEdits: { name?: string, img?: string, description?: string } = {};
  /** The item's sheet (EntrySheet), not an editor beside it */
  sheet = false;
  /** Other modules' panes (lib/entries/editorSections.ts): each one's fields as edited, and as first drawn */
  sections: Record<string, { values: Record<string, unknown>, stored?: string }> = {};
}
