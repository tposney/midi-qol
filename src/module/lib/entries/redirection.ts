import { tokenFor } from "../tokenResolver.js";
import { registerRequestHandler, type IncomingRequest } from "../requests.js";
import { usesOf } from "../usableNow.js";
import { askOwner, FIELDS_FORM, answerForm, type FormSpec } from "../askOwner.js";
import type { Workflow } from "../../Workflow.js";
import { applyTokenDamage, checkActivityRange } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { getDistance } from "../../services/distance/service.js";
import { changeCreatureCount, chosenOr, entryState, registerAction, runEvent, setEntryState, type ActionRun } from "./engine.js";
import { addTargetDamageChange, targetContext } from "./useEvents.js";
import { areaCounts, setAreaCounts, stateAreas } from "./areaEvents.js";
import { effectSourceActor } from "../effectSource.js";

/*
 * Redirection: `{ retarget: { to, by?, orLose? } }` at a target event (the target the event is about):
 * - targeted: the target is replaced in the use at once (the new one then has its own targeted event);
 * - attacked, hit: the replacement waits for the hit check (Workflow.checkHits takes it), which checks the same roll
 *   against the new target, with its own attacked event and reaction window; `to: "none"` at hit is a miss.
 * `to`: "self" (the entry's holder), a token uuid, or "none". Once per target per use; not for area uses.
 */

export type RetargetTo = TokenDocument.Implementation | "none";

interface Pending { to: RetargetTo, label: string, at: string }

const pending = new WeakMap<Workflow, Map<string, Pending>>();
/** Targets redirected from or to in the use: each only once */
const touched = new WeakMap<Workflow, Set<string>>();

function touchedOf(workflow: Workflow): Set<string> {
  let set = touched.get(workflow);
  if (!set) touched.set(workflow, set = new Set(workflow.redirections.flatMap(r => [r.from, r.to ?? ""]).filter(Boolean)));
  return set;
}

/** The redirection the hit check should make for the target (taken: it is made once) */
export function takeRetarget(workflow: Workflow, target: TokenDocument.Implementation): Pending | undefined {
  const uuid = target.uuid;
  const found = uuid ? pending.get(workflow)?.get(uuid) : undefined;
  if (found && uuid) pending.get(workflow)!.delete(uuid);
  return found;
}

/** Make a pending redirection: the target replaced by the new one (or dropped / missed), recorded on the use */
export function applyRetarget(workflow: Workflow, from: TokenDocument.Implementation, redirection: Pending): TokenDocument.Implementation | undefined {
  const to = redirection.to === "none" ? undefined : redirection.to;
  workflow.redirect(from, to, { label: redirection.label, at: redirection.at });
  return to;
}

/** The actor's token on the scene (any scene it is placed on, not only the viewed one) */
const tokenOfActor = (actor: Actor.Implementation | undefined, scene: Scene.Implementation | null | undefined) =>
  actor ? tokenFor(actor, { scene: scene ?? undefined }) ?? undefined : undefined;

/** Asking which target instead (also the request type CHOOSE_TARGET_REQUEST, for a module asking it): the candidates and Lose it, in the hub or as a list */
export const CHOOSE_TARGET_REQUEST = "midi-qol.chooseTarget";
interface ChooseData { title: string, prompt: string, candidates: { uuid: string, name: string }[], canLose: boolean }
function chooseTargetForm(data: ChooseData): FormSpec {
  const lose = game.i18n?.localize("midi-qol.Redirect.Lose") ?? "Lose it";
  const choices = [...data.candidates.map(c => ({ value: c.uuid, label: c.name })), ...(data.canLose ? [{ value: "lose", label: lose }] : [])];
  const radios = choices.map((c, i) => `<label class="checkbox"><input type="radio" name="target" value="${c.value}" ${i === 0 ? "checked" : ""}> ${foundry.utils.escapeHTML(c.label)}</label>`);
  return { form: FIELDS_FORM, title: data.title, content: `<p>${foundry.utils.escapeHTML(data.prompt)}</p>${radios.join("")}`,
    buttons: [{ action: "ok", label: game.i18n?.localize("Confirm") ?? "OK", default: true }], inline: { hint: data.prompt, choices } };
}

/** The tokens the attacker could aim the use at instead: on the scene, within the use's range, not in it or redirected */
function candidatesFor(workflow: Workflow, from: TokenDocument.Implementation): TokenDocument.Implementation[] {
  const attacker = (workflow.token as { document?: TokenDocument.Implementation } | undefined)?.document ?? (workflow.token as TokenDocument.Implementation | undefined);
  const scene = from.parent;
  if (!attacker || !scene) return [];
  const seen = touchedOf(workflow);
  // In the use's range as the range service has it (reach, long range, its units, a module's provider)
  const inRange = (token: TokenDocument.Implementation) => !workflow.activity || checkActivityRange(workflow.activity, attacker, new Set([token]), false).result !== "fail";
  return scene.tokens.contents.filter(token => !!token.actor && token !== from && token !== attacker && !workflow.targets.has(token)
    && !(token.uuid && seen.has(token.uuid)) && inRange(token));
}

/** `to: "choose"`: asked of the attacker's user (the GM's, or here); "lose" or no choice with orLose: none */
async function chooseTarget(run: ActionRun, from: TokenDocument.Implementation, orLose: boolean, label: string): Promise<RetargetTo | undefined> {
  const workflow = run.context.workflow!;
  const candidates = candidatesFor(workflow, from);
  const data: ChooseData = {
    title: `${workflow.actor?.name ?? ""}: ${label}`,
    prompt: game.i18n?.format("midi-qol.Redirect.Prompt", { target: from.name ?? "", what: workflow.activity?.name ?? workflow.item?.name ?? "" })
      ?? `Choose a new target for ${workflow.item?.name ?? ""} instead of ${from.name}`,
    candidates: candidates.map(token => ({ uuid: token.uuid!, name: token.name ?? token.actor?.name ?? "" })),
    canLose: orLose
  };
  if (!data.candidates.length) return orLose ? "none" : undefined;
  // Asked of the attacker's player (else the GM): in the hub while it runs, else a list
  const picked = await askOwner<string | { target?: string }>(workflow.actor, { ...chooseTargetForm(data), kind: "target",
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => orLose ? "lose" : null });
  const answer = typeof picked === "string" ? picked : picked?.target;
  if (answer === "lose" || (!answer && orLose)) return "none";
  const chosen = answer ? fromUuidSync(answer, { strict: false }) : undefined;
  return chosen instanceof TokenDocument ? chosen as TokenDocument.Implementation : undefined;
}

function resolveTo(run: ActionRun, spec: string, from: TokenDocument.Implementation): RetargetTo | undefined {
  if (spec === "none") return "none";
  if (spec === "self") return tokenOfActor(run.found.actor, from.parent);
  const document = fromUuidSync(spec, { strict: false });
  return document instanceof TokenDocument ? document as TokenDocument.Implementation : undefined;
}

const REDIRECT_EVENTS = new Set(["targeted", "attacked", "hit"]);

/** `{ type: "retarget", to, orLose? }` at targeted, attacked or hit: the attack goes to another creature (`self`, `none`, or `choose`: the attacker picks; `orLose`: no pick loses the attack). Not for area uses */
async function retargetAction(run: ActionRun) {
  const workflow = run.context.workflow;
  const from = run.context.target;
  const toSpec = typeof run.action.to === "string" ? run.action.to : undefined;
  const orLose = !!run.action.orLose;
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  if (!workflow || !from?.uuid || !toSpec) return;
  if (!REDIRECT_EVENTS.has(run.eventId)) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: retarget at ${run.eventId} (targeted, attacked or hit only)`);
    return;
  }
  if (workflow.activity?.target?.template?.type) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: an area use is not redirected`);
    return;
  }
  const seen = touchedOf(workflow);
  if (seen.has(from.uuid)) return;
  const to = toSpec === "choose" ? await chooseTarget(run, from, orLose, label) : resolveTo(run, toSpec, from);
  if (!to && toSpec === "choose") return;
  if (!to) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: no target "${toSpec}" to redirect to`);
    return;
  }
  if (to !== "none" && (to === from || (to.uuid && seen.has(to.uuid)))) return;
  seen.add(from.uuid);
  if (to !== "none" && to.uuid) seen.add(to.uuid);
  const redirection: Pending = { to, label, at: run.eventId };
  if (run.eventId === "targeted") {
    // Before any roll: the new target is the use's now, and has its own targeted event
    const newTarget = applyRetarget(workflow, from, redirection);
    const context = newTarget ? targetContext(workflow, newTarget) : undefined;
    if (context) await runEvent("targeted", context);
    return { success: true };
  }
  let byTarget = pending.get(workflow);
  if (!byTarget) pending.set(workflow, byTarget = new Map());
  byTarget.set(from.uuid, redirection);
  return { success: true };
}

/**
 * `{ type: "counter", name, add? | set?, where?, per? }`: a count kept by name and read as `counts.<name>`: `add` (a
 * formula, default 1) or `set`. `where` it is kept: "effect" (this rule's own, on its effect: Mirror Image's destroyed duplicates;
 * the default on an effect), "area" (the use's area: a charging spell's bead, whatever ends first) or "creature" (the
 * holder's, for this turn, or with `per: "round"` this round: "30 damage or more in one turn"; the default elsewhere).
 * `else` when nothing changed.
 */
async function counterAction(run: ActionRun): Promise<{ success: boolean }> {
  const { action, found, context } = run;
  const name = typeof action.name === "string" ? action.name.trim() : "";
  const setting = action.set !== undefined && action.set !== "";
  const given = setting ? action.set : action.add ?? 1;
  let amount = 0;
  if (typeof given === "number") amount = given;
  else try { amount = (await new Roll(String(given), run.conditionData).evaluate()).total ?? 0; } catch { amount = 0; }
  if (!name || (!setting && !amount)) return { success: false };
  const change = (had: number) => setting ? amount : had + amount;
  const effect = found.document instanceof ActiveEffect ? found.document : undefined;
  const on = action.where ?? (effect ? "effect" : "creature");
  let value: number | undefined;
  if (on === "area") {
    for (const region of stateAreas(run)) {
      const counts = areaCounts(region);
      counts[name] = value = change(counts[name] ?? 0);
      await setAreaCounts(region, counts);
    }
  } else if (on === "effect") {
    if (effect) {
      const state = entryState(effect, found.entry.id);
      state[name] = value = change(state[name] ?? 0);
      await setEntryState(effect, found.entry.id, state);
    }
  } else {
    const actor = found.actor ?? context.actor;
    if (actor) value = await changeCreatureCount(actor, context, name, action.per, change);
  }
  if (value === undefined) return { success: false };
  // What this rule's later actions and conditions read
  const data = run.conditionData as { counts?: Record<string, number>, entry?: { counts?: Record<string, number> } };
  (data.counts ??= {})[name] = value;
  if (on === "effect" && data.entry) (data.entry.counts ??= {})[name] = value;
  return { success: true };
}

/* Transfer damage */

const NOT_DAMAGE = new Set(["healing", "temphp", "midi-none"]);

/** The holder's pool: the entry's activity's uses, else its item's (Arcane Ward's hit points) */
function poolOf(run: ActionRun): { left: number, spend(n: number): Promise<unknown> } | undefined {
  const document = run.found.document as { item?: Item.Implementation, system?: { uses?: { value?: number, spent?: number, max?: unknown } } };
  const item = document instanceof Item ? document : document.item ?? (run.found.document instanceof ActiveEffect && run.found.document.parent instanceof Item ? run.found.document.parent : undefined);
  const uses = usesOf(item);
  return uses ? { left: uses.value, spend: n => uses.spend(n) } : undefined;
}

/**
 * `{ type: "transfer", to, amount?, keep?, damageType? }` at `damaging`: some of the damage the target is about to take goes
 * elsewhere. `to`: "origin" (the effect's origin: Warding Bond's caster), "self" (the rule's holder), a token uuid, or "pool" (the
 * entry's activity's or item's uses: Arcane Ward). `amount`: "all" (default), "half" (rounded down: the target keeps
 * the larger half) or a formula, at most the damage. `keep`: the target still takes it all (Warding Bond's "you take
 * the same amount"). `damageType`: the type the other creature takes it as ("none": in full, no resistance); else the
 * target's damage types in proportion, through the other creature's own resistances.
 */
async function transferAction(run: ActionRun) {
  const workflow = run.context.workflow;
  const target = run.context.target;
  const action = run.action as { to?: string, amount?: string | number, keep?: boolean, damageType?: string };
  const spec = { to: action.to, amount: action.amount, keep: action.keep, type: action.damageType };
  if ((!workflow && !run.context.damageChanges) || !target?.uuid) return;
  if (run.eventId !== "damaging") {
    console.warn(`midi-qol | entry ${run.found.entry.id}: transfer at ${run.eventId} (damaging only)`);
    return;
  }
  const applied = ((run.context.event?.damage as { applied?: Record<string, number> } | undefined)?.applied) ?? {};
  const byType = Object.entries(applied).filter(([type, value]) => !NOT_DAMAGE.has(type) && value > 0);
  const total = byType.reduce((sum, [, value]) => sum + value, 0);
  if (total <= 0) return;
  let moved = total;
  if (spec.amount === "half") moved = Math.floor(total / 2);
  else if (spec.amount !== undefined && spec.amount !== "all") {
    const roll = await new Roll(String(spec.amount), run.conditionData).evaluate();
    moved = Math.max(0, Math.min(total, Math.floor(roll.total ?? 0)));
  }
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const to = spec.to ?? "origin";
  if (to === "pool") {
    const pool = poolOf(run);
    if (!pool) return;
    moved = Math.min(moved, pool.left);
    if (moved <= 0) return;
    await pool.spend(moved);
  } else {
    const holder = to === "self" ? run.found.actor
      : to === "origin" && run.found.document instanceof ActiveEffect ? effectSourceActor(run.found.document) : undefined;
    const other = holder ? tokenOfActor(holder, target.parent) : to === "origin" || to === "self" ? undefined : fromUuidSync(to, { strict: false });
    if (!(other instanceof TokenDocument) || moved <= 0) return;
    // The other creature's share: one type, or the target's types in proportion
    const type = chosenOr(run, spec.type);
    const detail = typeof type === "string" && type ? [{ type, value: moved, properties: new Set<string>() }]
      : byType.map(([type, value], i) => ({ type, value: i === 0 ? moved - byType.slice(1).reduce((n, [, v]) => n + Math.floor(v * moved / total), 0) : Math.floor(value * moved / total), properties: new Set<string>() }));
    await applyTokenDamage(detail, moved, new Set([other as TokenDocument.Implementation]), undefined, new Set(), { forceApply: true, label: "defaultDamage", existingDamage: [], superSavers: new Set(), semiSuperSavers: new Set(),
      sourceActor: target.actor, damageChain: run.context.damageChain });
  }
  if (!spec.keep) addTargetDamageChange(run, target.uuid, "flatReduction", { label, amount: -moved });
}

export function registerRedirection() {
  registerRequestHandler(CHOOSE_TARGET_REQUEST, async (data: ChooseData, request: IncomingRequest) => {
    const picked = await answerForm(chooseTargetForm(data), request);
    return typeof picked === "string" ? picked : (picked as { target?: string } | null)?.target;
  });
  registerAction("transfer", transferAction);
  registerAction("retarget", retargetAction);
  registerAction("counter", counterAction);
}
