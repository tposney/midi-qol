# MidiQOL.damageTotals

[midi-qol API](../README.md) / Namespaces / damageTotals

Figures worked out from a damage entry or a use's rolls: amounts, healingAdjusted, healingAdjustedRolls, byCategory, sumRolls

Defined in `module/utils.ts:640`

## Index

| Name | Summary |
|---|---|
| [amounts](#amounts) | A calculated list's amounts: { amount, healing, temp, vitality, tempMax } |
| [byCategory](#bycategory) | A damage entry's lists by midi's category, as `damageDetails` held them before 14.7.0 |
| [healingAdjusted](#healingadjusted) | Damage plus healing (healing counts as negative) from an entry or its `calculatedDamages`, rounded towards zero and not limited to the hit points the creature had: `healingAdjustedTotalDamage` before 14.7.0. |
| [healingAdjustedRolls](#healingadjustedrolls) | A use's rolls summed with healing as negative and temporary hit points left out: `workflow.healingAdjustedDamageTotal` and its bonus / other forms |
| [sumRolls](#sumrolls) | The total of damage rolls; rolls of type "midi-none" are left out. |

## Functions

### amounts

```ts
amounts(damageDetail: DamageDescription[]): { amount: number; temp: number; healing: number; vitality: number; tempMax: number }
```

A calculated list's amounts: { amount, healing, temp, vitality, tempMax }

**Parameters**

| Name | Type | Description |
|---|---|---|
| `damageDetail` | `DamageDescription[]` |  |

**Returns** `{ amount: number; temp: number; healing: number; vitality: number; tempMax: number }`

Defined in `module/utils.ts:513`

### byCategory

```ts
byCategory(entry: Pick<DamageListEntry, "calculatedDamages" | "damages" | "options">): DamageDetailsByCategory
```

A damage entry's lists by midi's category, as `damageDetails` held them before 14.7.0

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entry` | `Pick<DamageListEntry, "calculatedDamages" \| "damages" \| "options">` | a damage entry, or a plain copy with its `calculatedDamages`, `damages` and `options` |

**Returns** `DamageDetailsByCategory`

Defined in `module/utils.ts:606`

### healingAdjusted

```ts
healingAdjusted(entry: Pick<DamageListEntry, "calculatedDamages"> | DamageDescription[]): number
```

Damage plus healing (healing counts as negative) from an entry or its `calculatedDamages`, rounded towards zero and not limited to the hit points the creature had: `healingAdjustedTotalDamage` before 14.7.0.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entry` | `Pick<DamageListEntry, "calculatedDamages"> \| DamageDescription[]` | a damage entry, or a list of calculated damages |

**Returns** `number`

Defined in `module/utils.ts:626`

### healingAdjustedRolls

```ts
healingAdjustedRolls(rolls: Roll[] | undefined): number
```

A use's rolls summed with healing as negative and temporary hit points left out: `workflow.healingAdjustedDamageTotal` and its bonus / other forms

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Roll[] \| undefined` | the use's damage, bonus damage or other damage rolls |

**Returns** `number`

Defined in `module/utils.ts:636`

### sumRolls

```ts
sumRolls(rolls?: Array<Roll> | undefined, countHealing?: "ignore" | "negative" | "positive" | "negativeIgnoreTemp" | "positiveIgnoreTemp"): number
```

The total of damage rolls; rolls of type "midi-none" are left out.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls?` | `Array<Roll> \| undefined` | the rolls. Default `[]` |
| `countHealing?` | `"ignore" \| "negative" \| "positive" \| "negativeIgnoreTemp" \| "positiveIgnoreTemp"` | healing and temporary hit points: "positive" (default) added, "negative" subtracted, "ignore" left out; the "IgnoreTemp" forms leave out temporary hit points |

**Returns** `number`

Defined in `module/utils.ts:7714`
