import { describe, expect, it } from "vitest";
import { bareCreatureNames, conditionHeads, DEFAULT_CREATURE_KEYS, formulaHeads, insteadOf, renameHeads, ruleReads, RULE_NAMES } from "../src/module/lib/entries/bareNames.js";

const bare = (rule: unknown) => bareCreatureNames(rule, DEFAULT_CREATURE_KEYS).map(b => `${b.at}: ${b.name} -> ${b.instead}`);

describe("the names a condition reads", () => {
  it("an identifier standing alone or heading a member chain", () => {
    expect(conditionHeads("attributes.hp.value < 5 && !prof")).toEqual(["attributes", "prof"]);
    expect(conditionHeads("self.attributes.hp.value < target?.attributes?.hp?.max")).toEqual(["self", "target"]);
  });
  it("an @ reference's head", () => {
    expect(conditionHeads("@abilities.str.mod > 2 && self.prof")).toEqual(["abilities", "self"]);
  });
  it("not a string's content, a member, an object literal's key, an arrow parameter or a keyword", () => {
    expect(conditionHeads("event.status === 'attributes' && name !== \"flags\"")).toEqual(["event", "name"]);
    expect(conditionHeads("targets.some(t => t.attributes.hp.value < t.attributes.hp.max)")).toEqual(["targets"]);
    expect(conditionHeads("targets.filter((details, i) => details.type && i).length")).toEqual(["targets"]);
    expect(conditionHeads("nearby({ within: 30, filter: a => a.statuses.has('prone') }).length > 0")).toEqual(["nearby"]);
    expect(conditionHeads("typeof self.prof === 'undefined' ? null : Math.max(prof, 2)")).toEqual(["self", "prof"]);
  });
  it("a ternary's branch and a shorthand property are read", () => {
    expect(conditionHeads("self.isAlly ? prof : details.level")).toEqual(["self", "prof", "details"]);
  });
});

describe("the names a formula reads", () => {
  it("the head of each @name.path", () => {
    expect(formulaHeads("2d6 + @prof + @self.abilities.con.mod + max(@rolls.mark, 1)")).toEqual(["prof", "self", "rolls"]);
    expect(formulaHeads("1d8[fire] + 3")).toEqual([]);
  });
});

describe("a rule's reads", () => {
  it("every condition at every level, every formula, every branch and nested list", () => {
    const rule = { id: "r", on: "turnStart", if: "attributes.hp.value > 0", who: { is: "near", within: 10, of: "self", filter: "near.isAlly && details.cr > 1" },
      choose: { kind: "number", max: "@abilities.cha.mod", filter: "option !== name", selected: "skills.ath.total > 3" },
      do: [{ type: "damage", formula: "1d6 + @prof", if: "statuses.prone",
        then: [{ type: "save", ability: "con", dc: "8 + @self.prof + @attributes.spell.dc", ifFailed: [{ type: "update", field: "system.attributes.hp.temp", value: "@identifiedItems.ward.uses.max" }] }] },
      { type: "table", rows: [{ range: [1, 1], do: [{ type: "heal", formula: "@scale.monk.die" }] }] }] };
    expect(bare(rule)).toEqual([
      "if: attributes -> self.attributes", "who.filter: details -> self.details",
      "choose.max: abilities -> @self.abilities", "choose.filter: name -> self.name", "choose.selected: skills -> self.skills",
      "do[0].formula: prof -> @self.prof", "do[0].if: statuses -> self.statuses", "do[0].then[0].dc: attributes -> @self.attributes",
      "do[0].then[0].ifFailed[0].value: identifiedItems -> @self.identifiedItems", "do[1].rows[0].do[0].formula: scale -> @self.scale"]);
  });
  it("a rule that names every creature reads none bare", () => {
    const rule = { id: "ok", on: "use.hit", if: "source.isAlly && target.attributes.hp.value < target.attributes.hp.max && rolls.mark === 4 && event.status === 'attributes'",
      do: [{ type: "damage", formula: "@self.prof + @origin.dc + @rolls.mark + @counts.n + @item.level + @mod + @scaling", if: "targets.some(t => t.attributes.hp.value < 3)" },
        { type: "tell", text: "A string about attributes and flags", value: "self.name" }] };
    expect(bare(rule)).toEqual([]);
  });
  it("a name the rule's data has is the rule's, though a creature has one too", () => {
    expect(RULE_NAMES).toContain("rolls");
    expect(bare({ id: "r", on: "x", if: "rolls.mark > 0 && source.name", do: [] })).toEqual([]);
  });
  it("the user's identifiers, the creature's items and the old actor", () => {
    expect(bare({ id: "r", on: "x", if: "tokenUuid === target.uuid || actorUuid || actor.kinds || items.length || tokenId", do: [] })).toEqual([
      "if: tokenUuid -> source.uuid", "if: actorUuid -> source.actor.uuid", "if: actor -> source", "if: items -> self.items", "if: tokenId -> source.token.id"]);
    expect(insteadOf("equippedItems", true)).toBe("@self.equippedItems");
  });
  it("a tell's value and the expressions in its text are conditions; its text is not", () => {
    expect(bare({ id: "r", on: "x", do: [{ type: "tell", text: "Your prof is {{ prof }} of skills", value: "details.level" }] })).toEqual([
      "do[0].text: prof -> self.prof", "do[0].value: details -> self.details"]);
  });
  it("a cost's amount and an effect's change values are not the rule's data", () => {
    expect(bare({ id: "r", on: "x", cost: { amount: "@prof", from: ["ki"] }, do: [{ type: "effect", changes: [{ key: "system.attributes.ac.bonus", value: "@prof" }] }] })).toEqual([]);
  });
  it("a field a model calls a condition", () => {
    const reads = ruleReads({ id: "r", on: "x", do: [{ type: "mine", when: "prof > 2" }] }, (key, holder) => holder.type === "mine" && key === "when");
    expect(reads).toEqual([{ at: "do[0].when", name: "prof", ref: false }]);
  });
  it("each name once for a field", () => {
    expect(bare({ id: "r", on: "x", if: "attributes.hp.value < attributes.hp.max", do: [] })).toEqual(["if: attributes -> self.attributes"]);
  });
});

describe("renaming", () => {
  it("each head where it stands", () => {
    expect(renameHeads("attributes.hp.value < attributes.hp.max && 'attributes'", true, name => name === "attributes" ? "self.attributes" : undefined))
      .toBe("self.attributes.hp.value < self.attributes.hp.max && 'attributes'");
    expect(renameHeads("@prof + @rolls.x", false, name => name === "prof" ? "self.prof" : undefined)).toBe("@self.prof + @rolls.x");
  });
});
