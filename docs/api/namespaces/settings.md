# MidiQOL.settings

[midi-qol API](../README.md) / Namespaces / settings

The settings registry: every setting declared once; modules register their own (shown in the panel's Modules tab)

Defined in `midi-qol.ts:440`

## Namespaces

| Name | Summary |
|---|---|
| [overview](settings-overview.md) | The Table settings' Overview: features with their levels, profiles, setting levels, opening the panel at a section |

## Index

| Name | Summary |
|---|---|
| [declarations](#declarations) | Every declared setting: midi's config keys, midi's game settings, then the modules' |
| [get](#get) | A declared setting's current value |
| [migrateClientToUser](#migrateclienttouser) | A player's value of a setting that moved from this device to the player: copied once, when the player has no value of their own yet. |
| [register](#register) | A module's setting for its provider or contributor: a game setting of the module (Foundry stores and syncs it), shown in midi's settings panel under the module's group. |
| [registered](#registered) | The settings modules registered (the panel's Modules tab) |

## Functions

### declarations

```ts
declarations(): SettingDeclaration[]
```

Every declared setting: midi's config keys, midi's game settings, then the modules'

**Returns** `SettingDeclaration[]`

Defined in `module/lib/settingsRegistry.ts:91`

### get

```ts
get(module: string, key: string): unknown
```

A declared setting's current value

**Parameters**

| Name | Type | Description |
|---|---|---|
| `module` | `string` | midi-qol, or the module that registered the setting |
| `key` | `string` | midi's ConfigSettings path, else the game setting's key |

**Returns** `unknown`

Defined in `module/lib/settingsRegistry.ts:105`

### migrateClientToUser

```ts
migrateClientToUser(): Promise<void>
```

A player's value of a setting that moved from this device to the player: copied once, when the player has no value of their own yet. The device's copy stays (other worlds on older midi read it).

**Returns** `Promise<void>`

Defined in `module/settings.ts:1904`

### register

```ts
register(module: string, registration: SettingRegistration): SettingDeclaration
```

A module's setting for its provider or contributor: a game setting of the module (Foundry stores and syncs it), shown in midi's settings panel under the module's group. Call at init or setup, as Foundry's own settings.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `module` | `string` | the registering module's id (not midi-qol) |
| `registration` | `SettingRegistration` | the setting: its key, default, group, label, hint and choices; `scope` defaults to world, `type` to the default's |

**Returns** `SettingDeclaration`

Defined in `module/lib/settingsRegistry.ts:77`

### registered

```ts
registered(): SettingDeclaration[]
```

The settings modules registered (the panel's Modules tab)

**Returns** `SettingDeclaration[]`

Defined in `module/lib/settingsRegistry.ts:96`
