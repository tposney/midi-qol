import { spellSlots } from "../../utils.js";
import { addSet, ammunitionOf, clearHand, handsOf, heldIn, isShield, MAIN, MAX_SETS, MIN_SETS, OFF, pickUpThrown, placeInHand, removeSet, saveHands, switchHands } from "../../services/hands.js";
import { aroundMeOn } from "./layout.js";
import { sinceLastTurn } from "./recordViews.js";
import { exploreSkill, explorationHtml, lightsHtml } from "./outOfCombat.js";
import { reminders, remindersOn } from "./reminders.js";
import { aroundMeHtml } from "./aroundMe.js";
import { configSettings } from "../../settings.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { listToggles, setToggle } from "../../lib/entries/offers.js";
import { setStandingChoice, STANDING_CHOICES, storedStandings, type StandingChoice } from "../../services/rollBonuses/standing.js";
import { autoChoices, forgetChoice } from "../../lib/rememberedChoices.js";
import { heldRequests, incomingRequests, type IncomingRequest, type InlineChoice } from "../../lib/requests.js";
import { bonusActionHint, isCastingOption } from "../../lib/entries/castingOffers.js";
import { i18n, i18nFormat, MODULE_ID } from "../../../midi-qol.js";
import type { ActivityCell, TurnModel } from "../../services/turnModel/model.js";
import { escape, hubNote, hubRow, iconLink, isList, LISTS, registerHubSection, type HubContext, type List } from "./sections.js";
import { takeDash, takeDisengage } from "../../services/economy/movement.js";
import { runInteraction } from "../../services/interactions/registry.js";
import { interactionTarget } from "../../services/interactions/objectSurface.js";
import { deferredUses, dropDeferred, releaseDeferred } from "../../lib/deferred.js";
import { heldUses } from "../../lib/holds.js";
import { HoldPanel } from "../HoldPanel.js";
import { combatOfToken } from "../../lib/tokenResolver.js";
import { isMultiattackItem } from "../../services/multiattack/plans.js";
import { MidiActivityChoiceDialog } from "../MidiActivityChoiceDialog.js";
import { useOrPrime } from "../../services/clickToAttack/service.js";
import type { Activity } from "../../../globals.js";

/*
 * midi's own hub sections. Left: the creature's state and its economy. Centre: its bar (the user's own, else the
 * sheet's favourites and its attacks), the tabs of everything else, and an NPC's Multiattack. Right: what's waiting
 * (requests, readied uses, the GM's holds, legendary and lair offers) and the turn (End turn, with what's unused).
 * Cost marks: one shape and colour per cost, on the pips and on every button that spends it.
 */

type Kind = "action" | "bonus" | "reaction" | "legendary" | "lair" | "free" | "other";

/** What a use costs, as a mark */
function costKind(cell: ActivityCell): Kind {
  if (cell.multiattack) return "free";
  if (cell.activation === "legendary" || cell.activation === "mythic") return "legendary";
  if (cell.activation === "lair") return "lair";
  if (cell.cost.action) return "action";
  if (cell.cost.bonus) return "bonus";
  if (cell.cost.reaction) return "reaction";
  if (cell.activation === "action") return "free";
  return "other";
}
const mark = (kind: Kind | "movement", spent = false) => `<span class="midi-hub-mark midi-hub-mark-${kind}${spent ? " midi-hub-spent" : ""}"></span>`;

/** A bar button's right-click: its entry removed from the bar, or (`hide`) an active button hidden */
type BarOptions = { barIndex?: number, removable?: boolean, hide?: string, menu?: boolean };
const contextAttrs = (options: BarOptions) => options.barIndex !== undefined ? ` data-bar-index="${options.barIndex}"`
  : options.hide ? ` data-hide="${escape(options.hide)}"` : "";

const itemOf = (cell: ActivityCell) => fromUuidSync(cell.itemUuid) as Item.Implementation | null;

/** A bar or tab entry: an item (one button; its choices) or one activity; `choices`: its item's usable activities (more
 * than one: its right-click menu picks the one a click uses) */
interface Entry { uuid: string, item: boolean, cells: ActivityCell[], choices?: number }

/** An entry's button: one activity uses it, an item's opens its choices (one usable choice is used at once) */
function entryButton(entry: Entry, options: BarOptions = {}): string {
  const one = entry.cells.length === 1 ? entry.cells[0] : undefined;
  const first = one ?? entry.cells.find(c => c.usable) ?? entry.cells[0];
  const item = one ? undefined : itemOf(first);
  const kinds = [...new Set(entry.cells.map(costKind))];
  const kind = kinds.length === 1 ? kinds[0] : costKind(first);
  const usable = entry.cells.some(c => c.usable);
  const state = !usable ? " midi-hub-unusable" : entry.cells.every(c => c.issues.length) ? " midi-hub-marked" : "";
  const uses = (c: ActivityCell) => c.uses ? `${c.uses.value}/${c.uses.max}` : "";
  const title = one ? (one.name && one.name !== one.itemName ? `${one.itemName}: ${one.name}` : one.itemName) : item?.name ?? first.itemName;
  const lines = one ? [escape(i18n(`midi-qol.Hub.Cost.${kind}`)), ...(one.uses ? [uses(one)] : []), ...(one.reason ? [`<em>${escape(one.reason)}</em>`] : [])]
    : entry.cells.map(c => `${mark(costKind(c))} ${escape(c.name)}${c.uses ? ` ${uses(c)}` : ""}${c.reason ? ` <em>${escape(c.reason)}</em>` : ""}`);
  // A spell cast with an action the caster can Quicken says so
  const quicken = bonusActionHint(itemOf(first), first.activation);
  const tip = [`<strong>${escape(title)}</strong>`, ...lines, ...(first.spellLevel ? [i18nFormat("midi-qol.Hub.SlotsLeft", { n: String(first.slotsLeft ?? 0) })] : []),
    ...(quicken ? [`<span class="hint">${escape(quicken)}</span>`] : []), ...(options.removable || options.menu || (entry.choices ?? 0) > 1 ? [`<span class="hint">${escape(i18n("midi-qol.Hub.RightClickOptions"))}</span>`] : [])].join("<br>");
  const count = one ? (one.uses ? String(one.uses.value) : "") : String(entry.cells.length);
  return `<button type="button" class="midi-hub-use${one ? (one.multiattack ? " midi-hub-allowed" : "") : " midi-hub-choices"}${state}" draggable="true"
    data-action="${one ? "use" : "choose"}" data-cost="${kind}" data-uuid="${escape(one ? one.uuid : entry.uuid)}"${one ? ` data-entry="${escape(entry.uuid)}"` : ""} data-preview="${escape(first.uuid)}"${contextAttrs(options)}
    data-tooltip-html="${escape(tip)}" data-tooltip-direction="UP">
    <img src="${escape(one ? one.img : item?.img ?? first.img)}" alt="">${kind === "action" ? "" : mark(kind)}${count ? `<span class="midi-hub-count">${count}</span>` : ""}</button>`;
}
/** One activity's button */
const useButton = (cell: ActivityCell, options: BarOptions = {}) => entryButton({ uuid: cell.uuid, item: false, cells: [cell] }, options);

/** A running spell's after-cast activity (Spiritual Weapon's attack, Flaming Sphere's Ram) */
const runningAfterCast = (c: ActivityCell) => c.afterCast && c.running && !c.unprepared && !c.hidden;

/** An item something in effect gave the creature: created by an effect (DAE), dependent on another document that
 * still exists (dnd5e riders, summons' items), or carrying an applied enchantment (Shillelagh's club, Magic Weapon).
 * Not dnd5e's copy of a Cast activity's spell (used through its item: its "Spell Changes" enchantment) nor an item
 * with midi's overlay marker. */
function isGranted(item: Item.Implementation | null): boolean {
  if (!item) return false;
  const flags = item.flags as { dae?: { DAECreated?: boolean }, dnd5e?: { dependentOn?: string, cachedFor?: string } };
  if (flags.dnd5e?.cachedFor) return false;
  if (flags.dae?.DAECreated) return true;
  const on = flags.dnd5e?.dependentOn;
  if (on && fromUuidSync(on, { relative: item.parent as never, strict: false })) return true;
  return item.effects.some(e => (e as { isAppliedEnchantment?: boolean }).isAppliedEnchantment === true && e.getFlag(MODULE_ID, "overlayPart") === undefined);
}

const listOf = (type: string | undefined): List | undefined =>
  type === "weapon" ? "weapons" : type === "spell" ? "spells" : type === "feat" ? "features" : type ? "items" : undefined;

/** What the hub works from, built once per turn model (a change gives a new model): renders are then lookups */
interface HubView {
  /** What midi's chooser lists (no module-hidden activity), no unprepared spell, no after-cast activity, no metamagic
   * option (chosen at casting), no Multiattack (its own button) */
  offered: ActivityCell[];
  /** The lists' cells: the offered ones and a running spell's after-cast activities */
  available: ActivityCell[];
  list: Map<string, List | undefined>;
  active: Set<string>;
  byUuid: Map<string, ActivityCell>;
  byItem: Map<string, ActivityCell[]>;
}
const views = new WeakMap<TurnModel, HubView>();
function view(model: TurnModel): HubView {
  const known = views.get(model);
  if (known) return known;
  const items = new Map<string, Item.Implementation | null>();
  const item = (c: ActivityCell) => { if (!items.has(c.itemUuid)) items.set(c.itemUuid, itemOf(c)); return items.get(c.itemUuid)!; };
  // A cell whose item has since been deleted (the model is built before a delete lands) has nothing to offer
  // A casting option's own activities are taken in the cast dialog; a spell it casts (Steps of the Fey's Misty Step) is a use
  const offered = model.activities.filter(c => { const of = item(c); return !!of && !c.hidden && !c.unprepared && !c.afterCast && !(isCastingOption(of) && c.type !== "cast") && !isMultiattackItem(of); });
  const available = [...offered, ...model.activities.filter(runningAfterCast)];
  const byItem = Map.groupBy(available, c => c.itemUuid);
  const made: HubView = {
    offered, available, byItem,
    list: new Map(available.map(c => [c.uuid, listOf(item(c)?.type as string | undefined)])),
    active: new Set(model.activities.filter(c => runningAfterCast(c) || (!c.hidden && !c.unprepared && isGranted(item(c)))).map(c => c.uuid)),
    byUuid: new Map(available.map(c => [c.uuid, c]))
  };
  views.set(model, made);
  return made;
}

/** The usable activities of the item an activity (or item) uuid belongs to, as the hub offers them */
function usableOf(ctx: HubContext, uuid: string): ActivityCell[] {
  const v = view(ctx.model);
  const itemUuid = v.byUuid.get(uuid)?.itemUuid ?? uuid;
  return (v.byItem.get(itemUuid) ?? []).filter(c => c.usable);
}

/** The activity the user chose for an item's buttons (its right-click menu), if still one it can use */
function chosenFor(ctx: HubContext, itemUuid: string): ActivityCell | undefined {
  const cells = usableOf(ctx, itemUuid);
  return cells.find(c => storedBar(ctx)?.chosen?.includes(c.uuid));
}

/** An item's entry as its button shows it: the chosen activity alone (the entry still the item's), with its count of choices */
function chosenEntry(ctx: HubContext, entry: Entry): Entry {
  const itemUuid = entry.cells[0]?.itemUuid;
  if (!itemUuid) return entry;
  const choices = usableOf(ctx, itemUuid).length;
  const chosen = entry.item ? chosenFor(ctx, itemUuid) : undefined;
  return { ...entry, choices, ...(chosen ? { cells: [chosen] } : {}) };
}

/** The activity an item's buttons use: `activityUuid`, or none (back to its choices, a weapon in hand to its attack) */
async function setChosen(ctx: HubContext, itemUuid: string, activityUuid: string | undefined) {
  const others = (storedBar(ctx)?.chosen ?? []).filter(uuid => !uuid.startsWith(`${itemUuid}.`));
  await saveBar(ctx, storedBar(ctx)?.entries, undefined, activityUuid ? [...others, activityUuid] : others);
}

/** A filter: a cost, or "active" (what something in use gives); "" matches all */
const matches = (model: TurnModel, c: ActivityCell, filter: string) => !filter || (filter === "active" ? view(model).active.has(c.uuid) : costKind(c) === filter);

/** One entry per item, in the cells' order */
const itemEntries = (cells: ActivityCell[]): Entry[] => [...Map.groupBy(cells, c => c.itemUuid)].map(([uuid, cells]) => ({ uuid, item: true, cells }));

/** A stored or favourite uuid as an entry: an item's (its offered activities) or one activity's */
function entryFor(model: TurnModel, uuid: string): Entry | undefined {
  const v = view(model);
  const one = v.byUuid.get(uuid);
  if (one) return { uuid, item: false, cells: [one] };
  const ofItem = v.byItem.get(uuid);
  return ofItem?.length ? { uuid, item: true, cells: ofItem } : undefined;
}

/** The user's own bar for this creature, if stored: its entries (item or activity uuids) and the active items it hides */
const storedBar = (ctx: HubContext) => game.user?.flags?.["midi-qol"]?.hubBars?.find(b => b.actor === ctx.actor.uuid);

/** The sheet's favourite items and activities the hub offers, as entries */
function favouriteEntries(ctx: HubContext): Entry[] {
  return ((ctx.actor.system as Favourites).favorites ?? []).flatMap(f => {
    if (!f.id || (f.type !== "item" && f.type !== "activity")) return [];
    const uuid = (fromUuidSync(f.id, { relative: ctx.actor as never }) as { uuid?: string } | null)?.uuid;
    const entry = uuid ? entryFor(ctx.model, uuid) : undefined;
    return entry ? [entry] : [];
  });
}

/** The user's own bar, with any sheet favourite it lacks at the end (a favourite is on the bar until removed from
 * both); else the sheet's favourites then its attack items */
function barEntries(ctx: HubContext): { entries: Entry[], own: boolean } {
  const own = storedBar(ctx);
  const favourites = favouriteEntries(ctx);
  if (own?.entries) {
    const entries = own.entries.map(uuid => entryFor(ctx.model, uuid)).filter((e): e is Entry => !!e);
    const listed = new Set(entries.map(e => e.uuid));
    return { entries: [...entries, ...favourites.filter(f => !listed.has(f.uuid))], own: true };
  }
  // What the hands hold is on the bar already (the hands come first)
  const { main, off } = heldIn(ctx.actor);
  const listed = new Set([...favourites.flatMap(e => e.cells.map(c => c.itemUuid)), ...[main, off].flatMap(i => i?.uuid ? [i.uuid] : [])]);
  const attacks = itemEntries(view(ctx.model).offered.filter(c => c.type === "attack")).filter(e => !listed.has(e.uuid))
    .map(e => entryFor(ctx.model, e.uuid)!);
  return { entries: [...favourites, ...attacks], own: false };
}

type Favourites = { favorites?: { type?: string, id?: string }[], addFavorite?(favourite: { type: string, id: string }): Promise<unknown>,
  removeFavorite?(id: string): Promise<unknown>, hasFavorite?(id: string): boolean };
/** An item or activity put on the bar is one of the character's sheet favourites too, and taken off it stops being one
 * (else it would come back): dnd5e's favourites, characters only */
async function setFavourite(actor: Actor.Implementation, uuid: string, on: boolean) {
  const system = actor.system as Favourites;
  const id = actor.isOwner ? favouriteIdOf(actor, uuid) : undefined;
  if (!id) return;
  if (on) await system.addFavorite?.(id);
  else if (system.hasFavorite?.(id.id)) await system.removeFavorite?.(id.id);
}

/** The relative id dnd5e's favourites use for one of the actor's items or activities */
function favouriteIdOf(actor: Actor.Implementation, uuid: string): { type: string, id: string } | undefined {
  const doc = fromUuidSync(uuid) as { id?: string, item?: Item.Implementation, parent?: unknown } | null;
  if (doc instanceof Item) return doc.parent === actor ? { type: "item", id: `.Item.${doc.id}` } : undefined;
  return doc?.item?.parent === actor ? { type: "activity", id: `.Item.${doc.item.id}.Activity.${doc.id}` } : undefined;
}

/** The user's bar for the creature: its entries (undefined: the default bar) and the active items it hides; neither: no stored bar */
async function saveBar(ctx: HubContext, entries: string[] | undefined, hidden = storedBar(ctx)?.hidden, chosen = storedBar(ctx)?.chosen) {
  const bars = (game.user?.flags?.["midi-qol"]?.hubBars ?? []).filter(b => b.actor !== ctx.actor.uuid);
  const bar = { actor: ctx.actor.uuid ?? "", ...(entries ? { entries } : {}), ...(hidden?.length ? { hidden } : {}), ...(chosen?.length ? { chosen } : {}) };
  await game.user?.setFlag("midi-qol", "hubBars", entries || hidden?.length || chosen?.length ? [...bars, bar] : bars);
}


type Recovery = { period?: string };
type UsesData = { value?: number, max?: number | string, recovery?: Recovery[] };
/** What gives a resource back, as a label (the first period: Long rest, Short rest, Dawn...) */
function recoveryLabel(recovery: Recovery[] | undefined): string {
  const period = recovery?.[0]?.period;
  const periods = (CONFIG as unknown as { DND5E: { limitedUsePeriods: Record<string, { label?: string, abbreviation?: string }> } }).DND5E.limitedUsePeriods;
  return period ? i18n(periods[period]?.label ?? period) : "";
}

/** The Resources tab: spell slots, hit dice and every use that recovers, with what gives it back */
function resourcesHtml(actor: Actor.Implementation): string {
  const system = actor.system as { attributes?: { hd?: { value?: number, max?: number } } };
  const row = (label: string, value: number, max: number, when: string) => `<div class="midi-hub-resource${value <= 0 ? " midi-hub-no-slots" : ""}">
    <span class="midi-hub-label">${escape(label)}</span><span class="midi-hub-resource-count">${value}/${max}</span>${when ? `<span class="hint">${escape(when)}</span>` : ""}</div>`;
  const rows: string[] = [];
  const longRest = i18n("DND5E.REST.Long.Label");
  const shortRest = i18n("DND5E.REST.Short.Label");
  for (const slot of spellSlots(actor))
    rows.push(row(i18n(slot.pact ? "midi-qol.Hub.PactSlots" : "midi-qol.Hub.Level").replace("{n}", String(slot.level)), slot.value, slot.max, slot.pact ? shortRest : longRest));
  const hd = system.attributes?.hd;
  if (Number(hd?.max)) rows.push(row(i18n("DND5E.HitDice"), Number(hd?.value ?? 0), Number(hd?.max), longRest));
  for (const item of actor.items) {
    const uses = (item.system as { uses?: UsesData }).uses;
    if (!Number(uses?.max) || !uses?.recovery?.length) continue;
    rows.push(row(item.name ?? "", Number(uses.value ?? 0), Number(uses.max), recoveryLabel(uses.recovery)));
  }
  return rows.join("");
}

/** The Choices tab: the creature's toggles, its bonuses' standing choices and its remembered choices (the sheet's
 * Toggles and choices window), changed at once; shown when it has any */
const hasChoices = (actor: Actor.Implementation) => !!(listToggles(actor).length || storedStandings(actor).length || autoChoices(actor).length);
function choicesHtml(actor: Actor.Implementation): string {
  const toggles = listToggles(actor).map(t => `<label class="checkbox midi-hub-choice"><input type="checkbox" data-action="choiceToggle" data-key="${escape(t.key)}"${t.on ? " checked" : ""}> ${escape(t.label)}</label>`).join("");
  const standings = storedStandings(actor).map(s => `<div class="midi-hub-choice"><span class="midi-hub-label">${escape(s.label)}</span>${STANDING_CHOICES.map(c =>
    `<button type="button" class="midi-hub-standing${c === s.choice ? " active" : ""}" data-action="standing" data-key="${escape(s.key)}" data-label="${escape(s.label)}" data-choice="${c}">${escape(i18n(`midi-qol.Standing.${c}`))}</button>`).join("")}</div>`).join("");
  const remembered = autoChoices(actor).map(c => `<div class="midi-hub-choice"><span class="midi-hub-label">${escape(c.label)}: ${escape(c.valueLabel ?? String(c.value))}</span>
    <button type="button" data-action="forgetChoice" data-key="${escape(c.key)}">${escape(i18n("midi-qol.RememberChoice.Forget"))}</button></div>`).join("");
  return [toggles && `<div class="midi-hub-row midi-hub-choices-toggles">${toggles}</div>`,
    standings && `<p class="hint">${escape(i18n("midi-qol.Standing.Hint"))}</p>${standings}`,
    remembered && `<p class="hint">${escape(i18n("midi-qol.RememberChoice.Hint"))}</p>${remembered}`].filter(Boolean).join("");
}
/** A list's entries, narrowed by a filter to the choices that match it (an entry with none dropped) */
function tabEntries(model: TurnModel, tab: string, filter = ""): Entry[] {
  const v = view(model);
  return itemEntries(v.available.filter(c => v.list.get(c.uuid) === tab && matches(model, c, filter)));
}

/** The filters offered, in order: what something in use gives, then the costs; "other" is Special (no activation,
 * dnd5e's special, minutes and longer) */
const FILTERS = ["active", "action", "bonus", "reaction", "other", "legendary"] as const;

/** Filter chips (All unless `all` is false, then each value): one sets the filter its action names; the chosen one again clears it */
function chipRow(action: string, attr: string, chosen: string, chips: { value: string, inner: string, tip?: string, cls?: string }[], { all = true, cls = "" } = {}): string {
  const chip = (value: string, inner: string, tip?: string, extra = "") => `<a class="midi-hub-filter${extra ? ` ${extra}` : ""}${chosen === value ? " active" : ""}" data-action="${action}"
    data-${attr}="${escape(value)}"${tip ? ` data-tooltip="${escape(tip)}"` : ""}>${inner}</a>`;
  return `<div class="midi-hub-filters${cls ? ` ${cls}` : ""}">${all ? chip("", escape(i18n("midi-qol.Hub.All"))) : ""}${chips.map(c => chip(c.value, c.inner, c.tip, c.cls)).join("")}</div>`;
}

/** A filter's name: its short label (Bonus), else the cost's name (the tooltip keeps the full one) */
const filterName = (kind: string) => kind === "active" ? i18n("midi-qol.Hub.Active")
  : game.i18n?.has(`midi-qol.Hub.FilterLabel.${kind}`) ? i18n(`midi-qol.Hub.FilterLabel.${kind}`) : i18n(`midi-qol.Hub.Cost.${kind}`);

/** The cost filters the open list (else every list) has a use for, with usable counts: icon and count, named in the menu */
function filterChips(ctx: HubContext, { menu = false }: { menu?: boolean } = {}): string {
  const tabs = isList(ctx.tab) ? [ctx.tab] : [...LISTS];
  const counts = FILTERS.map(kind => {
    const entries = tabs.flatMap(tab => tabEntries(ctx.model, tab, kind));
    return { kind, n: entries.filter(e => e.cells.some(c => c.usable)).length, any: entries.length > 0 };
  }).filter(f => f.any || f.kind === ctx.filter);
  if (!counts.length) return "";
  return chipRow("filter", "filter", ctx.filter, counts.map(f => ({ value: f.kind, cls: `midi-hub-filter-${f.kind}`,
    tip: i18n(f.kind === "active" ? "midi-qol.Hub.ActiveHint" : `midi-qol.Hub.Cost.${f.kind}`),
    inner: `${f.kind === "active" ? `<i class="fa-solid fa-wand-sparkles"></i>` : mark(f.kind as Kind)}${menu ? ` ${escape(filterName(f.kind))}` : ""} ${f.n}` })), { all: !menu });
}

/** Beside the tabs, always: one button whose menu chooses a cost filter (the open list's, else every list's uses of it) */
function filterMenu(ctx: HubContext): string {
  const chips = filterChips(ctx, { menu: true });
  return `<span class="midi-hub-filter-menu">${iconLink("filterMenu", "fa-filter", "midi-qol.Hub.FilterMenu", { cls: `midi-hub-filter-button${ctx.filter ? " active" : ""}${chips ? "" : " disabled"}` })}
    ${chips ? `<div class="midi-hub-filter-pop" hidden>${chips}</div>` : ""}</span>`;
}

const buttons = (ctx: HubContext, entries: Entry[]) => entries.map(e => entryButton(chosenEntry(ctx, e))).join("");

/** The menu of an item's choices: midi's chooser's list (its filter and the modules' prune hook) that the hub offers */
async function openChoices(ctx: HubContext, button: HTMLElement) {
  document.querySelectorAll(".midi-hub-menu").forEach(m => m.remove());
  const entry = entryFor(ctx.model, button.dataset.uuid ?? "");
  const item = entry ? itemOf(entry.cells[0]) : null;
  if (!entry || !item) return;
  const listed = (await MidiActivityChoiceDialog.getActivities(item)).map((a: { id: string }) => a.id);
  const cells = entry.cells.filter(c => listed.includes(c.uuid.split(".").pop() ?? "") && matches(ctx.model, c, ctx.filter));
  if (cells.length === 1) {
    const activity = fromUuidSync(cells[0].uuid) as Activity | null;
    if (cells[0].usable && activity) { ctx.afterUse(); await useOrPrime(activity); }
    return;
  }
  if (!cells.length) return;
  const menu = document.createElement("div");
  menu.className = "midi-hub-menu";
  menu.innerHTML = `<div class="midi-hub-label">${escape(item.name)}</div>` + cells.map(c => `<button type="button" class="midi-hub-menu-choice${c.usable ? "" : " midi-hub-unusable"}"
    data-action="use" data-uuid="${escape(c.uuid)}" data-preview="${escape(c.uuid)}"${c.reason ? ` data-tooltip="${escape(c.reason)}"` : ""}>${mark(costKind(c))} ${escape(c.name)}${c.uses ? ` <span class="midi-hub-label">${c.uses.value}/${c.uses.max}</span>` : ""}</button>`).join("");
  button.closest("[data-section]")?.append(menu);
  const rect = button.getBoundingClientRect();
  const host = (button.closest("[data-section]") as HTMLElement).getBoundingClientRect();
  menu.style.left = `${rect.left - host.left}px`;
  menu.style.bottom = `${host.bottom - rect.top + 4}px`;
  const close = (event: Event) => {
    if ((event as KeyboardEvent).key && (event as KeyboardEvent).key !== "Escape") return;
    setTimeout(() => menu.remove(), 0);
    document.removeEventListener("click", close, true);
    document.removeEventListener("keydown", close, true);
  };
  setTimeout(() => { document.addEventListener("click", close, true); document.addEventListener("keydown", close, true); }, 0);
}

/** Requests answered inline in the hub (its presenter, setup.ts): the choice, and how to answer */
export const inlineAsks: { request: IncomingRequest, choice: InlineChoice, resolve(values: string[] | undefined): void }[] = [];

/** An inline ask's link to answer in its own dialog instead */
const dialogLink = (ask: typeof inlineAsks[number], index: number) => ask.choice.dialog === false ? ""
  : iconLink("inboxAnswer", "fa-window-restore", "midi-qol.Inbox.DialogHint", { attrs: ` data-ask="${index}" data-dialog="1"`, text: escape(i18n("midi-qol.Inbox.Dialog")) });

/** The inbox: what this user is asked (inline when it can be, else a line to bring its window forward), and what this
 * client waits on from others; each with its countdown */
function inboxHtml(): string {
  const parts: string[] = [];
  const ends = (ms: number) => ms > 0 ? ` <span class="midi-hub-countdown" data-ends="${Date.now() + ms}">${Math.ceil(ms / 1000)}s</span>` : "";
  inlineAsks.forEach((ask, index) => {
    const values = ask.choice.choices.map(c => c.value);
    if (!ask.choice.multiple && values.length === 3 && ["normal", "advantage", "disadvantage"].every(v => values.includes(v))) {
      parts.push(rollAskHtml(ask, index, ends));
      return;
    }
    const choices = ask.choice.choices.map(c => ask.choice.multiple
      ? `<label class="checkbox"${c.hint ? ` data-tooltip="${escape(c.hint)}"` : ""}><input type="checkbox" data-inbox-value="${escape(c.value)}"${ask.choice.choices.length === 1 ? " checked" : ""}>${c.img ? `<img src="${escape(c.img)}" alt="">` : ""} ${escape(c.label)}</label>`
      : `<button type="button" data-action="inboxAnswer" data-ask="${index}" data-value="${escape(c.value)}"${c.hint ? ` data-tooltip="${escape(c.hint)}"` : ""}>${escape(c.label)}</button>`).join("");
    parts.push(`<div class="midi-hub-offer midi-hub-inbox" data-ask="${index}"><div class="midi-hub-label">${escape(ask.choice.title)}${ends(ask.request.remaining)}</div>
      ${ask.choice.hint ? `<div class="hint">${escape(ask.choice.hint)}</div>` : ""}${choices}
      ${ask.choice.multiple ? `<button type="button" data-action="inboxAnswer" data-ask="${index}">${escape(i18n("midi-qol.Use"))}</button>` : ""}
      ${ask.choice.none !== false ? `<button type="button" data-action="inboxAnswer" data-ask="${index}" data-none="1">${escape(i18n("midi-qol.Skip"))}</button>` : ""}
      ${dialogLink(ask, index)}</div>`);
  });
  const inline = new Set(inlineAsks.map(a => a.request));
  for (const request of incomingRequests().filter(r => !inline.has(r))) {
    const label = request.meta.label || i18n("midi-qol.Hub.Asked");
    parts.push(hubNote("fa-solid fa-inbox", `${escape(label)}${ends(request.remaining)}
      ${request.window ? iconLink("inboxShow", "fa-up-right-from-square", "midi-qol.Hub.ShowRequest", { attrs: ` data-id="${escape(request.id)}"` }) : ""}`, "midi-hub-inbox-owed"));
  }
  for (const request of heldRequests().filter(r => r.pending && r.spec.userId && r.spec.userId !== game.userId)) {
    const user = game.users?.get(request.spec.userId!)?.name ?? "";
    const actor = request.spec.actorUuid ? (fromUuidSync(request.spec.actorUuid) as { name?: string } | null)?.name : undefined;
    parts.push(hubNote("fa-solid fa-hourglass-half", `${escape(i18nFormat("midi-qol.Hub.WaitingFor", { user: user }))}${actor ? ` (${escape(actor)})` : ""}${ends(request.deadline.remaining)}`, "midi-hub-inbox-waiting"));
  }
  return parts.join("");
}

/** A d20 roll asked inline: its title and a split button, Disadvantage | Roll | Advantage (Alt/Ctrl on Roll as dnd5e's keys) */
function rollAskHtml(ask: typeof inlineAsks[number], index: number, ends: (ms: number) => string): string {
  const label = (value: string) => ask.choice.choices.find(c => c.value === value)?.label ?? value;
  const button = (value: string, inner: string, cls: string, tip?: string) => `<button type="button" class="${cls}" data-action="inboxAnswer" data-ask="${index}" data-value="${value}"${tip ? ` data-tooltip="${escape(tip)}" aria-label="${escape(tip)}"` : ""}>${inner}</button>`;
  return `<div class="midi-hub-inbox midi-hub-roll-ask" data-ask="${index}">
    <div class="midi-hub-roll-ask-title"><i class="fa-solid fa-dice-d20"></i> <span>${escape(ask.choice.title)}</span></div>
    ${ask.choice.hint ? `<div class="hint">${escape(ask.choice.hint)}</div>` : ""}
    <div class="midi-hub-roll-split">
      ${button("disadvantage", `<i class="fa-solid fa-chevron-down"></i>`, "midi-hub-roll-dis", label("disadvantage"))}
      ${button("normal", escape(label("normal")), "midi-hub-roll-normal")}
      ${button("advantage", `<i class="fa-solid fa-chevron-up"></i>`, "midi-hub-roll-adv", label("advantage"))}
    </div>
    <div class="midi-hub-roll-ask-more">
      ${ask.choice.none !== false ? `<a data-action="inboxAnswer" data-ask="${index}" data-none="1">${escape(i18n("midi-qol.UseOptions.None"))}</a>` : ""}
      ${dialogLink(ask, index)}${ends(ask.request.remaining)}</div>
  </div>`;
}

/** Offers the GM is to answer in the hub (legendary and lair): set by the hub's presenter */
export const hubOffers: { actor: Actor.Implementation, title: string, reason: string, choices: { uuid: string, label: string }[], resolve(uuid: string | undefined): void }[] = [];

/** A spell level's slot pips (its own slots, not pact ones) */
function slotPips(actor: Actor.Implementation, level: number): string {
  const own = spellSlots(actor).find(slot => !slot.pact && slot.level === level);
  return own ? Array.from({ length: own.max }, (_, i) => `<span class="midi-hub-slot${i >= own.value ? " midi-hub-spent" : ""}"></span>`).join("") : "";
}

/** Spells by level, the level filter above; a level with no slot left at or above it greyed (pact slots count) */
function spellsHtml(ctx: HubContext): string {
  const byLevel = Map.groupBy(tabEntries(ctx.model, "spells", ctx.filter), e => e.cells[0].spellLevel ?? 0);
  const all = [...byLevel.keys()].sort((a, b) => a - b);
  const name = (level: number) => level ? i18nFormat("midi-qol.Hub.Level", { n: String(level) }) : i18n("midi-qol.Hub.Cantrips");
  // The level filter, as the cost filters: All, then each level (C for cantrips) with its count, named in its tooltip
  const chosen = ctx.spellLevel !== "" && all.includes(Number(ctx.spellLevel)) ? Number(ctx.spellLevel) : undefined;
  const filter = all.length > 1 ? chipRow("spellLevel", "level", chosen === undefined ? "" : String(chosen), all.map(level => ({ value: String(level), tip: name(level),
    inner: `${level || "C"} <span class="midi-hub-filter-count">${byLevel.get(level)!.length}</span>` })), { cls: "midi-hub-levels" }) : "";
  return filter + (chosen === undefined ? all : [chosen]).map(level => {
    const entries = byLevel.get(level)!;
    const none = level > 0 && entries[0].cells[0].slotsLeft === 0
      && entries.some(e => (itemOf(e.cells[0])?.system as { canScale?: boolean } | undefined)?.canScale);
    return hubRow(`${escape(name(level))}<span class="midi-hub-slots">${level ? slotPips(ctx.actor, level) : ""}</span>`, buttons(ctx, entries),
      `midi-hub-level${none ? " midi-hub-no-slots" : ""}`, ` data-level="${level}"`);
  }).join("");
}

/** An NPC's Multiattack button at the bar's start; while it runs, the attacks left and those allowed now */
function multiattackHtml({ actor, model }: HubContext): string {
  const own = (actor.type as string) === "npc" ? model.activities.find(c => { const of = itemOf(c); return !!of && isMultiattackItem(of); }) : undefined;
  if (!own) return "";
  const run = model.economy.multiattack;
  const allowed = run ? model.activities.filter(c => run.allowed.includes(c.uuid)) : [];
  const left = run?.attacksLeft !== null && run?.attacksLeft !== undefined ? ` (${escape(i18nFormat("midi-qol.Hub.AttacksLeft", { n: String(run.attacksLeft) }))})` : "";
  const state = run ? `${run.complete ? i18n("midi-qol.Multiattack.Done") : i18n("midi-qol.Hub.AllowedNow") + left}` : "";
  const tip = [own.usable ? i18nFormat("midi-qol.Multiattack.Title", { name: own.itemName }) : own.reason ?? "", state].filter(Boolean).join("<br>");
  return `<span class="midi-hub-multiattack"><button type="button" class="midi-hub-multi${own.usable ? "" : " midi-hub-unusable"}${run && !run.complete ? " midi-hub-multi-running" : ""}" data-action="use" data-uuid="${escape(own.uuid)}"
    data-tooltip-html="${escape(tip)}" data-tooltip-direction="UP" aria-label="${escape(own.itemName)}"><i class="fa-solid fa-burst"></i>${run?.attacksLeft ? `<span class="midi-hub-multi-left">${run.attacksLeft}</span>` : ""}</button>${run && !run.complete ? allowed.map(c => useButton(c)).join("") : ""}</span>`;
}

/** Granted attacks open this turn (Flurry of Blows, the Light property's): what they allow, as the run box shows a
 * Multiattack's, with the attacks they allow as buttons */
function grantedHtml({ model }: HubContext): string {
  const granted = model.economy.openAttacks.filter(o => o.source === "granted");
  if (!granted.length) return "";
  const cells = model.activities.filter(c => c.openAttack === "granted" && !c.hidden);
  const names = [...new Set(cells.map(c => c.itemName))].join(", ");
  const said = granted.map(o => i18nFormat("midi-qol.Hub.OpenAttacks", { kind: model.economy.windows[o.kind]?.label ?? o.kind, n: o.count ?? "", what: names || o.filter || "" })).join("<br>");
  const count = granted.reduce((n, o) => n + (o.count ?? 0), 0);
  return `<span class="midi-hub-multiattack midi-hub-granted"><span class="midi-hub-multi midi-hub-multi-running" data-tooltip-html="${escape(said)}" data-tooltip-direction="UP"
    aria-label="${escape(said.replace(/<br>/g, "; "))}"><i class="fa-solid fa-hand-fist"></i><span class="midi-hub-multi-left">${count}</span></span>${cells.map(c => useButton(c)).join("")}</span>`;
}

/** The hands: the active set's main hand (its attack; empty, the unarmed strike) and off hand (its attack, a
 * shield, or taken by a two-handed weapon), each a drop target with a clear button; the other sets in a list opened
 * beside them: a click switches (the object interaction in combat, when that is tracked), right-click removes one,
 * its last row adds a set */
function handsHtml(ctx: HubContext): string {
  const actor = ctx.actor;
  const hands = handsOf(actor);
  const { main, off, blocked, thrownMain, thrownOff } = heldIn(actor, hands);
  // An empty main hand fights unarmed: the active set's slot and the other sets' buttons show the Unarmed Strike
  const unarmed = actor.items.find(i => (i.system as { identifier?: string }).identifier === "unarmed-strike");
  const entryOf =(item: Item.Implementation | undefined) => item?.uuid ? entryFor(ctx.model, item.uuid) : undefined;
  const clear = (hand: number) => iconLink("handClear", "fa-xmark", "midi-qol.Hands.Clear", { cls: "midi-hub-hand-clear", attrs: ` data-hand="${hand}"` });
  const inert = (item: Item.Implementation, tip: string, extra = "") =>
    `<span class="midi-hub-hand-item${extra}" data-tooltip-html="${escape(tip)}" data-tooltip-direction="UP"><img src="${escape(item.img ?? "")}" alt=""></span>`;
  const empty = (tip: string) => `<span class="midi-hub-hand-empty" data-tooltip="${escape(tip)}"><i class="fa-solid fa-hand"></i></span>`;
  // A weapon's ammunition and how much is left (none left: marked)
  const ammo = (item: Item.Implementation | undefined) => {
    const left = ammunitionOf(item);
    return left ? `<span class="midi-hub-hand-ammo${left.quantity ? "" : " midi-hub-hand-ammo-out"}" data-tooltip="${escape(left.name || i18n("midi-qol.Hands.NoAmmo"))}">${left.quantity}</span>` : "";
  };
  const strong = (item: Item.Implementation) => `<strong>${escape(item.name ?? "")}</strong>`;
  // A thrown weapon's slot: greyed, a click picks it up
  const thrown = (item: Item.Implementation) => `<span class="midi-hub-hand-item midi-hub-hand-thrown" data-action="handPickUp" data-id="${escape(item.id ?? "")}"
    data-tooltip-html="${escape(`${strong(item)}<br>${escape(i18n("midi-qol.Hands.PickUpHint"))}`)}" data-tooltip-direction="UP"><img src="${escape(item.img ?? "")}" alt=""><i class="fa-solid fa-hand midi-hub-hand-pickup"></i></span>`;
  const slot = (hand: number, body: string, filled: boolean, item?: Item.Implementation) =>
    `<span class="midi-hub-hand midi-hub-hand-${hand === MAIN ? "main" : "off"}" data-hub-drop="hand" data-set="${hands.active}" data-hand="${hand}">${body}${ammo(item)}${filled ? clear(hand) : ""}</span>`;

  // An item's button, else what to show instead: a weapon's first attack (its other activities are in the Weapons list),
  // else its entry (the list)
  const button = (item: Item.Implementation | undefined, otherwise: string) => {
    const entry = entryOf(item);
    if (!entry) return otherwise;
    const picked = chosenEntry(ctx, entry);
    if (picked.cells.length === 1) return entryButton(picked);
    const attacks = entry.cells.filter(c => c.type === "attack" && !c.hidden);
    const attack = attacks.find(c => c.usable) ?? attacks[0];
    return attack ? entryButton({ ...picked, cells: [attack] }) : entryButton(picked);
  };
  const ac = off && isShield(off) ? (off.system as { armor?: { value?: number } }).armor?.value : undefined;
  const mainBody = thrownMain ? thrown(thrownMain) : main ? button(main, inert(main, strong(main))) : button(unarmed, empty(i18n("midi-qol.Hands.DropMain")));
  const offBody = thrownOff ? thrown(thrownOff)
    : blocked && main ? inert(main, `${escape(main.name ?? "")}<br><em>${escape(i18n("midi-qol.Hands.TwoHanded"))}</em>`, " midi-hub-hand-blocked")
    : off && isShield(off) ? inert(off, `${strong(off)}${ac ? `<br>${escape(i18n("midi-qol.Hub.AC"))} +${ac}` : ""}`, " midi-hub-hand-shield")
    : off ? button(off, inert(off, strong(off))) : empty(i18n("midi-qol.Hands.DropOff"));

  const others = hands.sets.map((set, index) => {
    if (index === hands.active) return "";
    const items = set.map((id, hand) => (id ? actor.items.get(id) : undefined) ?? (hand === MAIN ? unarmed : undefined));
    const names = items.filter(Boolean).map(i => escape(i!.name ?? "")).join(", ") || escape(i18n("midi-qol.Hands.EmptySet"));
    const tip = `<strong>${escape(i18nFormat("midi-qol.Hands.Set", { n: String(index + 1) }))}</strong><br>${names}<br><span class="hint">${escape(i18n("midi-qol.Hands.SwitchHint"))}${hands.sets.length > MIN_SETS ? `<br>${escape(i18n("midi-qol.Hands.RemoveHint"))}` : ""}</span>`;
    const imgs = items.map(i => i ? `<img src="${escape(i.img ?? "")}" alt="">` : `<span class="midi-hub-hand-none"></span>`).join("");
    return `<button type="button" class="midi-hub-hand-set" data-action="handsSwitch" data-index="${index}"${hands.sets.length > MIN_SETS ? " data-removable-set" : ""}
      data-hub-drop="hand" data-set="${index}" data-hand="${MAIN}" data-tooltip-html="${escape(tip)}" data-tooltip-direction="RIGHT"><span class="midi-hub-hand-n">${index + 1}</span>${imgs}<span class="midi-hub-hand-names">${names}</span></button>`;
  }).join("");
  const add = hands.sets.length < MAX_SETS
    ? `<button type="button" class="midi-hub-hand-set midi-hub-hand-add" data-action="handsAddSet"><i class="fa-solid fa-plus"></i><span class="midi-hub-hand-names">${escape(i18n("midi-qol.Hands.AddSet"))}</span></button>` : "";
  // The other loadouts: a list opened from one small button beside the hands (in the bar they were too small to read,
  // side by side too wide)
  const menu = `<details class="midi-hub-hand-sets"><summary data-tooltip="${escape(i18n("midi-qol.Hands.Switch"))}"><i class="fa-solid fa-caret-up"></i><span class="midi-hub-hand-count">${hands.sets.length}</span></summary>
    <div class="midi-hub-hand-menu">${others}${add}</div></details>`;
  return `<span class="midi-hub-hands" data-tooltip-direction="UP"><span class="midi-hub-hand-n midi-hub-hand-active-n" data-tooltip="${escape(i18nFormat("midi-qol.Hands.Set", { n: String(hands.active + 1) }))}">${hands.active + 1}</span>
    ${slot(MAIN, mainBody, !!main, main)}${slot(OFF, offBody, !!off && !blocked, off)}${menu}</span>`;
}

/** The Actions tab: Dash and Disengage, the creature's interactions (its own run with no target, the rest against the
 * interaction target), and out of combat the exploration actions with their skills */
function actionsHtml(ctx: HubContext): string {
  const offers = [...ctx.model.interactions.self.map(o => ({ ...o, self: true })), ...ctx.model.interactions.target.map(o => ({ ...o, self: false }))].map(o =>
    `<button type="button" class="midi-hub-action${o.reason ? " midi-hub-unusable" : ""}" data-action="interaction" data-id="${escape(o.id)}"${o.self ? " data-self" : ""} data-tooltip="${escape(o.reason ?? o.hint ?? "")}">${o.icon ? `<i class="${escape(o.icon)}"></i> ` : ""}${escape(i18n(o.label))}</button>`);
  const own = ctx.model.economy.movement ? (["dash", "disengage"] as const).map(action =>
    `<button type="button" class="midi-hub-action" data-action="${action}">${mark("action")} ${escape(i18n(`midi-qol.Hub.${action === "dash" ? "Dash" : "Disengage"}`))}</button>`) : [];
  return `<div class="midi-hub-actions">${[...own, ...offers].join("")}</div>${ctx.model.inCombat ? "" : explorationHtml()}`;
}

/** A cost filter on its own (nothing else open): its uses in every list, what something in use gives first */
function filteredHtml(ctx: HubContext): string {
  const v = view(ctx.model);
  const active = ctx.filter === "active" ? [] : itemEntries(ctx.model.activities.filter(c => v.active.has(c.uuid) && matches(ctx.model, c, ctx.filter)));
  return [active.length ? hubRow(escape(i18n("midi-qol.Hub.Active")), buttons(ctx, active), "midi-hub-active-row") : "",
    ...LISTS.map(tab => { const entries = tabEntries(ctx.model, tab, ctx.filter); return entries.length ? hubRow(escape(i18n(`midi-qol.Hub.Tab.${tab}`)), buttons(ctx, entries), "midi-hub-filtered") : ""; })].join("");
}

/** A list's drawer: its entries, narrowed by the cost filter */
function listHtml(ctx: HubContext): string {
  const entries = tabEntries(ctx.model, ctx.tab, ctx.filter);
  return entries.length ? `<div class="midi-hub-row">${buttons(ctx, entries)}</div>` : "";
}

/** The tabs, in order, and what each one's drawer holds; a list's drawer has the cost filters in its header */
const DRAWERS: Record<string, { body(ctx: HubContext): string | Promise<string>, filters?: true, shown?(ctx: HubContext): boolean }> = {
  weapons: { body: listHtml, filters: true },
  spells: { body: spellsHtml, filters: true },
  features: { body: listHtml, filters: true },
  items: { body: listHtml, filters: true },
  actions: { body: actionsHtml },
  resources: { body: ctx => resourcesHtml(ctx.actor) },
  around: { body: ctx => aroundMeHtml(ctx.token, ctx.actor), shown: () => aroundMeOn() },
  choices: { body: ctx => choicesHtml(ctx.actor), shown: ctx => hasChoices(ctx.actor) }
};

/** The drawer above the bar: the open tab's, or a cost filter's on its own */
async function drawerHtml(ctx: HubContext): Promise<string> {
  const drawer = ctx.tab === "bar" ? { body: filteredHtml, filters: true } : DRAWERS[ctx.tab];
  if (!drawer) return "";
  const title = ctx.tab === "bar" ? filterName(ctx.filter) : i18n(`midi-qol.Hub.Tab.${ctx.tab}`);
  const body = await drawer.body(ctx);
  return `<div class="midi-hub-drawer">
    <header class="midi-hub-drawer-header"><span>${escape(title)}</span>${drawer.filters ? filterChips(ctx) : ""}
      ${iconLink("drawerPin", "fa-thumbtack", ctx.pinned ? "midi-qol.Hub.Unpin" : "midi-qol.Hub.Pin", { cls: ctx.pinned ? "active" : "" })}${iconLink("drawerClose", "fa-xmark", "Close")}</header>
    <div class="midi-hub-drawer-body">${body || `<span class="hint">${escape(i18n("midi-qol.Hub.Nothing"))}</span>`}</div>
  </div>`;
}

/** A hub action's result: its reason said when it wasn't done */
const warnUnlessDone = (result: { done: boolean, reason?: string }) => { if (!result.done && result.reason) ui.notifications?.warn(result.reason); };

/** Status icons a portrait has room for (two rows of three) */
const PORTRAIT_STATUSES = 6;

export function registerMidiHubSections() {
  // State: portrait, HP, AC, speed, concentration, conditions, what ends soon
  registerHubSection({
    id: "midi-qol.state", area: "left", order: 10,
    render: ({ actor, token, model }) => {
      const sys = actor.system as { attributes?: { hp?: { value?: number, max?: number, temp?: number, pct?: number, bloodied?: number }, ac?: { value?: number } } };
      const hp = sys.attributes?.hp ?? {};
      // The damage card's heart; cracked when bloodied (dnd5e's test: pct at or below the actor's threshold, a percent,
      // and not full), a skull at 0
      const value = hp.value ?? 0;
      const bloodied = hp.pct !== undefined && hp.bloodied !== undefined && hp.pct < 100 && hp.pct <= hp.bloodied;
      const hpState = value <= 0 ? "down" : bloodied ? "bloodied" : "healthy";
      const hpIcon = { down: "fa-skull", bloodied: "fa-heart-crack", healthy: "fa-heart" }[hpState];
      const hpTip = [i18n("midi-qol.Hub.HP"), ...(hpState === "bloodied" ? [i18n("midi-qol.Hub.Bloodied")] : [])].join(": ");
      // Statuses over the portrait, as on a token: what fits, then a count naming the rest
      const statuses = [...actor.statuses].map(id => CONFIG.statusEffects.find(s => s.id === id)).filter(s => !!s)
        .map(s => ({ img: s.img, name: s.name ? i18n(s.name) : s.id }));
      const shown = statuses.length > PORTRAIT_STATUSES ? statuses.slice(0, PORTRAIT_STATUSES - 1) : statuses;
      const rest = statuses.slice(shown.length);
      const conditions = shown.map(s => `<img class="midi-hub-condition" src="${escape(s.img)}" data-tooltip="${escape(s.name)}" alt="${escape(s.name)}">`).join("")
        + (rest.length ? `<span class="midi-hub-condition midi-hub-condition-more" data-tooltip="${escape(rest.map(s => s.name).join(", "))}">+${rest.length}</span>` : "");
      const held = model.checklist.filter(i => i.phase === "start" && (i.kind === "held" || i.kind === "ending"))
        .map(i => hubNote(escape(i.icon ?? "fa-solid fa-circle-info"), escape(i.label), `midi-hub-note-${i.kind}`)).join("");
      // The medallion: the portrait in a ring, a red veil rising as hit points go, HP on it, AC as a shield on the ring
      const max = hp.max ?? 0;
      const lost = max > 0 ? Math.round(Math.min(100, Math.max(0, (1 - value / max) * 100))) : 0;
      const temp = hp.temp ? `<span class="midi-hub-hp-temp" data-tooltip="${escape(i18n("midi-qol.Hub.TempHP"))}">+${hp.temp}</span>` : "";
      return `<div class="midi-hub-state">
        <div class="midi-hub-portrait-box midi-hub-hp-${hpState}">
          <div class="midi-hub-medallion">
            <img class="midi-hub-portrait" src="${escape(token?.texture?.src ?? actor.img)}" alt="">
            <div class="midi-hub-hp-veil" style="height: ${lost}%"></div>
            <div class="midi-hub-hp" data-tooltip="${escape(hpTip)}"><i class="fa-solid ${hpIcon}"></i>${value}<span class="midi-hub-hp-max">/${max}</span>${temp}</div>
          </div>
          <div class="midi-hub-conditions">${conditions}</div>
          <div class="midi-hub-ac" data-tooltip="${escape(i18n("midi-qol.Hub.AC"))}"><svg viewBox="0 0 42 46" aria-hidden="true"><path d="M21 2 L39 8 V22 C39 33 31 41 21 44 C11 41 3 33 3 22 V8 Z"></path></svg><span>${sys.attributes?.ac?.value ?? "-"}</span></div>
        </div>
        <div class="midi-hub-vitals">
          <div class="midi-hub-name">${escape(token?.name ?? actor.name)}</div>
          ${model.economy.movement ? `<div class="midi-hub-stats"><span data-tooltip="${escape(i18n("midi-qol.Hub.Movement"))}">${mark("movement")} ${model.economy.movement.remaining}/${model.economy.movement.allowed} ${escape(model.economy.movement.units)}</span></div>` : ""}
          ${held}
        </div>
      </div>`;
    }
  });

  // Economy: a pip per use left of each kind, in its cost shape; legendary uses; attacks left
  registerHubSection({
    id: "midi-qol.economy", area: "left", order: 20,
    render: ({ model }) => {
      const core = ["action", "bonus", "reaction"];
      const order = (id: string) => core.includes(id) ? core.indexOf(id) : core.length;
      const kinds = Object.entries(model.economy.windows).filter(([, w]) => w.tracked).sort((a, b) => order(a[0]) - order(b[0]));
      // A pip per use, spent ones dimmed
      const pipRow = (tip: string, kind: Kind, max: number, left: number) =>
        `<span class="midi-hub-pips" data-tooltip="${escape(tip)}">${Array.from({ length: max }, (_, i) => mark(kind, i >= left)).join("")}</span>`;
      const pips = kinds.map(([id, w]) => pipRow(w.label, (core.includes(id) ? id : "other") as Kind, Math.max(1, w.max), w.max - w.used));
      const legendary = model.economy.legendary ? pipRow(i18n("midi-qol.Hub.Cost.legendary"), "legendary", model.economy.legendary.max, model.economy.legendary.value) : "";
      // An icon per weapon attack made this turn, then a faint one per attack the Attack action still has
      const { attacksMade, attacksLeft } = model.economy;
      const said = [[attacksMade, "midi-qol.Hub.AttacksMade"], [attacksLeft, "midi-qol.Hub.AttacksLeft"]].filter(([n]) => Number(n) > 0)
        .map(([n, key]) => i18n(String(key)).replace("{n}", String(n))).join(", ");
      const sword = (left: boolean) => `<i class="fa-solid fa-sword${left ? " midi-hub-attack-left" : ""}"></i>`;
      const attacks = attacksMade + attacksLeft > 0
        ? `<span class="midi-hub-attacks" data-tooltip="${escape(said)}" aria-label="${escape(said)}">${sword(false).repeat(attacksMade)}${sword(true).repeat(attacksLeft)}</span>` : "";
      return `<div class="midi-hub-economy">${pips.join("")}${legendary}${attacks}</div>`;
    }
  });


  // The bar and the tabs: the user's own bar (drag on, drag to reorder, right-click to remove) or the default
  registerHubSection({
    id: "midi-qol.use", area: "center", order: 10,
    // Right-click on an item's button: which of its usable activities a click uses (with more than one), or back to the default
    menu: (ctx, target) => {
      const itemUuid = view(ctx.model).byUuid.get(target.dataset.preview ?? target.dataset.uuid ?? "")?.itemUuid;
      const cells = itemUuid ? usableOf(ctx, itemUuid) : [];
      if (!itemUuid || cells.length < 2) return [];
      const chosen = chosenFor(ctx, itemUuid);
      return [...cells.map(c => ({
        label: `${c.name} (${i18n(`midi-qol.Hub.Cost.${costKind(c)}`)})`, icon: c === chosen ? "fa-solid fa-check" : "fa-regular fa-circle",
        run: () => setChosen(ctx, itemUuid, c.uuid)
      })), ...(chosen ? [{ label: i18n("midi-qol.Hub.Menu.DefaultActivity"), icon: "fa-solid fa-rotate-left", run: () => setChosen(ctx, itemUuid, undefined) }] : [])];
    },
    render: async (ctx) => {
      const tabs = Object.entries(DRAWERS).filter(([, d]) => !d.shown || d.shown(ctx)).map(([tab]) => `<a class="midi-hub-tab${ctx.tab === tab ? " active" : ""}" data-action="hubTab" data-tab="${tab}">${escape(i18n(`midi-qol.Hub.Tab.${tab}`))}</a>`).join("");
      // The bar: always shown, always the same height. First what something in use gives: a running spell's after-cast
      // activities, and granted items not already on the bar
      const { entries, own } = barEntries(ctx);
      const onBar = new Set(entries.flatMap(e => e.cells.map(c => c.itemUuid)));
      const hidden = new Set(storedBar(ctx)?.hidden ?? []);
      // Granted items: offered (no after-cast activity) and given by something in effect
      const granted = itemEntries(view(ctx.model).offered.filter(c => view(ctx.model).active.has(c.uuid) && !onBar.has(c.itemUuid))).filter(e => !hidden.has(e.uuid));
      const active = [...ctx.model.activities.filter(c => runningAfterCast(c) && !hidden.has(c.uuid)).map(c => useButton(c, { hide: c.uuid, removable: true })),
        ...granted.map(e => entryButton(chosenEntry(ctx, e), { hide: e.uuid, removable: true }))];
      const bar = `<div class="midi-hub-bar" data-hub-drop="bar">${multiattackHtml(ctx)}${grantedHtml(ctx)}${handsHtml(ctx)}${active.length ? `<span class="midi-hub-active">${active.join("")}</span>` : ""}${entries.map((e, i) => entryButton(chosenEntry(ctx, e), { barIndex: i, removable: true })).join("")}
          <span class="midi-hub-drop-space" data-tooltip="${escape(i18n(own ? "midi-qol.Hub.DropHere" : "midi-qol.Hub.DropToArrange"))}"></span>
          ${own || hidden.size ? iconLink("resetBar", "fa-rotate-left", "midi-qol.Hub.ResetBar", { cls: "midi-hub-reset" }) : ""}</div>`;
      const drawer = ctx.filter || ctx.tab !== "bar" ? await drawerHtml(ctx) : "";
      return `<nav class="midi-hub-tabs">${tabs}${filterMenu(ctx)}</nav>${drawer}${bar}`;
    },
    actions: {
      interaction: async ({ token }, target, event) => {
        if (token && target.dataset.id) warnUnlessDone(await runInteraction(target.dataset.id, token, "self" in target.dataset ? undefined : interactionTarget(token), { event }));
      },
      dash: async ({ actor }) => { await takeDash(actor); },
      disengage: async ({ actor }) => { await takeDisengage(actor); },
      choose: async (ctx, target) => { await openChoices(ctx, target); },
      handsSwitch: async ({ token }, target) => { if (token) warnUnlessDone(await switchHands(token, Number(target.dataset.index))); },
      handClear: async ({ actor }, target) => {
        const hands = handsOf(actor);
        await saveHands(actor, clearHand(actor, hands, hands.active, Number(target.dataset.hand)));
      },
      handsAddSet: async ({ actor }) => { await saveHands(actor, addSet(handsOf(actor))); },
      handPickUp: async ({ token }, target) => { if (token && target.dataset.id) warnUnlessDone(await pickUpThrown(token, target.dataset.id)); },
      handsRemoveSet: async ({ actor }, target) => { await saveHands(actor, removeSet(handsOf(actor), Number(target.dataset.index))); },
      exploreSkill,
      choiceToggle: async ({ actor }, target) => { await setToggle(actor, target.dataset.key ?? "", (target as HTMLInputElement).checked); },
      standing: async ({ actor }, target) => {
        await setStandingChoice(actor, target.dataset.key ?? "", target.dataset.choice as StandingChoice, target.dataset.label ?? "");
      },
      forgetChoice: async ({ actor }, target) => { await forgetChoice(actor, target.dataset.key ?? ""); },
      resetBar: async (ctx) => { await saveBar(ctx, undefined, []); },
      hide: async (ctx, target) => {
        const uuid = target.dataset.hide;
        if (uuid) await saveBar(ctx, storedBar(ctx)?.entries, [...new Set([...(storedBar(ctx)?.hidden ?? []), uuid])]);
      },
      remove: async (ctx, target) => {
        const { entries } = barEntries(ctx);
        const index = Number(target.dataset.barIndex);
        await saveBar(ctx, entries.map(e => e.uuid).filter((_, i) => i !== index));
        if (entries[index]) await setFavourite(ctx.actor, entries[index].uuid, false);
      },
      drop: async (ctx, zone, event) => {
        const drop = (event as Event & { midiHub?: { uuid: string, from: string | null, before: string | null } }).midiHub;
        if (!drop) return;
        if (zone.dataset.hubDrop === "hand") {
          // An item (or one of its activities) of this creature, put in that hand of that set
          const dropped = fromUuidSync(drop.uuid) as { documentName?: string, item?: Item.Implementation } | Item.Implementation | null;
          const item = dropped instanceof Item ? dropped as Item.Implementation : (dropped as { item?: Item.Implementation } | null)?.item;
          if (!item?.id || item.parent !== ctx.actor) return;
          const placed = placeInHand(ctx.actor, handsOf(ctx.actor), Number(zone.dataset.set), Number(zone.dataset.hand), item.id);
          if (placed) await saveHands(ctx.actor, placed);
          else ui.notifications?.warn(i18nFormat("midi-qol.Hands.CantHold", { name: item.name ?? "" }));
          return;
        }
        const entries = barEntries(ctx).entries.map(e => e.uuid);
        if (drop.from !== null) entries.splice(Number(drop.from), 1);
        else if (entries.includes(drop.uuid)) entries.splice(entries.indexOf(drop.uuid), 1);
        const at = drop.before !== null ? Math.min(Number(drop.before) - (drop.from !== null && Number(drop.from) < Number(drop.before) ? 1 : 0), entries.length) : entries.length;
        entries.splice(at, 0, drop.uuid);
        await saveBar(ctx, entries);
        if (drop.from === null) await setFavourite(ctx.actor, drop.uuid, true);
      }
    }
  });

  // What's waiting: requests owed, readied uses, the GM's holds, legendary and lair offers
  registerHubSection({
    id: "midi-qol.waiting", area: "right", order: 10,
    render: ({ actor, model, gm }) => {
      const parts: string[] = [inboxHtml()];
      if (model.pending && !incomingRequests().length) parts.push(hubNote("fa-solid fa-inbox", escape(i18nFormat("midi-qol.Checklist.Requests", { count: String(model.pending) }))));
      for (const use of deferredUses({ actor })) parts.push(hubNote("fa-solid fa-hourglass-half", `${escape(i18nFormat("midi-qol.Checklist.Readied", { name: use.activity?.item?.name ?? "" }))}
        ${iconLink("release", "fa-bolt", "midi-qol.Deferred.Release", { attrs: ` data-id="${escape(use.id)}"` })}${iconLink("dropDeferred", "fa-xmark", "midi-qol.Hold.Drop", { attrs: ` data-id="${escape(use.id)}"` })}`));
      if (gm) {
        const held = heldUses().filter(h => h.hold.kind !== "deferred").length;
        if (held) parts.push(`<div class="midi-hub-note"><a data-action="holds"><i class="fa-solid fa-hand"></i> ${escape(i18nFormat("midi-qol.Hub.Held", { n: String(held) }))}</a></div>`);
        hubOffers.forEach((offer, index) => parts.push(`<div class="midi-hub-offer"><div class="midi-hub-label">${escape(offer.title)}</div><div class="hint">${escape(offer.reason)}</div>
          ${offer.choices.map(c => `<button type="button" data-action="offer" data-offer="${index}" data-uuid="${escape(c.uuid)}">${escape(c.label)}</button>`).join("")}
          <button type="button" data-action="offer" data-offer="${index}">${escape(i18n("midi-qol.Legendary.Skip"))}</button></div>`));
      }
      // Undo of this user's last use (the GM's: the most recent), where the table allows it
      if (configSettings.undoWorkflow && (gm || configSettings.playerUndo))
        parts.push(iconLink("undo", "fa-rotate-left", gm ? "midi-qol.Hub.UndoGM" : "midi-qol.Hub.UndoMine", { cls: "midi-hub-undo", text: escape(i18n("midi-qol.Hub.Undo")) }));
      // Where the inbox is, when nothing is waiting
      if (!parts.some(Boolean)) parts.push(hubNote("fa-solid fa-inbox", escape(i18n("midi-qol.Inbox.Nothing")), "midi-hub-inbox-empty hint"));
      return parts.join("");
    },
    actions: {
      undo: async () => {
        const result = await unTimedExecuteAsGM("undoLastUseOf") as true | string | undefined;
        if (result !== true) ui.notifications?.warn(i18n(result ?? "midi-qol.Hub.UndoNothing"));
      },
      release: async (_ctx, target) => { if (target.dataset.id) await releaseDeferred(target.dataset.id, { targets: [...(game.user?.targets ?? [])].map(t => t.document.uuid ?? "") }); },
      dropDeferred: async (_ctx, target) => { if (target.dataset.id) await dropDeferred(target.dataset.id); },
      holds: () => { HoldPanel.open(); },
      inboxAnswer: (ctx, target, event) => {
        const ask = inlineAsks[Number(target.dataset.ask)];
        if (!ask) return;
        const box = target.closest<HTMLElement>(".midi-hub-inbox");
        // The handler's own dialog: undefined
        const values = target.dataset.dialog ? undefined : target.dataset.none ? [] : target.dataset.value !== undefined ? [target.dataset.value]
          : Array.from(box?.querySelectorAll<HTMLInputElement>("input[data-inbox-value]:checked") ?? []).map(i => i.dataset.inboxValue ?? "");
        // The Roll button with Alt or Ctrl held: Advantage or Disadvantage, as dnd5e's roll keys
        const keys = event as MouseEvent | undefined;
        if (values?.length === 1 && values[0] === "normal" && ask.choice.choices.some(c => c.value === "advantage"))
          values[0] = keys?.altKey ? "advantage" : keys?.ctrlKey || keys?.metaKey ? "disadvantage" : "normal";
        inlineAsks.splice(inlineAsks.indexOf(ask), 1);
        ask.resolve(values);
        ctx.refresh();
      },
      inboxShow: (_ctx, target) => {
        const request = incomingRequests().find(r => r.id === target.dataset.id);
        const app = request?.window ? foundry.applications.instances.get(request.window.id) as { bringToFront?(): void } | undefined : undefined;
        app?.bringToFront?.();
        request?.window?.scrollIntoView?.({ block: "nearest" });
      },
      offer: (ctx, target) => {
        const offer = hubOffers[Number(target.dataset.offer)];
        if (!offer) return;
        hubOffers.splice(hubOffers.indexOf(offer), 1);
        offer.resolve(target.dataset.uuid || undefined);
        ctx.refresh();
      }
    }
  });

  // Out of combat: light sources with their time left
  registerHubSection({
    id: "midi-qol.outOfCombat", area: "right", order: 20,
    when: ({ model }) => !model.inCombat,
    render: ({ actor }) => lightsHtml(actor)
  });

  // The turn: whose it is; End turn with what's unused
  registerHubSection({
    id: "midi-qol.turn", area: "right", order: 20,
    when: ({ model }) => model.inCombat,
    render: ({ token, actor, model, owner, gm }) => {
      const combat = combatOfToken(token);
      const next = combat?.turns[((combat.turn ?? 0) + 1) % (combat.turns.length || 1)];
      // Coordination: who acts next (a combatant this user can see)
      const nextName = next && next.tokenId !== token?.id && (next.token?.object as Token.Implementation | undefined)?.visible && !next.hidden ? next.name : undefined;
      const nextLine = nextName ? `<div class="midi-hub-note midi-hub-next">${escape(i18nFormat("midi-qol.Hub.NextUp", { name: nextName }))}</div>` : "";
      if (!model.isTurn) {
        return next?.tokenId === token?.id ? `<div class="midi-hub-ondeck">${escape(i18n("midi-qol.Hub.OnDeck"))}</div>` : nextLine;
      }
      // What happened and what is left: a count each, said on a card above the hub (hover; a click keeps it open), so the hub keeps its height
      const chip = (cls: string, icon: string, count: number, card: string) => `<a class="midi-hub-chip ${cls}" data-action="card" data-tooltip-html="${escape(card)}" data-tooltip-direction="UP"><i class="fa-solid ${icon}"></i> ${count}</a>`;
      const since = sinceLastTurn(token);
      const unused = model.checklist.filter(i => i.phase === "end").map(i => `<div class="midi-hub-note-unused">${escape(i.label)}</div>`);
      // Reminders, when the player has them on (off by default)
      const reminded = remindersOn() ? reminders(actor, token, model).map(r => `<div class="midi-hub-reminder"><i class="fa-solid fa-lightbulb"></i> ${escape(r)}</div>`) : [];
      const notes = [...unused, ...reminded];
      return `<div class="midi-hub-turn"><div class="midi-hub-turn-line"><span class="midi-hub-yourturn">${escape(i18n("midi-qol.Hub.YourTurn"))}</span>
        ${since ? chip("midi-hub-since-chip", "fa-clock-rotate-left", since.count, since.card) : ""}${notes.length ? chip("midi-hub-notes-chip", "fa-lightbulb", notes.length, `<div class="midi-hub-card">${notes.join("")}</div>`) : ""}</div>${nextLine}
        ${owner || gm ? `<button type="button" class="midi-hub-endturn" data-action="endTurn"><i class="fa-solid fa-forward"></i> ${escape(i18n("midi-qol.Checklist.EndTurn"))}</button>` : ""}</div>`;
    },
    actions: {
      endTurn: async ({ token }) => { await combatOfToken(token)?.nextTurn(); },
      card: (_ctx, target) => { game.tooltip?.activate(target, { html: target.dataset.tooltipHtml ?? "", direction: "UP", locked: true } as never); }
    }
  });
}
