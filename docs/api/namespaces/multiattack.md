# MidiQOL.multiattack

[midi-qol API](../README.md) / Namespaces / multiattack

A creature's Multiattack plan (the GM's, a provider's, parsed from its text or guessed) and its runs: look up, set, start and show them.

Defined in `module/services/multiattack/plans.ts:263`

## Index

| Name | Summary |
|---|---|
| [edit](#edit) | *no comment* |
| [item](#item) | *no comment* |
| [key](#key) | *no comment* |
| [keys](#keys) | The creature's keys: its compendium source, then `id:<identifier>` (CAT's actor identifier, else its name's slug; a token's base actor's name too) |
| [open](#open) | *no comment* |
| [parse](#parse) | The plan in a Multiattack description, or null when nothing in it reads as one |
| [plan](#plan) | *no comment* |
| [providers](#providers) | *no comment* |
| [removeSampleCopies](#removesamplecopies) | *no comment* |
| [resolve](#resolve) | *no comment* |
| [sampleCopies](#samplecopies) | *no comment* |
| [setPlan](#setplan) | The GM saves a plan for this creature (every copy with the same source shares it); null removes it |
| [sheet](#sheet) | *no comment* |
| [start](#start) | Opens the creature's Multiattack for this turn; returns the run |
| [state](#state) | *no comment* |

## Functions

### edit

```ts
edit(actor: Actor.Implementation): Promise<MultiattackPlanEditor>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `Promise<MultiattackPlanEditor>`

Defined in `module/services/multiattack/plans.ts:278`

### item

```ts
item(actor: Actor.Implementation | null | undefined): Item.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `Item.Implementation | undefined`

Defined in `module/services/multiattack/plans.ts:72`

### key

```ts
key(actor: Actor.Implementation): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `string`

Defined in `module/services/multiattack/plans.ts:174`

### keys

```ts
keys(actor: Actor.Implementation): string[]
```

The creature's keys: its compendium source, then `id:<identifier>` (CAT's actor identifier, else its name's slug; a token's base actor's name too)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature, a token's actor included |

**Returns** `string[]`

Defined in `module/lib/creatureKeys.ts:7`

### open

```ts
open(actor: Actor.Implementation): MultiattackRun | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `MultiattackRun | undefined`

Defined in `module/services/multiattack/plans.ts:273`

### parse

```ts
parse(html: string, options?: ParseOptions): ParsedPlan | null
```

The plan in a Multiattack description, or null when nothing in it reads as one

**Parameters**

| Name | Type | Description |
|---|---|---|
| `html` | `string` | the Multiattack feature's description |
| `options?` | `ParseOptions` | `names`: the creature's item names, to find attacks named without a link. Default `{}` |

**Returns** `ParsedPlan | null`

Defined in `module/lib/multiattack.ts:265`

### plan

```ts
plan(actor: Actor.Implementation | null | undefined): Promise<PlanLookup | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `Promise<PlanLookup | undefined>`

Defined in `module/services/multiattack/plans.ts:208`

### providers

```ts
providers(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/services/multiattack/plans.ts:265`

### removeSampleCopies

```ts
removeSampleCopies(): Promise<number>
```

*No comment in the source.*

**Returns** `Promise<number>`

Defined in `module/services/multiattack/plans.ts:281`

### resolve

```ts
resolve(parsed: ParsedPlan, sources: PlanSources): MultiattackPlan
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `parsed` | `ParsedPlan` |  |
| `sources` | `PlanSources` |  |

**Returns** `MultiattackPlan`

Defined in `module/lib/multiattack.ts:416`

### sampleCopies

```ts
sampleCopies(): Actor<ModuleSubType | "character" | "encounter" | "faction" | "group" | "npc" | "vehicle">[]
```

*No comment in the source.*

**Returns** `Actor<ModuleSubType | "character" | "encounter" | "faction" | "group" | "npc" | "vehicle">[]`

Defined in `module/services/multiattack/plans.ts:280`

### setPlan

```ts
setPlan(actor: Actor.Implementation, plan: MultiattackPlan | null): Promise<void>
```

The GM saves a plan for this creature (every copy with the same source shares it); null removes it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature |
| `plan` | `MultiattackPlan \| null` | the plan saved; null removes the saved one |

**Returns** `Promise<void>`

Defined in `module/services/multiattack/plans.ts:183`

### sheet

```ts
sheet(actor: Actor.Implementation): MultiattackRunSheet
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `MultiattackRunSheet`

Defined in `module/services/multiattack/plans.ts:277`

### start

```ts
start(actor: Actor.Implementation): Promise<MultiattackRun | undefined>
```

Opens the creature's Multiattack for this turn; returns the run

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature; no run without a Multiattack item |

**Returns** `Promise<MultiattackRun | undefined>`

Defined in `module/services/multiattack/run.ts:134`

### state

```ts
state(actor: Actor.Implementation): MultiattackState | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `MultiattackState | undefined`

Defined in `module/services/multiattack/service.ts:67`
