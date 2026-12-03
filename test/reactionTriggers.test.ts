import { describe, expect, it } from "vitest";
import { currentReactionCondition, REACTION_TRIGGERS, reactionEventTable, reactionLabelOf, reactionLabels, reactionStepTable, reactionTrigger, reactionTypeTable } from "../src/module/steps/reactionTriggers.js";

// The four lists as they stood before they were read from one table (2026-12-03), less reactionhit, a second name
// for a hit that nothing raised (now an alias), and with the save-failed label spelled isSaveFailure as the macro pass
// and the special duration are (isSaveFail still understood in a condition)
describe("the reaction trigger table", () => {
  it("gives the types with their prompt and label, as utils.ts reactionTypes listed them", () => {
    expect(reactionTypeTable()).toEqual({
      "reaction": { prompt: "midi-qol.reactionFlavorHit", triggerLabel: "isHit" },
      "reactiontargeted": { prompt: "midi-qol.reactionFlavorTargeted", triggerLabel: "isTargeted" },
      "reactionmissed": { prompt: "midi-qol.reactionFlavorMiss", triggerLabel: "isMissed" },
      "reactioncritical": { prompt: "midi-qol.reactionFlavorCrit", triggerLabel: "isCrit" },
      "reactionfumble": { prompt: "midi-qol.reactionFlavorFumble", triggerLabel: "isFumble" },
      "reactionheal": { prompt: "midi-qol.reactionFlavorHeal", triggerLabel: "isHealed" },
      "reactiondamage": { prompt: "midi-qol.reactionFlavorDamage", triggerLabel: "isDamaged" },
      "reactionpreattack": { prompt: "midi-qol.reactionFlavorPreAttack", triggerLabel: "preAttack" },
      "reactionattacked": { prompt: "midi-qol.reactionFlavorAttacked", triggerLabel: "isAttacked" },
      "reactionsave": { prompt: "midi-qol.reactionFlavorSave", triggerLabel: "isSave" },
      "reactionsavefail": { prompt: "midi-qol.reactionFlavorSaveFail", triggerLabel: "isSaveFailure" },
      "reactionsavesuccess": { prompt: "midi-qol.reactionFlavorSaveSuccess", triggerLabel: "isSaveSuccess" },
      "reactionmoved": { prompt: "midi-qol.reactionFlavorMoved", triggerLabel: "isMoved" },
      "reactionopportunity": { prompt: "midi-qol.reactionFlavorOpportunity", triggerLabel: "isOpportunity" },
      "reactioncast": { prompt: "midi-qol.reactionFlavorCast", triggerLabel: "isCast" }
    });
    expect(Object.keys(reactionTypeTable())).toEqual(REACTION_TRIGGERS.map(t => t.type));
  });

  it("gives the inline steps in their order, as steps.ts REACTION_STEPS listed them", () => {
    expect(Object.entries(reactionStepTable())).toEqual([
      ["reactionpreattack", "midi-qol.reaction.preAttack"], ["reactionattacked", "midi-qol.reaction.attacked"], ["reaction", "midi-qol.reaction.hit"],
      ["reactionmissed", "midi-qol.reaction.missed"], ["reactiondamage", "midi-qol.reaction.damaged"], ["reactionheal", "midi-qol.reaction.healed"],
      ["reactionsave", "midi-qol.reaction.save"], ["reactionsavesuccess", "midi-qol.reaction.saveSuccess"], ["reactionsavefail", "midi-qol.reaction.saveFail"],
      ["reactioncast", "midi-qol.reaction.cast"]
    ]);
  });

  it("gives the rule event of each (a critical and a fumble have none: the hit and missed events carry them)", () => {
    expect(reactionEventTable()).toEqual({
      reactionattacked: "attacked", reaction: "hit", reactionmissed: "missed",
      reactionsave: "saveRequested", reactionsavefail: "saveFailed", reactionsavesuccess: "saveSucceeded", reactiondamage: "damaging", reactionheal: "healing"
    });
  });

  it("gives the labels a condition is offered, as conditionVocabulary.ts listed them; every label is a trigger's", () => {
    expect(reactionLabels()).toEqual(["isHit", "isMissed", "isCrit", "isFumble", "isAttacked", "preAttack", "isTargeted", "isDamaged", "isHealed",
      "isSave", "isSaveFailure", "isSaveSuccess", "isMoved", "isOpportunity", "isCast"]);
    const labels = new Set(REACTION_TRIGGERS.map(t => t.label));
    for (const label of reactionLabels()) expect(labels.has(label)).toBe(true);
  });

  it("every trigger is raised; three only for a reaction that names them", () => {
    expect(REACTION_TRIGGERS.filter(t => t.named).map(t => t.label)).toEqual(["isTargeted", "isCrit", "isFumble"]);
  });

  it("still understands the dropped second name for a hit; a type it doesn't know reads as itself", () => {
    expect(reactionTrigger("reactionhit")).toBe(reactionTrigger("reaction"));
    expect(reactionLabelOf("reactionhit")).toBe("isHit");
    expect(reactionLabelOf("my-module.shoved")).toBe("my-module.shoved");
    expect(reactionTrigger("my-module.shoved")).toBeUndefined();
  });

  it("makes a condition's old label spelling current, only as a quoted string", () => {
    expect(currentReactionCondition(`reaction === "isSaveFail" && target.hp > 0`)).toEqual({ condition: `reaction === "isSaveFailure" && target.hp > 0`, replaced: ["isSaveFail"] });
    expect(currentReactionCondition(`['isSaveFail', 'isHit'].includes(reaction)`).condition).toBe(`['isSaveFailure', 'isHit'].includes(reaction)`);
    expect(currentReactionCondition(`reaction === "isSaveFailure"`)).toEqual({ condition: `reaction === "isSaveFailure"`, replaced: [] });
    expect(currentReactionCondition(`flags.isSaveFail > 0`).replaced).toEqual([]);
  });
});
