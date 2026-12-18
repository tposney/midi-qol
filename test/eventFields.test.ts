import { describe, expect, it } from "vitest";
import { MIDI_EVENTS } from "../src/module/lib/entries/eventVocabulary.js";
import { MIDI_EVENT_FIELDS } from "../src/module/lib/entries/eventFields.js";
import { migrateEntry, migrateNames, names } from "../tools/entryNames.mjs";

type Entry = Record<string, unknown> & { do: Record<string, unknown>[] };
const migrated = (entry: Entry): Entry => { const copy = structuredClone(entry); migrateEntry(copy); return copy; };

describe("what each event gives its rules", () => {
  it("every event midi lists says who its source and target are", () => {
    expect(Object.keys(MIDI_EVENTS).filter(id => !MIDI_EVENT_FIELDS[id])).toEqual([]);
  });
  it("names no field twice and no creature as an event field", () => {
    const creatures = ["creature", "creatureToken", "bearerToken", "actor", "token", "taker", "bearer", "target", "targetToken", "creator", "originType", "use"];
    const found = Object.entries(MIDI_EVENT_FIELDS).flatMap(([id, f]) => Object.keys(f.fields ?? {}).filter(name => creatures.includes(name)).map(name => `${id}: ${name}`));
    expect(found).toEqual([]);
  });
});

describe("stored rules to the names now (tools/entryNames.mjs)", () => {
  it("the mover is the source at the reach and movement events, the creature in an area the target", () => {
    expect(migrated({ id: "a", on: "entersReach", if: "creature.isAlly && target.distance <= 5", do: [{ type: "damage", to: "creature" }] }))
      .toMatchObject({ if: "source.isAlly && source.distance <= 5", do: [{ to: "source" }] });
    expect(migrated({ id: "b", on: "area.entered", if: "!creature.isSelf", do: [{ type: "effect", to: "creature" }] }))
      .toMatchObject({ if: "!target.isSelf", do: [{ to: "target" }] });
  });
  it("a near rule's creature is `near` in conditions and its event's role in words", () => {
    expect(migrated({ id: "c", on: "attacked", who: { is: "near", within: 5, filter: "creature?.actor?.uuid !== self.actor?.uuid && near.ally" }, do: [{ type: "modifier", to: "creature" }] }))
      .toMatchObject({ who: { filter: "near?.actor?.uuid !== self.actor?.uuid && near.isAlly" }, do: [{ to: "target" }] });
  });
  it("a condition's source with no use was the rule's own creature", () => {
    expect(migrated({ id: "d", on: "turnStart", if: "source.attributes.hp.value < 10", do: [] })).toMatchObject({ if: "self.attributes.hp.value < 10" });
    expect(migrated({ id: "e", on: "use.hit", if: "source.isSelf", do: [] })).toMatchObject({ if: "source.isSelf" });
  });
  it("event fields that were creatures become them, once (not renamed again by the role pass)", () => {
    expect(migrated({ id: "f", on: "gainsCondition", if: "isA(event.creator, 'undead') && event.originType === 'fiend'", do: [] }))
      .toMatchObject({ if: "isA(source, 'undead') && source.details.type.value === 'fiend'" });
    expect(migrated({ id: "g", on: "reactionOffers", if: "reaction === 'isHit' && event.creatureToken", do: [] }))
      .toMatchObject({ if: "event.reaction === 'isHit' && source.token" });
  });
  it("renamed fields and tags", () => {
    expect(migrated({ id: "h", on: "hit", if: "event.attackTotal > 15 && tags.target.conditions.has('prone') && tags.use.damage && tags.use.damageTypes.size", do: [] }))
      .toMatchObject({ if: "event.total > 15 && tags.target.statuses.has('prone') && tags.use.hasDamage && tags.use.damageTypes.size" });
  });
});

describe("condition data names (tools/entryNames.mjs step 4)", () => {
  it("the old top-level names become the creatures' and the event's, and a second run changes nothing", () => {
    const old = "isConcentrationCheck && ['undead'].includes(raceOrType) && actor.kinds.has('elf') && !!actor.economy?.used?.action && combatTime > 1 && targetUuid !== x";
    const now = names(old);
    expect(now).toBe("['concentration'].includes(event.kind) && ['undead'].includes(target.raceOrType) && source.kinds.has('elf') && !!self.economy?.used?.action && (combat ? combat.round + combat.turn / 100 : 0) > 1 && target.uuid !== x");
    expect(names(now)).toBe(now);
  });
  it("leaves properties, quoted words, formula references and helper calls", () => {
    for (const text of ["workflow.targetUuid", "'raceOrType'", "@choices.drop", "@targetUuid", "canSee(source, target)", "typeof canSee === 'function'", "{ targetId: 1 }"]) expect(names(text)).toBe(text);
  });
  it("damaged's event.hp is event.hpLost; droppedToZero's is not", () => {
    expect(names("event.hp > 5", ["damaged"])).toBe("event.hpLost > 5");
    expect(names("event.hp.after <= 0", ["droppedToZero"])).toBe("event.hp.after <= 0");
  });
  it("an item's own condition fields and its effects' midi condition flags, not its descriptions or macros", () => {
    const item = { system: { description: { value: "kinds of creatures" }, activities: { a: { useConditionText: "typeOrRace === 'humanoid'" } } },
      flags: { "dae": { macro: { command: "if (targetUuid) return" } } },
      effects: [{ changes: [{ key: "flags.midi-qol.advantage.attack.all", value: "fromUuidSync(targetUuid)?.actor?.statuses?.has('grappled')" }, { key: "system.bonuses.mwak.damage", value: "1d4" }] }] };
    migrateNames(item);
    expect(item.system.activities.a.useConditionText).toBe("target.typeOrRace === 'humanoid'");
    expect(item.effects[0].changes[0].value).toBe("fromUuidSync(target.uuid)?.actor?.statuses?.has('grappled')");
    expect(item.system.description.value).toBe("kinds of creatures");
    expect(item.flags.dae.macro.command).toBe("if (targetUuid) return");
  });
  it("second pass: w, use.workflow and riderStatuses; the reach and move events; feet moved; who owner / bearer", () => {
    expect(names("w.item?.name === 'x' && !!use.workflow?.isCritical && @use.workflow.x")).toBe("workflow.item?.name === 'x' && !!workflow?.isCritical && @workflow.x");
    expect(names("targets.some(w => w.isAlly)")).toBe("targets.some(w => w.isAlly)");
    expect(names("riderStatuses.prone || riderStatuses['stunned']")).toBe("tags.use.statuses.has('prone') || tags.use.statuses.has('stunned')");
    expect(names("event.cause === 'leavesReach'")).toBe("event.cause === 'reachLeft'");
    expect(names("event.distance > 10", ["moved"])).toBe("event.travelled > 10");
    expect(names("target.distance <= 5", ["moved"])).toBe("target.distance <= 5");
    const doc = { flags: { "midi-qol": { entries: [
      { id: "a", on: ["entersReach", "moved"], who: { is: "bearer" }, if: "event.distance > 5", do: [] },
      { id: "b", on: "leavesReach", who: [{ is: "owner" }, { is: "near", within: 5, of: "bearer" }], do: [] }] } } };
    migrateNames(doc);
    expect(doc.flags["midi-qol"].entries[0]).toMatchObject({ on: ["reachEntered", "moves"], who: { is: "self" }, if: "event.travelled > 5" });
    expect(doc.flags["midi-qol"].entries[1]).toMatchObject({ on: "reachLeft", who: [{ is: "self" }, { is: "near", within: 5, of: "self" }] });
    const again = structuredClone(doc);
    migrateNames(again);
    expect(again).toEqual(doc);
  });
});
