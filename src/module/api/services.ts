/**
 * midi's service registry: each behaviour other modules may replace, wrap, extend or use on its own.
 *
 * - A "single" service has one active provider (the one its selector picks, else the highest priority available one);
 *   other modules wrap it to adjust its answers.
 * - A "contributors" service runs every available provider and the caller combines their results.
 *
 * The table's choice (midi's settings, `setServiceChoices`): which provider a single service with no selector of its
 * own uses. A contributor that is a rule of its own is switched by its rule's setting (src/rules/registry.ts).
 *
 * Other modules register in the `midi-qol.registerServices` hook (fired at midi's init with this registry) or later
 * through `MidiQOL.services`. Names are listed in docs/surface.json.
 */

import { isAvailable, Registry } from "./registry.js";

export type ServiceKind = "single" | "contributors";

/** The step of a use a service is asked at, in order; a service asked at none of them has no step */
export const SERVICE_STEPS = ["targeting", "attack", "hit", "saves", "damage", "use"] as const;
export type ServiceStep = typeof SERVICE_STEPS[number];

/**
 * The provider type of each service, by id. A service's file adds its entry by declaration merging, so
 * `MidiQOL.services.get("cover")` is typed; another module's own service does the same from its types.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface MidiServices {}
type ServiceId = keyof MidiServices & string;

/** Where a provider's or contributor's failure is reported (midi sets the TroubleShooter; the console otherwise). */
let problemReporter: (serviceId: string, providerId: string, message: string, err?: unknown) => void =
  (serviceId, providerId, message, err) => console.warn(`midi-qol | ${serviceId} | ${providerId}: ${message}`, err ?? "");

export function setServiceProblemReporter(reporter: typeof problemReporter) { problemReporter = reporter; }

export interface ServiceProblem { serviceId: string, providerId: string, message: string, count: number, lastError?: string }
const serviceProblemLog = new Map<string, ServiceProblem>();

/** The problems reported this session, once each with a count (the TroubleShooter lists them as problems) */
export function serviceProblems(): ServiceProblem[] { return [...serviceProblemLog.values()]; }

/**
 * A provider or contributor failed or gave an answer midi could not use: it is skipped, and the problem recorded.
 * @param serviceId the service's id
 * @param providerId the provider, contributor or wrapper that failed
 * @param message what went wrong; recorded once per message, with a count
 * @param err the error caught, if there was one
 */
export function reportServiceProblem(serviceId: string, providerId: string, message: string, err?: unknown) {
  const key = `${serviceId}|${providerId}|${message}`;
  const known = serviceProblemLog.get(key);
  const lastError = err instanceof Error ? err.message : err === undefined ? undefined : String(err);
  serviceProblemLog.set(key, { serviceId, providerId, message, count: (known?.count ?? 0) + 1, ...(lastError ? { lastError } : known?.lastError ? { lastError: known.lastError } : {}) });
  try { problemReporter(serviceId, providerId, message, err); }
  catch { console.warn(`midi-qol | ${serviceId} | ${providerId}: ${message}`, err ?? ""); }
}

/** midi's own providers (`midi-qol`, `midi-qol.<name>`) are not guarded: a failure there is midi's to see */
const isOwnProvider = (providerId: string) => providerId === "midi-qol" || providerId.startsWith("midi-qol.");

type Callable = (...args: unknown[]) => unknown;
const guards = new WeakMap<object, Map<string, unknown>>();

/**
 * Another module's provider as its service's callers get it: a method that throws, or whose promise rejects, is
 * reported (reportServiceProblem, once per message with a count) and answered by `fallback` instead, so one module's
 * error never stops midi's use of a service. Properties that are not methods pass through.
 * @param serviceId the service
 * @param providerId the provider (with its wrappers) the failure is reported against
 * @param provider what the service's callers would get
 * @param fallback the answer instead: midi's own provider's (a single service), the service's empty value (contributors)
 */
function guarded<P>(serviceId: string, providerId: string, provider: P, fallback: (method: string | undefined, args: unknown[]) => unknown): P {
  if (provider === null || (typeof provider !== "object" && typeof provider !== "function")) return provider;
  const key = `${serviceId}|${providerId}`;
  let byService = guards.get(provider as object);
  if (byService?.has(key)) return byService.get(key) as P;
  const call = (method: string | undefined, fn: Callable, self: unknown, args: unknown[]): unknown => {
    const fail = (err: unknown) => {
      reportServiceProblem(serviceId, providerId, `${method ?? "its call"} failed`, err);
      return fallback(method, args);
    };
    try {
      const result = fn.apply(self, args);
      return result && typeof (result as { then?: unknown }).then === "function" ? Promise.resolve(result).catch(fail) : result;
    } catch (err) { return fail(err); }
  };
  const methods = new Map<string | symbol, Callable>();
  const proxy = new Proxy(provider as object, {
    apply: (target, self, args) => call(undefined, target as Callable, self, args),
    get: (target, prop) => {
      // The target as receiver: a class's private fields are only readable on the instance itself
      const value = Reflect.get(target, prop, target);
      if (typeof value !== "function" || typeof prop !== "string" || prop === "constructor") return value;
      let method = methods.get(prop);
      if (!method) methods.set(prop, method = (...args: unknown[]) => call(prop, value as Callable, target, args));
      return method;
    }
  });
  if (!byService) guards.set(provider as object, byService = new Map());
  byService.set(key, proxy);
  return proxy as P;
}

/** A contributor guarded: a method that fails gives the service's declared empty answer for it */
function guardedContributor<P>(service: ServiceEntry<P>, providerId: string, provider: P): P {
  if (isOwnProvider(providerId)) return provider;
  return guarded(service.id, providerId, provider, method => method ? service.failed?.[method]?.() : undefined);
}

/** What the table chose for a single service: its provider */
export interface ServiceChoice { provider?: string }

let choiceOf: (serviceId: string) => ServiceChoice | undefined = () => undefined;

/** Where the table's choices are read from (midi: its settings). Cached providers are forgotten. */
export function setServiceChoices(reader: (serviceId: string) => ServiceChoice | undefined) {
  choiceOf = reader;
  refreshServices();
}

function choice(serviceId: string): ServiceChoice | undefined {
  try { return choiceOf(serviceId); } catch { return undefined; }
}

/**
 * Settings a service, a provider or a contributor declares: a schema (Foundry data fields by key: a field's label, hint,
 * choices and initial are the setting's). The settings panel draws them while the provider or contributor is in use.
 * With no `get` and `set` midi keeps the values (in its own settings, by service and provider: saved with the world,
 * exported with midi's settings); read one with `MidiQOL.services.setting(serviceId, providerId, key)`.
 *
 *   MidiQOL.services.register("cover", "my-module", provider, { label: "My Module", settings: {
 *     schema: () => ({ strict: new foundry.data.fields.BooleanField({ label: "Strict corners", initial: false }) }) } });
 *   MidiQOL.services.setting("cover", "my-module", "strict")   // false until the table sets it
 *
 * A module that keeps the values itself gives both: get: key => game.settings.get("my-module", key),
 * set: (key, value) => game.settings.set("my-module", key, value).
 */
export interface ServiceSettings {
  /** Made when asked for: Foundry's field classes exist only after init */
  schema: () => Record<string, unknown>;
  get?(key: string): unknown;
  set?(key: string, value: unknown): Promise<unknown> | unknown;
}

/** Where midi keeps the values of settings declared without storage of their own (midi: its config settings); `memberId` "" is the service's own */
export interface ServiceSettingsStore {
  get(serviceId: string, memberId: string, key: string): unknown;
  set(serviceId: string, memberId: string, key: string, value: unknown): Promise<unknown> | unknown;
}

const kept = new Map<string, unknown>();
let settingsStore: ServiceSettingsStore = {
  get: (serviceId, memberId, key) => kept.get(`${serviceId}|${memberId}|${key}`),
  set: (serviceId, memberId, key, value) => { kept.set(`${serviceId}|${memberId}|${key}`, value); }
};

export function setServiceSettingsStore(store: ServiceSettingsStore) { settingsStore = store; }

/** The settings a service (`memberId` "" or left out) or one of its providers or contributors declared */
function declaredSettings(serviceId: string, memberId = ""): ServiceSettings | undefined {
  const service = services.get(serviceId);
  return memberId ? service?.providers.get(memberId)?.meta.settings : service?.settings;
}

/**
 * A declared setting's value: from its own storage, else what midi keeps, else its field's initial value.
 * @param serviceId the service's id
 * @param memberId the provider or contributor that declared it; "" for a setting of the service itself
 * @param key the setting's key in the schema
 */
export function serviceSetting(serviceId: string, memberId: string, key: string): unknown {
  const declared = declaredSettings(serviceId, memberId);
  if (declared?.get) return declared.get(key);
  const stored = settingsStore.get(serviceId, memberId, key);
  if (stored !== undefined) return stored;
  try {
    const initial = (declared?.schema()[key] as { initial?: unknown } | undefined)?.initial;
    return typeof initial === "function" ? (initial as () => unknown)() : initial;
  } catch { return undefined; }
}

/** Sets a declared setting: through its own storage, else kept by midi */
export async function setServiceSetting(serviceId: string, memberId: string, key: string, value: unknown): Promise<void> {
  const declared = declaredSettings(serviceId, memberId);
  if (declared?.set) await declared.set(key, value);
  else await settingsStore.set(serviceId, memberId, key, value);
}

export interface WrapperOptions {
  /** Higher wraps outermost (is asked first); equal priorities keep registration order. Default 0. */
  priority?: number;
  /** Also called when no provider is selected or available, with `next` undefined, so it can answer on its own. */
  whenAbsent?: boolean;
}

export interface ProviderOptions {
  /** Higher wins among available providers when no selector picks one; midi's own providers use 0. */
  priority?: number;
  /** False when the provider can't answer (its module is not active): it is skipped. */
  available?: () => boolean;
  /** For a settings drop-down. */
  label?: string;
  /** Its own settings, drawn in the settings panel while it is in use. */
  settings?: ServiceSettings;
  /** The settings panel's controls (by form name: a config key) that switch or shape it: the panel copies them beside it. */
  setBy?: readonly string[];
}

interface ServiceEntry<P> {
  id: string;
  kind: ServiceKind;
  /** A short name for a settings heading (a lang key, or text) */
  label?: string;
  /** What the service is asked (a lang key, or text) */
  description: string;
  /** The version of what the service reads from its providers or contributors (a field added: raised), if it says */
  contract?: number;
  /** For a single service: the provider id the configuration picks (e.g. a midi setting), or undefined. */
  selector?: () => string | undefined;
  /** Settings of the service itself: they apply whichever provider answers */
  settings?: ServiceSettings;
  /** Where in a use it is asked: settings and rules are listed in that order */
  step?: ServiceStep;
  /** The settings panel's controls that choose for the service or shape it */
  setBy?: readonly string[];
  providers: Registry<P, { label?: string, settings?: ServiceSettings, setBy?: readonly string[] }>;
  wrappers: Registry<(next: P) => P, { whenAbsent: boolean }>;
  resolved?: P | null;
  /** The selector's value `resolved` was chosen for: settings can change in memory without a hook */
  resolvedFor?: string;
  /** A contributor's method that throws gives this instead (a method not named: undefined) */
  failed?: Readonly<Record<string, () => unknown>>;
}

/** A label as text: it may be a lang key; before the game exists (and in unit tests) it is given as it is */
const localized = (label: string): string => (typeof game !== "undefined" ? game.i18n?.localize(label) : undefined) ?? label;

const services = new Map<string, ServiceEntry<unknown>>();

function entry<P>(serviceId: string): ServiceEntry<P> {
  const service = services.get(serviceId);
  if (!service) throw new Error(`midi-qol | no service "${serviceId}"`);
  return service as ServiceEntry<P>;
}

function changed(service: { id: string, resolved?: unknown }) {
  service.resolved = undefined;
  Hooks.callAll("midi-qol.servicesChanged", service.id);
}

/** midi only: declare a service. */
export function defineService<P>(id: string, options: { kind: ServiceKind, label?: string, description: string, selector?: () => string | undefined, contract?: number, settings?: ServiceSettings, step?: ServiceStep, setBy?: readonly string[], failed?: Readonly<Record<string, () => unknown>> }) {
  if (services.has(id)) throw new Error(`midi-qol | service "${id}" is already defined`);
  const service: ServiceEntry<unknown> = {
    id, kind: options.kind, label: options.label, description: options.description, selector: options.selector, contract: options.contract, settings: options.settings, step: options.step, setBy: options.setBy, failed: options.failed,
    providers: new Registry(() => changed(service)), wrappers: new Registry(() => changed(service))
  };
  services.set(id, service);
  return {
    register: (providerId: string, provider: P, providerOptions?: ProviderOptions) => register<P>(id, providerId, provider, providerOptions),
    get: () => get<P>(id),
    all: () => all<P>(id),
  };
}

export function register<K extends ServiceId>(serviceId: K, providerId: string, provider: MidiServices[K], options?: ProviderOptions): void;
export function register<P>(serviceId: string, providerId: string, provider: P, options?: ProviderOptions): void;
export function register<P>(serviceId: string, providerId: string, provider: P, options: ProviderOptions = {}) {
  const service = entry<P>(serviceId);
  service.providers.set(providerId, provider, options, { label: options.label, settings: options.settings, setBy: options.setBy });
}

export function unregister(serviceId: string, providerId: string) {
  const service = entry(serviceId);
  service.providers.delete(providerId);
}

/**
 * Wrap a single service's active provider: `wrap` gets it and returns the provider to use instead.
 * With `whenAbsent` the wrapper also runs when there is no provider (`next` is then undefined).
 * @param serviceId the single service's id
 * @param wrapperId the wrapper's id; registering it again replaces the wrapper
 * @param wrapFn given the provider it wraps (`next`), returns the provider to use
 * @param options `priority`: higher wraps outermost; `whenAbsent`: also called when there is no provider
 */
export function wrap<K extends ServiceId>(serviceId: K, wrapperId: string, wrapFn: (next: MidiServices[K]) => MidiServices[K], options?: WrapperOptions): void;
export function wrap<P>(serviceId: string, wrapperId: string, wrapFn: (next: P) => P, options?: WrapperOptions): void;
export function wrap<P>(serviceId: string, wrapperId: string, wrapFn: (next: P) => P, options: WrapperOptions = {}) {
  const service = entry<P>(serviceId);
  // A wrapper registered again goes last among its priority (outermost), as a new one would
  if (service.wrappers.has(wrapperId)) service.wrappers.delete(wrapperId);
  service.wrappers.set(wrapperId, wrapFn, { priority: options.priority }, { whenAbsent: !!options.whenAbsent });
}

export function unwrap(serviceId: string, wrapperId: string) {
  const service = entry(serviceId);
  service.wrappers.delete(wrapperId);
}

/**
 * The id of a single service's active provider, before wrappers.
 * @param serviceId the service's id
 */
export function activeProviderId(serviceId: string): string | undefined {
  const service = entry(serviceId);
  const selected = service.selector?.();
  if (selected !== undefined) {
    const chosen = service.providers.get(selected);
    return chosen && isAvailable(chosen) ? chosen.id : undefined;
  }
  // The table's choice, while it can answer (its module active); else the highest priority that can
  const picked = choice(serviceId)?.provider;
  const chosen = picked ? service.providers.get(picked) : undefined;
  if (chosen && isAvailable(chosen)) return chosen.id;
  return service.providers.entries()[0]?.id;
}


/**
 * A single service's active provider with its wrappers applied, or undefined when none is available.
 * @param serviceId the service's id
 */
export function get<K extends ServiceId>(serviceId: K): MidiServices[K] | undefined;
export function get<P>(serviceId: string): P | undefined;
export function get<P>(serviceId: string): P | undefined {
  const service = entry<P>(serviceId);
  if (service.kind !== "single") throw new Error(`midi-qol | service "${serviceId}" has contributors: use all()`);
  const selected = service.selector?.() ?? choice(serviceId)?.provider;
  if (service.resolved !== undefined && service.resolvedFor === selected) return service.resolved ?? undefined;
  const id = activeProviderId(serviceId);
  let provider = id ? service.providers.get(id)?.value : undefined;
  // Applied innermost first: lowest priority, and among equals the first registered
  const innermostFirst = service.wrappers.list().map((w, index) => ({ w, index })).sort((a, b) => a.w.priority - b.w.priority || a.index - b.index).map(e => e.w);
  for (const { id: wrapperId, value: wrap, meta } of innermostFirst) {
    if (!provider && !meta.whenAbsent) continue;
    try { provider = wrap(provider as P) ?? provider; }
    catch (err) { reportServiceProblem(serviceId, wrapperId, "its wrapper failed and is skipped", err); }
  }
  // Another module's provider, or any wrapped one, falls back to midi's own when it throws
  const own = service.providers.entries().find(p => isOwnProvider(p.id))?.value;
  if (provider && provider !== own) {
    const wrappers = innermostFirst.map(w => w.id);
    const by = [id ?? "(none)", ...wrappers].join(" < ");
    provider = guarded(serviceId, by, provider, (method, args) => {
      if (!own) return undefined;
      const fn = method ? (own as Record<string, unknown>)[method] : own;
      return typeof fn === "function" ? (fn as Callable).apply(own, args) : undefined;
    });
  }
  service.resolved = provider ?? null;
  service.resolvedFor = selected;
  return provider;
}

/**
 * Every available provider of a contributors service, highest priority first.
 * @param serviceId the service's id
 */
export function all<K extends ServiceId>(serviceId: K): MidiServices[K][];
export function all<P>(serviceId: string): P[];
export function all<P>(serviceId: string): P[] {
  const service = entry<P>(serviceId);
  return service.providers.entries().map(p => guardedContributor(service, p.id, p.value));
}

/**
 * Every available provider of a contributors service with its id, highest priority first (for attributing answers).
 * @param serviceId the service's id
 */
export function entries<K extends ServiceId>(serviceId: K): { id: string, provider: MidiServices[K] }[];
export function entries<P>(serviceId: string): { id: string, provider: P }[];
export function entries<P>(serviceId: string): { id: string, provider: P }[] {
  const service = entry<P>(serviceId);
  return service.providers.entries().map(p => ({ id: p.id, provider: guardedContributor(service, p.id, p.value) }));
}

/**
 * Whether `providerId` is the provider midi uses for a single service, e.g. for a module to stand down its own automation.
 * @param serviceId the service's id
 * @param providerId the provider asked about
 */
export function isProvider(serviceId: string, providerId: string): boolean {
  return services.has(serviceId) && activeProviderId(serviceId) === providerId;
}

/**
 * A service's providers or contributors, available or not, in registration order.
 * @param serviceId the service's id
 * @returns for each: `available` (its module active, its rule on), `active` (a single service's provider in use) and
 * the `settings` it declared
 */
export function providers(serviceId: string): { id: string, label?: string, priority: number, available: boolean, active: boolean, settings?: ServiceSettings, setBy?: readonly string[] }[] {
  const service = entry(serviceId);
  const active = service.kind === "single" ? activeProviderId(serviceId) : undefined;
  // A label may be a lang key (a provider registered before translations load, at init)
  return service.providers.list().map(p => ({ id: p.id, label: p.meta.label && localized(p.meta.label), priority: p.priority, available: isAvailable(p), active: p.id === active,
    ...(p.meta.settings ? { settings: p.meta.settings } : {}), ...(p.meta.setBy ? { setBy: p.meta.setBy } : {}) }));
}

/** Whether a single service's provider is picked by a setting of its own (not the table's general choice) */
export function hasOwnSelector(serviceId: string): boolean {
  return !!entry(serviceId).selector;
}

/** Every service; its `label` (a short name) and `description` as text in the user's language */
export function list(): { id: string, kind: ServiceKind, label?: string, description: string, contract?: number, settings?: ServiceSettings, step?: ServiceStep, setBy?: readonly string[] }[] {
  return [...services.values()].map(s => ({ id: s.id, kind: s.kind, ...(s.label ? { label: localized(s.label) } : {}), description: localized(s.description), ...(s.contract ? { contract: s.contract } : {}), ...(s.settings ? { settings: s.settings } : {}),
    ...(s.step ? { step: s.step } : {}), ...(s.setBy ? { setBy: s.setBy } : {}) }));
}

/** Forget cached providers, e.g. after a setting that selects one changed. */
export function refreshServices() {
  for (const service of services.values()) changed(service);
}

/**
 * Another module declares its own service, under its own id prefix ("my-module.loot"), so its providers can be
 * replaced by other modules as midi's are. midi's ids (no prefix, or "midi-qol.") are refused.
 * @param id the service's id, starting with the module's prefix
 * @param options `kind`: "single" or "contributors"; `description`: what the service does (listed by `list()`); `selector`: for a single service, the provider id the configuration picks; `contract`: the version of what the service reads from its providers
 */
export function defineModuleService<P>(id: string, options: { kind: ServiceKind, label?: string, description: string, selector?: () => string | undefined, contract?: number, settings?: ServiceSettings, step?: ServiceStep, setBy?: readonly string[], failed?: Readonly<Record<string, () => unknown>> }) {
  const prefix = id.includes(".") ? id.slice(0, id.indexOf(".")) : "";
  if (!prefix || prefix === "midi-qol") throw new Error(`midi-qol | services.define: "${id}" needs the defining module's prefix ("my-module.${id}")`);
  return defineService<P>(id, options);
}

/** midi's service registry: the behaviours other modules may replace, wrap, extend or use, and modules' own services */
export const servicesApi = { define: defineModuleService, register, unregister, wrap, unwrap, get, all, entries, isProvider, providers, list, activeProviderId, hasOwnSelector, setting: serviceSetting, setSetting: setServiceSetting, reportProblem: reportServiceProblem, problems: serviceProblems };
