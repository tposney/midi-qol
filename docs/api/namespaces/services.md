# MidiQOL.services

[midi-qol API](../README.md) / Namespaces / services

midi's service registry: the behaviours other modules may replace, wrap, extend or use, and modules' own services

Defined in `module/api/services.ts:244`

## Index

| Name | Summary |
|---|---|
| [activeProviderId](#activeproviderid) | The id of a single service's active provider, before wrappers. |
| [all](#all) | Every available provider of a contributors service, highest priority first. |
| [define](#define) | Another module declares its own service, under its own id prefix ("my-module.loot"), so its providers can be replaced by other modules as midi's are. |
| [entries](#entries) | Every available provider of a contributors service with its id, highest priority first (for attributing answers). |
| [get](#get) | A single service's active provider with its wrappers applied, or undefined when none is available. |
| [isProvider](#isprovider) | Whether `providerId` is the provider midi uses for a single service, e.g. |
| [list](#list) | *no comment* |
| [problems](#problems) | The problems reported this session, once each with a count (the TroubleShooter lists them as problems) |
| [providers](#providers) | *no comment* |
| [register](#register) | *no comment* |
| [reportProblem](#reportproblem) | A provider or contributor failed or gave an answer midi could not use: it is skipped, and the problem recorded. |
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

Defined in `module/api/services.ts:149`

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

Defined in `module/api/services.ts:188`

### define

```ts
define(id: string, options: { kind: ServiceKind, description: string, selector?: () => string | undefined, contract?: number }): { register: (providerId: string, provider: P, providerOptions?: ProviderOptions | undefined) => void; get: () => P | undefined; all: () => P[]; }
```

Another module declares its own service, under its own id prefix ("my-module.loot"), so its providers can be replaced by other modules as midi's are. midi's ids (no prefix, or "midi-qol.") are refused.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the service's id, starting with the module's prefix |
| `options` | `{ kind: ServiceKind, description: string, selector?: () => string \| undefined, contract?: number }` | `kind`: "single" or "contributors"; `description`: what the service does (listed by `list()`); `selector`: for a single service, the provider id the configuration picks; `contract`: the version of what the service reads from its providers |

**Returns** `{ register: (providerId: string, provider: P, providerOptions?: ProviderOptions | undefined) => void; get: () => P | undefined; all: () => …`

Defined in `module/api/services.ts:237`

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

Defined in `module/api/services.ts:199`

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

Defined in `module/api/services.ts:163`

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

Defined in `module/api/services.ts:211`

### list

```ts
list(): { id: string, kind: ServiceKind, description: string, contract?: number }[]
```

*No comment in the source.*

**Returns** `{ id: string, kind: ServiceKind, description: string, contract?: number }[]`

Defined in `module/api/services.ts:222`

### problems

```ts
problems(): ServiceProblem[]
```

The problems reported this session, once each with a count (the TroubleShooter lists them as problems)

**Returns** `ServiceProblem[]`

Defined in `module/api/services.ts:34`

### providers

```ts
providers(serviceId: string): { id: string, label?: string, priority: number, available: boolean, active: boolean }[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |

**Returns** `{ id: string, label?: string, priority: number, available: boolean, active: boolean }[]`

Defined in `module/api/services.ts:215`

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

Defined in `module/api/services.ts:111`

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

Defined in `module/api/services.ts:43`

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

Defined in `module/api/services.ts:118`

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

Defined in `module/api/services.ts:140`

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

Defined in `module/api/services.ts:131`
