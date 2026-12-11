# MidiQOL.economy.costContributors

[midi-qol API](../README.md) / Namespaces / economy.costContributors

*No comment in the source.*

Defined in `module/services/economy/cost.ts:248`

## Index

| Name | Summary |
|---|---|
| [entries](#entries) | *no comment* |
| [register](#register) | *no comment* |

## Functions

### entries

```ts
entries(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/services/economy/cost.ts:248`

### register

```ts
register(id: string, contributor: CostContributor, options?: { priority?: number }): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `contributor` | `CostContributor` |  |
| `options?` | `{ priority?: number }` | Default `{}` |

**Returns** `() => void`

Defined in `module/services/economy/cost.ts:34`
