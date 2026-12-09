import { MODULE_ID } from "../../midi-qol.js";

/*
 * The answer to each question, remembered per actor (Empowered Strikes' damage type, a bonus's): the next prompt starts
 * from it; with "Choose this automatically next time" ticked (`auto`) it is used without asking, until set back to Ask
 * each time in the sheet's Toggles and choices or the hub's Choices tab. Stored on the actor as
 * `flags.midi-qol.rememberedChoices`, a list (keys hold dots and uuids), with labels for the window.
 */

export interface RememberedChoice {
  key: string;
  value: unknown;
  /** The question, as the window lists it */
  label: string;
  /** The answer, as the window lists it */
  valueLabel?: string;
  /** Used without asking (the prompt's checkbox); false: only offered first. Older entries (none) were chosen to be */
  auto?: boolean;
}

/** A remembered choice used without asking */
export const isAutoChoice = (choice: RememberedChoice | undefined): choice is RememberedChoice => !!choice && choice.auto !== false;

/** The choices used without asking (the windows that list them) */
export const autoChoices = (actor: Actor.Implementation | null | undefined) => rememberedChoices(actor).filter(isAutoChoice);

export function rememberedChoices(actor: Actor.Implementation | null | undefined): RememberedChoice[] {
  const stored = actor?.getFlag(MODULE_ID, "rememberedChoices");
  return Array.isArray(stored) ? stored.filter((c): c is RememberedChoice => !!c && typeof c.key === "string") : [];
}

export function rememberedChoice(actor: Actor.Implementation | null | undefined, key: string): RememberedChoice | undefined {
  return rememberedChoices(actor).find(c => c.key === key);
}

async function store(actor: Actor.Implementation, list: RememberedChoice[]) {
  const updates: Record<string, unknown> = { [`flags.${MODULE_ID}.rememberedChoices`]: list };
  await actor.update(updates);
}

/** Remembers the answers (one write; none when nothing changed) */
export async function rememberChoices(actor: Actor.Implementation, choices: RememberedChoice[]): Promise<void> {
  if (!choices.length || !actor.isOwner) return;
  const list = rememberedChoices(actor);
  const same = (a: RememberedChoice | undefined, b: RememberedChoice) => !!a && foundry.utils.equals(a.value, b.value) && isAutoChoice(a) === isAutoChoice(b);
  if (choices.every(choice => same(list.find(c => c.key === choice.key), choice))) return;
  const keys = new Set(choices.map(c => c.key));
  await store(actor, [...list.filter(c => !keys.has(c.key)), ...choices]);
}

export async function rememberChoice(actor: Actor.Implementation, choice: RememberedChoice): Promise<void> {
  await rememberChoices(actor, [choice]);
}

/** Ask each time again: the answer is kept, offered first */
export async function forgetChoice(actor: Actor.Implementation, key: string): Promise<void> {
  const list = rememberedChoices(actor);
  if (list.some(c => c.key === key && isAutoChoice(c))) await store(actor, list.map(c => c.key === key ? { ...c, auto: false } : c));
}

/** The key of an activity's declared choice: its item, the activity and the choice's id */
export function activityChoiceKey(activity: { id?: string | null, item?: { id?: string | null } } | undefined, choiceId: string): string {
  return `${activity?.item?.id ?? ""}.${activity?.id ?? ""}#${choiceId}`;
}

/** The key of a bonus's damage type choice */
export function bonusDamageTypeKey(bonusKey: string): string {
  return `bonus:${bonusKey}#damageType`;
}

/** The "Remember this choice" checkbox a prompt shows for a question */
export function rememberCheckbox(name: string): string {
  const label = game.i18n?.localize(`${MODULE_ID}.RememberChoice.Label`) ?? "Remember this choice";
  return `<label class="checkbox midi-qol-remember-choice"><input type="checkbox" name="${name}"> ${foundry.utils.escapeHTML(label)}</label>`;
}
