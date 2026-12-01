/*
 * Which chip of an activity's card shows which field, and the card field a chip opens. No editor state.
 */

/** Of a card's fields, the ones a chip edits (its data-field): what its in-place editor shows */
export function chipFields(fields: Record<string, unknown>, field: string): Record<string, unknown> {
  if ("contributed" in fields) return { contributed: fields.contributed };
  // What happens to the target: the roll, and that roll's own fields
  if (field === "roll") return { roll: fields.roll, save: fields.save, check: fields.check };
  if (field === "target") return { target: fields.target };
  if (field === "newEffect") return { newEffect: fields.newEffect };
  if (field === "area") return { area: fields.area };
  if (field === "basics") return { basics: fields.basics };
  if (field === "weapon") return { weapon: fields.weapon };
  if (field === "trigger") return { trigger: fields.trigger };
  if (field.startsWith("onuse.")) return { onUse: fields.onUse };
  if (field.startsWith("area.")) return { areaGroup: fields.areaGroup };
  if (field === "save") return { save: fields.save };
  if (field === "dc") return fields.save ? { save: fields.save } : { check: fields.check };
  if (field === "check") return { check: fields.check };
  if (field === "healing") return { healing: fields.healing };
  const part = /^part\.(\d+)$/.exec(field);
  if (part) {
    const row = (fields.parts as { i: number }[] | undefined)?.find(p => p.i === Number(part[1]));
    return row ? { parts: [row] } : { empty: true };
  }
  const effect = /^effect\.(.+)$/.exec(field);
  if (effect) {
    const row = (fields.effects as { id: string }[] | undefined)?.find(e => e.id === effect[1]);
    return row ? { effects: [{ ...row, removable: true }] } : { empty: true };
  }
  return { empty: true };
}

/** The chip of an activity's card that shows a stored field (an overlay's change is marked on it) */
export function chipField(path: string): string | undefined {
  if (/^(save|check)\.dc\b/.test(path)) return "dc";
  if (/^(attack|save|check)\b/.test(path)) return "roll";
  if (/^(target|range)\b/.test(path)) return "target";
  const part = /^damage\.parts\.(\d+)\b/.exec(path);
  if (part) return `part.${part[1]}`;
  if (path === "damage.includeBase") return "weapon";
  if (/^healing\b/.test(path)) return "healing";
  if (/^(activation|duration|uses|consumption)\b/.test(path)) return "basics";
  if (/^midiProperties\.triggeredActivity/.test(path)) return "trigger";
  if (/^regionBehavior\b/.test(path)) return "area";
  return undefined;
}

/** The card field a built-in part edits (its chip's data-field) */
export function cardFieldName(part: string): string {
  if (part.startsWith("part.")) return `card.${part}.formula`;
  if (part.startsWith("effect.")) return `card.${part}`;
  const named: Record<string, string> = { trigger: "trigger.activity", target: "target.preset", roll: "rollKind", save: "saveAbility", check: "checkAbility", dc: "dcCalculation", healing: "healing.formula" };
  return `card.${named[part] ?? part}`;
}
