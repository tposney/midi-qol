# MidiQOL.hands

[midi-qol API](../README.md) / Namespaces / hands

A creature's weapon sets (main hand and off hand): read, switch, cycle, place and clear them, and thrown weapons picked up.

Defined in `module/services/hands.ts:381`

## Index

| Name | Summary |
|---|---|
| [ammunition](#ammunition) | The ammunition a held weapon uses (dnd5e's last for its attack, else the first that fits) and how much is left |
| [attackMode](#attackmode) | The mode an attack with this weapon is made in, as it is held: the off hand's weapon off-hand (thrown off-hand when thrown), a versatile main-hand weapon two-handed with the off hand free, one-handed otherwise; undefined when it isn't held (or the mode isn't one the attack offers). |
| [clear](#clear) | A hand emptied: an off-hand weapon moves to an emptied main hand (a shield stays) |
| [cycle](#cycle) | The next (1) or previous (-1) set |
| [get](#get) | The creature's hands: stored (items gone or no longer holdable dropped), else seeded |
| [held](#held) | What a set holds: its items, and whether the off hand is taken by a two-handed main weapon |
| [pickUp](#pickup) | A thrown weapon picked up: back in its hand (in combat, the object interaction) |
| [place](#place) | An item put in a hand of a set: a two-handed weapon takes both hands, a shield goes to the off hand, the main hand is filled first; moved, not copied, within the set. |
| [save](#save) | *no comment* |
| [switch](#switch) | Switch to a set: the generic action (its cost in combat); with midi's generic actions or Free object interaction off, at once and free |

## Functions

### ammunition

```ts
ammunition(item: Item.Implementation | null | undefined): { name: string, quantity: number } | undefined
```

The ammunition a held weapon uses (dnd5e's last for its attack, else the first that fits) and how much is left

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation \| null \| undefined` | the weapon; undefined unless it uses ammunition |

**Returns** `{ name: string, quantity: number } | undefined`

Defined in `module/services/hands.ts:105`

### attackMode

```ts
attackMode(actor: Actor.Implementation | null | undefined, item: Item.Implementation | null | undefined, offered: string[], current?: string): string | undefined
```

The mode an attack with this weapon is made in, as it is held: the off hand's weapon off-hand (thrown off-hand when thrown), a versatile main-hand weapon two-handed with the off hand free, one-handed otherwise; undefined when it isn't held (or the mode isn't one the attack offers). `current`: the mode the attack would otherwise use.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the attacker |
| `item` | `Item.Implementation \| null \| undefined` | the weapon attacked with |
| `offered` | `string[]` | the modes the attack offers |
| `current?` | `string` | the mode the attack would otherwise use; a thrown one stays thrown |

**Returns** `string | undefined`

Defined in `module/services/hands.ts:193`

### clear

```ts
clear(actor: Actor.Implementation, hands: Hands, index: number, hand: number): Hands
```

A hand emptied: an off-hand weapon moves to an emptied main hand (a shield stays)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature whose hands they are |
| `hands` | `Hands` | the hands as they are (not changed: a copy is returned) |
| `index` | `number` | the set |
| `hand` | `number` | the hand emptied: MAIN (0) or OFF (1) |

**Returns** `Hands`

Defined in `module/services/hands.ts:159`

### cycle

```ts
cycle(token: TokenDocument.Implementation, direction: 1 | -1): Promise<{ done: boolean; reason?: string | undefined; }> | undefined
```

The next (1) or previous (-1) set

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation` | the creature's token |
| `direction` | `1 \| -1` | 1 for the next set, -1 for the previous |

**Returns** `Promise<{ done: boolean; reason?: string | undefined; }> | undefined`

Defined in `module/services/hands.ts:254`

### get

```ts
get(actor: Actor.Implementation): Hands
```

The creature's hands: stored (items gone or no longer holdable dropped), else seeded

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature |

**Returns** `Hands`

Defined in `module/services/hands.ts:74`

### held

```ts
held(actor: Actor.Implementation, hands?: Hands, index?: number): { main: GetReturn<Stored<"weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility" | ModuleSubType>, undefined>; off: GetReturn<...>; blocked: boolean; thrownMain: GetReturn<...>; thrownOff: GetReturn<....
```

What a set holds: its items, and whether the off hand is taken by a two-handed main weapon

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature |
| `hands?` | `Hands` | its hands (default: as stored). Default `handsOf(actor)` |
| `index?` | `number` | the set (default: the active one). Default `hands.active` |

**Returns** `{ main: GetReturn<Stored<"weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" …`

Defined in `module/services/hands.ts:91`

### pickUp

```ts
pickUp(token: TokenDocument.Implementation, itemId: string): Promise<{ done: boolean; }>
```

A thrown weapon picked up: back in its hand (in combat, the object interaction)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation` | the creature's token |
| `itemId` | `string` | the thrown weapon's id |

**Returns** `Promise<{ done: boolean; }>`

Defined in `module/services/hands.ts:314`

### place

```ts
place(actor: Actor.Implementation, hands: Hands, index: number, hand: number, itemId: string): Hands | undefined
```

An item put in a hand of a set: a two-handed weapon takes both hands, a shield goes to the off hand, the main hand is filled first; moved, not copied, within the set. Undefined when it can't be held there (an off hand behind a two-handed weapon, an item that isn't a weapon or shield).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature whose item it is |
| `hands` | `Hands` | the hands as they are (not changed: a copy is returned) |
| `index` | `number` | the set |
| `hand` | `number` | the hand asked for: MAIN (0) or OFF (1) |
| `itemId` | `string` | the item's id |

**Returns** `Hands | undefined`

Defined in `module/services/hands.ts:132`

### save

```ts
save(actor: Actor.Implementation, hands: Hands): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `hands` | `Hands` |  |

**Returns** `Promise<void>`

Defined in `module/services/hands.ts:115`

### switch

```ts
switch(token: TokenDocument.Implementation, index: number): Promise<{ done: boolean, reason?: string }>
```

Switch to a set: the generic action (its cost in combat); with midi's generic actions or Free object interaction off, at once and free

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation` | the creature's token |
| `index` | `number` | the set switched to |

**Returns** `Promise<{ done: boolean, reason?: string }>`

Defined in `module/services/hands.ts:232`
