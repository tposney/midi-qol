# MidiQOL.genericActions.providers

[midi-qol API](../README.md) / Namespaces / genericActions.providers

*No comment in the source.*

Defined in `module/services/genericActions/registry.ts:675`

## Index

| Name | Summary |
|---|---|
| [list](#list) | An action's providers, and the one the GM chose (none: its own way) |
| [register](#register) | *no comment* |
| [set](#set) | *no comment* |

## Functions

### list

```ts
list(actionId: string): { id: string, label: string, chosen: boolean }[]
```

An action's providers, and the one the GM chose (none: its own way)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actionId` | `string` |  |

**Returns** `{ id: string, label: string, chosen: boolean }[]`

Defined in `module/services/genericActions/registry.ts:169`

### register

```ts
register(actionId: string, providerId: string, provider: ActionProvider): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actionId` | `string` |  |
| `providerId` | `string` |  |
| `provider` | `ActionProvider` |  |

**Returns** `() => void`

Defined in `module/services/genericActions/registry.ts:156`

### set

```ts
set(actionId: string, providerId: string | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actionId` | `string` |  |
| `providerId` | `string \| null` |  |

**Returns** `Promise<void>`

Defined in `module/services/genericActions/registry.ts:174`
