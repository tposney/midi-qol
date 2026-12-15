# MidiQOL.internals.knowledgeStore

[midi-qol API](../README.md) / Namespaces / internals.knowledgeStore

What the party knows about creatures: the stored records, and records merged in (the active GM)

Defined in `module/api/internals.ts:52`

## Index

| Name | Summary |
|---|---|
| [kindName](#kindname) | *no comment* |
| [merge](#merge) | *no comment* |
| [ownTrait](#owntrait) | Whether a damage trait is the creature's own: in its own data, or given by a lasting effect of its own (an item's passive effect), not by a temporary one. |
| [records](#records) | *no comment* |

## Functions

### kindName

```ts
kindName(tokenUuid: string): string | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenUuid` | `string` |  |

**Returns** `string | undefined`

Defined in `module/lib/creatureKnowledge.ts:293`

### merge

```ts
merge(records: Record<string, KindRecord | null>): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `records` | `Record<string, KindRecord \| null>` |  |

**Returns** `Promise<void>`

Defined in `module/lib/creatureKnowledge.ts:294`

### ownTrait

```ts
ownTrait(actor: Actor.Implementation, trait: "di" | "dr" | "dv", type: string): boolean
```

Whether a damage trait is the creature's own: in its own data, or given by a lasting effect of its own (an item's passive effect), not by a temporary one. Unknown data (another system's): taken as its own.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `trait` | `"di" \| "dr" \| "dv"` |  |
| `type` | `string` |  |

**Returns** `boolean`

Defined in `module/lib/creatureKnowledge.ts:186`

### records

```ts
records(): Record<string, KindRecord>
```

*No comment in the source.*

**Returns** `Record<string, KindRecord>`

Defined in `module/lib/creatureKnowledge.ts:292`
