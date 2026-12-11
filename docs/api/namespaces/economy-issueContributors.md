# MidiQOL.economy.issueContributors

[midi-qol API](../README.md) / Namespaces / economy.issueContributors

*No comment in the source.*

Defined in `module/services/economy/issues.ts:178`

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

Defined in `module/services/economy/issues.ts:178`

### register

```ts
register(id: string, contributor: IssueContributor, options?: { priority?: number }): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `contributor` | `IssueContributor` |  |
| `options?` | `{ priority?: number }` | Default `{}` |

**Returns** `() => void`

Defined in `module/services/economy/issues.ts:49`
