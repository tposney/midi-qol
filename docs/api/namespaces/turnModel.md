# MidiQOL.turnModel

[midi-qol API](../README.md) / Namespaces / turnModel

A creature's turn model, what a HUD shows for it (what it can do and what that costs): cached, built when needed, or built now.

Defined in `module/services/turnModel/model.ts:275`

## Index

| Name | Summary |
|---|---|
| [build](#build) | The turn model for a creature, built now |
| [get](#get) | The creature's turn model: the cached one, else built |
| [peek](#peek) | The last model built for the creature, without building one (it may be stale: listen to turnModelChanged) |

## Functions

### build

```ts
build(ref: TokenRef): Promise<TurnModel | undefined>
```

The turn model for a creature, built now

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `TokenRef` | the creature: its actor, its token or a uuid |

**Returns** `Promise<TurnModel | undefined>`

Defined in `module/services/turnModel/model.ts:153`

### get

```ts
get(ref: TokenRef): Promise<TurnModel | undefined>
```

The creature's turn model: the cached one, else built

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `TokenRef` | the creature: its actor, its token or a uuid |

**Returns** `Promise<TurnModel | undefined>`

Defined in `module/services/turnModel/model.ts:233`

### peek

```ts
peek(ref: TokenRef): TurnModel | undefined
```

The last model built for the creature, without building one (it may be stale: listen to turnModelChanged)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `TokenRef` | the creature: its actor, its token or a uuid |

**Returns** `TurnModel | undefined`

Defined in `module/services/turnModel/model.ts:249`
