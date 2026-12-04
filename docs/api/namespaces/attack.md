# MidiQOL.attack

[midi-qol API](../README.md) / Namespaces / attack

Click to attack: prime a use for the next clicked token, cancel it, check the setting, and attack a token with a creature's default attack.

Defined in `module/services/clickToAttack/service.ts:165`

## Index

| Name | Summary |
|---|---|
| [allowed](#allowed) | The table allows click to attack (midi's world setting) |
| [attack](#attack) | The attack against the target: midi's use, with the target as its only one |
| [cancel](#cancel) | *no comment* |
| [defaultAttack](#defaultattack) | The actor's default attack: its last, else its first equipped weapon's |
| [enabled](#enabled) | Click to attack for this user: allowed by the table, and the player hasn't turned it off |
| [prime](#prime) | Waits for a click on a token to attack it with this activity (`attackMode`: dnd5e's, e.g. |

## Functions

### allowed

```ts
allowed(): boolean
```

The table allows click to attack (midi's world setting)

**Returns** `boolean`

Defined in `module/services/clickToAttack/service.ts:32`

### attack

```ts
attack(activity: Activity, target: TokenDocument.Implementation, options?: { attackMode?: string }): Promise<Workflow | undefined>
```

The attack against the target: midi's use, with the target as its only one

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity used |
| `target` | `TokenDocument.Implementation` | the token attacked |
| `options?` | `{ attackMode?: string }` | `attackMode`: dnd5e's attack mode for the attack. Default `{}` |

**Returns** `Promise<Workflow | undefined>`

Defined in `module/services/clickToAttack/service.ts:119`

### cancel

```ts
cancel(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/services/clickToAttack/service.ts:107`

### defaultAttack

```ts
defaultAttack(actor: Actor.Implementation | null | undefined): Activity | undefined
```

The actor's default attack: its last, else its first equipped weapon's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the attacker; without one there is no default |

**Returns** `Activity | undefined`

Defined in `module/services/clickToAttack/service.ts:72`

### enabled

```ts
enabled(): boolean
```

Click to attack for this user: allowed by the table, and the player hasn't turned it off

**Returns** `boolean`

Defined in `module/services/clickToAttack/service.ts:34`

### prime

```ts
prime(activity: Activity, options?: { attackMode?: string }): boolean
```

Waits for a click on a token to attack it with this activity (`attackMode`: dnd5e's, e.g. offhand)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity the click uses |
| `options?` | `{ attackMode?: string }` | `attackMode`: dnd5e's attack mode for the attack. Default `{}` |

**Returns** `boolean`

Defined in `module/services/clickToAttack/service.ts:91`
