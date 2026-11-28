/*
 * "Different in some cases": what a use's chip offers to change by a rule (a `change` action, lib/entries/useChanges.ts)
 * rather than by its own fields. The rule is added with no condition, for the condition to be set.
 *
 * Pure: no Foundry.
 */

export interface ChangeOffer {
  /** Label: `midi-qol.ItemView.Sometimes.<id>` */
  id: string;
  /** The chip it is offered on: a damage part, the targets line, the basics line */
  chip: "part" | "target" | "basics";
  /** When the change can still be made */
  on: "use.configure" | "use.targeted";
  /** What the rule starts as (`die`: the damage part's die) */
  change(die?: number): Record<string, unknown>;
}

const DICE = [4, 6, 8, 10, 12];
/** The next die up, d12 at most */
export const nextDie = (die?: number): number => DICE.find(d => d > (die ?? 0)) ?? 12;

export const CHANGE_OFFERS: readonly ChangeOffer[] = [
  { id: "damageDice", chip: "part", on: "use.targeted", change: die => ({ damageDie: nextDie(die) }) },
  { id: "damageType", chip: "part", on: "use.targeted", change: () => ({ damageType: { to: "force" } }) },
  { id: "range", chip: "target", on: "use.configure", change: () => ({ range: "@value * 2" }) },
  { id: "activation", chip: "basics", on: "use.configure", change: () => ({ activation: "bonus" }) },
  { id: "duration", chip: "basics", on: "use.configure", change: () => ({ duration: "@value * 2" }) }
];

/** The offers for an open card field ("part.0", "target", "basics"; "all": every one) */
export function changeOffersFor(field: string | undefined): ChangeOffer[] {
  if (!field) return [];
  const chip = field.startsWith("part.") ? "part" : field;
  return CHANGE_OFFERS.filter(offer => field === "all" || offer.chip === chip);
}
