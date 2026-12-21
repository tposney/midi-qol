import { describe, expect, it } from "vitest";
import { migratePlayersSee, stricterAttackVisibility } from "../src/module/lib/playersSeeMigration.js";
import { dcWithheldFromRolls, npcSaveMessagesPublic, playersSeeRule, saveDetailRule, type PlayersSeeSettings, type RevealFacts, type RuleSubject } from "../src/module/lib/playersSeeRules.js";

/*
 * The What players see split: for every combination of the old settings and dnd5e's visibility settings, the rules on
 * the migrated settings give every viewer what the old rules gave (as midi's card and the reveal policy applied them,
 * transcribed below), except the one change the migration documents.
 */
const HITS = ["none", "all", "whisper", "gmOnly"];
const SAVES = ["none", "allNoRoll", "all", "allShow", "whisper", "gmOnly"];
const CARDS = ["none", "playerresults", "playerbuttons", "npcplayerresults", "npcplayerbuttons"];
const ATTACK = ["all", "hideAC", "none"];
const CHALLENGE = ["all", "player", "none"];
const SUBJECTS: RuleSubject[] = ["challenge", "saveResult", "hitResult", "ac", "hitTargets", "resistances", "hpState"];

const FACTS: RevealFacts[] = [];
for (let bits = 0; bits < 16; bits++)
  FACTS.push({ isGM: false, ownsCaster: !!(bits & 1), ownsTarget: !!(bits & 2), casterIsPlayer: !!(bits & 4), targetIsPlayer: !!(bits & 8) });

interface Old { hit: string, saves: string, card: string, attack: string, challenge: string }

/** The rules before the split */
function oldRule(o: Old, subject: RuleSubject, f: RevealFacts): boolean {
  const toPlayers = o.challenge === "all" || (o.challenge === "player" && !!f.casterIsPlayer);
  const hitsShown = !["whisper", "gmOnly"].includes(o.hit) && o.attack !== "none";
  const damage = o.card !== "none" && (f.targetIsPlayer || o.card.startsWith("npc"));
  switch (subject) {
    case "challenge": return !!f.ownsCaster || toPlayers;
    case "saveResult":
      if (["whisper", "gmOnly"].includes(o.saves)) return false;
      return f.targetIsPlayer ? o.challenge !== "none" : !!f.ownsCaster || toPlayers;
    case "hitResult": return hitsShown;
    case "ac": return !!f.ownsTarget || (hitsShown && o.attack === "all");
    case "hitTargets": return o.hit !== "gmOnly";
    case "resistances": case "hpState": return !!f.ownsTarget || damage;
  }
}
const oldDetail = (o: Old, targetIsPlayer: boolean) => targetIsPlayer || o.saves === "allShow" ? "dice" : o.saves === "allNoRoll" ? "outcome" : "total";

function migrated(o: Old): PlayersSeeSettings {
  const values = { autoCheckHit: o.hit, autoCheckSaves: o.saves, playerDamageCard: o.card };
  const m = migratePlayersSee(values);
  const after = { hitResults: "all", saveResults: "total", playerDamageButtons: false, ...values, ...m.values } as Record<string, any>;
  return { ...after, attackRollVisibility: o.attack, challengeVisibility: o.challenge } as PlayersSeeSettings;
}

function* combinations(): Generator<Old> {
  for (const hit of HITS) for (const saves of SAVES) for (const card of CARDS) for (const attack of ATTACK) for (const challenge of CHALLENGE)
    yield { hit, saves, card, attack, challenge };
}

describe("What players see: migration", () => {
  it("every viewer sees what they saw, for every combination", () => {
    const differences: string[] = [];
    for (const o of combinations()) {
      const s = migrated(o);
      for (const subject of SUBJECTS) for (const f of FACTS)
        if (oldRule(o, subject, f) !== playersSeeRule(s, subject, f)) differences.push(`${JSON.stringify(o)} ${subject} ${JSON.stringify(f)}`);
      for (const player of [true, false])
        if (!["whisper", "gmOnly"].includes(o.saves) && oldDetail(o, player) !== saveDetailRule(s, player)) differences.push(`${JSON.stringify(o)} detail ${player}`);
      expect(playersSeeRule(s, "hitResult", { isGM: true })).toBe(true);
    }
    expect(differences.slice(0, 5)).toEqual([]);
  });

  it("the automation is kept: hits and saves checked when they were", () => {
    for (const o of combinations()) {
      const s = migrated(o);
      expect(s.autoCheckHit === "none").toBe(o.hit === "none");
      expect(s.autoCheckSaves === "none").toBe(o.saves === "none");
      expect(["none", "all"]).toContain(s.autoCheckHit);
      expect(["none", "all"]).toContain(s.autoCheckSaves);
    }
  });

  it("the player damage card keeps whose damage it shows, and its buttons", () => {
    for (const card of CARDS) {
      const s = migrated({ hit: "all", saves: "all", card, attack: "all", challenge: "all" });
      expect(s.playerDamageButtons).toBe(card.endsWith("buttons"));
      expect(s.playerDamageCard).toBe(card.replace("buttons", "results"));
    }
  });

  it("NPC save messages are public only where they were (all see the rolls)", () => {
    for (const o of combinations()) expect(npcSaveMessagesPublic(migrated(o))).toBe(o.saves === "allShow");
  });

  it("the one change: the DC is kept out of roll dialogs for gmOnly as well as whisper", () => {
    for (const o of combinations()) expect(dcWithheldFromRolls(migrated(o))).toBe(["whisper", "gmOnly"].includes(o.saves));
  });

  it("dnd5e's settings are never changed: the stricter of midi's and dnd5e's applies", () => {
    for (const o of combinations()) {
      const m = migratePlayersSee({ autoCheckHit: o.hit, autoCheckSaves: o.saves, playerDamageCard: o.card });
      expect(Object.keys(m.values).filter(k => k.startsWith("dnd5e"))).toEqual([]);
      for (const attack of ATTACK) {
        const s = { ...migrated(o), attackRollVisibility: attack };
        if (attack === "none") expect(playersSeeRule(s, "hitResult", FACTS[0])).toBe(false);
        if (attack !== "all") expect(playersSeeRule(s, "ac", FACTS[0])).toBe(false);
      }
    }
    expect(stricterAttackVisibility("hideAC", "none")).toBe("none");
  });

  it("running it again changes nothing", () => {
    for (const o of combinations()) {
      const values: Record<string, unknown> = { autoCheckHit: o.hit, autoCheckSaves: o.saves, playerDamageCard: o.card };
      const first = migratePlayersSee(values);
      const again = migratePlayersSee({ ...values, ...first.values });
      expect(again.values).toEqual({});
      expect(again.changes).toEqual([]);
    }
  });

  it("a value written later in the old form (another module) is converted the same way; one in the new form is kept", () => {
    expect(migratePlayersSee({ autoCheckHit: "all", autoCheckSaves: "all", saveResults: "dice", hitResults: "hideAC" }).values).toEqual({});
    expect(migratePlayersSee({ autoCheckSaves: "whisper", saveResults: "dice" }).values).toEqual({ autoCheckSaves: "all", saveResults: "gm" });
  });

  it("lists each change for the GM's notice", () => {
    const m = migratePlayersSee({ autoCheckHit: "gmOnly", autoCheckSaves: "allShow", playerDamageCard: "npcplayerbuttons" });
    expect(m.changes).toEqual([
      ["autoCheckHit", "gmOnly", "all"], ["hitResults", "", "hideTargets"],
      ["autoCheckSaves", "allShow", "all"], ["saveResults", "", "dice"],
      ["playerDamageCard", "npcplayerbuttons", "npcplayerresults"], ["playerDamageButtons", "", "true"]
    ]);
  });
});
