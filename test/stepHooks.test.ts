import { afterEach, describe, expect, it } from "vitest";
import { compatibilityWarnings } from "./setup.js";
import { stepHookUntil, warnCompletionHook, warnStepHooks } from "../src/module/steps/stepHooks.js";

// Stage J: the step hooks are deprecated; a warning only when something listens, with the release each goes in
describe("step hook deprecation", () => {
  afterEach(() => { compatibilityWarnings.length = 0; });

  it("a hook an installed module uses goes in 14.24.0, the others in 14.21.0", () => {
    expect(stepHookUntil("postCleanup")).toBe("14.24.0");
    expect(stepHookUntil("preRollTable")).toBe("14.21.0");
    expect(stepHookUntil("postRollFinished")).toBe("14.21.0");
    expect(stepHookUntil("postRollFinished", true)).toBe("14.24.0");
  });

  it("nothing listening: no warning", () => {
    warnStepHooks("preChoices", ["Item.x"], () => false);
    expect(compatibilityWarnings).toEqual([]);
  });

  it("warns once per hook listened to, naming the point; a hook narrowed to an item counts", () => {
    warnStepHooks("postChoices", ["Item.x"], hook => hook === "midi-qol.postChoices.Item.x");
    warnStepHooks("postChoices", ["Item.x"], hook => hook === "midi-qol.postChoices.Item.x");
    expect(compatibilityWarnings).toHaveLength(1);
    expect(compatibilityWarnings[0].message).toContain("midi-qol.postChoices");
    expect(compatibilityWarnings[0].message).toContain("use.postChoices");
    expect(compatibilityWarnings[0].options).toMatchObject({ since: "14.20.0", until: "14.21.0" });
  });

  it("the premades form is warned about on its own", () => {
    warnStepHooks("postNoAction", [], hook => hook === "midi-qol.premades.postNoAction");
    expect(compatibilityWarnings.map(w => (w.options as { until?: string } | undefined)?.until)).toEqual(["14.24.0"]);
  });

  it("the completion hooks name the fact that replaces them and go in 14.24.0", () => {
    warnCompletionHook("rollComplete", ["Item.x"], () => false);
    expect(compatibilityWarnings).toEqual([]);
    warnCompletionHook("rollComplete", ["Item.x"], hook => hook === "midi-qol.RollComplete.Item.x");
    warnCompletionHook("attackRollComplete", [], () => true);
    expect(compatibilityWarnings.map(w => w.message.includes("use.completed") || w.message.includes("use.attackRolled"))).toEqual([true, true]);
    // The point is what replaces the hook like for like (waited for); it is named first
    expect(compatibilityWarnings[0].message).toContain("use.rollComplete");
    expect(compatibilityWarnings[0].message.indexOf("use.rollComplete")).toBeLessThan(compatibilityWarnings[0].message.indexOf("use.completed"));
    expect(compatibilityWarnings[0].options).toMatchObject({ since: "14.20.0", until: "14.24.0" });
  });
});
