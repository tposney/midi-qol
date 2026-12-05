# MidiQOL.dice

[midi-qol API](../README.md) / Namespaces / dice

Picking and rerolling dice: the picker helpers, and reroll(rolls, { max, keep, actor }) asking the roller (diceReroll service)

Defined in `midi-qol.ts:575`

## Index

| Name | Summary |
|---|---|
| [choices](#choices) | The dice that count (active, not discarded) in the rolls |
| [controlHTML](#controlhtml) | The dice as checkboxes, `chosen` ticked; `max` is kept by wireDicePickers |
| [pick](#pick) | Ask the roller which dice (up to `max`) of the rolls to reroll: the keys (none when declined) |
| [reroll](#reroll) | Ask the roller which dice (up to `max`) to reroll, then reroll them: the rolls, changed or as they were |
| [rerollChosen](#rerollchosen) | The rolls with the dice of `keys` rerolled (copies; the others returned as they are), keeping the new, higher or lower |
| [suggestLow](#suggestlow) | The dice worth rerolling: below their average, lowest first, up to `count` |
| [wire](#wire) | No more than a picker's max ticked: ticking one more unticks the earliest; `onChange` gets the ticked keys |

## Functions

### choices

```ts
choices(rolls: Roll[]): DieChoice[]
```

The dice that count (active, not discarded) in the rolls

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Roll[]` | the rolls whose dice are listed |

**Returns** `DieChoice[]`

Defined in `module/services/diceReroll/service.ts:99`

### controlHTML

```ts
controlHTML(dice: DieControl[], options?: { max?: number, chosen?: string[] }): string
```

The dice as checkboxes, `chosen` ticked; `max` is kept by wireDicePickers

**Parameters**

| Name | Type | Description |
|---|---|---|
| `dice` | `DieControl[]` | the dice to offer, one checkbox each |
| `options?` | `{ max?: number, chosen?: string[] }` | `max`: how many may be ticked (default 1); `chosen`: keys of the dice ticked at first. Default `{}` |

**Returns** `string`

Defined in `module/lib/dicePicker.ts:20`

### pick

```ts
pick(rolls: Roll | Roll[], options: PickOptions): Promise<string[]>
```

Ask the roller which dice (up to `max`) of the rolls to reroll: the keys (none when declined)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Roll \| Roll[]` | the roll or rolls picked from |
| `options` | `PickOptions` | `max`: the most dice; `title`, `prompt`: the dialog's text; `actor`: whose roll (their user picks); `allow`: which dice may be picked; `tokenUuid`, `owner`: for the GM's wait chip; `timeout`: seconds a player has |

**Returns** `Promise<string[]>`

Defined in `module/services/diceReroll/service.ts:226`

### reroll

```ts
reroll(rolls: Roll[], options: RerollOptions): Promise<Roll[]>
```

Ask the roller which dice (up to `max`) to reroll, then reroll them: the rolls, changed or as they were

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Roll[]` | the rolls picked from |
| `options` | `RerollOptions` | as pick's, and `keep`: the new result, or the higher or lower; `picked`: keys already picked (no one is asked) |

**Returns** `Promise<Roll[]>`

Defined in `module/services/diceReroll/service.ts:252`

### rerollChosen

```ts
rerollChosen(rolls: Roll[], keys: string[], keep?: RerollOptions["keep"]): Promise<Roll[]>
```

The rolls with the dice of `keys` rerolled (copies; the others returned as they are), keeping the new, higher or lower

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Roll[]` | the rolls the keys refer to |
| `keys` | `string[]` | the keys of the dice to reroll, as `choices` gives them |
| `keep?` | `RerollOptions["keep"]` | which result counts: the new one, or the higher or lower of old and new. Default `"new"` |

**Returns** `Promise<Roll[]>`

Defined in `module/services/diceReroll/service.ts:197`

### suggestLow

```ts
suggestLow(choices: DieChoice[], count: number): string[]
```

The dice worth rerolling: below their average, lowest first, up to `count`

**Parameters**

| Name | Type | Description |
|---|---|---|
| `choices` | `DieChoice[]` | the dice chosen among |
| `count` | `number` | the most keys returned |

**Returns** `string[]`

Defined in `module/services/diceReroll/service.ts:110`

### wire

```ts
wire(root: HTMLElement, onChange?: (keys: string[], picker: HTMLElement) => void): void
```

No more than a picker's max ticked: ticking one more unticks the earliest; `onChange` gets the ticked keys

**Parameters**

| Name | Type | Description |
|---|---|---|
| `root` | `HTMLElement` | the element holding the pickers |
| `onChange?` | `(keys: string[], picker: HTMLElement) => void` | called on each change with the picker's ticked keys and the picker |

**Returns** `void`

Defined in `module/lib/dicePicker.ts:40`
