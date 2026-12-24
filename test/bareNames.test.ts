import { describe, expect, it } from "vitest";
import { bareAmong, bareCreatureNames, conditionHeads, DEFAULT_CREATURE_KEYS, formulaHeads, formulaRefs, insteadOf, missingAt, renameHeads, ruleNameTree, ruleReads, RULE_NAMES, settingUses, textReads, unknownAmong } from "../src/module/lib/entries/bareNames.js";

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

describe("what a rule's data does not have", () => {
  const known = (name: string) => ["canSee", "max", ...DEFAULT_CREATURE_KEYS].includes(name);
  const unknown = (rule: unknown) => unknownAmong(ruleReads(rule), known).map(u => `${u.at}: ${u.ref ? "@" : ""}${u.name}`);
  it("a name that is none of a rule's, in a condition and a formula", () => {
    expect(unknown({ id: "r", on: "x", if: "sefl.prof > 2 && self.prof && canSee(source, target) && max(1, 2)", do: [{ type: "damage", formula: "@entry_item.uses.value + @self.prof" }] }))
      .toEqual(["if: sefl", "do[0].formula: @entry_item"]);
  });
  it("a creature's name read bare is not one of them (it is reported as bare)", () => {
    expect(unknown({ id: "r", on: "x", if: "attributes.hp.value > 0", do: [{ type: "damage", formula: "@prof" }] })).toEqual([]);
  });
  it("what entry lacks: entry.origin; entry.item and entry.id are its own", () => {
    expect(unknown({ id: "r", on: "x", if: "entry.origin?.dc > 1 && entry.id && entry?.item.uses", do: [{ type: "save", dc: "@entry.origin.dc + @entry.item.uses.max" }] }))
      .toEqual(["if: entry.origin", "do[0].dc: @entry.origin"]);
  });
  it("not an arrow function's parameters (destructured, defaulted), a regular expression, a string or an object's key", () => {
    expect(unknown({ id: "r", on: "x", if: "targets.some(({ token }, i = 0) => token && i) && /evil/i.test(self.details.alignment ?? '') && event.total / mod / scaling > 1 && nearby({ within: 5 })", do: [] })).toEqual([]);
  });
  it("a field its action's model says is no condition is read as a formula (a grant's filter is a word)", () => {
    const model = (key: string, holder: Record<string, unknown>) => holder.type === "grantAttacks" && key === "filter" ? false : undefined;
    expect(unknownAmong(ruleReads({ id: "r", on: "x", who: { filter: "wepon" }, do: [{ type: "grantAttacks", filter: "weapon" }] }, model), known).map(u => `${u.at}: ${u.name}`)).toEqual(["who.filter: wepon"]);
  });
});

describe("the settings a rule's data evaluates", () => {
  it("a field that names one whole takes its text; a condition's @config text goes into the condition", () => {
    const rule = { id: "r", on: "x", if: "config.when === 'end' && @config.test", do: [{ type: "damage", formula: "@config.formula", damageType: "@config.type" }, { type: "heal", formula: "1 + @config.bonus" }] };
    expect(settingUses(rule)).toEqual([{ key: "test", at: "if", condition: true }, { key: "formula", at: "do[0].formula", condition: false }, { key: "type", at: "do[0].damageType", condition: false }]);
  });
  it("a setting's text is read as the kind it is used as", () => {
    expect(bareAmong(textReads("-(1d10 + @prof)", false, "config.formula"), DEFAULT_CREATURE_KEYS).map(b => `${b.at}: ${b.name} -> ${b.instead}`)).toEqual(["config.formula: prof -> @self.prof"]);
    expect(bareAmong(textReads("-(1d10 + @self.prof)", false, "config.formula"), DEFAULT_CREATURE_KEYS)).toEqual([]);
    expect(unknownAmong(textReads("@entry.origin.dc", false, "config.dc"), () => false).map(u => u.name)).toEqual(["entry.origin"]);
    // A word (a select's value) read as a formula names nothing
    expect(bareAmong(textReads("skills", false, "config.kind"), DEFAULT_CREATURE_KEYS)).toEqual([]);
    expect(bareAmong(textReads("prof > 2", true, "config.test"), DEFAULT_CREATURE_KEYS).map(b => b.instead)).toEqual(["self.prof"]);
  });
});

describe("a formula's references to what a view lacks", () => {
  const self = { attributes: { hp: { value: 3, temp: null } }, prof: 2, classes: new Map(), name: "A" };
  it("each reference as its names", () => {
    expect(formulaRefs("1d6 + @self.attributes.hp.value + @mod + max(@rolls.a-b, 1)")).toEqual([["self", "attributes", "hp", "value"], ["mod"], ["rolls", "a-b"]]);
  });
  it("the first name a value lacks; a name with no value, a Map's and a plain value's are not missing", () => {
    expect(missingAt(self, ["attributes", "hp", "value"])).toBe(-1);
    expect(missingAt(self, ["attributes", "hp", "vlaue"])).toBe(2);
    expect(missingAt(self, ["atributes", "hp"])).toBe(0);
    expect(missingAt(self, ["attributes", "hp", "temp", "x"])).toBe(-1);
    expect(missingAt(self, ["classes", "wizard", "levels"])).toBe(-1);
    expect(missingAt(self, ["name", "length"])).toBe(-1);
    expect(missingAt(undefined, ["prof"])).toBe(-1);
  });
});

describe("a rule's names in the condition editor", () => {
  type Node = { info: string, children?: Record<string, Node> };
  const n = (info: string, children?: Record<string, Node>): Node => ({ info, ...(children ? { children } : {}) });
  const root = { attributes: n("a"), prof: n("p"), items: n("i"), tokenUuid: n("t"), reaction: n("r"), targetUuid: n("d"), rolls: n("rule's"), item: n("item", { uses: n("u") }),
    self: n("self", { isAlly: n("ally") }), target: n("target"), entry: n("entry", { id: n("id") }), canSee: n("fn"), event: n("event") };
  const tree = ruleNameTree(root, { attributes: n("a", { hp: n("hp") }), items: n("its items") }, ["reaction", "targetUuid"]);
  it("no creature's name at the root, nor what a rule lacks; the rule's names and the helpers stay", () => {
    expect(Object.keys(tree).sort()).toEqual(["canSee", "entry", "event", "item", "rolls", "self", "target"]);
  });
  it("the creature's tree under each creature, with what the creature already had; entry.item", () => {
    expect(Object.keys(tree.self.children ?? {}).sort()).toEqual(["attributes", "isAlly", "items"]);
    expect(tree.target.children?.attributes.children?.hp.info).toBe("hp");
    expect(Object.keys(tree.entry.children ?? {}).sort()).toEqual(["id", "item"]);
  });
});

describe("a template string in a condition", () => {
  it("its ${ expressions } are read, its text is not", () => {
    expect(conditionHeads("use.item?.system?.sourceItem === `subclass:${classes.monk?.subclass?.identifier} prof`")).toEqual(["use", "classes"]);
    expect(renameHeads("x === `a ${prof} b`", true, name => name === "prof" ? "self.prof" : undefined)).toBe("x === `a ${self.prof} b`");
  });
});
