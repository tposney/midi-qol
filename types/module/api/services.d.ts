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
export type ServiceKind = "single" | "contributors";
/** The step of a use a service is asked at, in order; a service asked at none of them has no step */
export declare const SERVICE_STEPS: readonly ["targeting", "attack", "hit", "saves", "damage", "use"];
export type ServiceStep = typeof SERVICE_STEPS[number];
/**
 * The provider type of each service, by id. A service's file adds its entry by declaration merging, so
 * `MidiQOL.services.get("cover")` is typed; another module's own service does the same from its types.
 */
export interface MidiServices {
}
type ServiceId = keyof MidiServices & string;
/** Where a provider's or contributor's failure is reported (midi sets the TroubleShooter; the console otherwise). */
declare let problemReporter: (serviceId: string, providerId: string, message: string, err?: unknown) => void;
export declare function setServiceProblemReporter(reporter: typeof problemReporter): void;
export interface ServiceProblem {
    serviceId: string;
    providerId: string;
    message: string;
    count: number;
    lastError?: string;
}
/** The problems reported this session, once each with a count (the TroubleShooter lists them as problems) */
export declare function serviceProblems(): ServiceProblem[];
/**
 * A provider or contributor failed or gave an answer midi could not use: it is skipped, and the problem recorded.
 * @param serviceId the service's id
 * @param providerId the provider, contributor or wrapper that failed
 * @param message what went wrong; recorded once per message, with a count
 * @param err the error caught, if there was one
 */
export declare function reportServiceProblem(serviceId: string, providerId: string, message: string, err?: unknown): void;
/** What the table chose for a single service: its provider */
export interface ServiceChoice {
    provider?: string;
}
/** Where the table's choices are read from (midi: its settings). Cached providers are forgotten. */
export declare function setServiceChoices(reader: (serviceId: string) => ServiceChoice | undefined): void;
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
export declare function setServiceSettingsStore(store: ServiceSettingsStore): void;
/**
 * A declared setting's value: from its own storage, else what midi keeps, else its field's initial value.
 * @param serviceId the service's id
 * @param memberId the provider or contributor that declared it; "" for a setting of the service itself
 * @param key the setting's key in the schema
 */
export declare function serviceSetting(serviceId: string, memberId: string, key: string): unknown;
/** Sets a declared setting: through its own storage, else kept by midi */
export declare function setServiceSetting(serviceId: string, memberId: string, key: string, value: unknown): Promise<void>;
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
/** midi only: declare a service. */
export declare function defineService<P>(id: string, options: {
    kind: ServiceKind;
    label?: string;
    description: string;
    selector?: () => string | undefined;
    contract?: number;
    settings?: ServiceSettings;
    step?: ServiceStep;
    setBy?: readonly string[];
    failed?: Readonly<Record<string, () => unknown>>;
}): {
    register: (providerId: string, provider: P, providerOptions?: ProviderOptions) => void;
    get: () => P | undefined;
    all: () => P[];
};
export declare function register<K extends ServiceId>(serviceId: K, providerId: string, provider: MidiServices[K], options?: ProviderOptions): void;
export declare function register<P>(serviceId: string, providerId: string, provider: P, options?: ProviderOptions): void;
export declare function unregister(serviceId: string, providerId: string): void;
/**
 * Wrap a single service's active provider: `wrap` gets it and returns the provider to use instead.
 * With `whenAbsent` the wrapper also runs when there is no provider (`next` is then undefined).
 * @param serviceId the single service's id
 * @param wrapperId the wrapper's id; registering it again replaces the wrapper
 * @param wrapFn given the provider it wraps (`next`), returns the provider to use
 * @param options `priority`: higher wraps outermost; `whenAbsent`: also called when there is no provider
 */
export declare function wrap<K extends ServiceId>(serviceId: K, wrapperId: string, wrapFn: (next: MidiServices[K]) => MidiServices[K], options?: WrapperOptions): void;
export declare function wrap<P>(serviceId: string, wrapperId: string, wrapFn: (next: P) => P, options?: WrapperOptions): void;
export declare function unwrap(serviceId: string, wrapperId: string): void;
/**
 * The id of a single service's active provider, before wrappers.
 * @param serviceId the service's id
 */
export declare function activeProviderId(serviceId: string): string | undefined;
/**
 * A single service's active provider with its wrappers applied, or undefined when none is available.
 * @param serviceId the service's id
 */
export declare function get<K extends ServiceId>(serviceId: K): MidiServices[K] | undefined;
export declare function get<P>(serviceId: string): P | undefined;
/**
 * Every available provider of a contributors service, highest priority first.
 * @param serviceId the service's id
 */
export declare function all<K extends ServiceId>(serviceId: K): MidiServices[K][];
export declare function all<P>(serviceId: string): P[];
/**
 * Every available provider of a contributors service with its id, highest priority first (for attributing answers).
 * @param serviceId the service's id
 */
export declare function entries<K extends ServiceId>(serviceId: K): {
    id: string;
    provider: MidiServices[K];
}[];
export declare function entries<P>(serviceId: string): {
    id: string;
    provider: P;
}[];
/**
 * Whether `providerId` is the provider midi uses for a single service, e.g. for a module to stand down its own automation.
 * @param serviceId the service's id
 * @param providerId the provider asked about
 */
export declare function isProvider(serviceId: string, providerId: string): boolean;
/**
 * A service's providers or contributors, available or not, in registration order.
 * @param serviceId the service's id
 * @returns for each: `available` (its module active, its rule on), `active` (a single service's provider in use) and
 * the `settings` it declared
 */
export declare function providers(serviceId: string): {
    id: string;
    label?: string;
    priority: number;
    available: boolean;
    active: boolean;
    settings?: ServiceSettings;
    setBy?: readonly string[];
}[];
/** Whether a single service's provider is picked by a setting of its own (not the table's general choice) */
export declare function hasOwnSelector(serviceId: string): boolean;
/** Every service; its `label` (a short name) and `description` as text in the user's language */
export declare function list(): {
    id: string;
    kind: ServiceKind;
    label?: string;
    description: string;
    contract?: number;
    settings?: ServiceSettings;
    step?: ServiceStep;
    setBy?: readonly string[];
}[];
/** Forget cached providers, e.g. after a setting that selects one changed. */
export declare function refreshServices(): void;
/**
 * Another module declares its own service, under its own id prefix ("my-module.loot"), so its providers can be
 * replaced by other modules as midi's are. midi's ids (no prefix, or "midi-qol.") are refused.
 * @param id the service's id, starting with the module's prefix
 * @param options `kind`: "single" or "contributors"; `description`: what the service does (listed by `list()`); `selector`: for a single service, the provider id the configuration picks; `contract`: the version of what the service reads from its providers
 */
export declare function defineModuleService<P>(id: string, options: {
    kind: ServiceKind;
    label?: string;
    description: string;
    selector?: () => string | undefined;
    contract?: number;
    settings?: ServiceSettings;
    step?: ServiceStep;
    setBy?: readonly string[];
    failed?: Readonly<Record<string, () => unknown>>;
}): {
    register: (providerId: string, provider: P, providerOptions?: ProviderOptions) => void;
    get: () => P | undefined;
    all: () => P[];
};
/** midi's service registry: the behaviours other modules may replace, wrap, extend or use, and modules' own services */
export declare const servicesApi: {
    define: typeof defineModuleService;
    register: typeof register;
    unregister: typeof unregister;
    wrap: typeof wrap;
    unwrap: typeof unwrap;
    get: typeof get;
    all: typeof all;
    entries: typeof entries;
    isProvider: typeof isProvider;
    providers: typeof providers;
    list: typeof list;
    activeProviderId: typeof activeProviderId;
    hasOwnSelector: typeof hasOwnSelector;
    setting: typeof serviceSetting;
    setSetting: typeof setServiceSetting;
    reportProblem: typeof reportServiceProblem;
    problems: typeof serviceProblems;
};
export {};
