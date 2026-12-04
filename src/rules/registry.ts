import { configSettings } from "../module/settings.js";
import { providers } from "../module/api/services.js";

/*
 * midi's optional rules as contributors or providers of its services, each registered under `midi-qol.rule.<id>`
 * (`id`: the rule's key in the Optional rules settings). A rule stays registered when switched off and is unavailable
 * (its `available` reads the setting, so a change applies at once); a module can unregister one, or register its own
 * under another id. The call sites ask services, never the setting.
 *
 *   MidiQOL.optionalRules.list() → [{ id: "midi-qol.rule.nearbyFoe", setting: "nearbyFoe", service: "rollModifiers", on, registered,
 *     settings: [{ key: "nearbyFoe", type: "number", label, value }] }]
 *   MidiQOL.optionalRules.set("nearbyFoe", "nearbyFoe", 5)
 *
 * A rule declares its settings as a schema (Foundry data fields by key: a field's label, hint, choices and initial are
 * the setting's), so a configuration panel can be drawn from the rules. midi's keep their values in
 * ConfigSettings.optionalRules; a module's rule gives `get` and `set` for its own storage:
 *
 *   MidiQOL.optionalRules.declare({ id: "my-module.rule", setting: "my-module.rule", service: "rollModifiers", label: "My rule",
 *     settings: () => ({ on: new foundry.data.fields.BooleanField({ label: "My rule", initial: true }) }),
 *     get: key => game.settings.get("my-module", key), set: (key, value) => game.settings.set("my-module", key, value) })
 *
 * The earlier form, a list of { key, type, label, hint, choices, default, get, set }, is still read.
 */

type OptionalRules = typeof configSettings.optionalRules;
export type RuleSetting = keyof OptionalRules;

/** Settings as a schema: made when asked for (Foundry's field classes exist only after init) */
export type SettingsSchema = () => foundry.data.fields.DataSchema;

/**
 * A rule's setting as it is listed: from its schema's field, or as the earlier form declared it. midi's rules keep
 * their values in ConfigSettings.optionalRules (`key` its key there); a module's rule supplies `get` and `set`.
 */
export interface RuleSettingSpec {
  key: string;
  type: "boolean" | "number" | "string";
  /** Lang keys */
  label: string;
  hint?: string;
  /** For a select: value → label (or Foundry's select options) */
  choices?: Record<string, unknown>;
  default?: unknown;
  /** The schema's field, for a form group drawn by Foundry */
  field?: foundry.data.fields.DataField.Any;
  get?(): unknown;
  set?(value: unknown): Promise<void>;
}

export interface RuleInfo {
  /** The provider id: midi-qol.rule.<setting>, or a part of a rule (midi-qol.rule.hiddenAdvantage.perceptive) */
  id: string;
  /** midi's: its key in the Optional rules settings; a module's: any name */
  setting: RuleSetting | string;
  /** The service its provider is registered with; "policy": a setting of one of midi's own mechanics (it asks the rule,
   * so it can be switched off, not replaced) */
  service: string;
  /** A lang key (or text): midi's is its switch setting's name */
  label: string;
  /** The rule's settings, the switch first: a schema, or the earlier list form */
  settings?: SettingsSchema | RuleSettingSpec[];
  /** A module's rule with a schema: where its values are kept */
  get?(key: string): unknown;
  set?(key: string, value: unknown): Promise<void> | void;
  /** A mechanic (incapacitated, raging): "nothing" is also off */
  mechanic?: boolean;
}

const rules = new Map<string, RuleInfo>();

/** A rule's settings as listed, whichever form declared them */
export function ruleSettingSpecs(info: RuleInfo): RuleSettingSpec[] {
  const declared = info.settings;
  if (!declared) return [];
  if (Array.isArray(declared)) return declared;
  const fields = foundry.data.fields;
  return Object.entries(declared()).map(([key, field]) => {
    const f = field as foundry.data.fields.DataField.Any & { label?: string, hint?: string, choices?: unknown, initial?: unknown };
    const choices = typeof f.choices === "function" ? (f.choices as () => unknown)() : f.choices;
    return {
      key, field: f, label: f.label ?? key, ...(f.hint ? { hint: f.hint } : {}),
      type: f instanceof fields.BooleanField ? "boolean" as const : f instanceof fields.NumberField ? "number" as const : "string" as const,
      ...(choices && typeof choices === "object" ? { choices: choices as Record<string, unknown> } : {}),
      default: typeof f.initial === "function" ? undefined : f.initial,
      ...(info.get ? { get: () => info.get!(key) } : {}), ...(info.set ? { set: async (value: unknown) => { await info.set!(key, value); } } : {})
    };
  });
}

/** The rule's configured value */
export function ruleValue<K extends RuleSetting>(setting: K): OptionalRules[K] | undefined {
  return configSettings.optionalRules[setting];
}

/**
 * The rule is on: its value set ("none", "off", 0, false: off)
 * @param setting the rule's key in midi's Optional rules settings
 */
export function ruleOn(setting: RuleSetting): boolean {
  const value = ruleValue(setting) as unknown;
  return !!value && value !== "none" && value !== "off";
}

/** A mechanic's value is set ("nothing" is also off) */
export function mechanicOn(setting: RuleSetting): boolean {
  const value = configSettings.optionalRules[setting] as unknown;
  return !!value && value !== "none" && value !== "off" && value !== "nothing";
}

export const ruleId = (setting: RuleSetting, part?: string) => `midi-qol.rule.${setting}${part ? `.${part}` : ""}`;

/** Recorded as midi's (for rules.list); the rule file registers its provider itself */
export function declareRule(info: RuleInfo): RuleInfo {
  rules.set(info.id, info);
  return info;
}

/**
 * A rule's provider is registered and available (a module may have replaced or removed it)
 * @param id the rule's id as declared (midi's: `midi-qol.rule.<setting>`); false for one not declared
 */
export function ruleActive(id: string): boolean {
  const info = rules.get(id);
  if (!info) return false;
  if (info.service === "policy") return isMidiSetting(info.setting) && (info.mechanic ? mechanicOn(info.setting) : ruleOn(info.setting));
  return providers(info.service).some(p => p.id === id && p.available);
}

type OptionalRulesStore = Record<string, unknown>;
function isMidiSetting(setting: string): setting is RuleSetting { return setting in configSettings.optionalRules; }

/** A rule setting's value: its own getter, else midi's stored optional rules */
export function ruleSettingValue(spec: RuleSettingSpec): unknown {
  return spec.get ? spec.get() : (configSettings.optionalRules as unknown as OptionalRulesStore)[spec.key];
}

/**
 * Sets a rule setting (the GM's: midi's are world settings): its own setter, else midi's stored optional rules
 * @param ruleIdOrSetting the rule's id, or its `setting` name
 * @param key the key of one of the rule's declared settings; throws for any other
 * @param value the setting's new value
 */
export async function setRuleSetting(ruleIdOrSetting: string, key: string, value: unknown): Promise<void> {
  const info = rules.get(ruleIdOrSetting) ?? [...rules.values()].find(r => r.setting === ruleIdOrSetting);
  const spec = info ? ruleSettingSpecs(info).find(s => s.key === key) : undefined;
  if (!spec) throw new Error(`midi-qol | no rule setting ${ruleIdOrSetting} ${key}`);
  if (spec.set) return spec.set(value);
  (configSettings.optionalRules as unknown as OptionalRulesStore)[key] = value;
  await game.settings?.set("midi-qol", "ConfigSettings" as never, configSettings as never);
}

/** How a schema's field is drawn: its control and what the control needs, from the field itself */
export interface SchemaControl {
  label: string;
  hint?: string;
  control: "checkbox" | "select" | "number" | "text";
  choices?: Record<string, unknown>;
  min?: number;
  max?: number;
  step?: number;
}

/**
 * One of midi's own optional rule settings as its rule's schema describes it (the settings panel draws its row from this)
 * @param key the setting's key in ConfigSettings.optionalRules (with or without the "optionalRules." prefix)
 */
export function ruleSchemaControl(key: string): SchemaControl | undefined {
  const name = key.replace(/^optionalRules\./, "");
  for (const info of rules.values()) {
    if (!isMidiSetting(info.setting) || Array.isArray(info.settings)) continue;
    const spec = ruleSettingSpecs(info).find(s => s.key === name);
    if (!spec) continue;
    const field = spec.field as { min?: number, max?: number, step?: number } | undefined;
    return {
      label: spec.label, ...(spec.hint ? { hint: spec.hint } : {}), ...(spec.choices ? { choices: spec.choices } : {}),
      control: spec.type === "boolean" ? "checkbox" : spec.choices ? "select" : spec.type === "number" ? "number" : "text",
      ...(typeof field?.min === "number" ? { min: field.min } : {}), ...(typeof field?.max === "number" ? { max: field.max } : {}), ...(typeof field?.step === "number" ? { step: field.step } : {})
    };
  }
  return undefined;
}

export const optionalRulesApi = {
  /** The rules with their state and their settings' current values (for a configuration panel) */
  list: () => [...rules.values()].map(info => ({ ...info, on: isMidiSetting(info.setting) ? (info.mechanic ? mechanicOn(info.setting) : ruleOn(info.setting)) : ruleActive(info.id),
    registered: info.service === "policy" || providers(info.service).some(p => p.id === info.id), available: ruleActive(info.id),
    settings: ruleSettingSpecs(info).map(spec => ({ ...spec, value: ruleSettingValue(spec) })) })),
  /**
   * A module's rule: its provider registered by the module; declared here for the list and the panel
   * @param info the rule's id, setting name, service, label and settings; replaces a rule declared with the same id
   */
  declare: (info: RuleInfo) => declareRule(info),
  undeclare: (id: string) => { rules.delete(id); },
  set: setRuleSetting,
  on: ruleOn,
  active: ruleActive
};
