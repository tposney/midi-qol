# MidiQOL.hub

[midi-qol API](../README.md) / Namespaces / hub

midi's hub, the HUD a creature's turn is run from: its sections, showing it for a token, whether it runs, docked or popped out

Defined in `module/apps/hub/setup.ts:125`

## Namespaces

| Name | Summary |
|---|---|
| [sections](hub-sections.md) | *no comment* |

## Index

| Name | Summary |
|---|---|
| [running](#running) | The hub runs for this user (chosen as their combat HUD and shown) |
| [show](#show) | *no comment* |
| [switchMode](#switchmode) | *no comment* |
| [validTargets](#validtargets) | The tokens an activity could be used on from a token (in range, of the kind it affects, seen): what the hub rings |

## Functions

### running

```ts
running(): boolean
```

The hub runs for this user (chosen as their combat HUD and shown)

**Returns** `boolean`

Defined in `module/apps/hub/setup.ts:18`

### show

```ts
show(token?: TokenDocument.Implementation): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token?` | `TokenDocument.Implementation` |  |

**Returns** `Promise<void>`

Defined in `module/apps/hub/setup.ts:127`

### switchMode

```ts
switchMode(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/apps/hub/setup.ts:129`

### validTargets

```ts
validTargets(activity: Activity, attacker: Token.Implementation): Token.Implementation[]
```

The tokens an activity could be used on from a token (in range, of the kind it affects, seen): what the hub rings

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity to be used |
| `attacker` | `Token.Implementation` | the token using it: range and disposition are checked against it |

**Returns** `Token.Implementation[]`

Defined in `module/apps/hub/targetHighlight.ts:21`
