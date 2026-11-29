import { i18n, MODULE_ID } from "../../midi-qol.js";
import { eventRecord, registeredEvents } from "../lib/entries/engine.js";
import { creatureLabel } from "../lib/entries/creatureWords.js";
import { addWorldTerm, askTermWords, termName } from "../lib/entries/vocabulary.js";
import { storedWho, storedWhoName } from "../lib/entries/names.js";
import type { Entry, EntryAction, EntryWho } from "../lib/entries/types.js";
import { conditionPresets } from "../lib/entries/sentences.js";
import { recipe } from "../lib/entries/recipes.js";
import { rowsOf, locateAction, CUSTOM, isPlain, getByPath, onlyPart, cardFieldName, type TableRowData } from "./entryEditorFields.js";
import { ConditionEditor } from "./ConditionEditor.js";
import { ConditionBuilder } from "./ConditionBuilder.js";
import { adoptOverlay, overlayNoteFor, type OverlayMode, setOverlayChange, setOverlayOpener, writeOverlayFrom } from "../lib/entries/overlays.js";
import { addKindDefs, effectPresetDefs, optionList } from "../lib/entries/editorServices.js";
import { effectAction, mainBranch, type NewEffect, onUseString, NEW_KINDS, newActivityData, type NewKind, BRANCH_EVENT, branchEntryId, isBranchEntry, partFormula, type ActivityBranch } from "../lib/entries/activityCard.js";
import { entryRoot, type EntryDocument, type View, VIEWS, type OverlayShow, OVERLAY_SHOWS, NEAR, WHO_CHOICES, effectSummary, canEditEntries, OFFERS, LIMITS, isActivity, entriesOfDocument, EditorState } from "./entryEditorState.js";
import { load, homeOf, relabelActivities, dirty, homeKind, subject, goHome, draftOf, problemsOf, editedItem, entryForSave, readSheetHead, sheetUpdate, sheetHeadContext } from "./entryEditorHomes.js";
import { resolveOverlay, showOverlay, overlayWorking, itemOverlayContext, overlayEditable, overlayContext } from "./entryEditorOverlay.js";
import { paneWords, sentences, viewContext, behaviourContext, automations, overtimeShown } from "./entryEditorView.js";
import { effectEditorContext, readChanges, settingsContext, readSettings, activitySource, cardUpdate, activityNow, targetingUpdates, saveConverted, cardContext, weaponUpdates, areaGroupsOf, homeChoiceRows, homeChoicesFromFields, areaUpdates, basicsUpdatesOf, createNewEffects, readCard } from "./entryEditorCard.js";
import { editorSections } from "../lib/entries/editorSections.js";
import { CHANGE_OFFERS } from "../lib/entries/useChangeOffers.js";
import { readSections, saveSections, sectionContext, sectionProblems, sectionView, SECTION_PART, SECTION_TEMPLATE } from "./entryEditorSections.js";
import { rulesInWords, type RulesGroup } from "../lib/entries/rulesSummary.js";
import { drawRulesSummary } from "./rulesSummary.js";
import { actionsOf, choiceContext, choiceValues, CHOICE_LISTS, actionCards, paneOptions, readActionCards } from "./entryEditorEntry.js";

/*
 * M32d (plan ~/Documents/midi-next-M32-plan-2026-11-22.md): the entry editor. A document's entries (an activity's
 * `midiEntries`, an item's or effect's `flags.midi-qol.entries`) in a list; the selected one as a form for its own
 * fields, its actions and `choose` as JSON (checked as they are typed: an action naming no registered action is
 * flagged), or the whole entry as JSON. Saved only when every entry is valid.
 */

const { DocumentSheetV2, HandlebarsApplicationMixin } = foundry.applications.api;

export { effectSummary, canEditEntries, entriesOfDocument };

export class EntryEditor extends HandlebarsApplicationMixin(DocumentSheetV2)<
  foundry.abstract.Document.Any,
  foundry.applications.api.DocumentSheetV2.RenderContext<foundry.abstract.Document.Any>
> {
  /** Everything the editor holds: its parts (entryEditor*.ts) are functions of it */
  readonly ed = new EditorState();

  /** `options.view`: the view to open in (else the user's last); `options.sheet`: the item's sheet (EntrySheet) */
  constructor(document: EntryDocument, options: { view?: View, sheet?: boolean } & Record<string, unknown> = {}) {
    const { view, ...rest } = options;
    // A document sheet's document: the item an activity or an item's effect belongs to, else the effect itself
    super({ ...rest, document: (entryRoot(document) ?? document) as foundry.abstract.Document.Any });
    this.ed.sheet = !!options.sheet;
    this.#opened = document;
    load(this.ed, document);
    // An overlay in the world or a compendium; one an actor holds is that actor's item, used as it is
    if (this.ed.root?.getFlag(MODULE_ID, "overlay") && !this.ed.root.parent) this.ed.overlay = { item: this.ed.root, show: "result", resolved: false };
    const last = game.settings.get(MODULE_ID, "EntryEditorView") as View;
    this.ed.view = view ?? (VIEWS.includes(last) ? last : "sentence");
    if (this.ed.view === "form") {
      this.ed.view = "sentence";
      this.ed.pane = true;
      this.ed.expanded = true;
    }
  }

  /** Closing with unsaved changes asks first (`options.discard`: no question) */
  async close(options: Record<string, unknown> = {}) {
    if (!this.ed.saved && !options.discard && dirty(this.ed)) {
      const discard = await foundry.applications.api.DialogV2.confirm({
        window: { title: i18n("midi-qol.EntryEditor.Unsaved.Title") },
        content: `<p>${foundry.utils.escapeHTML(i18n("midi-qol.EntryEditor.Unsaved.Content"))}</p>`,
        rejectClose: false
      });
      if (!discard) return this;
    }
    return super.close(options);
  }

  // Typed: declarations can't name the private static handlers it lists
  static DEFAULT_OPTIONS: foundry.applications.api.DocumentSheetV2.DefaultOptions = {
    tag: "form" as const,
    classes: ["midi-qol", "midi-qol-entry-editor"],
    // Opened from a button, beside the item's own sheet: not a sheet to configure; the item sheet (EntrySheet) is
    sheetConfig: false, ownershipConfig: false, canImport: false,
    window: { title: "midi-qol.EntryEditor.Title", resizable: true, contentClasses: ["standard-form"] },
    position: { width: 1040, height: 800 },
    form: { submitOnChange: true, closeOnSubmit: false, handler: EntryEditor.#onChange },
    actions: {
      select: EntryEditor.#onSelect,
      add: EntryEditor.#onAdd,
      remove: EntryEditor.#onRemove,
      removeHome: EntryEditor.#onRemoveHome,
      removeDamagePart: EntryEditor.#onRemoveDamagePart,
      addSometimes: EntryEditor.#onAddSometimes,
      addAction: EntryEditor.#onAddAction,
      removeAction: EntryEditor.#onRemoveAction,
      moveAction: EntryEditor.#onMoveAction,
      addBranch: EntryEditor.#onAddBranch,
      moveEntry: EntryEditor.#onMoveEntry,
      editCondition: EntryEditor.#onEditCondition,
      editHome: EntryEditor.#onEditEffect,
      sectionAdd: EntryEditor.#onSectionAdd,
      editTrigger: EntryEditor.#onEditTrigger,
      closePane: EntryEditor.#onClosePane,
      buildCondition: EntryEditor.#onBuildCondition,
      overlayEditChange: EntryEditor.#onOverlayEditChange,
      overlayRemoveChange: EntryEditor.#onOverlayRemoveChange,
      overlayShow: EntryEditor.#onOverlayShow,
      setView: EntryEditor.#onSetView,
      focusPart: EntryEditor.#onFocusPart,
      editEntry: EntryEditor.#onEditEntry,
      setTrigger: EntryEditor.#onSetTrigger,
      closePicker: EntryEditor.#onClosePicker,
      pickTrigger: EntryEditor.#onPickTrigger,
      nameTrigger: EntryEditor.#onNameTrigger,
      nameActions: EntryEditor.#onNameActions,
      adoptOverlay: EntryEditor.#onAdoptOverlay,
      openItemOverlay: EntryEditor.#onOpenItemOverlay,
      showRecipes: EntryEditor.#onShowRecipes,
      addRow: EntryEditor.#onAddRow,
      removeRow: EntryEditor.#onRemoveRow,
      addRowAction: EntryEditor.#onAddRowAction,
      showRuns: EntryEditor.#onShowRuns,
      useRecipe: EntryEditor.#onUseRecipe,
      toggleAddWhat: EntryEditor.#onToggleAddWhat,
      addWhat: EntryEditor.#onAddWhat,
      editActivity: EntryEditor.#onEditActivity,
      allEntryFields: EntryEditor.#onAllEntryFields,
      doneEntryPart: EntryEditor.#onDoneEntryPart,
      closeActivityField: EntryEditor.#onCloseActivityField,
      addToBranch: EntryEditor.#onAddToBranch,
      addDamagePart: EntryEditor.#onAddDamagePart,
      addChange: EntryEditor.#onAddChange,
      addAreaGroup: EntryEditor.#onAddAreaGroup,
      addHomeChoice: EntryEditor.#onAddHomeChoice,
      removeHomeChoice: EntryEditor.#onRemoveHomeChoice,
      addOnUse: EntryEditor.#onAddOnUse,
      addTrigger: EntryEditor.#onAddTrigger,
      removeOnUse: EntryEditor.#onRemoveOnUse,
      removeAreaGroup: EntryEditor.#onRemoveAreaGroup,
      confirmEffect: EntryEditor.#onConfirmEffect,
      removeEffect: EntryEditor.#onRemoveEffect,
      removeChange: EntryEditor.#onRemoveChange,
      openEffectSheet: EntryEditor.#onOpenEffectSheet,
      editEffect: EntryEditor.#onEditEffect,
      openActivitySheet: EntryEditor.#onOpenActivitySheet,
      save: EntryEditor.#onSave
    }
  };

  static PARTS = {
    editor: { template: "modules/midi-qol/templates/apps/EntryEditor/entryEditor.hbs", scrollable: [".midi-qol-entry-sentences", ".midi-qol-entry-list", ".midi-qol-entry-form", ".midi-qol-view-pane"] }
  };

  get title() {
    return `${i18n("midi-qol.EntryEditor.Title")}: ${this.ed.root?.name ?? this.ed.document.name ?? ""}`;
  }

  /** Whether this is the item's sheet (EntrySheet) rather than an editor opened beside it */
  get isItemSheet(): boolean {
    return !!(this.options as { sheet?: boolean }).sheet;
  }

  /** An editor beside the sheet can be opened more than once for an item; the item's sheet once */
  _initializeApplicationOptions(options: Parameters<foundry.applications.api.DocumentSheetV2<foundry.abstract.Document.Any>["_initializeApplicationOptions"]>[0]) {
    const initialized = super._initializeApplicationOptions(options);
    if (!(options as { sheet?: boolean }).sheet) (initialized as { uniqueId?: string }).uniqueId = `${this.constructor.name}-${foundry.utils.randomID()}`;
    return initialized;
  }

  /** An editor beside the sheet keeps its drafts as they are: it isn't re-rendered when the item changes (the sheet is) */
  async _onFirstRender(context: Parameters<foundry.applications.api.DocumentSheetV2<foundry.abstract.Document.Any>["_onFirstRender"]>[0], options: Parameters<foundry.applications.api.DocumentSheetV2<foundry.abstract.Document.Any>["_onFirstRender"]>[1]) {
    await super._onFirstRender(context, options);
    if (!this.isItemSheet) delete (this.document as unknown as { apps: Record<string, unknown> }).apps[this.id];
    // Opened on an activity or an effect: its block shown and marked
    const at = this.ed.homes.findIndex(h => h.document === this.#opened || (!!h.document.uuid && h.document.uuid === this.#opened?.uuid));
    const block = at > 0 || (at === 0 && !(this.#opened instanceof Item)) ? this.element.querySelector<HTMLElement>(`.midi-qol-view-block[data-home="${at}"]`) : null;
    if (block) { block.classList.add("midi-qol-view-opened"); block.scrollIntoView({ block: "center" }); }
  }

  /** An overlay drawn as the item it makes, or its base, is read: only the overlay item itself is edited here */
  get isEditable(): boolean {
    if (overlayWorking(this.ed)) return overlayEditable(this.ed);
    if (this.ed.overlay && this.ed.overlay.show !== "overlay") return false;
    return super.isEditable;
  }

  static #onOverlayShow(this: EntryEditor, _event: Event, target: HTMLElement) {
    const show = target.dataset.show as OverlayShow;
    if (!this.ed.overlay || !OVERLAY_SHOWS.includes(show)) return;
    showOverlay(this.ed, show);
    this.render();
  }

  /** The item view's parts: the editor, and each registered pane as its own (drawn alone when only it changes) */
  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    if (this.ed.view === "sentence") for (const section of editorSections()) parts[`${SECTION_PART}${section.id}`] = { template: SECTION_TEMPLATE, templates: [] };
    return parts;
  }

  async _preparePartContext(partId, context, options) {
    if (partId.startsWith(SECTION_PART)) return await sectionContext(this.ed, partId.slice(SECTION_PART.length), this.isEditable) as typeof context;
    return super._preparePartContext(partId, context, options);
  }

  /** The item's own sheet where the editor is, the editor closed (unsaved changes are asked about first) */
  async #toSheet() {
    const { left, top } = this.position;
    await this.close();
    if (this.rendered) return;
    void this.#sheet()?.render({ force: true, position: { left, top } });
  }

  /** The document the editor was opened on (an item, an activity, an effect) */
  #opened: EntryDocument | undefined;

  /** Its own sheet (an item whose sheet is midi's: the system's) */
  #sheet(): { render(options: object): unknown } | undefined {
    const own = (this.#opened as { sheet?: { render(options: object): unknown } | null } | undefined)?.sheet;
    if (own && !(own instanceof EntryEditor)) return own;
    return this.#opened instanceof Item ? systemSheet(this.#opened as Item.Implementation) : undefined;
  }

  /** A pane's own button */
  _onClickAction(event: PointerEvent, target: HTMLElement) {
    const id = target.closest<HTMLElement>("[data-editor-section]")?.dataset.editorSection;
    const section = editorSections().find(s => s.id === id);
    const handler = section?.actions?.[target.dataset.action ?? ""];
    if (!section || !handler) return;
    this.#readSectionFields();
    void handler(event, target, { ...sectionView(this.ed, section, this.isEditable), render: () => void this.render({ parts: [`${SECTION_PART}${section.id}`] }) });
  }

  /** The panes' fields as they stand in the window */
  #readSectionFields(baseline = false) {
    const form = this.element instanceof HTMLFormElement ? this.element : this.element.querySelector("form");
    if (form && editorSections().length) readSections(this.ed, new foundry.applications.ux.FormDataExtended(form).object as Record<string, unknown>, baseline);
  }

  async _prepareContext(options) {
    await resolveOverlay(this.ed);
    const context = await super._prepareContext(options);
    const draft = this.ed.drafts[this.ed.selected];
    const entry = draft?.entry;
    const events = registeredEvents().sort((a, b) => a.id.localeCompare(b.id));
    const on = entry ? (Array.isArray(entry.on) ? entry.on : [entry.on]) : [];
    const unknownEvents = on.filter(id => !events.some(e => e.id === id));
    const who = storedWho(entry?.who);
    const near = isPlain(who) && "within" in who ? who as Extract<EntryWho, { within: unknown }> : undefined;
    // A list (an action's takers) or anything else the select can't show: kept, edited as JSON
    const whoCustom = who !== undefined && typeof who !== "string" && !near;
    const option = (value: string, prefix: string, selected: unknown) => ({ value, label: value ? i18n(`midi-qol.EntryEditor.${prefix}.${value}`) : i18n("midi-qol.EntryEditor.Default"), selected: value === (selected ?? "") });
    const item = editedItem(this.ed);
    const home = this.ed.homes[this.ed.at];
    const activities = [...((item?.system as { activities?: Iterable<{ id: string, name?: string }> } | undefined)?.activities ?? [])];
    return {
      ...context,
      list: this.ed.homes.map((h, at) => ({
        label: h.label, home: at, active: at === this.ed.at, single: this.ed.homes.length === 1,
        entries: h.drafts.map((d, index) => {
          // A branch's actions are listed by the branch they belong to
          const branch = h.card ? isBranchEntry(entryForSave(d)) : undefined;
          return { index, home: at, id: branch ? i18n(`midi-qol.EntryEditor.ActivityBranch.${branch}`) : d.entry.id || "?",
            on: branch ? i18n("midi-qol.EntryEditor.Activity.BranchList") : [d.entry.on].flat().join(", "), selected: at === this.ed.at && index === this.ed.selected,
          invalid: d.problems.length > 0, first: index === 0, last: index === h.drafts.length - 1 };
        })
      })),
      homeLabel: this.ed.homes.length > 1 ? home.label : undefined,
      activityCard: this.ed.view === "form" && home.card ? cardContext(this.ed, home, this.ed.at) : undefined,
      automations: this.ed.view === "form" ? automations(this.ed, home) : undefined,
      settings: this.ed.view === "form" || this.ed.pane ? settingsContext(this.ed, home, true) : undefined,
      effectEditor: (this.ed.view === "form" || this.ed.pane) && home.changes ? effectEditorContext(this.ed, home) : undefined,
      homeChoices: this.ed.view === "form" || this.ed.pane ? home.choices : undefined,
      homeChoiceRows: (this.ed.view === "form" || this.ed.pane) && home.choices !== undefined ? homeChoiceRows(home) : undefined,
      homeChoicesProblem: home.choicesProblem,
      ifPresets: conditionPresets(),
      paneWords: entry ? paneWords(this.ed, draft, home) : undefined,
      canNameActions: !!game.user?.isGM && !!entry?.do?.length,
      canNameTrigger: !!game.user?.isGM && typeof entry?.on === "string" && typeof (entry.who ?? "") === "string",
      paneOptions: draft ? paneOptions(this.ed, draft) : undefined,
      hasEntry: !!entry,
      jsonView: this.ed.jsonView,
      sentenceView: this.ed.view === "sentence",
      pane: this.ed.view === "sentence" && (this.ed.pane || (this.ed.expanded && !!entry)) ? { label: home.label, home: this.ed.pane, entry: this.ed.expanded && !!entry, at: this.ed.at, index: this.ed.selected,
        first: this.ed.selected === 0, last: this.ed.selected >= home.drafts.length - 1 } : undefined,
      sheetHead: await sheetHeadContext(this.ed),
      overlay: this.ed.view === "sentence" ? await overlayContext(this.ed) : undefined,
      itemOverlay: this.ed.view === "sentence" ? itemOverlayContext(this.ed) : undefined,
      addWhat: this.ed.root ? { open: this.ed.addWhatOpen, kinds: [...NEW_KINDS.map(k => ({ value: k,
        label: i18n(`midi-qol.EntryEditor.AddWhat.${k}`), hint: i18n(`midi-qol.EntryEditor.AddWhat.${k}Hint`) })),
        ...(this.ed.addWhatOpen ? addKindDefs(this.ed.root).map(def => ({ value: `x:${def.id}`, label: i18n(def.label), hint: def.hint ? i18n(def.hint) : "" })) : [])] } : undefined,
      showRuns: this.ed.showRuns,
      views: VIEWS.map(value => ({ value, label: i18n(`midi-qol.EntryEditor.View.${value}`), active: value === this.ed.view })),
      // The rows are built once: placed by the model for an item, else listed home by home
      ...viewContext(this.ed),
      json: draft ? draft.raw.json ?? JSON.stringify(entryForSave(draft), null, 2) : "",
      entry,
      events: [...events.map(e => ({ value: e.id, label: `${e.label} (${e.id})${e.only === "effect" ? ` ${i18n("midi-qol.EntryEditor.EffectsOnly")}` : ""}`, selected: on.includes(e.id) })),
        ...unknownEvents.map(id => ({ value: id, label: `${id} ?`, selected: true }))],
      who: [...WHO_CHOICES, ...(whoCustom ? [CUSTOM] : [])].map(value => value === CUSTOM
        ? { value, label: i18n("midi-qol.EntryEditor.Custom"), selected: true }
        : { ...option(value, "Who", whoCustom ? CUSTOM : near ? NEAR : typeof who === "string" ? who : ""), ...(value ? { label: game.i18n?.has(`midi-qol.Creature.${value}.who`) ? i18n(`midi-qol.Creature.${value}.who`) : creatureLabel(value) } : {}) }),
      whoJson: whoCustom ? JSON.stringify(who) : undefined,
      near: near ? { within: near.within, of: near.of, filter: near.filter ?? "" } : undefined,
      offers: OFFERS.map(value => option(value, "Offer", entry?.offer)),
      costFrom: (entry?.cost?.from ?? []).join(", "),
      limits: LIMITS.map(value => option(value, "Limit", entry?.limit?.per)),
      activities: [{ value: "", label: i18n("midi-qol.EntryEditor.Default"), selected: !entry?.activity },
        ...activities.map(a => ({ value: a.id, label: a.name ?? a.id, selected: a.id === entry?.activity }))],
      rawDo: draft?.raw.do ?? "",
      // A chip's part: only its action card shown (the others stay in the form, hidden, so they are read back unchanged)
      actionCards: draft ? actionCards(this.ed, draft)?.map(card => ({ ...card,
        focusHidden: !!this.ed.only && this.ed.only !== `action:${(card as { path?: string }).path}` })) : undefined,
      only: this.ed.view === "sentence" ? this.ed.only : undefined,
      onlyAction: this.ed.view === "sentence" && !!this.ed.only?.startsWith("action:"),
      // An empty list is falsy in Handlebars: whether the list parsed
      cardsShown: !!draft && actionsOf(draft) !== undefined,
      rawChoose: draft?.raw.choose ?? "",
      choice: draft ? choiceContext(this.ed, draft) : undefined,
      problems: draft?.problems ?? [],
      // Not wrong, but likely a mistake: an effect-only event on an item or activity
      warnings: this.ed.document instanceof ActiveEffect ? [] : on.filter(id => eventRecord(id).only === "effect")
        .map(id => game.i18n?.format("midi-qol.EntryEditor.Warning.EffectOnly", { id }) ?? id),
      overtime: overtimeShown(this.ed),
      saveLabel: overlayWorking(this.ed) ? i18n("midi-qol.Overlay.Part.SaveOverlay") : i18n("midi-qol.EntryEditor.Save"),
      canSave: !sectionProblems(this.ed).length && (!this.ed.overlay || this.ed.overlay.show === "overlay" || (overlayWorking(this.ed) && overlayEditable(this.ed))) && this.ed.homes.every(h => h.removed || (!h.choicesProblem && !h.settings?.problem && h.drafts.every(d => !d.problems.length)))
    };
  }

  /**
   * Everything midi automates on the item, read-only (the item sheet's Automation section): its settings, entries,
   * macros and what was added to activities. An activity with nothing of midi's is left to dnd5e's own list.
   */
  summary() {
    const homes = sentences(this.ed);
    const sheetHomes = homes.map(home => {
      const card = home.card && (home.card.branches.some(b => b.added) || home.card.macros.length || home.card.region) ? home.card : undefined;
      const settings = home.settings?.fields.map(f => ({ label: f.label, shown: f.isSelect ? f.options.find(o => o.selected)?.label ?? String(f.value ?? "")
        : f.isCheckbox ? i18n(f.checked ? "Yes" : "No") : String(f.value ?? "") }));
      return { label: home.label, single: home.single, sentences: home.sentences, card, settings, automations: home.automations, effectSummary: home.effectSummary };
    });
    // Effects' summaries go with the rest of midi's automation, never alone (a plain item with effects shows nothing)
    const content = (home: typeof sheetHomes[number]) => home.sentences.length || home.card || home.settings?.length || home.automations.length;
    if (!sheetHomes.some(content)) return undefined;
    // An item: as the editor draws it, by how each behaviour starts (the same model), what isn't midi's left out
    const view = behaviourContext(this.ed, homes);
    if (!view) return { homes: sheetHomes.filter(home => content(home) || home.effectSummary) };
    type Block = (typeof view.sections)[number]["blocks"][number];
    const midis = (block: Block): boolean => {
      const card = block.card as { branches?: { added?: unknown }[], macros?: unknown[], region?: unknown, stepsBefore?: unknown[], stepsAfter?: unknown[] } | undefined;
      const inCard = !!card && (!!card.branches?.some(b => b.added) || !!card.macros?.length || !!card.region || !!card.stepsBefore?.length || !!card.stepsAfter?.length);
      return !!block.rows.length || inCard || !!block.trigger || !!(block.enchanted as unknown[] | undefined)?.length || !!(block.lines as unknown[] | undefined)?.length
        || !!(block.automations as unknown[] | undefined)?.length || !!block.effectSummary || block.launches.some(l => !l.block || midis(l.block));
    };
    const sections = view.sections.map(section => ({ ...section, blocks: section.blocks.filter(midis) })).filter(section => section.blocks.length || section.rows.length);
    const item = sheetHomes[homes.findIndex(home => this.ed.homes[home.home]?.kind === "item")];
    return { view: { sections, macro: view.macro, settings: item?.settings ?? [], automations: view.header?.automations ?? [], choices: view.header?.choices ?? [] } };
  }

  static #onAddChange(this: EntryEditor) {
    const h = this.ed.homes[this.ed.at];
    h?.changes?.rows.push({ _id: foundry.utils.randomID(), key: "", type: "add", value: "", phase: "initial", priority: 20 });
    this.render();
  }

  static #onRemoveChange(this: EntryEditor, _event: Event, target: HTMLElement) {
    this.ed.homes[this.ed.at]?.changes?.rows.splice(Number(target.dataset.index), 1);
    this.render();
  }

  static #onOpenEffectSheet(this: EntryEditor) {
    (this.ed.homes[this.ed.at]?.document as { sheet?: { render(options: object): unknown } }).sheet?.render({ force: true });
  }

  /** The sentence view's effect: opened in the form view, at its own data */
  /** A home's own parts (an effect's changes, its choices, its settings) in the side pane */
  static #onEditEffect(this: EntryEditor, _event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    this.ed.view = "sentence";
    this.ed.pane = true;
    this.ed.expanded = false;
    this.render();
  }

  /** The same view on the item again: its overlay came, went or became its own */
  async #reopen() {
    const item = this.ed.root;
    await this.close({ discard: true } as Parameters<EntryEditor["close"]>[0]);
    if (item) void new EntryEditor(item as unknown as ConstructorParameters<typeof EntryEditor>[0], { view: "sentence" }).render({ force: true });
  }

  static async #onAdoptOverlay(this: EntryEditor) {
    const item = this.ed.root;
    if (!(item instanceof Item)) return;
    const note = overlayNoteFor(item as Item.Implementation);
    if (!note?.stands) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: i18n("midi-qol.ItemView.Overlay.Adopt") },
      content: `<p>${game.i18n?.format("midi-qol.ItemView.Overlay.AdoptConfirm", { name: note.name, item: item.name ?? "" }) ?? ""}</p>`
    });
    if (!ok) return;
    if (await adoptOverlay(item as Item.Implementation)) await this.#reopen();
  }

  static async #onOpenItemOverlay(this: EntryEditor) {
    const note = this.ed.root instanceof Item ? overlayNoteFor(this.ed.root as Item.Implementation) : undefined;
    const overlay = note ? await fromUuid(note.uuid) : undefined;
    if (overlay instanceof Item) void new EntryEditor(overlay as unknown as ConstructorParameters<typeof EntryEditor>[0], { view: "sentence" }).render({ force: true });
  }

  static #onClosePane(this: EntryEditor) {
    this.ed.pane = false;
    this.ed.expanded = false;
    this.ed.picker = undefined;
    this.render();
  }

  static #onAddOnUse(this: EntryEditor, _event: Event, target: HTMLElement) {
    if (!this.ed.onUse) return;
    this.ed.onUse.rows.push({ macroName: "ItemMacro", option: "postActiveEffects" });
    this.ed.cardOpen = Number(target.dataset.home ?? this.ed.at);
    this.ed.cardField = `onuse.${this.ed.onUse.rows.length - 1}`;
    this.ed.cardPlace = "onuse";
    this.render();
  }

  /** A Then line added: the item's next activity at the same targets, its fields open */
  static #onAddTrigger(this: EntryEditor, _event: Event, target: HTMLElement) {
    const at = Number(target.dataset.home ?? this.ed.at);
    const h = this.ed.homes[at];
    if (!h?.card) return;
    const own = (h.document as { id?: string }).id;
    const other = [...((editedItem(this.ed)?.system as { activities?: Iterable<{ id: string }> } | undefined)?.activities ?? [])].find(a => a.id !== own);
    if (!other) return;
    h.card.trigger = { activity: other.id, to: "targets", rollAs: "self", consume: true, configure: true, condition: "", chain: "" };
    this.ed.cardOpen = at;
    this.ed.cardField = "trigger";
    this.ed.cardPlace = "then";
    this.render();
  }

  static #onRemoveOnUse(this: EntryEditor, _event: Event, target: HTMLElement) {
    this.ed.onUse?.rows.splice(Number(target.dataset.index), 1);
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  static #onAddHomeChoice(this: EntryEditor) {
    const home = this.ed.homes[this.ed.at];
    if (!home || home.choices === undefined) return;
    let list: unknown[] = [];
    try { const parsed = JSON.parse(home.choices || "[]"); if (Array.isArray(parsed)) list = parsed; } catch { return; }
    list.push({ id: `choice${list.length + 1}`, label: i18n("midi-qol.EntryEditor.Choice.newLabel"), kind: "option", options: [] });
    home.choices = JSON.stringify(list, null, 2);
    this.render();
  }

  static #onRemoveHomeChoice(this: EntryEditor, _event: Event, target: HTMLElement) {
    const home = this.ed.homes[this.ed.at];
    if (!home || home.choices === undefined) return;
    let list: unknown[] = [];
    try { const parsed = JSON.parse(home.choices || "[]"); if (Array.isArray(parsed)) list = parsed; } catch { return; }
    list.splice(Number(target.dataset.index), 1);
    home.choices = JSON.stringify(list, null, 2);
    this.render();
  }

  static #onAddAreaGroup(this: EntryEditor, _event: Event, target: HTMLElement) {
    const at = Number(target.dataset.home ?? this.ed.at);
    const h = this.ed.homes[at];
    if (!h?.card) return;
    const groups = areaGroupsOf(this.ed, h);
    const others = [...((editedItem(this.ed)?.system as { activities?: Iterable<{ id: string, identifier?: string }> } | undefined)?.activities ?? [])]
      .filter(a => a.id !== (h.document as { id?: string }).id);
    groups.push({ kind: "use", targetId: others[0] ? others[0].identifier || others[0].id : "new", triggers: ["entry", "turnEnd"] });
    h.card.area!.enabled = true;
    this.ed.cardOpen = at;
    this.ed.cardField = `area.${groups.length - 1}`;
    this.ed.cardPlace = "area";
    this.render();
  }

  static #onRemoveAreaGroup(this: EntryEditor, _event: Event, target: HTMLElement) {
    const h = this.ed.homes[Number(target.dataset.home ?? this.ed.at)];
    if (!h?.card) return;
    areaGroupsOf(this.ed, h).splice(Number(target.dataset.index), 1);
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  /** "Add": the effect joins the branch (created on the item when saved) */
  static #onConfirmEffect(this: EntryEditor, _event: Event, target: HTMLElement) {
    const h = this.ed.homes[Number(target.dataset.home ?? this.ed.at)];
    if (!h?.card) return;
    const form = this.ed.effectForm;
    const branch = (this.ed.cardPlace ?? mainBranch(activityNow(this.ed, h).type)) as NewEffect["branch"];
    const [kind, id] = form.what.split(":");
    const status = kind === "status" ? CONFIG.statusEffects.find(s => s.id === id) : undefined;
    const itemEffect = kind === "effect" ? editedItem(this.ed)?.effects.get(id) : undefined;
    const preset = kind === "preset" ? effectPresetDefs().find(d => d.id === id) : undefined;
    if (!status && !itemEffect && !preset && kind !== "new") return void ui.notifications?.warn(i18n("midi-qol.EntryEditor.Activity.PickEffect"));
    const duration = Number(form.duration) > 0 && form.units ? { value: Number(form.duration), units: form.units } : undefined;
    // A common effect is named by it and its value ("Resistance (Fire)") unless given a name
    const value = form.param || preset?.param?.default || "";
    const valueLabel = preset?.param?.list ? optionList(preset.param.list).find(o => o.value === value)?.label ?? value : value;
    const presetName = preset ? `${i18n(preset.label)}${value ? ` (${valueLabel})` : ""}` : undefined;
    const added: NewEffect = itemEffect
      ? { _id: itemEffect.id!, existing: true, name: itemEffect.name, branch }
      : { _id: foundry.utils.randomID(), name: status ? i18n(status.name!) : form.name.trim() || presetName || i18n("midi-qol.EntryEditor.Activity.NewEffectName"),
        img: status?.img ?? (editedItem(this.ed)?.img ?? undefined), statuses: status ? [status.id] : [...(preset?.statuses ?? [])],
        ...(preset ? { changes: preset.changes(value) } : {}), ...(duration ? { duration } : {}), repeatSave: form.repeat, branch };
    (h.card.newEffects ??= []).push(added);
    // Another branch than dnd5e's: an "apply this effect" action in the branch's own entry
    if (branch !== mainBranch(activityNow(this.ed, h).type)) {
      let draft = h.drafts.find(d => isBranchEntry(entryForSave(d)) === branch);
      if (!draft) { draft = draftOf(this.ed, { id: branchEntryId(branch), on: BRANCH_EVENT[branch], do: [] }); h.drafts.push(draft); }
      const list = JSON.parse(draft.raw.do || "[]") as EntryAction[];
      list.push(effectAction(added));
      draft.raw.do = JSON.stringify(list, null, 2);
      draft.problems = problemsOf(this.ed, draft, h.drafts);
    }
    this.ed.effectForm = { what: "", name: "", duration: "", units: "", repeat: false, param: "" };
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  /** An effect taken off the activity (left on the item); one added but not saved is dropped */
  static #onRemoveEffect(this: EntryEditor, _event: Event, target: HTMLElement) {
    const h = this.ed.homes[Number(target.dataset.home ?? this.ed.at)];
    const id = target.dataset.id ?? "";
    if (!h?.card || !id) return;
    const pending = h.card.newEffects?.findIndex(e => e._id === id) ?? -1;
    if (pending >= 0) h.card.newEffects!.splice(pending, 1);
    else (h.card.removeEffects ??= []).push(id);
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  /**
   * A built-in part clicked: its field opens in place, under the line it is on (the same part again closes it);
   * "all" opens the activity's whole block of fields
   */
  static #onEditActivity(this: EntryEditor, _event: Event, target: HTMLElement) {
    const at = Number(target.dataset.home ?? this.ed.at);
    const field = target.dataset.field || "all";
    const place = target.dataset.place;
    if (this.ed.cardOpen === at && this.ed.cardField === field && this.ed.cardPlace === place) {
      this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    } else {
      this.ed.cardOpen = at;
      this.ed.cardField = field;
      this.ed.cardPlace = place;
      if (field !== "all") this.ed.focus = cardFieldName(field);
    }
    this.render();
  }

  static #onCloseActivityField(this: EntryEditor) {
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  /** An action added to a branch: into the branch's own entry, made when it has none */
  static #onAddToBranch(this: EntryEditor, _event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    const branch = target.dataset.branch as ActivityBranch;
    if (!(branch in BRANCH_EVENT)) return;
    let index = this.ed.drafts.findIndex(d => isBranchEntry(entryForSave(d)) === branch);
    if (index < 0) {
      this.ed.drafts.push(draftOf(this.ed, { id: branchEntryId(branch), on: BRANCH_EVENT[branch], do: [] }));
      index = this.ed.drafts.length - 1;
    }
    this.ed.selected = index;
    this.ed.expanded = true;
    this.ed.picker = undefined;
    this.ed.recipes = undefined;
    this.#changeActions(list => list.push({ damage: "1d6", type: "fire" }));
  }

  /** An activity or effect marked to be deleted at Save, or the mark taken back */
  static #onRemoveHome(this: EntryEditor, _event: Event, target: HTMLElement) {
    const h = this.ed.homes[Number(target.dataset.home ?? -1)];
    if (!h || h.kind === "item") return;
    h.removed = !h.removed;
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  /** "Different in some cases" on an open chip: a rule changing that part of the use, its pane open on the condition to set */
  static #onAddSometimes(this: EntryEditor, _event: Event, target: HTMLElement) {
    const offer = CHANGE_OFFERS.find(o => o.id === target.dataset.offer);
    const h = this.ed.homes[Number(target.dataset.home ?? -1)];
    if (!offer || !h?.card) return;
    const die = activityNow(this.ed, h).damage?.parts?.[Number(target.dataset.part ?? 0)]?.denomination;
    goHome(this.ed, target);
    let id = offer.id;
    for (let n = 2; this.ed.drafts.some(d => d.entry.id === id); n++) id = `${offer.id}${n}`;
    this.ed.drafts.push(draftOf(this.ed, { id, on: offer.on, do: [{ change: offer.change(typeof die === "number" ? die : undefined) }] }));
    this.ed.selected = this.ed.drafts.length - 1;
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.ed.picker = this.ed.recipes = undefined;
    this.ed.expanded = true;
    this.ed.only = undefined;
    this.ed.focus = "if";
    this.render();
  }

  static #onRemoveDamagePart(this: EntryEditor, _event: Event, target: HTMLElement) {
    const h = this.ed.homes[Number(target.dataset.home ?? this.ed.at)];
    const index = Number(target.dataset.index);
    if (!h?.card || !Number.isInteger(index)) return;
    const now = activityNow(this.ed, h);
    h.card.parts = (now.damage?.parts ?? []).filter((_part, i) => i !== index).map(part => ({ formula: partFormula(part), types: [...(part.types ?? [])],
      ...(part.scaling ? { scaling: { mode: part.scaling.mode ?? "", number: part.scaling.number ?? 1 } } : {}) }));
    this.render();
  }

  static #onAddDamagePart(this: EntryEditor, _event: Event, target: HTMLElement) {
    const h = this.ed.homes[Number(target.dataset.home ?? this.ed.at)];
    if (!h?.card) return;
    const now = activityNow(this.ed, h);
    h.card.parts = [...(now.damage?.parts ?? []).map(part => ({ formula: partFormula(part), types: [...(part.types ?? [])] })), { formula: "1d6", types: [] }];
    this.render();
  }

  static #onOpenActivitySheet(this: EntryEditor, _event: Event, target: HTMLElement) {
    const activity = this.ed.homes[Number(target.dataset.home ?? this.ed.at)]?.document as { sheet?: { render(options: object): unknown } };
    activity?.sheet?.render({ force: true });
  }

  /**
   * A document that can't be edited (a locked compendium's): Foundry disables every control of the form, buttons
   * included. The ones that only change what is shown stay usable, so it can still be read in any view.
   */
  _toggleDisabled(disabled: boolean) {
    super._toggleDisabled(disabled);
    if (!disabled) return;
    this.element.querySelectorAll<HTMLButtonElement>('button[data-action="setView"], button[data-action="showRuns"], button[data-action="overlayShow"]').forEach(button => { button.disabled = false; });
    // An overlay's own changed fields are the overlay item's, whatever is drawn
    if (this.ed.overlay && this.ed.overlay.show !== "overlay" && overlayEditable(this.ed))
      this.element.querySelectorAll<HTMLButtonElement>('button[data-action="overlayEditChange"], button[data-action="overlayRemoveChange"]').forEach(button => { button.disabled = false; });
  }

  async _onRender(context: object, options: object) {
    await super._onRender(context, options);
    // An item's editor: back to its sheet, in the editor's place
    if (this.#sheet() && canEditEntries(this.ed.root ?? this.#opened)) headerSwitch(this, "fa-solid fa-file-lines", "midi-qol.EntryEditor.ToSheet", () => void this.#toSheet());
    // Panes are drawn after the editor's own part: into their place in the item view
    const slot = this.element.querySelector<HTMLElement>("[data-editor-sections]");
    this.element.querySelectorAll<HTMLElement>(`[data-application-part^="${SECTION_PART}"]`).forEach(pane => { if (slot && pane.parentElement !== slot) slot.append(pane); });
    this.#readSectionFields(true);
    // "Add an option": the chosen field is shown (it was in the form all along) and stays shown through re-renders
    this.element.querySelectorAll<HTMLSelectElement>("select[data-add-option]").forEach(select => select.addEventListener("change", event => {
      event.stopPropagation();
      const chosen = select.selectedOptions[0];
      if (!chosen?.value) return;
      this.ed.revealed.add(chosen.value);
      const row = this.element.querySelector<HTMLElement>(`[data-option="${CSS.escape(chosen.value)}"]`);
      if (row) row.hidden = false;
      chosen.remove();
      select.value = "";
      if (select.options.length < 2) select.closest<HTMLElement>(".midi-qol-entry-add-option")?.remove();
      row?.querySelector<HTMLElement>("input, select, textarea, multi-select")?.focus();
    }));
    this.element.querySelector<HTMLSelectElement>("[data-midi-overlay-mode]")?.addEventListener("change", event => {
      event.stopPropagation();
      const item = this.ed.root, mode = (event.currentTarget as HTMLSelectElement).value as OverlayMode;
      if (!(item instanceof Item)) return;
      void (mode === "default" ? item.unsetFlag(MODULE_ID, "overlayMode") : item.setFlag(MODULE_ID, "overlayMode", mode)).then(() => this.#reopen());
    });
    const name = this.ed.focus;
    this.ed.focus = undefined;
    if (!name) return;
    const field = this.element.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"]`);
    field?.scrollIntoView({ block: "center" });
    field?.focus();
  }

  /** Changes the action list of the selected entry (a card's button), then re-checks and re-renders */
  #changeActions(change: (list: EntryAction[]) => void) {
    const draft = this.ed.drafts[this.ed.selected];
    const list = draft ? actionsOf(draft) : undefined;
    if (!draft || !list) return;
    change(list);
    draft.raw.do = JSON.stringify(list, null, 2);
    draft.problems = problemsOf(this.ed, draft);
    this.render();
  }

  static async #onChange(this: EntryEditor, _event: Event, _form: HTMLFormElement, formData: foundry.applications.ux.FormDataExtended) {
    const draft = this.ed.drafts[this.ed.selected];
    const data = formData.object as Record<string, unknown>;
    readSheetHead(this.ed, data);
    readSections(this.ed, data);
    readCard(this.ed, data);
    readSettings(this.ed, data);
    readChanges(this.ed, data);
    // A home's choices, when its pane shows them
    const home = this.ed.homes[this.ed.at];
    if (typeof data.homeChoices === "string" && home.choices !== undefined) {
      home.choices = homeChoicesFromFields(data, data.homeChoices);
      home.choicesProblem = undefined;
      try { if (!Array.isArray(JSON.parse(home.choices || "[]"))) home.choicesProblem = i18n("midi-qol.EntryEditor.Problem.Choices"); }
      catch (err) { home.choicesProblem = `${i18n("midi-qol.EntryEditor.Problem.Choices")}: ${(err as Error).message}`; }
    }
    // The sentence view's other fields are the entry open in its pane
    if (this.ed.view === "sentence" && !this.ed.expanded) return void this.render();
    if (!draft) return void this.render();
    if (this.ed.jsonView) {
      const text = String(data.json ?? "");
      draft.raw.json = text;
      try {
        const parsed = JSON.parse(text) as Entry;
        this.ed.drafts[this.ed.selected] = draftOf(this.ed, parsed);
        // Checked once it is in the list (a duplicate id is against the others)
        for (const d of this.ed.drafts) d.problems = problemsOf(this.ed, d);
      } catch (err) {
        draft.problems = [`JSON: ${(err as Error).message}`];
      }
      return void this.render();
    }
    const entry = draft.entry;
    entry.id = String(data.id ?? "").trim();
    const on = ([] as unknown[]).concat(data.on ?? []).map(String).filter(Boolean);
    entry.on = on.length === 1 ? on[0] : on;
    const whoKind = String(data.who ?? "");
    if (whoKind === NEAR) {
      const within = String(data.within ?? "") === "reach" ? "reach" as const : Number(data.within) || 5;
      entry.who = { within, of: String(data.of || "self"), ...(data.filter ? { filter: String(data.filter) } : {}) };
    } else if (whoKind === CUSTOM) {
      try { entry.who = JSON.parse(String(data.whoJson ?? "")) as EntryWho; } catch { /* kept as it was */ }
    } else entry.who = (whoKind || undefined) as EntryWho | undefined;
    entry.label = String(data.label ?? "");
    entry.if = String(data.if ?? "");
    if (data.ifPreset) entry.if = entry.if.trim() ? `${entry.if.trim()} && ${data.ifPreset}` : String(data.ifPreset);
    entry.offer = (String(data.offer ?? "") || undefined) as Entry["offer"];
    entry.activity = String(data.activity ?? "");
    const per = String(data.limitPer ?? "");
    entry.limit = per ? { per: per as NonNullable<Entry["limit"]>["per"], ...(data.limitMax ? { max: Number(data.limitMax) } : {}) } : undefined;
    entry.group = String(data.group ?? "");
    entry.stacks = !!data.stacks;
    const groupLimit = String(data.groupLimit ?? "").trim();
    if (groupLimit && entry.group) entry.groupLimit = /^\d+$/.test(groupLimit) ? Number(groupLimit) : groupLimit;
    else delete entry.groupLimit;
    // A cost of uses from the owner's items, by identifier and in order
    const costFrom = String(data.costFrom ?? "").split(",").map(id => id.trim()).filter(Boolean);
    const costAmount = String(data.costAmount ?? "").trim();
    if (costFrom.length && costAmount) entry.cost = { ...(entry.cost?.label ? { label: entry.cost.label } : {}), amount: /^\d+$/.test(costAmount) ? Number(costAmount) : costAmount, from: costFrom };
    else delete entry.cost;
    // The action cards when the list parses, else its raw JSON
    if (typeof data.do === "string") draft.raw.do = data.do;
    else readActionCards(this.ed, draft, data);
    draft.raw.choose = String(data.choose ?? "");
    // The choice's fields over its JSON: no kind, no choice
    if ("chooseKind" in data) {
      let choice: Record<string, unknown> = {};
      try { const parsed = draft.raw.choose ? JSON.parse(draft.raw.choose) : {}; if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) choice = parsed; } catch { /* the JSON's problem is reported */ }
      const kind = String(data.chooseKind ?? "");
      if (!kind) draft.raw.choose = "";
      else {
        const text = (key: string) => String(data[key] ?? "").trim();
        const keep = text("chooseKeep");
        const next: Record<string, unknown> = { ...choice, kind, label: text("chooseLabel") || undefined, min: text("chooseMin") || undefined, max: text("chooseMax") || undefined,
          keep: keep ? { per: keep } : undefined };
        // The conditions that may be chosen (ids, in the order offered)
        if (kind === "conditions") next.from = text("chooseFrom").split(",").map(id => id.trim().toLowerCase()).filter(Boolean);
        else delete next.from;
        if (Array.isArray(next.from) && !next.from.length) delete next.from;
        // What may be chosen: ticked from the kind's list, or an option choice's own values (a labelled option keeps its label)
        const listed = CHOICE_LISTS[kind] ? "chooseOptions" in data ? ([] as unknown[]).concat(data.chooseOptions ?? []).map(String).filter(Boolean) : undefined
          : kind === "option" && "chooseOptionsText" in data ? text("chooseOptionsText").split(",").map(v => v.trim()).filter(Boolean) : undefined;
        if (kind !== choice.kind) delete next.options;
        else if (listed && JSON.stringify(listed) !== JSON.stringify(choiceValues(choice.options))) {
          const labelled = (Array.isArray(choice.options) ? choice.options : []).filter(o => o && typeof o === "object") as { value?: string }[];
          next.options = listed.length ? listed.map(v => labelled.find(o => o.value === v) ?? v) : undefined;
        }
        for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
        // A number field's value stays a number
        for (const key of ["min", "max"]) if (typeof next[key] === "string" && Number.isNumeric(next[key])) next[key] = Number(next[key]);
        draft.raw.choose = JSON.stringify(next);
      }
    }
    draft.raw.json = undefined;
    for (const d of this.ed.drafts) d.problems = problemsOf(this.ed, d);
    this.render();
  }

  static #onSelect(this: EntryEditor, _event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    this.ed.selected = Number(target.dataset.index ?? 0);
    this.render();
  }

  static #onAdd(this: EntryEditor, _event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    this.ed.recipes = undefined;
    let n = this.ed.drafts.length + 1;
    while (this.ed.drafts.some(d => d.entry.id === `entry${n}`)) n++;
    // A section's blank row starts as that section's kind (its event, whom it watches, how it is offered)
    const preset = target.dataset.preset ? JSON.parse(target.dataset.preset) as Partial<Entry> : {};
    this.ed.drafts.push(draftOf(this.ed, { id: `entry${n}`, on: subject(this.ed) === "effect" ? "hit" : "use.hit", do: [], ...preset }));
    this.ed.sectionMenu = undefined;
    this.ed.selected = this.ed.drafts.length - 1;
    // In sentences: straight to what it reacts to, its pane beside it
    if (this.ed.view === "sentence") { this.ed.picker = this.ed.selected; this.ed.expanded = true; this.ed.only = undefined; }
    this.render();
  }

  /** A row's own remove (`data-home`, `data-index`), or the open entry's */
  static #onRemove(this: EntryEditor, _event: Event, target: HTMLElement) {
    if (target.dataset.index !== undefined) {
      goHome(this.ed, target);
      this.ed.selected = Number(target.dataset.index);
    }
    if (!this.ed.drafts[this.ed.selected]) return;
    this.ed.picker = undefined;
    this.ed.drafts.splice(this.ed.selected, 1);
    this.ed.expanded = false;
    this.ed.selected = Math.max(0, Math.min(this.ed.selected, this.ed.drafts.length - 1));
    for (const d of this.ed.drafts) d.problems = problemsOf(this.ed, d);
    this.render();
  }

  static #onAddAction(this: EntryEditor) {
    this.#changeActions(list => list.push({ damage: "1d6", type: "fire" }));
  }

  static #onRemoveAction(this: EntryEditor, _event: Event, target: HTMLElement) {
    this.#changeActions(list => { const at = locateAction(list, target.dataset.path ?? ""); at?.list.splice(at.index, 1); });
  }

  static #onMoveAction(this: EntryEditor, _event: Event, target: HTMLElement) {
    const step = target.dataset.dir === "up" ? -1 : 1;
    this.#changeActions(list => {
      const at = locateAction(list, target.dataset.path ?? "");
      if (!at || at.index + step < 0 || at.index + step >= at.list.length) return;
      [at.list[at.index], at.list[at.index + step]] = [at.list[at.index + step], at.list[at.index]];
    });
  }

  /** A then / else action under a save or check */
  static #onAddBranch(this: EntryEditor, _event: Event, target: HTMLElement) {
    const branch = target.dataset.branch === "else" ? "else" : "then";
    this.#changeActions(list => {
      const at = locateAction(list, target.dataset.path ?? "");
      if (!at) return;
      const action = at.list[at.index] as Record<string, unknown>;
      action[branch] = [...(Array.isArray(action[branch]) ? action[branch] as EntryAction[] : []), { effect: "apply", what: "prone", to: "self" }];
    });
  }

  /** A row added to a table action, after its last */
  static #onAddRow(this: EntryEditor, _event: Event, target: HTMLElement) {
    this.#changeActions(list => {
      const at = locateAction(list, target.dataset.path ?? "");
      const table = at ? getByPath(at.list[at.index], "table") : undefined;
      if (!isPlain(table)) return;
      const rows = Array.isArray(table.rows) ? table.rows as TableRowData[] : (table.rows = []) as TableRowData[];
      const next = (rows.at(-1)?.range?.at(-1) ?? 0) + 1;
      rows.push({ range: [next, next], label: "", do: [] });
    });
  }

  static #onRemoveRow(this: EntryEditor, _event: Event, target: HTMLElement) {
    this.#changeActions(list => {
      const at = locateAction(list, target.dataset.path ?? "");
      if (at) rowsOf(at.list[at.index])?.splice(Number(target.dataset.row ?? -1), 1);
    });
  }

  static #onAddRowAction(this: EntryEditor, _event: Event, target: HTMLElement) {
    this.#changeActions(list => {
      const at = locateAction(list, target.dataset.path ?? "");
      const row = at ? rowsOf(at.list[at.index])?.[Number(target.dataset.row ?? -1)] : undefined;
      if (row) row.do = [...(Array.isArray(row.do) ? row.do : []), { effect: "apply", what: "prone", to: "self" }];
    });
  }

  /** Last runs shown, or read again */
  static #onShowRuns(this: EntryEditor) {
    this.ed.showRuns = true;
    this.ed.view = "sentence";
    this.render();
  }

  static #onMoveEntry(this: EntryEditor, _event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    const index = Number(target.dataset.index ?? -1);
    const to = index + (target.dataset.dir === "up" ? -1 : 1);
    if (index < 0 || to < 0 || to >= this.ed.drafts.length) return;
    [this.ed.drafts[index], this.ed.drafts[to]] = [this.ed.drafts[to], this.ed.drafts[index]];
    if (this.ed.selected === index) this.ed.selected = to;
    else if (this.ed.selected === to) this.ed.selected = index;
    this.render();
  }

  /** A condition field's button: midi's condition editor (its autocomplete), its result written back to the field */
  static #onEditCondition(this: EntryEditor, _event: Event, target: HTMLElement) {
    const name = target.dataset.field ?? "";
    const field = this.element.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name='${name}']`);
    if (!field) return;
    const item = editedItem(this.ed);
    new ConditionEditor({
      value: field.value, key: name, label: i18n("midi-qol.EntryEditor.Field.if"), parent: item?.parent instanceof Actor ? item.parent : item ?? null,
      // Found again: the editor may have re-rendered meanwhile
      onSubmit: (value: string) => {
        const now = this.element?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name='${name}']`);
        if (!now) return;
        now.value = value;
        now.dispatchEvent(new Event("change", { bubbles: true }));
      },
      onCancel: () => { }
    }).render({ force: true });
  }

  /** One of an overlay's changed fields: a condition in the builder, anything else as text */
  static async #onOverlayEditChange(this: EntryEditor, _event: Event, target: HTMLElement) {
    const item = this.ed.overlay?.item;
    const index = Number(target.dataset.index);
    const change = item?.getFlag(MODULE_ID, "overlay")?.changes?.[index];
    if (!item || !change) return;
    const write = async (value: string) => { await setOverlayChange(item, index, value); showOverlay(this.ed, this.ed.overlay?.show ?? "result"); this.render(); };
    if (/(ConditionText|[cC]ondition)$/.test(change.key)) {
      new ConditionBuilder({ value: String(change.value ?? ""), label: item.name ?? "", parent: item, onSubmit: value => void write(value) }).render({ force: true });
      return;
    }
    const input = foundry.applications.fields.createTextInput({ name: "value", value: String(change.value ?? "") });
    const group = foundry.applications.fields.createFormGroup({ label: change.key, input });
    const value = await foundry.applications.api.DialogV2.prompt({
      window: { title: i18n("midi-qol.Overlay.Part.Edit") }, content: group.outerHTML,
      ok: { callback: (_event: Event, button: HTMLButtonElement) => String((button.form?.elements.namedItem("value") as HTMLInputElement | null)?.value ?? "") },
      rejectClose: false
    }).catch(() => undefined) as string | undefined;
    if (typeof value === "string") await write(value);
  }

  static async #onOverlayRemoveChange(this: EntryEditor, _event: Event, target: HTMLElement) {
    const item = this.ed.overlay?.item;
    if (!item) return;
    await setOverlayChange(item, Number(target.dataset.index), undefined);
    showOverlay(this.ed, this.ed.overlay?.show ?? "result");
    this.render();
  }

  /** A reaction's trigger (its activity's use condition) in the condition builder; written to the activity when used */
  static #onEditTrigger(this: EntryEditor, _event: Event, target: HTMLElement) {
    const home = this.ed.homes[Number(target.dataset.home)];
    const activity = home?.kind === "activity" ? home.document as unknown as { useConditionText?: string, name?: string, update(changes: object): Promise<unknown> } : undefined;
    if (!activity) return;
    const item = editedItem(this.ed);
    new ConditionBuilder({
      value: activity.useConditionText ?? "", label: activity.name ?? item?.name ?? "", parent: item?.parent instanceof Actor ? item.parent : item ?? null,
      onSubmit: (value: string) => { void activity.update({ useConditionText: value }).then(() => this.render()); }
    }).render({ force: true });
  }

  /** A condition field's other button: the condition built from phrases, its result written back to the field */
  static #onBuildCondition(this: EntryEditor, _event: Event, target: HTMLElement) {
    const name = target.dataset.field ?? "";
    const field = this.element.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name='${name}']`);
    if (!field) return;
    const item = editedItem(this.ed);
    new ConditionBuilder({
      value: field.value, label: item?.name ?? "", parent: item?.parent instanceof Actor ? item.parent : item ?? null,
      onSubmit: (value: string) => {
        const now = this.element?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name='${name}']`);
        if (!now) return;
        now.value = value;
        now.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }).render({ force: true });
  }

  static #onSetView(this: EntryEditor, _event: Event, target: HTMLElement) {
    const view = target.dataset.view as View;
    if (!VIEWS.includes(view) || view === this.ed.view) return;
    this.ed.view = view;
    this.ed.picker = undefined;
    const draft = this.ed.drafts[this.ed.selected];
    if (draft) draft.raw.json = undefined;
    void game.settings.set(MODULE_ID, "EntryEditorView", view);
    this.render();
  }

  /** A sentence's part: its trigger opens the picker; any other goes to the field that edits it, in the form */
  static #onFocusPart(this: EntryEditor, _event: Event, target: HTMLElement) {
    const index = Number(target.dataset.index ?? 0);
    const focus = target.dataset.focus ?? "";
    goHome(this.ed, target);
    this.ed.recipes = undefined;
    const same = this.ed.selected === index;
    this.ed.selected = index;
    if (focus === "on") {
      // Its trigger's choices under the row; the row's pane stays open beside them
      this.ed.picker = this.ed.picker === index && same ? undefined : index;
      this.ed.expanded = true;
      this.ed.only = undefined;
    } else {
      // Its form opens under the sentence with only the part clicked shown (All fields shows the rest)
      this.ed.expanded = true;
      this.ed.picker = undefined;
      this.ed.focus = focus;
      this.ed.only = onlyPart(focus);
    }
    this.render();
  }

  static #onAllEntryFields(this: EntryEditor) {
    this.ed.only = undefined;
    this.render();
  }

  static #onDoneEntryPart(this: EntryEditor) {
    this.ed.only = undefined;
    this.ed.expanded = false;
    this.render();
  }

  static #onEditEntry(this: EntryEditor, _event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    this.ed.only = undefined;
    const index = Number(target.dataset.index ?? 0);
    // A row being edited always has its pane (closed by the pane's own close)
    this.ed.expanded = true;
    this.ed.selected = index;
    this.ed.picker = undefined;
    this.render();
  }

  /** The pane's "change" on its trigger: the open entry's picker, the pane left open */
  /** The row's trigger, who and condition named: a trigger in the world's vocabulary (the row reads by it from then on) */
  static async #onNameTrigger(this: EntryEditor) {
    const draft = this.ed.drafts[this.ed.selected];
    const entry = draft ? entryForSave(draft) : undefined;
    if (!entry || typeof entry.on !== "string") return;
    const words = await askTermWords(i18n("midi-qol.ItemView.Pane.NameThisTitle"), i18n("midi-qol.ItemView.Pane.NameThisHint"));
    if (!words) return;
    await addWorldTerm({ trigger: { id: `world.${termName(words)}`, when: words, of: entry.on,
      ...(typeof entry.who === "string" ? { who: entry.who } : {}), ...(entry.if ? { if: entry.if } : {}) } });
    this.render();
  }

  /** What the row does, named: a verb in the world's vocabulary (these actions as they are; the row reads by it) */
  static async #onNameActions(this: EntryEditor) {
    const draft = this.ed.drafts[this.ed.selected];
    const actions = draft ? entryForSave(draft).do : undefined;
    if (!actions?.length) return;
    const words = await askTermWords(i18n("midi-qol.ItemView.Pane.NameActionsTitle"), i18n("midi-qol.ItemView.Pane.NameActionsHint"));
    if (!words) return;
    await addWorldTerm({ verb: { id: `world.${termName(words)}`, label: words, do: foundry.utils.deepClone(actions) } });
    this.render();
  }

  static #onPickTrigger(this: EntryEditor) {
    this.ed.picker = this.ed.picker === this.ed.selected ? undefined : this.ed.selected;
    this.render();
  }

  static #onClosePicker(this: EntryEditor) {
    this.ed.picker = undefined;
    this.ed.recipes = undefined;
    this.render();
  }

  /** A home's recipes, shown or hidden */
  static #onShowRecipes(this: EntryEditor, _event: Event, target: HTMLElement) {
    const at = Number(target.dataset.home ?? this.ed.at);
    this.ed.recipes = this.ed.recipes === at ? undefined : at;
    this.ed.picker = undefined;
    this.render();
  }

  /** A recipe's entry added to its home, under a free id */
  static #onSectionAdd(this: EntryEditor, _event: Event, target: HTMLElement) {
    const section = target.dataset.section;
    this.ed.sectionMenu = this.ed.sectionMenu === section ? undefined : section;
    this.ed.recipes = undefined;
    this.ed.picker = undefined;
    this.render();
  }

  static #onToggleAddWhat(this: EntryEditor) {
    this.ed.addWhatOpen = !this.ed.addWhatOpen;
    this.render();
  }

  /** An activity made at once on the item (with the effect or save it needs), the editor reopened on it */
  static async #onAddWhat(this: EntryEditor, _event: Event, target: HTMLElement) {
    const item = this.ed.root;
    const kind = target.dataset.kind ?? "";
    // midi's kinds, or a registered one (addKinds service)
    const registered = kind.startsWith("x:") && item ? addKindDefs(item).find(def => def.id === kind.slice(2)) : undefined;
    if (!item || (!registered && kind !== "reaction" && !NEW_KINDS.includes(kind as NewKind))) return;
    const spell = String(item.type) === "spell";
    this.ed.sectionMenu = undefined;
    let made: { activities: readonly Record<string, unknown>[], effects?: readonly Record<string, unknown>[] };
    if (registered) {
      try { made = registered.make({ item, spell, randomID: () => foundry.utils.randomID() }); }
      catch (err) { console.warn(`midi-qol | addKinds ${registered.id}: make() failed`, err); return; }
    } else if (kind === "reaction") {
      // A reaction: an activity taken as a reaction, its trigger a condition to set (starting at "it is hit")
      made = { activities: [{ _id: foundry.utils.randomID(), type: "utility", name: i18n("midi-qol.ItemView.Add.reactionName"), activation: { type: "reaction", override: true }, useConditionText: 'reaction === "isHit"' }] };
    } else made = newActivityData(kind as NewKind, { activity: foundry.utils.randomID(), effect: foundry.utils.randomID(), save: foundry.utils.randomID() }, { name: item.name, spell, img: item.img ?? undefined });
    if (made.effects?.length) await item.createEmbeddedDocuments("ActiveEffect", made.effects as never[], { keepId: true });
    // Activities without an id get one (the first is the one the editor reopens on)
    const activities = made.activities.map(a => ({ ...a, _id: typeof a._id === "string" && a._id ? a._id : foundry.utils.randomID() }));
    if (!activities.length) return;
    await item.update(Object.fromEntries(activities.map(a => [`system.activities.${a._id}`, a])));
    // Their homes join the editor's (after the other activities', the effects' last): unsaved edits elsewhere are kept
    const collection = (item.system as { activities?: { get(id: string): EntryDocument | undefined } }).activities;
    const newActivities = activities.map(a => collection?.get(String(a._id))).filter((d): d is EntryDocument => !!d);
    const newEffects = (made.effects ?? []).map(e => item.effects.get(String(e._id))).filter(d => !!d) as unknown as EntryDocument[];
    if (!newActivities.length) return;
    const lastActivity = this.ed.homes.map(h => h.kind).lastIndexOf("activity");
    const at = lastActivity >= 0 ? lastActivity + 1 : 1;
    this.ed.homes.splice(at, 0, ...newActivities.map(d => homeOf(this.ed, d)));
    this.ed.homes.push(...newEffects.map(e => homeOf(this.ed, e)));
    relabelActivities(this.ed);
    this.ed.at = at;
    this.ed.selected = 0;
    this.ed.picker = undefined;
    this.ed.expanded = false;
    this.ed.addWhatOpen = false;
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.render();
  }

  static #onUseRecipe(this: EntryEditor, _event: Event, target: HTMLElement) {
    const found = recipe(target.dataset.recipe ?? "");
    if (!found) return;
    goHome(this.ed, target);
    let id = found.id;
    for (let n = 2; this.ed.drafts.some(d => d.entry.id === id); n++) id = `${found.id}${n}`;
    this.ed.drafts.push(draftOf(this.ed, { id, ...foundry.utils.deepClone(found.entry(homeKind(this.ed))) }));
    this.ed.selected = this.ed.drafts.length - 1;
    this.ed.recipes = undefined;
    this.ed.picker = undefined;
    if (this.ed.view === "sentence") { this.ed.expanded = true; this.ed.only = undefined; }
    this.render();
  }

  /** A trigger picked: the entry's event (Ctrl-click adds or removes one of several) and, where the trigger names one, its who */
  static #onSetTrigger(this: EntryEditor, event: Event, target: HTMLElement) {
    goHome(this.ed, target);
    const draft = this.ed.drafts[Number(target.dataset.index ?? -1)];
    const id = target.dataset.event;
    if (!draft || !id) return;
    const several = (event as MouseEvent).ctrlKey || (event as MouseEvent).metaKey;
    let on = [draft.entry.on ?? []].flat();
    if (!several) on = [id];
    else if (!on.includes(id)) on.push(id);
    else if (on.length > 1) on = on.filter(e => e !== id);
    draft.entry.on = on.length === 1 ? on[0] : on;
    const who = target.dataset.who;
    if (who !== undefined) draft.entry.who = who && storedWhoName(who) !== storedWhoName(subject(this.ed) === "effect" ? "bearer" : "this") ? who as EntryWho : undefined;
    // A term's condition comes with it
    const condition = target.dataset.if;
    if (condition && !String(draft.entry.if ?? "").replace(/\s+/g, "").includes(condition.replace(/\s+/g, "")))
      draft.entry.if = draft.entry.if ? `${condition} && ${draft.entry.if}` : condition;
    // A button needs a name
    if (id === "action" && !draft.entry.label) draft.entry.label = draft.entry.id;
    for (const d of this.ed.drafts) d.problems = problemsOf(this.ed, d);
    if (!several) this.ed.picker = undefined;
    this.render();
  }

  static async #onSave(this: EntryEditor) {
    if (this.ed.homes.some(h => !h.removed && (h.choicesProblem || h.drafts.some(d => d.problems.length)))) return void ui.notifications?.warn(i18n("midi-qol.EntryEditor.Problem.Fix"));
    if (!canEditEntries(this.ed.root ?? (isActivity(this.ed.document) ? this.ed.document.item : this.ed.document))) return void ui.notifications?.warn(i18n("midi-qol.EntryEditor.Problem.Permission"));
    // Only what changed is written, one document at a time
    for (const home of this.ed.homes) {
      if (home.removed) continue;
      const entries = home.drafts.map(d => entryForSave(d));
      const changes: Record<string, unknown> = {};
      if (JSON.stringify(entries) !== home.stored) changes[home.kind === "activity" ? "midiEntries" : `flags.${MODULE_ID}.entries`] = entries;
      if (home.choices !== home.choicesStored) changes.midiChoices = JSON.parse(home.choices || "[]");
      // Effects the card added exist before anything refers to them
      if (home.card) await createNewEffects(home);
      // A new roll: the activity replaced whole, its id kept (its entries and choices with it)
      if (home.card?.convertTo && home.card.convertTo !== activitySource(this.ed, home).type) {
        await saveConverted(this.ed, home, changes);
        continue;
      }
      // The card's edits are the activity's own data (paths relative to the activity)
      Object.assign(changes, cardUpdate(this.ed, home));
      // Its area: a save made for it first, then the region behaviour
      const areaUpdate = areaUpdates(this.ed, home);
      if (areaUpdate.newActivity) await (home.document as { item?: Item.Implementation }).item?.update({ [`system.activities.${areaUpdate.newActivity._id}`]: areaUpdate.newActivity });
      Object.assign(changes, areaUpdate.activity);
      // The weapon's damage
      const weaponChanges = weaponUpdates(this.ed, home);
      if (Object.keys(weaponChanges).length) await (home.document as { item?: Item.Implementation }).item?.update(weaponChanges);
      // Its basics: the activity's own, or the spell's / item's
      const basicsUpdates = basicsUpdatesOf(this.ed, home);
      Object.assign(changes, basicsUpdates.activity);
      if (Object.keys(basicsUpdates.item).length) await (home.document as { item?: Item.Implementation }).item?.update(basicsUpdates.item);
      // Its targeting: the activity's own, or the spell's
      const targeting = targetingUpdates(this.ed, home);
      Object.assign(changes, targeting.activity);
      if (Object.keys(targeting.item).length) await (home.document as { item?: Item.Implementation }).item?.update(targeting.item);
      if (home.changes && JSON.stringify(home.changes.rows) !== home.changes.stored) changes[home.changes.path] = home.changes.rows.filter(row => String(row.key ?? "").trim());
      if (home.changes && JSON.stringify(home.changes.ends) !== home.changes.endsStored) changes["flags.dae.specialDuration"] = home.changes.ends;
      if (home.settings) {
        if (JSON.stringify(home.settings.values) !== home.settings.stored) changes[`flags.${MODULE_ID}.config`] = home.settings.values;
        if (home.settings.spec !== home.settings.specStored) changes[`flags.${MODULE_ID}.configSpec`] = JSON.parse(home.settings.spec || "[]");
      }
      if (Object.keys(changes).length) await home.document.update(changes);
    }
    // Activities and effects removed here
    for (const home of this.ed.homes) if (home.removed) await home.document.delete?.();
    // The item's on-use macros (midi prepares its parts from this string)
    if (this.ed.root && this.ed.onUse && onUseString(this.ed.onUse.rows) !== this.ed.onUse.stored)
      await this.ed.root.setFlag(MODULE_ID, "onUseMacroName", onUseString(this.ed.onUse.rows));
    // Other modules' panes: their own saves, and the updates they return
    const paneUpdate = await saveSections(this.ed);
    if (Object.keys(paneUpdate).length) await (this.ed.root ?? this.ed.document).update(paneUpdate);
    const head = sheetUpdate(this.ed);
    if (this.ed.root && Object.keys(head).length) await this.ed.root.update(head);
    // An overlay's result: what was edited is in the working copy; the overlay gets its difference from the base
    const o = this.ed.overlay;
    if (o?.base && this.ed.root && overlayWorking(this.ed)) {
      const unsaid = await writeOverlayFrom(o.item, this.ed.root, o.base);
      if (unsaid.length) ui.notifications?.warn(`${i18n("midi-qol.Overlay.Unsaid")}: ${unsaid.join(", ")}`);
      showOverlay(this.ed, "result");
      return void this.render();
    }
    this.ed.saved = true;
    // The item's sheet stays open on what was saved; an editor beside it closes
    if (!this.isItemSheet) return void await this.close();
    this.#reloadSaved();
  }

  /** After a save: everything read again from the item, the same home being edited */
  #reloadSaved() {
    const focus = this.ed.homes[this.ed.at]?.document ?? (this.ed.root as unknown as EntryDocument);
    this.ed.saved = false;
    this.ed.selected = 0;
    this.ed.picker = undefined;
    this.ed.expanded = false;
    this.ed.only = undefined;
    this.ed.cardOpen = this.ed.cardField = this.ed.cardPlace = undefined;
    this.ed.addWhatOpen = false;
    this.ed.sheetEdits = {};
    this.ed.sections = {};
    load(this.ed, this.ed.root ? ((isActivity(focus) ? (this.ed.root.system as { activities?: { get(id: string): EntryDocument | undefined } }).activities?.get(String((focus as { id?: string | null }).id)) : undefined) ?? focus) : focus);
    void this.render();
  }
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

export function rollBonusEntry(activityId: string, offer: RollBonusOffer, id: string): Entry {
  const bonus = offer.effect === "add" ? { kind: "add", formula: offer.formula || "1d4" }
    : offer.effect === "reroll" ? { kind: "reroll", keep: "higher" } : { kind: "mode", mode: "advantage" };
  const filter = offer.for === "allies" ? "near.ally" : offer.for === "enemies" ? "!near.ally" : undefined;
  const who: EntryWho = offer.for === "self" ? "owner" : { within: offer.range || 30, of: "bearer", ...(filter ? { filter } : {}) };
  return {
    id, on: offer.when === "after" ? "roll.postResult" : "roll.preResult", who, offer: "ask", activity: activityId,
    ...(offer.label ? { label: offer.label } : {}),
    do: [{ bonus, rolls: offer.rolls.length ? offer.rolls : ["attack"] }]
  };
}

/** Asks how the activity is offered as a roll bonus, adds that entry to it, and opens the editor on it */
export async function offerAsRollBonus(activity: EntryDocument & { id?: string | null }): Promise<void> {
  const esc = foundry.utils.escapeHTML;
  const kinds = ["attack", "damage", "save", "check", "skill"];
  const option = (name: string, values: string[], selected: string) => `<select name="${name}">${values.map(v =>
    `<option value="${v}" ${v === selected ? "selected" : ""}>${esc(i18n(`midi-qol.RollBonusOffer.${name}.${v}`))}</option>`).join("")}</select>`;
  const content = `<div class="standard-form">
    <div class="form-group"><label>${esc(i18n("midi-qol.Entries.Field.label"))}</label><input type="text" name="label" value="${esc(activity.name ?? "")}"></div>
    <div class="form-group"><label>${esc(i18n("midi-qol.Entries.Field.rolls"))}</label><div>${kinds.map(k =>
      `<label class="checkbox"><input type="checkbox" name="rolls" value="${k}" ${k === "attack" ? "checked" : ""}> ${esc(i18n(`midi-qol.RollBonusOffer.rolls.${k}`))}</label>`).join(" ")}</div></div>
    <div class="form-group"><label>${esc(i18n("midi-qol.RollBonusOffer.When"))}</label>${option("when", ["before", "after"], "before")}</div>
    <div class="form-group"><label>${esc(i18n("midi-qol.RollBonusOffer.For"))}</label>${option("for", ["self", "allies", "enemies", "anyone"], "self")}
      <input type="number" name="range" value="30" min="5" step="5"></div>
    <div class="form-group"><label>${esc(i18n("midi-qol.RollBonusOffer.Effect"))}</label>${option("effect", ["add", "reroll", "advantage"], "add")}
      <input type="text" name="formula" value="1d4"></div>
  </div>`;
  const result = await foundry.applications.api.DialogV2.prompt({
    window: { title: i18n("midi-qol.RollBonusOffer.Title") },
    content,
    ok: { callback: (_event: Event, button: HTMLButtonElement) => {
      const form = button.form!;
      const data = new foundry.applications.ux.FormDataExtended(form).object as Record<string, unknown>;
      const rolls = Array.from(form.querySelectorAll<HTMLInputElement>("input[name='rolls']:checked")).map(input => input.value);
      return { label: String(data.label ?? ""), rolls, when: data.when, for: data.for, range: Number(data.range) || 30, effect: data.effect, formula: String(data.formula ?? "") } as RollBonusOffer;
    } },
    rejectClose: false
  }).catch(() => undefined) as RollBonusOffer | undefined;
  if (!result || !activity.id) return;
  const existing = entriesOfDocument(activity);
  let n = 1;
  while (existing.some(e => e.id === `rollBonus${n}`)) n++;
  await activity.update({ midiEntries: [...existing, rollBonusEntry(activity.id, result, `rollBonus${n}`)] });
  void new EntryEditor(activity).render({ force: true });
}

const SHEET_WIDTH = 720;

/** The system's own sheet for an item whose sheet is midi's (EntrySheet) */
function systemSheet(item: Item.Implementation): { render(options: object): unknown } | undefined {
  const classes = (CONFIG.Item as unknown as { sheetClasses?: Record<string, Record<string, { cls: unknown, id: string }>> }).sheetClasses?.[String(item.type)] ?? {};
  const own = Object.values(classes).find(c => c.id.startsWith("dnd5e."))?.cls as (new (options: { document: Item.Implementation }) => { render(options: object): unknown }) | undefined;
  return own ? new own({ document: item }) : undefined;
}

/** A button in a window's header, before its controls (once: a window's frame is kept between renders) */
function headerSwitch(app: { window: { header?: HTMLElement | null, controls?: HTMLElement | null, close?: HTMLElement | null } }, icon: string, label: string, onClick: () => void): void {
  const header = app.window?.header;
  if (!header || header.querySelector("[data-midi-switch-view]")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = `header-control icon ${icon}`;
  button.dataset.midiSwitchView = "";
  button.dataset.tooltip = i18n(label);
  button.setAttribute("aria-label", i18n(label));
  button.addEventListener("click", event => { event.stopPropagation(); onClick(); });
  const before = app.window.controls ?? app.window.close;
  if (before?.parentElement === header) before.before(button); else header.append(button);
}

/** The editor's header button on item, effect and activity sheets (GMs and the document's owners) */
export function registerEntryEditorControls() {
  // "Edit as overlay" on an item from a compendium: the world's overlay for it, opened as the item it makes
  setOverlayOpener(overlay => void new EntryEditor(overlay as unknown as EntryDocument, { view: "sentence" }).render({ force: true }));
  // A sheet's header button swaps it for the events view of its document, where the sheet was (the editor's swaps back)
  type Sheet = { window: Parameters<typeof headerSwitch>[0]["window"], position: { left?: number | null, top?: number | null }, close(): Promise<unknown> };
  const toEvents = (app: Sheet, document: EntryDocument) => {
    const { left, top } = app.position;
    void new EntryEditor(document, { view: "sentence", position: { left, top } }).render({ force: true });
    void app.close();
  };
  const swap = (app: Sheet, document: EntryDocument) => headerSwitch(app, "fa-solid fa-diagram-project", "midi-qol.EntryEditor.ToEvents", () => toEvents(app, document));
  // The document's rules in words on the system's sheets, which have no place for them: an item's by its activities and by its effects
  const summary = (app: Sheet & { element?: HTMLElement }, document: EntryDocument, places: (groups: RulesGroup[]) => { selector: string, groups: RulesGroup[] }[]) => {
    if (!app.element) return;
    let groups: RulesGroup[] = [];
    try { groups = rulesInWords(document as unknown as Parameters<typeof rulesInWords>[0]); } catch (err) { console.warn("midi-qol | rules summary", err); }
    drawRulesSummary(app.element, places(groups), () => toEvents(app, document));
  };
  // Items and effects
  Hooks.on("renderDocumentSheetV2", (app: foundry.applications.api.DocumentSheetV2.Any) => {
    const document = app.document;
    if (app instanceof EntryEditor || !(document instanceof Item || document instanceof ActiveEffect) || !canEditEntries(document)) return;
    swap(app as unknown as Sheet, document as unknown as EntryDocument);
    // The system's item sheet opens narrow and can't be resized: wider, however it was opened
    if (document instanceof Item && Number(app.position.width) < SHEET_WIDTH) app.setPosition({ width: SHEET_WIDTH });
    summary(app as unknown as Sheet, document as unknown as EntryDocument, groups => document instanceof Item
      ? [{ selector: '.tab[data-tab="activities"]', groups: groups.filter(g => !g.effect) }, { selector: '.tab[data-tab="effects"]', groups: groups.filter(g => g.effect) }]
      : [{ selector: '.tab[data-tab="changes"]', groups }]);
  });
  // dnd5e's ActivitySheet: its activity
  Hooks.on("renderActivitySheet", app => {
    const sheet = app as Sheet & { activity?: EntryDocument & { item?: { isOwner?: boolean } } };
    if (!sheet.activity || !canEditEntries(sheet.activity.item)) return;
    swap(sheet, sheet.activity);
    summary(sheet, sheet.activity, groups => [{ selector: '.tab[data-tab="effect"]', groups }]);
  });
  // onClick: Foundry 14's header controls (fvtt-types 13 doesn't have it)
  type Control = foundry.applications.api.ApplicationV2.HeaderControlsEntry & { onClick: () => void };
  Hooks.on("getHeaderControlsActivitySheet", (app, controls) => {
    const activity = (app as { activity?: EntryDocument & { item?: { isOwner?: boolean } } }).activity;
    if (!canEditEntries(activity?.item)) return;
    const offer: Control = { icon: "fa-solid fa-dice-d20", label: "midi-qol.RollBonusOffer.Title", action: "midiOfferRollBonus",
      onClick: () => { if (activity) void offerAsRollBonus(activity); } };
    controls.push(offer);
  });
}

/**
 * The entry editor as an item sheet ("Midi-QOL: Sentences" in Configure Sheet): an item set to it opens in the
 * sentence view, with its image, name and description above; dnd5e's sheet a button away.
 */
export class EntrySheet extends EntryEditor {
  constructor(options: { document: Item.Implementation } & Record<string, unknown>) {
    super(options.document as unknown as EntryDocument, { ...options, sheet: true,
      classes: ["midi-qol", "midi-qol-entry-editor", "midi-qol-entry-sheet"], sheetConfig: true, ownershipConfig: true,
      actions: { dnd5eSheet: EntrySheet.#onDnd5eSheet } });
  }

  /** The header's controls, with dnd5e's sheet */
  _getHeaderControls() {
    return [...super._getHeaderControls(), { icon: "fa-solid fa-file-lines", label: "midi-qol.EntryEditor.DnD5eSheet", action: "dnd5eSheet" }];
  }

  /** dnd5e's own sheet for the item, without changing the item's sheet */
  static #onDnd5eSheet(this: EntrySheet) {
    const item = this.document as Item.Implementation;
    void systemSheet(item)?.render({ force: true });
  }
}

/** "Midi-QOL: Sentences" for every item type */
export function registerEntrySheet() {
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Item, MODULE_ID, EntrySheet as never, { label: "midi-qol.EntryEditor.SheetLabel", makeDefault: false });
}
