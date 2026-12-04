# MidiQOL.forcedMovement

[midi-qol API](../README.md) / Namespaces / forcedMovement

Move a creature without using its movement (push, pull, slide), through the forced movement provider (midi's, or CAT's).

Defined in `module/services/forcedMovement/service.ts:190`

## Index

| Name | Summary |
|---|---|
| [move](#move) | *no comment* |
| [pull](#pull) | *no comment* |
| [push](#push) | *no comment* |
| [slide](#slide) | *no comment* |

## Functions

### move

```ts
move(request: ForcedMoveRequest): Promise<ForcedMoveResult>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `ForcedMoveRequest` |  |

**Returns** `Promise<ForcedMoveResult>`

Defined in `module/services/forcedMovement/service.ts:178`

### pull

```ts
pull(target: TokenRef, options: { towards: TokenRef | Point, distance: number }): Promise<ForcedMoveResult>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenRef` |  |
| `options` | `{ towards: TokenRef \| Point, distance: number }` |  |

**Returns** `Promise<ForcedMoveResult>`

Defined in `module/services/forcedMovement/service.ts:197`

### push

```ts
push(target: TokenRef, options: { from: TokenRef | Point, distance: number }): Promise<{ moved: number; }>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenRef` |  |
| `options` | `{ from: TokenRef \| Point, distance: number }` |  |

**Returns** `Promise<{ moved: number; }>`

Defined in `module/services/forcedMovement/service.ts:191`

### slide

```ts
slide(target: TokenRef, options: { angle: number, distance: number }): Promise<ForcedMoveResult>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenRef` |  |
| `options` | `{ angle: number, distance: number }` |  |

**Returns** `Promise<ForcedMoveResult>`

Defined in `module/services/forcedMovement/service.ts:203`
