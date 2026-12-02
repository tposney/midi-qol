import { describe, expect, it } from "vitest";
import { actionTemplate, parseTemplate, readTemplate, templateFields } from "../src/module/lib/entries/sentenceTemplates.js";

const texts: Record<string, string> = {
  "midi-qol.Template.damage.by": "formula",
  "midi-qol.Template.damage.other": "deal {formula}[ {damageType}] damage to {to|target/self}",
  "midi-qol.Template.damage.activity": "deal the activity's damage to {to|target}",
  "midi-qol.Template.abort.other": "stop the use[: {reason}]",
  "midi-qol.Template.retarget.other": "choose again[ or lose it{orLose?}]"
};
const lang = { has: (key: string) => key in texts, say: (key: string) => texts[key] };
const read = (action: Record<string, unknown>) => {
  const pieces = actionTemplate(action, lang, field => action[field]);
  return pieces && readTemplate(pieces, field => action[field], (field, value, fallback) => value === undefined ? `<${fallback}>` : `${field}=${String(value)}`);
};

describe("sentence templates", () => {
  it("parses fields, fallbacks, flags and optional parts", () => {
    expect(parseTemplate("a {x|y}[ b {z?}] c")).toEqual([{ text: "a " }, { field: "x", fallback: "y" }, { optional: [{ text: " b " }, { field: "z", flag: true }] }, { text: " c" }]);
    expect(templateFields(parseTemplate(texts["midi-qol.Template.damage.other"]))).toEqual(["formula", "damageType", "to"]);
  });
  it("reads a field in words, a blank one by its fallback, and drops an optional part with nothing set", () => {
    expect(read({ type: "damage", formula: "2d8", damageType: "fire" })).toBe("deal formula=2d8 damageType=fire damage to <target/self>");
    expect(read({ type: "damage", formula: "2d8", to: "self" })).toBe("deal formula=2d8 damage to to=self");
    expect(read({ type: "abort" })).toBe("stop the use");
    expect(read({ type: "abort", reason: "no" })).toBe("stop the use: reason=no");
  });
  it("a flag shows its part and says nothing itself", () => {
    expect(read({ type: "retarget" })).toBe("choose again");
    expect(read({ type: "retarget", orLose: true })).toBe("choose again or lose it");
  });
  it("picks the template its `by` field's value names, else the type's own", () => {
    expect(read({ type: "damage", formula: "activity" })).toBe("deal the activity's damage to <target>");
    // a value that happens to be "by" or "other" is not a variant of its own
    expect(read({ type: "damage", formula: "by" })).toBe("deal formula=by damage to <target/self>");
  });
  it("parts in brackets nest; a {field!} part shows while its field is blank", () => {
    const pieces = parseTemplate("save[ ({damage}[ {damageType}] damage)]");
    const say = (action: Record<string, unknown>) => readTemplate(pieces, f => action[f], (f, v) => String(v));
    expect(say({})).toBe("save");
    expect(say({ damage: "2d6" })).toBe("save (2d6 damage)");
    expect(say({ damage: "2d6", damageType: "fire" })).toBe("save (2d6 fire damage)");
    const either = parseTemplate("[the use fails{for!}][no effect on {for}]");
    expect(readTemplate(either, () => undefined, (f, v) => String(v))).toBe("the use fails");
    expect(readTemplate(either, () => ["self"], (f, v) => String(v))).toBe("no effect on self");
    expect(templateFields(either)).toEqual(["for"]);
  });
  it("`by` lists choices: a field's value, a default for a blank one, a field that is set; the first naming a template wins", () => {
    const t: Record<string, string> = { "midi-qol.Template.move.by": "place,pull?,name|none", "midi-qol.Template.move.inside": "inside", "midi-qol.Template.move.pull": "pull {pull}",
      "midi-qol.Template.move.none": "nothing named", "midi-qol.Template.move.other": "push", "midi-qol.Template.flag.by": "on", "midi-qol.Template.flag.false": "off", "midi-qol.Template.flag.other": "unset" };
    const l = { has: (key: string) => key in t, say: (key: string) => t[key] };
    const pick = (action: Record<string, unknown>) => readTemplate(actionTemplate(action, l, f => action[f])!, f => action[f], (f, v) => String(v));
    expect(pick({ type: "move", place: "inside", pull: 10 })).toBe("inside");
    expect(pick({ type: "move", place: "elsewhere", pull: 10 })).toBe("pull 10");
    expect(pick({ type: "move" })).toBe("nothing named");
    expect(pick({ type: "move", name: "x" })).toBe("push");
    // The action's own variants, where the language gives none; field=value picks only for that value
    const own: Record<string, string> = { "midi-qol.Template.damage.activity": "the activity's damage", "midi-qol.Template.damage.other": "deal {formula}" };
    const ol = { has: (key: string) => key in own, say: (key: string) => own[key] };
    const say = (action: Record<string, unknown>) => readTemplate(actionTemplate(action, ol, f => action[f], "formula=activity")!, f => action[f], (f, v) => String(v));
    expect(say({ type: "damage", formula: "activity" })).toBe("the activity's damage");
    expect(say({ type: "damage", formula: "other" })).toBe("deal other");
    // false is a value: a yes / no field's "no" has its own template
    expect(pick({ type: "flag", on: false })).toBe("off");
    expect(pick({ type: "flag" })).toBe("unset");
  });
  it("an action with no template has none", () => {
    expect(read({ type: "save" })).toBeUndefined();
    expect(read({})).toBeUndefined();
  });
});
