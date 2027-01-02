# MidiQOL.holds

[midi-qol API](../README.md) / Namespaces / holds

The GM's hold: uses stopped at a hold point (attack, saves, damage, effects) or a Confirm Roll stop; listed, released, dropped; the world's and an actor's points; the panel

Defined in `midi-qol.ts:609`

## Index

| Name | Summary |
|---|---|
| [drop](#drop) | Drop a held use: it is cancelled where it runs |
| [list](#list) | The uses held now (their cards): newest first |
| [open](#open) | *no comment* |
| [points](#points) | *no comment* |
| [pointsFor](#pointsfor) | Where a use holds: the call's points (false: none), else the world's and its actor's |
| [release](#release) | Release a held use (with the GM's changes): run where the use runs (its card's author), else here from its card |
| [setActor](#setactor) | *no comment* |
| [setWorld](#setworld) | *no comment* |
| [world](#world) | The world's hold points (every use) |

## Functions

### drop

```ts
drop(card: string): Promise<string | undefined>
```

Drop a held use: it is cancelled where it runs

**Parameters**

| Name | Type | Description |
|---|---|---|
| `card` | `string` | the held use's card uuid |

**Returns** `Promise<string | undefined>`

Defined in `module/lib/holds.ts:166`

### list

```ts
list(): { card: ChatMessage.Implementation, hold: UseHold }[]
```

The uses held now (their cards): newest first

**Returns** `{ card: ChatMessage.Implementation, hold: UseHold }[]`

Defined in `module/lib/holds.ts:82`

### open

```ts
open(): undefined
```

*No comment in the source.*

**Returns** `undefined`

Defined in `midi-qol.ts:609`

### pointsFor

```ts
pointsFor(use: StepUse): HoldPoint[]
```

Where a use holds: the call's points (false: none), else the world's and its actor's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `use` | `StepUse` | the use: its `workflowOptions.gmHold` and its actor's `flags.midi-qol.gmHold` are read |

**Returns** `HoldPoint[]`

Defined in `module/lib/holds.ts:50`

### release

```ts
release(card: string, edits?: GmEdits): Promise<string | undefined>
```

Release a held use (with the GM's changes): run where the use runs (its card's author), else here from its card

**Parameters**

| Name | Type | Description |
|---|---|---|
| `card` | `string` | the held use's card uuid |
| `edits?` | `GmEdits` | the GM's changes to the outcome, applied before it goes on: the critical, and per target hit, saved and damage |

**Returns** `Promise<string | undefined>`

Defined in `module/lib/holds.ts:135`

### setActor

```ts
setActor(actor: Actor.Implementation, value: HoldPoint[]): Promise<Actor<ModuleSubType | "character" | "encounter" | "faction" | "group" | "npc" | "vehicle"> | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `value` | `HoldPoint[]` |  |

**Returns** `Promise<Actor<ModuleSubType | "character" | "encounter" | "faction" | "group" | "npc" | "vehicle"> | undefined>`

Defined in `module/lib/holds.ts:227`

### setWorld

```ts
setWorld(value: HoldPoint[]): Promise<("attack" | "damage" | "effects" | "saves")[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `value` | `HoldPoint[]` |  |

**Returns** `Promise<("attack" | "damage" | "effects" | "saves")[]>`

Defined in `module/lib/holds.ts:226`

### world

```ts
world(): HoldPoint[]
```

The world's hold points (every use)

**Returns** `HoldPoint[]`

Defined in `module/lib/holds.ts:42`

## Variables

### points

```ts
points: readonly ["attack", "saves", "damage", "effects"]
```

*No comment in the source.*

Defined in `module/lib/holds.ts:25`
