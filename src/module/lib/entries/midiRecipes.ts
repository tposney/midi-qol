import type { Recipe } from "./recipes.js";

/* midi's own recipes: the patterns its sample items use. Labels: `midi-qol.Recipe.<id>.Label` / `.Hint`. */

const SPELL = "tags.use.kind === 'spell'";

export const MIDI_RECIPES: readonly Recipe[] = [
  {
    id: "extraDamage", homes: ["item", "activity", "effect"],
    entry: home => ({ on: "use.hit", ...(home === "item" ? { who: { is: "self" as const } } : home === "effect" ? { who: { is: "self" as const } } : {}), if: "!!tags.use.attack", do: [{ type: "damage", formula: "1d6", to: "targets" }] })
  },
  {
    id: "damageWhenHit", homes: ["effect"],
    entry: () => ({ on: "hit", if: "source.actor?.uuid === origin.actor?.uuid", do: [{ type: "damage", formula: "1d6", to: "target" }] })
  },
  {
    id: "rollBonus", homes: ["item", "activity"],
    entry: () => ({ on: "roll.preResult", who: { is: "self" }, offer: "ask", do: [{ type: "bonus", kind: "add", formula: "1d4", rolls: ["attack", "save", "check"] }] })
  },
  {
    id: "saveEachTurn", homes: ["effect"],
    entry: () => ({ on: "turnEnd", do: [{ type: "save", applying: true, ifSaved: [{ type: "end" }] }] })
  },
  {
    // OverTime's actionSave: the creature spends its action on the save
    id: "saveAsAction", homes: ["effect"],
    entry: () => ({ on: "action", label: "Break free", do: [{ type: "save", applying: true, ifSaved: [{ type: "end" }] }] })
  },
  {
    // OverTime's saveCount / failCount: three of either decides it
    id: "savesOrFails", homes: ["effect"],
    entry: () => ({ on: "turnEnd", do: [{ type: "save", applying: true, ifSaved: [{ type: "count", counts: "saves", max: 3, mode: "remove" }], ifFailed: [{ type: "count", counts: "fails", max: 3, mode: "permanent" }] }] })
  },
  {
    id: "damageEachTurn", homes: ["effect"],
    entry: () => ({ on: "turnStart", do: [{ type: "damage", formula: "1d6", damageType: "fire" }] })
  },
  {
    id: "reduceDamage", homes: ["item", "effect"],
    entry: () => ({ on: "damaging", do: [{ type: "damageChange", stage: "flatReduction", amount: "5" }] })
  },
  {
    id: "shareDamage", homes: ["effect"],
    entry: () => ({ on: "damaging", do: [{ type: "transfer", to: "origin", amount: "half" }] })
  },
  {
    // Toll the Dead: bigger dice against a target missing hit points
    id: "damageDice", homes: ["item", "activity"],
    entry: home => ({ on: "use.targeted", ...(home === "item" ? { who: { is: "self" as const } } : {}), if: "targets.some(t => t.attributes.hp.value < t.attributes.hp.max)", do: [{ type: "change", damageDie: 12 }] })
  },
  {
    id: "changeSpell", homes: ["item"],
    entry: () => ({ on: "use.configure", who: { is: "self" }, if: SPELL, offer: "casting", group: "metamagic", cost: { amount: 1, from: ["metamagic-adept", "font-of-magic"], label: "midi-qol.Metamagic.SorceryPoints" }, do: [{ type: "change", range: "@value * 2" }] })
  },
  {
    id: "breakFree", homes: ["effect"],
    entry: () => ({ on: "action", label: "Break free", who: [{ is: "self" }, { is: "near", within: "reach", of: "self" }], do: [{ type: "check", ability: "str", skill: "ath", dc: "@origin.dc", ifPassed: [{ type: "end" }] }] })
  },
  {
    id: "table", homes: ["item", "activity", "effect"],
    entry: home => ({ on: home === "effect" ? "turnStart" : "use.end", do: [{ type: "table", id: "table", formula: "1d20", rows: [{ range: [20, 20], label: "", do: [] }] }] })
  },
  {
    id: "whenEnds", homes: ["effect"],
    entry: () => ({ on: "ended", do: [{ type: "effect", mode: "apply", what: "prone", to: "self" }] })
  },
  {
    // Regeneration: a turn-start rule that uses one of the item's activities on its bearer
    id: "useEachTurn", homes: ["item", "effect"],
    entry: () => ({ on: "turnStart", do: [{ type: "use", activity: "", to: "self", if: "self.attributes.hp.value < self.attributes.hp.effectiveMax" }] })
  },
  {
    // A question as the rule is taken; its answer is choices['<this rule's id>'] in later conditions
    id: "askChoice", homes: ["item", "activity", "effect"],
    entry: home => ({ on: "use.hit", ...(home === "activity" ? {} : { who: { is: "self" as const } }),
      choose: { kind: "option", label: "", options: [{ value: "one", label: "The first" }, { value: "two", label: "The second" }] }, do: [] })
  },
  {
    // Extra damage whose rolled total a later rule of the same use reads as @rolls.<name>
    id: "namedDamage", homes: ["item", "activity", "effect"],
    entry: home => ({ on: "use.damageRoll", ...(home === "activity" ? {} : { who: { is: "self" as const } }), do: [{ type: "damage", formula: "1d6", as: "bonus" }] })
  },
  {
    // Compelled Duel: the bearer's own move stops at a distance from the caster
    id: "leash", homes: ["effect"],
    entry: () => ({ on: "leavesDistance", distance: { within: 30, of: "origin" }, do: [{ type: "abort" }] })
  },
  {
    // An effect that lasts while the caster concentrates
    id: "whileConcentrating", homes: ["item", "activity"],
    entry: home => ({ on: "use.effects", ...(home === "item" ? { who: { is: "self" as const } } : {}), do: [{ type: "effect", mode: "apply", what: "prone", to: "targets", dependsOn: "concentration" }] })
  },
  {
    // Delayed Blast Fireball: when the area it placed ends, an activity is used on the creatures in it
    id: "whenAreaEnds", homes: ["item", "activity"],
    entry: () => ({ on: "area.ended", do: [{ type: "use", activity: "", to: "area" }] })
  }
];

