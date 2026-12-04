# MidiQOL.optionalRules.conditions

[midi-qol API](../README.md) / Namespaces / optionalRules.conditions

MidiQOL.optionalRules.conditions: the rules applied to a condition (by status id) when Apply condition rules is on

Defined in `rules/conditionRules.ts:63`

## Index

| Name | Summary |
|---|---|
| [get](#get) | *no comment* |
| [list](#list) | *no comment* |
| [register](#register) | *no comment* |
| [remove](#remove) | *no comment* |

## Functions

### get

```ts
get(status: string): ConditionRule | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `status` | `string` |  |

**Returns** `ConditionRule | undefined`

Defined in `rules/conditionRules.ts:65`

### list

```ts
list(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `rules/conditionRules.ts:67`

### register

```ts
register(status: string, rule: ConditionRule): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `status` | `string` |  |
| `rule` | `ConditionRule` |  |

**Returns** `void`

Defined in `rules/conditionRules.ts:38`

### remove

```ts
remove(status: string): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `status` | `string` |  |

**Returns** `boolean`

Defined in `rules/conditionRules.ts:66`
