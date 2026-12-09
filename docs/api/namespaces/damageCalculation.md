# MidiQOL.damageCalculation

[midi-qol API](../README.md) / Namespaces / damageCalculation

midi's steps in dnd5e's damage calculation, by id: get, replace or add one, remove one, and the order they run in

Defined in `midi-qol.ts:497`

## Index

| Name | Summary |
|---|---|
| [get](#get) | A registered step's run (to wrap or restore it). |
| [order](#order) | The steps of each phase, in order, for a save / DR order: midi's, with placed steps put in, in registration order. |
| [register](#register) | Register (or replace, by id) a damage calculation step. |
| [remove](#remove) | Turn a step off: it is skipped (a placed step leaves the order). |

## Functions

### get

```ts
get(id: string): DamageCalculationRun<P> | undefined
```

A registered step's run (to wrap or restore it).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the step's id |

**Returns** `DamageCalculationRun<P> | undefined`

Defined in `module/steps/damageCalculation.ts:75`

### order

```ts
order(phase: DamageCalculationPhase, order: SaveDROrder): string[]
```

The steps of each phase, in order, for a save / DR order: midi's, with placed steps put in, in registration order.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `phase` | `DamageCalculationPhase` | the phase whose steps are wanted: "pre" or "calculate" |
| `order` | `SaveDROrder` | the "save / DR order" setting's value |

**Returns** `string[]`

Defined in `module/steps/damageCalculation.ts:47`

### register

```ts
register(id: string, run: DamageCalculationRun<P>, placement?: DamageCalculationPlacement): void
```

Register (or replace, by id) a damage calculation step. midi's ids are already in the order; another id runs only with a placement. Replacing a step keeps its place unless a new placement is given.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the step's id |
| `run` | `DamageCalculationRun<P>` | the step; returning false cancels the damage application |
| `placement?` | `DamageCalculationPlacement` | the step it runs before or after, else the phase it is put at the end of |

**Returns** `void`

Defined in `module/steps/damageCalculation.ts:67`

### remove

```ts
remove(id: string): boolean
```

Turn a step off: it is skipped (a placed step leaves the order).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the step's id |

**Returns** `boolean`

Defined in `module/steps/damageCalculation.ts:83`
