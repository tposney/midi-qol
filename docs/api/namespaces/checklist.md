# MidiQOL.checklist

[midi-qol API](../README.md) / Namespaces / checklist

The turn checklist: what a creature's owner should know at its turn's start and before ending it; contributors add items; the panel

Defined in `midi-qol.ts:590`

## Index

| Name | Summary |
|---|---|
| [contributors](#contributors) | *no comment* |
| [for](#for) | The checklist for a creature at a phase (both when none is given) |
| [open](#open) | *no comment* |
| [register](#register) | *no comment* |

## Functions

### contributors

```ts
contributors(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/lib/checklist.ts:125`

### for

```ts
for(actor: Actor.Implementation, phase?: ChecklistPhase): ChecklistItem[]
```

The checklist for a creature at a phase (both when none is given)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature |
| `phase?` | `ChecklistPhase` | `start` or `end` of its turn |

**Returns** `ChecklistItem[]`

Defined in `module/lib/checklist.ts:42`

### open

```ts
open(actor: Actor.Implementation): undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `undefined`

Defined in `midi-qol.ts:590`

### register

```ts
register(id: string, contributor: ChecklistContributor, options?: { priority?: number }): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `contributor` | `ChecklistContributor` |  |
| `options?` | `{ priority?: number }` | Default `{}` |

**Returns** `() => void`

Defined in `module/lib/checklist.ts:32`
