# MidiQOL.useOptions

[midi-qol API](../README.md) / Namespaces / useOptions

Register a provider of use options: choices offered as a use starts that change only that use and pay their own cost.

Defined in `module/services/useOptions/registry.ts:231`

## Index

| Name | Summary |
|---|---|
| [register](#register) | *no comment* |

## Functions

### register

```ts
register(id: string, provider: UseOptionProvider): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `provider` | `UseOptionProvider` |  |

**Returns** `() => void`

Defined in `module/services/useOptions/registry.ts:75`
