import { addCardNote } from "../../lib/cardNotes.js";
import { usageLevel } from "../../lib/usage.js";
import { configLabel } from "../../utils.js";
import { bonusSession, type BonusSession } from "./session.js";
import { bonusRollData } from "./optionalFlags.js";
import type { Workflow } from "../../Workflow.js";
import { defaultScaling, shownFormula, type OfferedBonus } from "./service.js";

/*
 * The bonuses a use's roll took, as a note on the roll's section of the use card: one line each, a spell with the
 * level it was cast at (Bless, 1st Level: +1d4). One note per roll, rewritten as later phases add to it. An attack's or
 * save's is at the head of its section; a damage roll's follows the card's damage sections.
 */

type Slot = { level?: number };

/** The level a spell bonus was cast at: the prompt's level, else the slot its cost spends, else the spell's own */
function castLevel(bonus: OfferedBonus, actor: Actor.Implementation): number | undefined {
  if (!bonus.spell) return undefined;
  if ((bonus.scaling || bonus.usage) && bonus.selection?.scaling !== undefined) return bonus.selection.scaling;
  if (bonus.usage) return usageLevel(bonus.usage);
  const slot = Object.keys(bonus.cost?.spellSlots ?? {})[0];
  const level = slot ? (actor.system as { spells?: Record<string, Slot> }).spells?.[slot]?.level : undefined;
  return level ?? bonus.spell.level;
}

/** What it added, as its formula with its level filled in */
function added(bonus: OfferedBonus, rollData: object): string {
  const effect = bonus.effect;
  if (effect.kind !== "add") return "";
  const formula = shownFormula(effect.formula, rollData, bonus.selection, defaultScaling(bonus));
  const type = effect.damageType ?? (bonus.damageTypes?.length === 1 ? bonus.damageTypes[0] : undefined);
  const sign = /^\s*[-+]/.test(formula) ? "" : "+";
  return `${sign}${formula}${type ? ` ${configLabel("damage", type)}` : ""}`;
}

function line(bonus: OfferedBonus, actor: Actor.Implementation, rollData: object): string {
  const escape = foundry.utils.escapeHTML;
  const level = castLevel(bonus, actor);
  // dnd5e's own level names: Cantrip, 1st Level...
  const levelName = level === undefined ? undefined : (CONFIG as { DND5E?: { spellLevels?: Record<number, string> } }).DND5E?.spellLevels?.[level];
  const name = `<strong>${escape(bonus.flagLabel ?? bonus.label)}</strong>${levelName ? ` (${escape(game.i18n?.localize(levelName) ?? levelName)})` : ""}`;
  const amount = added(bonus, rollData);
  return `<p>${name}${amount ? `: ${escape(amount)}` : ""}</p>`;
}

/**
 * Notes the bonuses a roll took on its section of the use card
 * @param card the use card (its uuid or message); none: nothing noted
 * @param anchor the roll's section (attack, damage, saves)
 * @param session the roll's bonus session, which keeps the lines already noted for it
 * @param key the roll's key within the use
 * @param bonuses the bonuses taken now
 * @param actor the roller
 * @param rollData the data the bonuses' formulas were filled from
 */
export async function noteRollBonuses(card: string | ChatMessage.Implementation | undefined, anchor: string, session: BonusSession, key: string,
  bonuses: readonly OfferedBonus[], actor: Actor.Implementation, rollData: object): Promise<void> {
  if (!card || !bonuses.length) return;
  session.noted.push(...bonuses.map(bonus => line(bonus, actor, rollData)));
  // A damage roll's bonuses are a footnote to the use's damage: after its damage, other damage and bonus damage sections
  const place = anchor === "damage" ? { anchor: "bonusDamage", position: "after" } : { anchor, position: "prepend" };
  await addCardNote(card, session.noted.join(""), { ...place, key: `midi-qol.rollBonuses.${key}` });
}

/**
 * Notes the bonuses taken before a use's attack or damage roll (parts of it) on the use card, with that roll's others
 * @param workflow the use
 * @param kind the roll
 * @param bonuses the bonuses the roll carries
 */
export async function noteUseRollBonuses(workflow: Workflow, kind: "attack" | "damage", bonuses: readonly OfferedBonus[]): Promise<void> {
  const key = kind === "attack" ? `attackRoll:${workflow.attackRollCount}` : `damageRoll:${workflow.damageRollCount}`;
  await noteRollBonuses(workflow.itemCardUuid, kind, bonusSession(workflow, key), key, bonuses, workflow.actor, bonusRollData(workflow.rollBonusQuery(kind)));
}
