import { hasOwnSelector, list, providers, serviceSetting, setServiceSetting, SERVICE_STEPS, type ServiceChoice, type ServiceSettings } from "../api/services.js";

/*
 * The settings panel's Services tab: midi's services (api/services.ts) as the registry has them, a block each, listing
 * every provider or contributor with whether it is in use. A single service with more than one provider and no
 * setting of its own gets a choice (blank: the highest priority one whose module is active); one chosen by a setting
 * on another tab shows a copy of it; a contributor that is an optional rule (src/rules/registry.ts) has its switch. A
 * rule another module declares has no row of midi's: its settings are drawn from what it declared (the Rules tab).
 * Pure but for the registry it reads.
 */

export interface ServiceOption { id: string, label: string, available: boolean }
export interface ServiceChoiceRow { id: string, description: string, chosen: string, options: ServiceOption[] }

/** A rule as src/rules/registry.ts lists it */
export interface ListedRule {
  id: string;
  setting: string;
  service: string;
  label: string;
  on: boolean;
  settings: { key: string, type: string, label: string, hint?: string, choices?: Record<string, unknown>, default?: unknown, value?: unknown, field?: unknown }[];
}
/** A declared setting as a form field: `field` its schema field (drawn by Foundry's form group), `save` its declared storage */
export interface ServiceSettingRow { name: string, key: string, field: unknown, value: unknown, save: (value: unknown) => Promise<unknown> | unknown }
/**
 * One of a service's providers or contributors. `available`: its module active, its rule on; `inUse`: a contributor that is
 * available, a single service's provider that answers. `copies`: the controls on other tabs that switch or shape it (an
 * optional rule's settings, what it says it is set by), each drawn again here as a working copy. `settings`: its own, while in use
 */
export interface ServiceMember { id: string, label: string, available: boolean, inUse: boolean, copies: string[], settings?: ServiceSettingRow[] }
export interface ServiceBlock {
  /** `label`: its heading (its description when it has no shorter name) */
  id: string, kind: string, label: string, description: string,
  /** The step of a use it is asked at ("other": none); `firstOfStep`: its block opens that step's group */
  step: string, firstOfStep: boolean,
  /** A single service the table chooses for: the form's own choice */
  choice?: { name: string, chosen: string, options: ServiceOption[] },
  /** The controls on other tabs that choose for it or shape it, each drawn again here as a working copy */
  copies: string[],
  /** Chosen by a setting this tab has no copy of */
  ownSetting: boolean,
  /** The service's own settings (they apply whichever provider answers) */
  settings?: ServiceSettingRow[],
  members: ServiceMember[]
}
/** A module's rule in the Rules tab: its declared settings, each a control named midiRule.<rule>.<setting> */
export interface DeclaredRuleRow {
  id: string, label: string, index: number,
  settings: { name: string, key: string, type: string, label: string, hint?: string, choices?: Record<string, unknown>, value: unknown, field?: unknown }[]
}

type Stored = Record<string, ServiceChoice | undefined>;

const labelOf = (provider: { id: string, label?: string }) => provider.label || provider.id;

/** The single services the table chooses a provider for */
export function serviceChoiceRows(stored: Stored = {}): ServiceChoiceRow[] {
  return list().filter(service => service.kind === "single" && !hasOwnSelector(service.id)).flatMap(service => {
    const options = providers(service.id).map(p => ({ id: p.id, label: labelOf(p), available: p.available }));
    if (options.length < 2) return [];
    const chosen = stored[service.id]?.provider ?? "";
    return [{ id: service.id, description: service.description, chosen: options.some(o => o.id === chosen) ? chosen : "", options }];
  });
}

/** The rules another module declared: those whose setting is not one of midi's own (`own`) */
export function declaredRuleRows(rules: readonly ListedRule[], own: (setting: string) => boolean): DeclaredRuleRow[] {
  const stepOf = new Map(list().map(service => [service.id, service.step]));
  // By the step each rule's service is asked at; a rule of no service last
  const ordered = rules.filter(rule => !own(rule.setting) && rule.settings.length).map((rule, at) => ({ rule, at }))
    .sort((a, b) => stepOrder(stepOf.get(a.rule.service)) - stepOrder(stepOf.get(b.rule.service)) || a.at - b.at).map(e => e.rule);
  return ordered.map((rule, index) => ({
    id: rule.id, label: rule.label, index,
    settings: rule.settings.map((spec, at) => ({ name: `midiRule.${index}.${at}`, key: spec.key, type: spec.type, label: spec.label, hint: spec.hint, choices: spec.choices, value: spec.value,
      ...(spec.field ? { field: spec.field } : {}) }))
  }));
}

/** Declared settings as form fields named midiServiceSetting.<service>.<member>.<key>; a schema or a value that fails leaves them out */
function settingRows(settings: ServiceSettings | undefined, service: number, member: number | "s", serviceId: string, memberId: string): ServiceSettingRow[] | undefined {
  if (!settings) return undefined;
  try {
    const rows = Object.entries(settings.schema()).map(([key, field]) => ({ name: `midiServiceSetting.${service}.${member}.${key}`, key, field, value: serviceSetting(serviceId, memberId, key),
      save: (value: unknown) => setServiceSetting(serviceId, memberId, key, value) }));
    return rows.length ? rows : undefined;
  } catch { return undefined; }
}

/** A step's place in a use; a service with none comes last */
export const stepOrder = (step: string | undefined): number => { const at = (SERVICE_STEPS as readonly string[]).indexOf(step ?? ""); return at < 0 ? SERVICE_STEPS.length : at; };

/**
 * Every service with its providers or contributors, each in use or not, in the order of a use. What a setting on
 * another tab governs has a working copy of that setting's control: a service or provider says which (`setBy`), and a
 * contributor that is an optional rule (src/rules/registry.ts) has its rule's settings (midi's own: optionalRules.<key>;
 * a module's: the Rules tab's rows for it).
 * @param rules the optional rules as the registry lists them
 * @param own whether a rule's setting is one of midi's own
 * @param stored the table's stored provider choices
 */
export function serviceBlocks(rules: readonly ListedRule[], own: (setting: string) => boolean, stored: Stored = {}): ServiceBlock[] {
  const declared = new Map(declaredRuleRows(rules, own).map(row => [row.id, row]));
  const byId = new Map(rules.filter(rule => rule.settings.length).map(rule => [rule.id, rule]));
  const choices = new Map(serviceChoiceRows(stored).map(row => [row.id, row]));
  // Sorted first (by the step each is asked at, then by id): a setting's form name holds its service's and its member's place
  const ordered = [...list()].sort((a, b) => stepOrder(a.step) - stepOrder(b.step) || a.id.localeCompare(b.id));
  return ordered.map((service, at) => {
    const members = providers(service.id).map((p, index) => {
      const rule = byId.get(p.id);
      const ruleControls = rule ? own(rule.setting) ? rule.settings.map(spec => `optionalRules.${spec.key}`) : declared.get(rule.id)?.settings.map(row => row.name) ?? [] : [];
      // In use: a contributor that is available, a single service's provider that answers. Its own settings are drawn then
      const inUse = service.kind === "single" ? p.active : p.available;
      const settings = inUse ? settingRows(p.settings, at, index, service.id, p.id) : undefined;
      return { id: p.id, label: labelOf(p), available: p.available, inUse, copies: [...new Set([...ruleControls, ...(p.setBy ?? [])])], ...(settings ? { settings } : {}) };
    });
    const copies = [...(service.setBy ?? [])];
    const choice = choices.get(service.id);
    const settings = settingRows(service.settings, at, "s", service.id, "");
    const step = service.step ?? "other";
    return { id: service.id, kind: service.kind, label: service.label ?? service.description, description: service.description, step, firstOfStep: (ordered[at - 1]?.step ?? "other") !== step || at === 0,
      members, copies, ...(settings ? { settings } : {}),
      ...(choice ? { choice: { name: `midiServices.${service.id}`, chosen: choice.chosen, options: choice.options } } : {}),
      ownSetting: service.kind === "single" && hasOwnSelector(service.id) && !copies.length };
  });
}

/**
 * The tab's provider choices as stored: a provider per chosen service (blank: none stored). Services the form does
 * not show keep what was stored.
 * @param chosen service id to provider id, from the form
 */
export function storedServiceChoices<T extends ServiceChoice>(chosen: Record<string, string | undefined>, before: Record<string, T | undefined> = {}): Record<string, T> {
  // What else is stored for a service (the settings midi keeps for it) stays
  const result: Record<string, T> = {};
  for (const [id, choice] of Object.entries(before)) if (choice) result[id] = { ...choice };
  for (const [id, provider] of Object.entries(chosen)) {
    if (provider) result[id] = { ...(result[id] ?? {} as T), provider };
    else if (result[id]) delete result[id].provider;
  }
  for (const id of Object.keys(result)) if (!Object.keys(result[id]).length) delete result[id];
  return result;
}
