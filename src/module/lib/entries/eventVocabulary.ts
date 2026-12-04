import type { EventWording } from "./engine.js";

/*
 * midi's events as the editor lists them: their group in the trigger picker, in order, and what each is about. Their
 * words are lang keys by id: midi-qol.Event.<id>.label ("Is hit"), .sentence ("{s} is hit"), .step ("on a hit").
 *
 * Pure: no Foundry.
 */

const use: EventWording = { group: "use", about: "use" };
const rolls: EventWording = { group: "rolls" };
const happens: EventWording = { group: "happens" };
const does: EventWording = { group: "does" };
const time: EventWording = { group: "time" };
const effectTime: EventWording = { group: "time", only: "effect" };
/** An area's events: for the rules of the activity that placed it */
const area: EventWording = { group: "happens", only: "activity" };

export const MIDI_EVENTS: Readonly<Record<string, EventWording>> = {
  "use.configure": use, "use.targeted": use, "use.attack": use, "use.hit": use, "use.missed": use, "use.damageRoll": use,
  "use.damageRolled": use, "use.saves": use, "use.effects": use, "use.end": use,
  // A use's own steps, not offered as triggers
  "use.completed": { about: "use" }, "use.target.hit": { about: "use" }, "use.target.missed": { about: "use" },
  "use.target.saveFailed": { about: "use" }, "use.target.saveSucceeded": { about: "use" }, "use.target.each": { about: "use" },
  "roll.preRoll": rolls, "roll.preResult": rolls, "roll.postResult": rolls,
  targeted: happens, attacked: happens, hit: happens, missed: happens, damaging: happens, damaged: happens, healing: happens,
  bloodied: happens, droppedToZero: happens, dies: happens, saveRequested: happens, saveFailed: happens, saveSucceeded: happens,
  attacks: does, casts: does, dealsDamage: does,
  turnStart: time, turnEnd: time, originTurnStart: effectTime, originTurnEnd: effectTime, roundStart: time, ended: effectTime,
  "area.entered": area, "area.left": area, "area.turnStart": area, "area.turnEnd": area,
  action: { group: "other" }, reactionOffers: { group: "other" }, cover: { group: "other", about: "use" }, perception: { group: "other", about: "use" }
};
