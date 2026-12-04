# MidiQOL.hiding

[midi-qol API](../README.md) / Namespaces / hiding

The Hiding condition: a creature's hide and its DC, whom it is hidden from, passive Perception, ending a hide, searching

Defined in `midi-qol.ts:402`

## Index

| Name | Summary |
|---|---|
| [endHide](#endhide) | Ends a hide (its condition; a timer effect goes with it as its dependent) |
| [hiddenDC](#hiddendc) | The hide's DC, if the creature has a Hiding condition |
| [hiddenFrom](#hiddenfrom) | Whether a hiding target is hidden from `viewer`: the perception service's answer |
| [hidingCondition](#hidingcondition) | The creature's hide: its Hiding condition |
| [hidingConditionId](#hidingconditionid) | *no comment* |
| [markHidden](#markhidden) | The creature hides with this DC to find it: an earlier hide ends first |
| [passivePerception](#passiveperception) | *no comment* |
| [searchHidden](#searchhidden) | The hiding enemies a Search's total finds and misses, within Search's reach (the CAT Search macro) |

## Functions

### endHide

```ts
endHide(actor: Actor.Implementation | null | undefined): Promise<void>
```

Ends a hide (its condition; a timer effect goes with it as its dependent)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the hiding creature; nothing is done for one not hiding |

**Returns** `Promise<void>`

Defined in `module/lib/hiding.ts:100`

### hiddenDC

```ts
hiddenDC(actor: Actor.Implementation | null | undefined): number | undefined
```

The hide's DC, if the creature has a Hiding condition

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the creature |

**Returns** `number | undefined`

Defined in `module/lib/hiding.ts:60`

### hiddenFrom

```ts
hiddenFrom(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation): boolean
```

Whether a hiding target is hidden from `viewer`: the perception service's answer

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenDocument.Implementation` | the hiding creature's token |
| `viewer` | `TokenDocument.Implementation` | the token looking for it |

**Returns** `boolean`

Defined in `module/lib/hiding.ts:75`

### hidingCondition

```ts
hidingCondition(actor: Actor.Implementation | null | undefined): GetReturn<Stored<"base" | ModuleSubType>, undefined>
```

The creature's hide: its Hiding condition

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the creature |

**Returns** `GetReturn<Stored<"base" | ModuleSubType>, undefined>`

Defined in `module/lib/hiding.ts:51`

### hidingConditionId

```ts
hidingConditionId(): string | undefined
```

*No comment in the source.*

**Returns** `string | undefined`

Defined in `module/lib/hiding.ts:42`

### markHidden

```ts
markHidden(actor: Actor.Implementation, dc: number, options?: { card?: string, timer?: ActiveEffect.Implementation }): Promise<void>
```

The creature hides with this DC to find it: an earlier hide ends first

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature that hides |
| `dc` | `number` | the DC to find it, stored on the condition |
| `options?` | `{ card?: string, timer?: ActiveEffect.Implementation }` | `card`: the card the hide was reported on, stored on the condition; `timer`: an effect that ends the hide, instead of its next attack roll. Default `{}` |

**Returns** `Promise<void>`

Defined in `module/lib/hiding.ts:111`

### passivePerception

```ts
passivePerception(actor: Actor.Implementation | null | undefined): number
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `number`

Defined in `module/lib/hiding.ts:65`

### searchHidden

```ts
searchHidden(searcher: TokenDocument.Implementation, total: number): { found: TokenDocument.Implementation[], missed: TokenDocument.Implementation[] }
```

The hiding enemies a Search's total finds and misses, within Search's reach (the CAT Search macro)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `searcher` | `TokenDocument.Implementation` | the searching creature's token |
| `total` | `number` | the Search's roll total, compared with each hider's DC |

**Returns** `{ found: TokenDocument.Implementation[], missed: TokenDocument.Implementation[] }`

Defined in `module/services/interactions/search.ts:130`
