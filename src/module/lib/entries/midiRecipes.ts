import type { Recipe } from "./recipes.js";

/* midi's own recipes: the patterns its sample items use. Labels: `midi-qol.Recipe.<id>.Label` / `.Hint`. */

const SPELL = "tags.use.kind === 'spell'";

export const MIDI_RECIPES: readonly Recipe[] = [
  {
    id: "extraDamage", homes: ["item", "activity", "effect"],
    entry: home => ({ on: "use.hit", ...(home === "item" ? { who: "self" as const } : home === "effect" ? { who: "self" as const } : {}), if: "!!tags.use.attack", do: [{ damage: "1d6", to: "target" }] })
  },
  {
    id: "damageWhenHit", homes: ["effect"],
    entry: () => ({ on: "hit", if: "event.actor?.uuid === entry.origin.actor?.uuid", do: [{ damage: "1d6", to: "target" }] })
  },
  {
    id: "rollBonus", homes: ["item", "activity"],
    entry: () => ({ on: "roll.preResult", who: "self", offer: "ask", do: [{ bonus: { kind: "add", formula: "1d4" }, rolls: ["attack", "save", "check"] }] })
  },
  {
    id: "saveEachTurn", homes: ["effect"],
    entry: () => ({ on: "turnEnd", do: [{ save: "applying", then: [{ end: true }] }] })
  },
  {
    id: "damageEachTurn", homes: ["effect"],
    entry: () => ({ on: "turnStart", do: [{ damage: "1d6", type: "fire" }] })
  },
  {
    id: "reduceDamage", homes: ["item", "effect"],
    entry: () => ({ on: "damaging", do: [{ damageChange: { stage: "flatReduction", amount: "5" } }] })
  },
  {
    id: "shareDamage", homes: ["effect"],
    entry: () => ({ on: "damaging", do: [{ transfer: { to: "origin", amount: "half" } }] })
  },
  {
    // Toll the Dead: bigger dice against a target missing hit points
    id: "damageDice", homes: ["item", "activity"],
    entry: home => ({ on: "use.targeted", ...(home === "item" ? { who: "self" as const } : {}), if: "targets.some(t => t.attributes.hp.value < t.attributes.hp.max)", do: [{ change: { damageDie: 12 } }] })
  },
  {
    id: "changeSpell", homes: ["item"],
    entry: () => ({ on: "use.configure", who: "self", if: SPELL, offer: "casting", group: "metamagic", cost: { amount: 1, from: ["metamagic-adept", "font-of-magic"], label: "midi-qol.Metamagic.SorceryPoints" }, do: [{ change: { range: "@value * 2" } }] })
  },
  {
    id: "breakFree", homes: ["effect"],
    entry: () => ({ on: "action", label: "Break free", who: ["self", { within: "reach", of: "self" }], do: [{ check: { ability: "str", skill: "ath", dc: "@entry.origin.dc" }, then: [{ end: true }] }] })
  },
  {
    id: "table", homes: ["item", "activity", "effect"],
    entry: home => ({ on: home === "effect" ? "turnStart" : "use.end", do: [{ table: { id: "table", formula: "1d20", rows: [{ range: [20, 20], label: "", do: [] }] } }] })
  },
  {
    id: "whenEnds", homes: ["effect"],
    entry: () => ({ on: "ended", do: [{ effect: "apply", what: "prone", to: "self" }] })
  }
];

