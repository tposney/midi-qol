# MidiQOL.hiding

[midi-qol API](../README.md) / Namespaces / hiding

The Hiding condition: a creature's hide and its DC, whom it is hidden from, where it can hide, the light at a point, passive Perception, ending a hide

Defined in `midi-qol.ts:430`

## Index

| Name | Summary |
|---|---|
| [endHide](#endhide) | Ends a hide |
| [hiddenDC](#hiddendc) | The hide's DC, if the creature has a Hiding condition |
| [hiddenFrom](#hiddenfrom) | Whether a hiding target is hidden from `viewer`: the perception service's answer (per observer hiding; false when a hide is the Invisible condition) |
| [hidingCondition](#hidingcondition) | The creature's hide: its Hiding condition |
| [hidingConditionId](#hidingconditionid) | *no comment* |
| [hidingSpot](#hidingspot) | Whether the creature can hide where it is: the enemies that see it with nothing to hide behind |
| [lightLevelAt](#lightlevelat) | The light at a point: bright (global light or a light's bright radius), dim (a light's dim radius), else dark; inside darkness, dark |
| [markHidden](#markhidden) | The creature hides with this DC to find it, if it can hide where it stands (else false): an earlier hide ends first |
| [passivePerception](#passiveperception) | *no comment* |
| [perObserver](#perobserver) | Hiding is a matter of who looks |

## Functions

### endHide

```ts
endHide(actor: Actor.Implementation | null | undefined): Promise<void>
```

Ends a hide

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the hiding creature; nothing is done for one not hiding |

**Returns** `Promise<void>`

Defined in `module/lib/hiding.ts:165`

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

Defined in `module/lib/hiding.ts:90`

### hiddenFrom

```ts
hiddenFrom(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation): boolean
```

Whether a hiding target is hidden from `viewer`: the perception service's answer (per observer hiding; false when a hide is the Invisible condition)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenDocument.Implementation` | the hiding creature's token |
| `viewer` | `TokenDocument.Implementation` | the token looking for it |

**Returns** `boolean`

Defined in `module/lib/hiding.ts:106`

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

Defined in `module/lib/hiding.ts:81`

### hidingConditionId

```ts
hidingConditionId(): string | undefined
```

*No comment in the source.*

**Returns** `string | undefined`

Defined in `module/lib/hiding.ts:72`

### hidingSpot

```ts
hidingSpot(hider: TokenDocument.Implementation): HidingSpot
```

Whether the creature can hide where it is: the enemies that see it with nothing to hide behind

**Parameters**

| Name | Type | Description |
|---|---|---|
| `hider` | `TokenDocument.Implementation` | the hiding creature's token |

**Returns** `HidingSpot`

Defined in `module/lib/hidingSpot.ts:68`

### lightLevelAt

```ts
lightLevelAt(point: ElevatedPoint): LightLevel
```

The light at a point: bright (global light or a light's bright radius), dim (a light's dim radius), else dark; inside darkness, dark

**Parameters**

| Name | Type | Description |
|---|---|---|
| `point` | `ElevatedPoint` |  |

**Returns** `LightLevel`

Defined in `module/lib/hidingSpot.ts:20`

### markHidden

```ts
markHidden(actor: Actor.Implementation, dc: number, options?: { card?: string }): Promise<boolean>
```

The creature hides with this DC to find it, if it can hide where it stands (else false): an earlier hide ends first

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature that hides |
| `dc` | `number` | the DC to find it, stored on the condition |
| `options?` | `{ card?: string }` | `card`: the uuid of the card the hide was made on, where it is reported. Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/lib/hiding.ts:176`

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

Defined in `module/lib/hiding.ts:95`

### perObserver

```ts
perObserver(): boolean
```

Hiding is a matter of who looks

**Returns** `boolean`

Defined in `module/lib/hiding.ts:32`
