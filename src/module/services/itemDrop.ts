import { MODULE_ID } from "../../midi-qol.js";
import { defineService, get, register, reportServiceProblem } from "../api/services.js";
import { updateDocument } from "../GMAction.js";
import { chosenOr, registerAction, type ActionRun } from "../lib/entries/engine.js";
import { actorsFor } from "../lib/entries/useEvents.js";
import { tokenFor } from "../lib/tokenResolver.js";
import { clearHand, handsOf, MAIN, OFF } from "./hands.js";

/*
 * Dropping items: what a creature lets go of (Command's Drop, Fear). The single service `itemDrop` puts them down:
 * midi's own provider unequips them; a module puts them on the ground instead (Midi QOL World: a pile or ground item
 * where the creature stands), calling letGo for what it can't place. Either way their hands empty (dropItems).
 * The rule action: { "type": "drop", "what": "@choices.<id>" | [item uuids], "to": "target" }; only items the
 * creature has are dropped.
 */

export interface ItemDropHolder { actor: Actor.Implementation, token?: TokenDocument.Implementation }
export interface ItemDropProvider {
  /** The holder's items let go of; true when done */
  drop(items: Item.Implementation[], holder: ItemDropHolder): Promise<boolean>;
}

declare module "../api/services.js" {
  interface MidiServices { itemDrop: ItemDropProvider }
}

/** The items' hands emptied in the creature's stored hand sets (one seeded from equipment follows the unequip or removal) */
async function outOfHand(actor: Actor.Implementation, ids: Set<string>): Promise<void> {
  if (!actor.getFlag(MODULE_ID, "hands")) return;
  let hands = handsOf(actor);
  let changed = false;
  hands.sets.forEach((_, index) => {
    for (let held = hands.sets[index]; [MAIN, OFF].some(h => held[h] && ids.has(held[h]!)); held = hands.sets[index]) {
      hands = clearHand(actor, hands, index, held[MAIN] && ids.has(held[MAIN]!) ? MAIN : OFF);
      changed = true;
    }
  });
  if (!changed) return;
  await updateDocument(actor, { [`flags.${MODULE_ID}.hands`]: { sets: hands.sets, active: hands.active, thrown: hands.thrown ?? [] } });
  Hooks.callAll("midi-qol.handsChanged", actor, hands);
}

/** midi's own drop: unequipped (the creature keeps them) */
export async function letGo(items: Item.Implementation[], { actor }: ItemDropHolder): Promise<boolean> {
  const own = items.filter(item => item.parent === actor);
  for (const item of own)
    if ((item.system as { equipped?: boolean }).equipped) await updateDocument(item, { "system.equipped": false });
  return own.length > 0;
}

/** The items dropped by the active provider (midi's: let go of), then out of the creature's hands whichever dropped them */
export async function dropItems(items: Item.Implementation[], holder: ItemDropHolder): Promise<boolean> {
  const own = items.filter(item => item.parent === holder.actor);
  if (!own.length) return false;
  let dropped: boolean;
  try { dropped = await (get<ItemDropProvider>("itemDrop") ?? { drop: letGo }).drop(own, holder); }
  catch (err) { reportServiceProblem("itemDrop", "active provider", "drop() failed", err); dropped = await letGo(own, holder); }
  if (dropped) await outOfHand(holder.actor, new Set(own.map(item => item.id!)));
  return dropped;
}

/** `{ type: "drop", what, to? }`: the subjects' items named by `what` (a choice's answer, "@choices.<id>", or item uuids) dropped through the itemDrop service (midi: unequipped; Midi QOL World: on the ground where the creature stands) and out of their hands (Command's Drop, Fear) */
async function dropAction(run: ActionRun) {
  const what = chosenOr(run, run.action.what);
  const uuids = (Array.isArray(what) ? what : typeof what === "string" && what ? [what] : []).filter((u): u is string => typeof u === "string");
  let dropped = false;
  for (const actor of actorsFor(run.action.to, run, "target")) {
    if (!actor) continue;
    const items = uuids.map(uuid => fromUuidSync(uuid)).filter((item): item is Item.Implementation => item instanceof Item && item.parent === actor);
    if (items.length && await dropItems(items, { actor, token: tokenFor(actor) ?? undefined })) dropped = true;
  }
  return { success: dropped };
}

export function registerItemDrop() {
  defineService<ItemDropProvider>("itemDrop", { kind: "single", label: "midi-qol.Services.Name.itemDrop", description: "midi-qol.Services.About.itemDrop" });
  register<ItemDropProvider>("itemDrop", "midi-qol", { drop: letGo }, { priority: 0 });
  registerAction("drop", dropAction, { label: "midi-qol.Entries.Action.drop" });
}

export const itemDropApi = { drop: dropItems, letGo };
