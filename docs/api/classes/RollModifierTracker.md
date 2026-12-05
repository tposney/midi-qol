# Class RollModifierTracker

[midi-qol API](../README.md) / Classes / RollModifierTracker

A roll's modifiers and where each came from: advantage and disadvantage, critical and fumble, automatic success or failure, minimum and maximum.

Defined in `module/lib/RollModifierTracker.ts:399`

## Index

| Name | Summary |
|---|---|
| [addAttribution](#addattribution) | `source`: an identifier such as 'flanking' |
| [advantage](#advantage) | *no comment* |
| [advantageMode](#advantagemode) | ADV_MODE: ADVANTAGE, DISADVANTAGE or NORMAL |
| [attribution](#attribution) | *no comment* |
| [claims](#claims) | The sides any of the roll's known sources (midi's, its dnd5e roll mode fields and rules) asks for, before suppression |
| [counts](#counts) | midi's sources as dnd5e's advantage counts |
| [critical](#critical) | *no comment* |
| [disadvantage](#disadvantage) | *no comment* |
| [dnd5eVerdict](#dnd5everdict) | dnd5e's verdict on midi's sources with the roll's own, before held keys: what midi gives the roll config |
| [fumble](#fumble) | *no comment* |
| [hasAdvantage](#hasadvantage) | *no comment* |
| [hasDisadvantage](#hasdisadvantage) | *no comment* |
| [isCritical](#iscritical) | *no comment* |
| [isFumble](#isfumble) | *no comment* |
| [modifiers](#modifiers) | *no comment* |
| [reconcileWithRoll](#reconcilewithroll) | The roll as made, where it differs from the verdict: dnd5e adds held keys to the roll after everything else, and the roll dialog's choice replaces it. |
| [reset](#reset) | *no comment* |
| [restore](#restore) | *no comment* |
| [setFinalMode](#setfinalmode) | *no comment* |
| [toJSON](#tojson) | *no comment* |
| [useDnd5eSources](#usednd5esources) | The roll's dnd5e roll mode fields and advantage rules take part in the verdict |

## Properties and accessors

### advantage

```ts
advantage: AdvantageDisadvantageTracker
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:401`

### advantageMode

```ts
advantageMode: number
```

ADV_MODE: ADVANTAGE, DISADVANTAGE or NORMAL

Defined in `module/lib/RollModifierTracker.ts:522`

### attribution

```ts
attribution: AdvantageAttributionMap
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:437`

### claims

```ts
claims: { advantage: boolean, disadvantage: boolean }
```

The sides any of the roll's known sources (midi's, its dnd5e roll mode fields and rules) asks for, before suppression

Defined in `module/lib/RollModifierTracker.ts:490`

### counts

```ts
counts: AdvantageCounts
```

midi's sources as dnd5e's advantage counts

Defined in `module/lib/RollModifierTracker.ts:448`

### critical

```ts
critical: CriticalFumbleTracker
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:403`

### disadvantage

```ts
disadvantage: AdvantageDisadvantageTracker
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:402`

### dnd5eVerdict

```ts
dnd5eVerdict: { advantage: boolean, disadvantage: boolean }
```

dnd5e's verdict on midi's sources with the roll's own, before held keys: what midi gives the roll config

Defined in `module/lib/RollModifierTracker.ts:470`

### fumble

```ts
fumble: CriticalFumbleTracker
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:404`

### hasAdvantage

```ts
hasAdvantage: true | undefined
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:545`

### hasDisadvantage

```ts
hasDisadvantage: true | undefined
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:549`

### isCritical

```ts
isCritical: boolean
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:553`

### isFumble

```ts
isFumble: boolean
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:557`

### modifiers

```ts
modifiers: RollValueTracker
```

*No comment in the source.*

Defined in `module/lib/RollModifierTracker.ts:405`

## Methods

### addAttribution

```ts
addAttribution(type: AdvantageAttributionType, source: string, displayName: string): void
```

`source`: an identifier such as 'flanking'

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `AdvantageAttributionType` | what the source contributes: ADV, DIS, CRIT, FUMBLE... |
| `source` | `string` | the source's identifier, the key within its type |
| `displayName` | `string` | the source's name as shown |

**Returns** `void`

Defined in `module/lib/RollModifierTracker.ts:432`

### reconcileWithRoll

```ts
reconcileWithRoll(mode: number | undefined, dialogShown: boolean): void
```

The roll as made, where it differs from the verdict: dnd5e adds held keys to the roll after everything else, and the roll dialog's choice replaces it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `mode` | `number \| undefined` | the advantage mode the roll was made with; undefined changes nothing |
| `dialogShown` | `boolean` | the roll dialog was shown, so a difference is its choice rather than held keys |

**Returns** `void`

Defined in `module/lib/RollModifierTracker.ts:533`

### reset

```ts
reset(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/lib/RollModifierTracker.ts:561`

### restore

```ts
restore(data: ReturnType<RollModifierTracker["toJSON"]> & Record<string, any>): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `ReturnType<RollModifierTracker["toJSON"]> & Record<string, any>` |  |

**Returns** `void`

Defined in `module/lib/RollModifierTracker.ts:586`

### setFinalMode

```ts
setFinalMode(mode: number, source: string, displayName: string): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `mode` | `number` |  |
| `source` | `string` |  |
| `displayName` | `string` |  |

**Returns** `void`

Defined in `module/lib/RollModifierTracker.ts:539`

### toJSON

```ts
toJSON(): object
```

*No comment in the source.*

**Returns** `object`

Defined in `module/lib/RollModifierTracker.ts:573`

### useDnd5eSources

```ts
useDnd5eSources(actor: Actor.Implementation, fields: string[], rules?: AdvantageFlags["systemRules"]): void
```

The roll's dnd5e roll mode fields and advantage rules take part in the verdict

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the rolling actor, whose system data holds the fields |
| `fields` | `string[]` | paths of the roll mode fields in the actor's system data; added to those already given for this actor |
| `rules?` | `AdvantageFlags["systemRules"]` | dnd5e's advantage rules for the roll (category, item, roll data); omitted keeps those already given |

**Returns** `void`

Defined in `module/lib/RollModifierTracker.ts:464`
