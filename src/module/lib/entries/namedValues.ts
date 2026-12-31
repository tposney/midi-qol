/*
 * A value an action takes from elsewhere: a setting of the item ("@config.<key>", lib/entries/config.ts) or what a
 * rule's choice picked ("@choices.<rule id>"). Any field of an action may give one in place of its value, alone or as
 * an item of a list; the action runs with the value itself. A formula field takes a value that is a formula (a setting
 * holding "@origin.dc" is that formula); what is not one (a number chosen for each target), and @config or
 * @choices inside a longer formula, are read from the formula's roll data, as before. Pure: no Foundry.
 */

const NAMED = /^@(config|choices)\.(.+)$/;
/** An action's own fields that are never a value from elsewhere */
const OWN = new Set(["type", "if", "on"]);

export const isNamedValue = (value: unknown): value is string => typeof value === "string" && NAMED.test(value);

/**
 * What a value names, read from the rule's condition data (`config`, `choices`); anything else as it is
 * @param data the condition data
 * @param value a field's value
 */
export function namedValue(data: Record<string, unknown>, value: unknown): unknown {
  const found = typeof value === "string" ? NAMED.exec(value) : null;
  if (!found) return value;
  const held = data[found[1]];
  if (!held || typeof held !== "object") return undefined;
  const values = held as Record<string, unknown>;
  // A rule's id may hold dots ("hex.drop"): the whole name first, then as a path
  if (found[2] in values) return values[found[2]];
  return found[2].split(".").reduce<unknown>((at, key) => at && typeof at === "object" ? (at as Record<string, unknown>)[key] : undefined, values);
}

const RULE_VALUE = /@((?:rolls|counts|taken|scaling)\.[\w-]+(?:\.[\w-]+)*)/g;

/**
 * A formula or an effect change's value with the numbers the rule has (`@rolls.<as>`, `@counts.<name>`,
 * `@taken.<type>`, `@scaling.increase` / `.value`: its own scaled cost's, else the use's) in place; one it has no
 * number for is left as written
 * @param text the formula or value
 * @param data the rule's condition data
 */
export function withRuleValues(text: string, data: Record<string, unknown>): string {
  return text.replace(RULE_VALUE, (written, path: string) => {
    const value = path.split(".").reduce<unknown>((at, key) => at && typeof at === "object" ? (at as Record<string, unknown>)[key] : undefined, data);
    return typeof value === "number" && Number.isFinite(value) ? String(value) : written;
  });
}

const CHOICE_VALUE = /@choices\.([\w-]+(?:\.[\w-]+)*)/g;

/**
 * An effect change's value with the use's choices in place (`@choices.<id>`: a chosen damage type, Hallow's
 * Resistance); a choice that isn't text or a number is left as written
 * @param text the change's value
 * @param data the rule's condition data
 */
export function withChoiceValues(text: string, data: Record<string, unknown>): string {
  return text.replace(CHOICE_VALUE, (written, path: string) => {
    const value = namedValue(data, `@choices.${path}`);
    return typeof value === "string" || (typeof value === "number" && Number.isFinite(value)) ? String(value) : written;
  });
}

// Nothing: also a several-choice setting with none chosen
const empty = (value: unknown) => value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);

/**
 * An action with each value it names in place: a field that names one takes it (nothing chosen or set: the field is
 * left out), a list's item that names one takes its value or values. The action itself is not changed.
 * @param action the action as stored
 * @param data the rule's condition data
 * @param formulaOf which fields are formulas: "text" takes a number as its text, "numeric" as the number
 */
export function withNamedValues<T extends Record<string, unknown>>(action: T, data: Record<string, unknown>, formulaOf: (key: string) => "text" | "numeric" | undefined = () => undefined): T {
  let out: Record<string, unknown> | undefined;
  for (const [key, value] of Object.entries(action)) {
    if (OWN.has(key)) continue;
    if (isNamedValue(value)) {
      let named = namedValue(data, value);
      const formula = formulaOf(key);
      // A formula takes a formula (text or a number); anything else it names (a choice made for each target) is its roll data's to read
      if (formula && !empty(named) && typeof named !== "string" && typeof named !== "number") continue;
      if (typeof named === "number" && formula === "text") named = String(named);
      out ??= { ...action };
      if (empty(named)) delete out[key];
      else out[key] = named;
    } else if (Array.isArray(value) && value.some(isNamedValue)) {
      (out ??= { ...action })[key] = value.flatMap(item => { const named = namedValue(data, item); return empty(named) ? [] : Array.isArray(named) ? named : [named]; });
    }
  }
  return (out ?? action) as T;
}
