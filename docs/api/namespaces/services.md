# MidiQOL.services

[midi-qol API](../README.md) / Namespaces / services

midi's service registry: the behaviours other modules may replace, wrap, extend or use, and modules' own services

Defined in `module/api/services.ts:431`

## Index

| Name | Summary |
|---|---|
| [activeProviderId](#activeproviderid) | The id of a single service's active provider, before wrappers. |
| [all](#all) | Every available provider of a contributors service, highest priority first. |
| [define](#define) | Another module declares its own service, under its own id prefix ("my-module.loot"), so its providers can be replaced by other modules as midi's are. |
| [entries](#entries) | Every available provider of a contributors service with its id, highest priority first (for attributing answers). |
| [get](#get) | A single service's active provider with its wrappers applied, or undefined when none is available. |
| [hasOwnSelector](#hasownselector) | Whether a single service's provider is picked by a setting of its own (not the table's general choice) |
| [isProvider](#isprovider) | Whether `providerId` is the provider midi uses for a single service, e.g. |
| [list](#list) | Every service; its `label` (a short name) and `description` as text in the user's language |
| [problems](#problems) | The problems reported this session, once each with a count (the TroubleShooter lists them as problems) |
| [providers](#providers) | A service's providers or contributors, available or not, in registration order. |
| [register](#register) | *no comment* |
| [reportProblem](#reportproblem) | A provider or contributor failed or gave an answer midi could not use: it is skipped, and the problem recorded. |
| [setSetting](#setsetting) | Sets a declared setting: through its own storage, else kept by midi |
| [setting](#setting) | A declared setting's value: from its own storage, else what midi keeps, else its field's initial value. |
| [unregister](#unregister) | *no comment* |
| [unwrap](#unwrap) | *no comment* |
| [wrap](#wrap) | Wrap a single service's active provider: `wrap` gets it and returns the provider to use instead. |

## Functions

### activeProviderId

```ts
activeProviderId(serviceId: string): string | undefined
```

The id of a single service's active provider, before wrappers.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |

**Returns** `string | undefined`

Defined in `module/api/services.ts:306`

### all

```ts
all(serviceId: string): P[]
```

Every available provider of a contributors service, highest priority first.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |

**Returns** `P[]`

1 more overload in the source.

Defined in `module/api/services.ts:361`

### define

```ts
define(id: string, options: { kind: ServiceKind, label?: string, description: string, selector?: () => string | undefined, contract?: number, settings?: ServiceSettings, step?: ServiceStep, setBy?: readonly string[], failed?: Readonly<Record<string, () => unknown>> }): { register: (providerId: string, provider: P, providerOptions?: ProviderOptions | undefined) => void; get: () => P | undefined; all: () => P[]; }
```

Another module declares its own service, under its own id prefix ("my-module.loot"), so its providers can be replaced by other modules as midi's are. midi's ids (no prefix, or "midi-qol.") are refused.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the service's id, starting with the module's prefix |
| `options` | `{ kind: ServiceKind, label?: string, description: string, selector?: () => string \| undefined, contract?: number, settings?: ServiceSetting…` | `kind`: "single" or "contributors"; `description`: what the service does (listed by `list()`); `selector`: for a single service, the provider id the configuration picks; `contract`: the version of what the service reads from its providers |

**Returns** `{ register: (providerId: string, provider: P, providerOptions?: ProviderOptions | undefined) => void; get: () => P | undefined; all: () => …`

Defined in `module/api/services.ts:424`

### entries

```ts
entries(serviceId: string): { id: string, provider: P }[]
```

Every available provider of a contributors service with its id, highest priority first (for attributing answers).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |

**Returns** `{ id: string, provider: P }[]`

1 more overload in the source.

Defined in `module/api/services.ts:372`

### get

```ts
get(serviceId: string): P | undefined
```

A single service's active provider with its wrappers applied, or undefined when none is available.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |

**Returns** `P | undefined`

1 more overload in the source.

Defined in `module/api/services.ts:325`

### hasOwnSelector

```ts
hasOwnSelector(serviceId: string): boolean
```

Whether a single service's provider is picked by a setting of its own (not the table's general choice)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |

**Returns** `boolean`

Defined in `module/api/services.ts:403`

### isProvider

```ts
isProvider(serviceId: string, providerId: string): boolean
```

Whether `providerId` is the provider midi uses for a single service, e.g. for a module to stand down its own automation.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |
| `providerId` | `string` | the provider asked about |

**Returns** `boolean`

Defined in `module/api/services.ts:384`

### list

```ts
list(): { id: string, kind: ServiceKind, label?: string, description: string, contract?: number, settings?: ServiceSettings, step?: ServiceStep, setBy?: readonly string[] }[]
```

Every service; its `label` (a short name) and `description` as text in the user's language

**Returns** `{ id: string, kind: ServiceKind, label?: string, description: string, contract?: number, settings?: ServiceSettings, step?: ServiceStep, se…`

Defined in `module/api/services.ts:408`

### problems

```ts
problems(): ServiceProblem[]
```

The problems reported this session, once each with a count (the TroubleShooter lists them as problems)

**Returns** `ServiceProblem[]`

Defined in `module/api/services.ts:41`

### providers

```ts
providers(serviceId: string): { id: string, label?: string, priority: number, available: boolean, active: boolean, settings?: ServiceSettings, setBy?: readonly string[] }[]
```

A service's providers or contributors, available or not, in registration order.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |

**Returns** `{ id: string, label?: string, priority: number, available: boolean, active: boolean, settings?: ServiceSettings, setBy?: readonly string[] …`: for each: `available` (its module active, its rule on), `active` (a single service's provider in use) and the `settings` it declared

Defined in `module/api/services.ts:394`

### register

```ts
register(serviceId: string, providerId: string, provider: P, options?: ProviderOptions): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `providerId` | `string` |  |
| `provider` | `P` |  |
| `options?` | `ProviderOptions` |  |

**Returns** `void`

1 more overload in the source.

Defined in `module/api/services.ts:268`

### reportProblem

```ts
reportProblem(serviceId: string, providerId: string, message: string, err?: unknown): void
```

A provider or contributor failed or gave an answer midi could not use: it is skipped, and the problem recorded.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |
| `providerId` | `string` | the provider, contributor or wrapper that failed |
| `message` | `string` | what went wrong; recorded once per message, with a count |
| `err?` | `unknown` | the error caught, if there was one |

**Returns** `void`

Defined in `module/api/services.ts:50`

### setSetting

```ts
setSetting(serviceId: string, memberId: string, key: string, value: unknown): Promise<void>
```

Sets a declared setting: through its own storage, else kept by midi

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `memberId` | `string` |  |
| `key` | `string` |  |
| `value` | `unknown` |  |

**Returns** `Promise<void>`

Defined in `module/api/services.ts:185`

### setting

```ts
setting(serviceId: string, memberId: string, key: string): unknown
```

A declared setting's value: from its own storage, else what midi keeps, else its field's initial value.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the service's id |
| `memberId` | `string` | the provider or contributor that declared it; "" for a setting of the service itself |
| `key` | `string` | the setting's key in the schema |

**Returns** `unknown`

Defined in `module/api/services.ts:173`

### unregister

```ts
unregister(serviceId: string, providerId: string): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `providerId` | `string` |  |

**Returns** `void`

Defined in `module/api/services.ts:275`

### unwrap

```ts
unwrap(serviceId: string, wrapperId: string): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `wrapperId` | `string` |  |

**Returns** `void`

Defined in `module/api/services.ts:297`

### wrap

```ts
wrap(serviceId: string, wrapperId: string, wrapFn: (next: P) => P, options?: WrapperOptions): void
```

Wrap a single service's active provider: `wrap` gets it and returns the provider to use instead. With `whenAbsent` the wrapper also runs when there is no provider (`next` is then undefined).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` | the single service's id |
| `wrapperId` | `string` | the wrapper's id; registering it again replaces the wrapper |
| `wrapFn` | `(next: P) => P` | given the provider it wraps (`next`), returns the provider to use |
| `options?` | `WrapperOptions` | `priority`: higher wraps outermost; `whenAbsent`: also called when there is no provider |

**Returns** `void`

1 more overload in the source.

Defined in `module/api/services.ts:288`
