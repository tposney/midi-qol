# MidiQOL.settings.overview

[midi-qol API](../README.md) / Namespaces / settings.overview

The Table settings' Overview: features with their levels, profiles, setting levels, opening the panel at a section

Defined in `midi-qol.ts:448`

## Index

| Name | Summary |
|---|---|
| [apply](#apply) | Sets features to levels ({ featureId: levelId }), saved at once (a GM); returns the features it changed |
| [features](#features) | *no comment* |
| [open](#open) | The Table settings opened (a GM's), at a section ("<tab>:<section id>") when one is named |
| [profiles](#profiles) | *no comment* |

## Functions

### apply

```ts
apply(levels: Record<string, string>): Promise<string[]>
```

Sets features to levels ({ featureId: levelId }), saved at once (a GM); returns the features it changed

**Parameters**

| Name | Type | Description |
|---|---|---|
| `levels` | `Record<string, string>` | the level to set per feature id; unknown features and levels are skipped |

**Returns** `Promise<string[]>`

Defined in `module/lib/settingsOverview.ts:42`

### features

```ts
features(): OverviewFeature[]
```

*No comment in the source.*

**Returns** `OverviewFeature[]`

Defined in `module/lib/settingsOverview.ts:26`

### open

```ts
open(section?: string): Promise<void>
```

The Table settings opened (a GM's), at a section ("<tab>:<section id>") when one is named

**Parameters**

| Name | Type | Description |
|---|---|---|
| `section?` | `string` | the section shown, as "<tab>:<section id>" |

**Returns** `Promise<void>`

Defined in `module/apps/ConfigPanel.ts:169`

### profiles

```ts
profiles(): OverviewProfile[]
```

*No comment in the source.*

**Returns** `OverviewProfile[]`

Defined in `module/lib/settingsOverview.ts:33`
