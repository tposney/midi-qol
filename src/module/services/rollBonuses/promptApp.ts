import { configLabel } from "../../utils.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { i18n } from "../../../midi-qol.js";
import { effectOrder, type BonusPhase } from "./rules.js";
import { defaultScaling, shownFormula, type OfferedBonus, type RollBonusQuery } from "./service.js";
import { usageLevel } from "../../lib/usage.js";
import { bonusRollData } from "./optionalFlags.js";
import { bonusCostBadges, poolsAttr, wirePools, type PromptResponses } from "../../lib/promptCosts.js";
import { bonusDamageTypeKey, rememberedChoice } from "../../lib/rememberedChoices.js";
import { getDistance } from "../distance/service.js";
import type { BonusConfigured, BonusSelection } from "./service.js";
import { bonusControlsFor, promptControlHTML, readPromptControl, wirePromptControls, type PromptControlData } from "../promptControls/service.js";
import { standingChoice, standingKey, STANDING_CHOICES, wireStandingSelects } from "./standing.js";
import { DialogCountdown } from "../../lib/dialogCountdown.js";
import type { IncomingRequest } from "../../lib/requests.js";
import type { Workflow } from "../../Workflow.js";
import { TroubleShooter } from "../../apps/TroubleShooter.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** A row of the prompt: a bonus (its candidate), or the prompt's skip */
export interface BonusPromptButton {
  icon: string;
  label: string;
  tooltip?: string;
  key?: string;
  candidate?: OfferedBonus;
  callback?: (dialog: BonusPromptApp, button: BonusPromptButton) => unknown;
}

/** What a bonus prompt provider's `open` is given: the roll, its optional bonuses and midi's handlers */
export interface BonusPromptData {
  actor: Actor.Implementation;
  title: string;
  /** The roll as this user may see it (HTML) */
  content: string;
  currentRoll: Roll;
  rollHTML: string;
  close: () => unknown;
  /** Filled in by the prompt */
  buttons?: Record<string, BonusPromptButton>;
  timeout: number;
  item?: Item;
  candidates: OfferedBonus[];
  onCandidate: (dialog: BonusPromptApp, button: { candidate: OfferedBonus }) => Promise<void>;
  /** Asked through the request core: shows the requester's deadline; closes when answered for the player */
  request?: IncomingRequest;
  /** Another part's rows shown after the bonuses (a failed save's reactions) */
  responses?: PromptResponses;
  /** The use whose roll it is (none for a roll outside a use) */
  workflow?: Workflow;
  /** The roll's bonus query and phase, passed to a bonus's configure */
  bonusQuery: RollBonusQuery;
  bonusPhase: BonusPhase;
}

/*
 * midi's bonus prompt: a roll's optional bonuses ticked together and applied with one Apply, each through the offer's
 * handler (onCandidate). After a reroll or replace it stays open with the new roll while bonuses remain; otherwise
 * Apply closes it.
 */
export class BonusPromptApp extends HandlebarsApplicationMixin(ApplicationV2) {
  data: BonusPromptData;
  countdown: DialogCountdown;
  rollExpanded = false;

  constructor(data: BonusPromptData) {
    super({});
    this.data = data;
    // The request's deadline when asked through the request core, else this prompt's own
    this.countdown = data.request?.countdown() ?? new DialogCountdown({ seconds: data.timeout ?? 0, onExpire: () => this.close() });
    data.request?.onSettled(() => { void this.close(); });
  }

  static PARTS = {
    dialog: {
      id: "dialog-optional",
      classes: ["dialog", "midi-qol", "optional", "midi-qol-bonus-prompt"],
      template: "modules/midi-qol/templates/bonus-prompt.hbs"
    }
  };

  static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    window: { resizable: true },
    position: { height: "auto" as "auto", width: 460 }
  };

  get title() {
    return this.data.title ?? "Dialog";
  }

  /** The prompt's rows: a button per candidate, and skip */
  #buttons(): Record<string, BonusPromptButton> {
    const buttons: Record<string, BonusPromptButton> = {};
    const rollData = this.data.bonusQuery ? bonusRollData(this.data.bonusQuery) : {};
    for (const candidate of this.data.candidates ?? []) {
      // A flag's label already carries its value
      // Its formula for the level and inputs chosen (shown again when they change)
      const formula = candidate.effect.kind === "add" || candidate.effect.kind === "replace"
        ? shownFormula(candidate.effect.formula, rollData, this.#selections.get(candidate.id), defaultScaling(candidate)) : "";
      const detail = candidate.flagKey || !formula ? "" : ` (${foundry.utils.escapeHTML(formula)})`;
      buttons[foundry.utils.randomID()] = {
        icon: candidate.iconHTML ?? '<i class="fas fa-dice-d20"></i>',
        label: `${candidate.label}${detail}`,
        ...(candidate.description ? { tooltip: foundry.utils.escapeHTML(candidate.description) } : {}),
        key: candidate.id,
        candidate,
        callback: (dialog, button) => this.data.onCandidate(dialog, button as { candidate: OfferedBonus })
      };
    }
    buttons.no = { icon: '<i class="fas fa-xmark"></i>', label: i18n("Cancel"), callback: () => this.close() };
    return buttons;
  }

  /** A row's handler run (Apply runs each ticked row's) */
  async choose(button: BonusPromptButton) {
    try {
      await button.callback?.(this, button);
    } catch (err) {
      const message = "midi-qol | roll bonus error see console for details ";
      ui.notifications?.error(message);
      TroubleShooter.recordError(err, message);
      console.error(err);
    }
  }

  async close(options?: foundry.applications.api.ApplicationV2.ClosingOptions) {
    this.countdown.stop();
    this.data.close?.();
    return super.close(options);
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    if (!this.data.candidates?.length) void this.close();
    const buttons = this.data.buttons = this.#buttons();
    const actor = this.data.actor;
    // Standing choices only for the roller's own bonuses (someone else's is its holder's)
    const standingOf = (candidate: OfferedBonus | undefined) => candidate && actor && (!candidate.spender || candidate.spender === actor.uuid)
      ? { standingKey: standingKey(candidate), standingLabel: candidate.flagLabel ?? candidate.label, choice: standingChoice(actor, standingKey(candidate)) } : {};
    const entries = await Promise.all(Object.entries(buttons).filter(([id]) => id !== "no").map(async ([id, button]) => {
      const controls = button.candidate ? await this.#controlsFor(button.candidate) : undefined;
      const configured = button.candidate ? this.#configured.get(button.candidate.id) : undefined;
      // Whose resources: its spender's, else the roller's
      const spender = button.candidate?.spender ? fromUuidSync(button.candidate.spender, { strict: false }) : undefined;
      const cost = bonusCostBadges(configured?.cost ?? button.candidate?.cost, spender instanceof Actor ? spender : actor);
      // An image in place of the default dice icon (a contributor's own icon HTML is kept)
      const img = button.candidate?.img && !button.candidate.iconHTML ? button.candidate.img : undefined;
      return { id, label: configured?.label ?? button.label, controls, disabled: configured?.disabled, icon: img ? undefined : button.icon, img, tooltip: button.tooltip, badges: cost.badges, pools: poolsAttr(cost.pools), ...standingOf(button.candidate) };
    }));
    const standingChoices = STANDING_CHOICES.map(value => ({ value, label: game.i18n?.localize(`midi-qol.Standing.${value}`) ?? value }));
    // Another part's rows (a failed save's reactions), after the bonuses; kept ticked across re-renders
    const responses: PromptResponses | undefined = this.data.responses;
    if (responses?.rows.length) responses.shown = true;
    const responseEntries = (responses?.rows ?? []).map(row => ({ ...row, id: `resp:${row.id}`, checked: responses?.chosen ? responses.chosen.includes(row.id) : row.checked }));
    // One choice: ticked, so taking it is a yes or no (a response row keeps what was chosen across re-renders)
    const only = entries.length + responseEntries.length === 1 && !entries[0]?.disabled && !responses?.chosen;
    const all = [...entries.map(e => ({ ...e, checked: only })), ...responseEntries.map(e => ({ ...e, checked: only || e.checked }))];
    return { ...context, content: this.data.content, entries: all, standingChoices };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    // A roll's dice shown or hidden on a click
    for (const diceRoll of Array.from(this.element.querySelectorAll<HTMLDivElement>(".dice-roll"))) diceRoll.addEventListener("click", event => {
      event.preventDefault();
      this.rollExpanded = !this.rollExpanded;
      diceRoll.querySelectorAll(".dice-tooltip").forEach(tip => tip.classList.toggle("expanded", this.rollExpanded));
    });
    this.countdown.attach(this.element);
    wirePools(this.element);
    wirePromptControls(this.element);
    for (const row of Array.from(this.element.querySelectorAll<HTMLElement>("li.midi-qol-prompt-inputs"))) {
      // What the controls show is the selection (a contributor's suggested dice)
      this.#readRow(row);
      row.addEventListener("change", event => void this.#onControl(row, event.target as HTMLInputElement));
    }
    this.element.querySelector("[data-bonus-action='apply']")?.addEventListener("click", () => this.applyTicked());
    this.element.querySelector("[data-bonus-action='skip']")?.addEventListener("click", () => void this.close());
    wireStandingSelects(this.element, this.data.actor);
  }

  /** Applies the ticked bonuses in the order shown, each through its own handler. */
  async applyTicked() {
    const ticked = Array.from(this.element.querySelectorAll<HTMLInputElement>("input[name='bonus']:checked")).map(input => input.value);
    const responses: PromptResponses | undefined = this.data.responses;
    if (responses) responses.chosen = ticked.filter(id => id.startsWith("resp:")).map(id => id.slice(5));
    const ids = ticked.filter(id => !id.startsWith("resp:"));
    // Handlers re-render the dialog (new button ids), so take the buttons first; applied in orderForApplication order
    // so an add ticked above a reroll isn't rerolled away
    const kindOf = (button: BonusPromptButton) => button.candidate?.effect?.kind ?? "custom";
    // Each ticked row as configured for its selection; a disabled one isn't taken
    const disabled = (id: string) => { const key = this.data.buttons?.[id]?.candidate?.id; return !!(key && this.#configured.get(key)?.disabled); };
    for (const id of ids) {
      const button = this.data.buttons?.[id];
      const key = button?.candidate?.id;
      const selection = key ? this.#selections.get(key) : undefined;
      if (!button?.candidate || !key || !selection) continue;
      const configured = this.#configured.get(key);
      button.candidate = { ...button.candidate, selection,
        ...(configured?.effect ? { effect: configured.effect } : {}), ...(configured?.cost ? { cost: configured.cost } : {}) };
    }
    const chosen = ids.filter(id => !disabled(id)).map(id => this.data.buttons?.[id]).filter((button): button is BonusPromptButton => !!button)
      .map((button, index) => ({ button, index })).sort((a, b) => (effectOrder(kindOf(a.button)) - effectOrder(kindOf(b.button))) || (a.index - b.index))
      .map(({ button }) => button);
    let rerolled = false;
    for (const button of chosen) {
      if (!this.rendered) break;
      const kind = kindOf(button);
      if (kind === "reroll" || kind === "replace" || kind === "mode") rerolled = true;
      await this.choose(button);
    }
    if (!this.rendered) return;
    const remaining = Object.keys(this.data.buttons ?? {}).filter(id => id !== "no").length;
    if (!rerolled || remaining === 0) await this.close();
  }

  /* A row's selection: scaling, inputs, damage type and targets */

  #selections = new Map<string, BonusSelection>();
  #configured = new Map<string, BonusConfigured>();

  /** A row's controls as HTML (its own and promptControls contributors'), showing the selection; the first kept */
  async #controlsFor(candidate: OfferedBonus): Promise<string[] | undefined> {
    const id = candidate.id;
    const controls: string[] = [];
    let selection = this.#selections.get(id);
    const first = !selection;
    selection ??= { inputs: {}, targets: [] };
    const own = (control: Omit<PromptControlData, "contributor">, value: unknown) => controls.push(promptControlHTML({ ...control, contributor: "" }, value));
    // A spell's slot: dnd5e's options (lib/usage.ts), the empty ones shown but not chosen
    if (candidate.usage) {
      if (first) {
        selection.usage = candidate.usage.selected;
        selection.scaling = usageLevel(candidate.usage, selection.usage);
      }
      own({ type: "select", name: "usage", label: game.i18n?.localize(candidate.usage.scaled ? "DND5E.ScalingValue" : "DND5E.SpellCastUpcast") ?? "Cast at Level",
        options: candidate.usage.options.map(o => ({ value: o.value, label: o.label, disabled: o.disabled })) }, selection.usage);
    } else if (candidate.scaling) {
      const min = candidate.scaling.min ?? 1;
      if (first) selection.scaling = min;
      own({ type: "number", name: "scaling", label: candidate.scaling.label ?? game.i18n?.localize("midi-qol.BonusPrompt.Scaling") ?? "Level", min, max: candidate.scaling.max }, selection.scaling ?? min);
    }
    const shown = (control: PromptControlData) => {
      if (first && control.default !== undefined) selection!.inputs[control.name] = control.default;
      controls.push(promptControlHTML(control, selection!.inputs[control.name] ?? control.default));
    };
    for (const input of candidate.inputs ?? []) shown({ ...input, contributor: "" });
    const types = candidate.effect.kind === "add" && !candidate.effect.damageType ? candidate.damageTypes ?? [] : [];
    if (types.length > 1) {
      if (first) selection.damageType = (rememberedChoice(this.data.actor, bonusDamageTypeKey(standingKey(candidate)))?.value as string | undefined) ?? types[0];
      const typeLabel = (type: string) => configLabel("damage", type);
      own({ type: "select", name: "damageType", label: game.i18n?.localize("DND5E.DamageType") ?? "Damage type",
        options: types.map(type => ({ value: type, label: typeLabel(type) })) }, selection.damageType);
    }
    if (candidate.targeting) {
      const escape = foundry.utils.escapeHTML;
      const boxes = eligibleTargets(this.data.actor, candidate.targeting).flatMap(token => token.uuid
        ? [`<label><input type="checkbox" name="targets" value="${escape(token.uuid)}"${selection!.targets.includes(token.uuid) ? " checked" : ""}> ${escape(token.name ?? "")}</label>`] : []);
      const max = this.#configured.get(id)?.maxTargets ?? candidate.targeting.max;
      own({ name: "targets", label: game.i18n?.format("midi-qol.BonusPrompt.Targets", { max: String(max) }) ?? "Targets", html: boxes.join("") }, undefined);
    }
    const roll: Roll | undefined = this.data.currentRoll;
    const query = this.data.bonusQuery ?? (this.data.actor ? { kind: "check" as const, actor: this.data.actor } : undefined);
    if (roll && query) for (const control of await bonusControlsFor({ candidate, query, phase: this.data.bonusPhase ?? "preResult", roll, values: selection.inputs })) shown(control);
    if (!controls.length) return undefined;
    if (first) {
      this.#selections.set(id, selection);
      if (candidate.configure) void this.#configure(id, candidate, selection, false);
    }
    return controls;
  }

  /** The row's selection, as its controls now are */
  #readRow(row: HTMLElement) {
    const candidate: OfferedBonus | undefined = this.data.buttons?.[row.dataset.row ?? ""]?.candidate;
    const selection = candidate ? this.#selections.get(candidate.id) : undefined;
    if (!selection) return;
    for (const control of Array.from(row.querySelectorAll<HTMLElement>(".midi-qol-offer-control[data-name]"))) {
      const name = control.dataset.name!;
      if (!control.dataset.contributor && name === "targets")
        selection.targets = Array.from(control.querySelectorAll<HTMLInputElement>("input[name='targets']:checked")).map(t => t.value);
      else if (!control.dataset.contributor && name === "scaling") selection.scaling = Number(readPromptControl(control));
      else if (!control.dataset.contributor && name === "usage" && candidate?.usage) {
        selection.usage = String(readPromptControl(control) ?? "");
        selection.scaling = usageLevel(candidate.usage, selection.usage);
      }
      else if (!control.dataset.contributor && name === "damageType") selection.damageType = String(readPromptControl(control) ?? "");
      else selection.inputs[name] = readPromptControl(control);
    }
  }

  /** A control changed: its targets limit, the selection, the bonus configured for it */
  async #onControl(row: HTMLElement, input: HTMLInputElement) {
    const id = row.dataset.row ?? "";
    const candidate: OfferedBonus | undefined = this.data.buttons?.[id]?.candidate;
    const selection = candidate ? this.#selections.get(candidate.id) : undefined;
    if (!candidate || !selection) return;
    if (input.name === "targets") {
      const ticked = Array.from(row.querySelectorAll<HTMLInputElement>("input[name='targets']:checked"));
      // Over its limit: the one just ticked stays, the earliest goes
      const max = this.#configured.get(candidate.id)?.maxTargets ?? candidate.targeting?.max ?? 1;
      if (ticked.length > max) for (const other of ticked.filter(t => t !== input).slice(0, ticked.length - max)) other.checked = false;
    }
    // A picker keeps its max itself (wired first)
    this.#readRow(row);
    const tick = this.element.querySelector<HTMLInputElement>(`input[name='bonus'][value='${id}']`);
    if (tick && !tick.checked) { tick.checked = true; tick.dispatchEvent(new Event("change")); }
    if (candidate.configure) await this.#configure(candidate.id, candidate, selection, true);
  }

  async #configure(id: string, candidate: OfferedBonus, selection: BonusSelection, render: boolean) {
    try {
      const query = this.data.bonusQuery ?? { kind: "check" as const, actor: this.data.actor };
      const configured = await candidate.configure!(selection, { query, phase: this.data.bonusPhase ?? "preResult", roll: this.data.currentRoll, selection });
      if (configured) this.#configured.set(id, configured);
      else this.#configured.delete(id);
    } catch (err) {
      this.#configured.set(id, { disabled: String((err as Error)?.message ?? err) });
    }
    if (!render || !this.rendered) return;
    // Re-render for the new label and cost, keeping the ticks
    const ticked = Array.from(this.element.querySelectorAll<HTMLInputElement>("input[name='bonus']:checked")).map(input => input.value);
    await this.render();
    for (const value of ticked) {
      const input = this.element.querySelector<HTMLInputElement>(`input[name='bonus'][value='${value}']`);
      if (input) input.checked = true;
    }
  }
}

/** The creatures a bonus may pick: within its range of the roller, by disposition to it, the roller only when `self` */
function eligibleTargets(actor: Actor.Implementation | undefined, targeting: NonNullable<OfferedBonus["targeting"]>): TokenDocument.Implementation[] {
  if (targeting.candidates) return targeting.candidates.map(uuid => fromUuidSync(uuid)).filter((t): t is TokenDocument.Implementation => t instanceof TokenDocument);
  const own = tokenFor(actor);
  return (canvas?.scene?.tokens.contents ?? []).filter(token => {
    if (!token.actor) return false;
    if (own && token.uuid === own.uuid) return !!targeting.self;
    if (own && targeting.disposition === "ally" && token.disposition !== own.disposition) return false;
    if (own && targeting.disposition === "enemy" && token.disposition === own.disposition) return false;
    if (own && targeting.range !== undefined && token.object && own.object && getDistance(own.object, token.object) > targeting.range) return false;
    return true;
  });
}

