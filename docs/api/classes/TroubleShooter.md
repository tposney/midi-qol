# Class TroubleShooter

[midi-qol API](../README.md) / Classes / TroubleShooter

Kept at the top level as well as in apps: users are told to open it as MidiQOL.TroubleShooter

Extends `HandlebarsApplicationMixin(ApplicationV2)`: only its own members are listed here.

Defined in `module/apps/TroubleShooter.ts:30`

## Index

| Name | Summary |
|---|---|
| [static checkAutoAnimations](#static-checkautoanimations) | *no comment* |
| [static checkCommonProblems](#static-checkcommonproblems) | *no comment* |
| [static checkConcentrationStatusEffects](#static-checkconcentrationstatuseffects) | *no comment* |
| [static checkInvalidMidiMessages](#static-checkinvalidmidimessages) | Chat messages of midi's types that fail their data model (a stored shape no longer valid): Foundry only logs them while the world loads and leaves them out of the chat log, and Clear Chat Log can't remove them. |
| [static checkItemMacro](#static-checkitemmacro) | *no comment* |
| [static checkMidiCoverSettings](#static-checkmidicoversettings) | *no comment* |
| [static checkMidiSaveSettings](#static-checkmidisavesettings) | *no comment* |
| [static checkNoActorTokens](#static-checknoactortokens) | *no comment* |
| [static checkRollBonusPrompts](#static-checkrollbonusprompts) | CAT prompts for its own optional bonuses unless it offers them through midi's rollBonuses service: two prompts on one roll |
| [static checkRulesText](#static-checkrulestext) | *no comment* |
| [static checkVolumetricTemplates](#static-checkvolumetrictemplates) | *no comment* |
| [static checkWalledTemplates](#static-checkwalledtemplates) | *no comment* |
| [static clearErrors](#static-clearerrors) | *no comment* |
| [static collectTroubleShooterData](#static-collecttroubleshooterdata) | *no comment* |
| [static data](#static-data) | *no comment* |
| [static DEFAULT_OPTIONS](#static-default_options) | *no comment* |
| [static errors](#static-errors) | *no comment* |
| [static exportTroubleShooterData](#static-exporttroubleshooterdata) | *no comment* |
| [static getDetailedSettings](#static-getdetailedsettings) | *no comment* |
| [static importTroubleShooterDataFromJSONDialog](#static-importtroubleshooterdatafromjsondialog) | *no comment* |
| [static logErrors](#static-logerrors) | *no comment* |
| [static MAX_ERRORS](#static-max_errors) | *no comment* |
| [static PARTS](#static-parts) | *no comment* |
| [static recordError](#static-recorderror) | *no comment* |
| [static troubleShooter](#static-troubleshooter) | *no comment* |
| [nextFixerId](#nextfixerid) | *no comment* |
| [overWriteMidiSettings](#overwritemidisettings) | *no comment* |
| [tabGroups](#tabgroups) | If this Application uses tabbed navigation groups, this mapping is updated whenever the changeTab method is called. |

## Properties and accessors

### static data

```ts
static data: TroubleShooterData
```

*No comment in the source.*

Defined in `module/apps/TroubleShooter.ts:34`

### static DEFAULT_OPTIONS

```ts
static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions
```

*No comment in the source.*

Defined in `module/apps/TroubleShooter.ts:56`

### static errors

```ts
static errors: { timestamp: number, timeString: string, error: any, message: string | undefined }[]
```

*No comment in the source.*

Defined in `module/apps/TroubleShooter.ts:31`

### static MAX_ERRORS

```ts
static MAX_ERRORS: number
```

*No comment in the source.*

Defined in `module/apps/TroubleShooter.ts:32`

### static PARTS

```ts
static PARTS: { tabs: { template: string; }; summary: { template: string; }; common: { template: string; }; problems: { template: string; }; errors: { te…
```

*No comment in the source.*

Defined in `module/apps/TroubleShooter.ts:83`

### nextFixerId

```ts
nextFixerId: number
```

*No comment in the source.*

Defined in `module/apps/TroubleShooter.ts:40`

### tabGroups

```ts
tabGroups: { sheet: string; }
```

If this Application uses tabbed navigation groups, this mapping is updated whenever the changeTab method is called. Reports the active tab for each group, with a value of `null` indicating no tab is active. Subclasses may override this property to define default tabs for each group.

Defined in `module/apps/TroubleShooter.ts:94`

## Methods

### static checkAutoAnimations

```ts
checkAutoAnimations(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:978`

### static checkCommonProblems

```ts
checkCommonProblems(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:911`

### static checkConcentrationStatusEffects

```ts
checkConcentrationStatusEffects(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:697`

### static checkInvalidMidiMessages

```ts
checkInvalidMidiMessages(data: TroubleShooterData): void
```

Chat messages of midi's types that fail their data model (a stored shape no longer valid): Foundry only logs them while the world loads and leaves them out of the chat log, and Clear Chat Log can't remove them.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` | the TroubleShooter data whose `problems` the problem is added to |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:930`

### static checkItemMacro

```ts
checkItemMacro(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:872`

### static checkMidiCoverSettings

```ts
checkMidiCoverSettings(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:730`

### static checkMidiSaveSettings

```ts
checkMidiSaveSettings(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:812`

### static checkNoActorTokens

```ts
checkNoActorTokens(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:981`

### static checkRollBonusPrompts

```ts
checkRollBonusPrompts(data: TroubleShooterData): void
```

CAT prompts for its own optional bonuses unless it offers them through midi's rollBonuses service: two prompts on one roll

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` | the TroubleShooter data whose `problems` the problem is added to |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:717`

### static checkRulesText

```ts
checkRulesText(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:954`

### static checkVolumetricTemplates

```ts
checkVolumetricTemplates(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:895`

### static checkWalledTemplates

```ts
checkWalledTemplates(data: TroubleShooterData): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `TroubleShooterData` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:824`

### static clearErrors

```ts
clearErrors(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:110`

### static collectTroubleShooterData

```ts
collectTroubleShooterData(): TroubleShooterData
```

*No comment in the source.*

**Returns** `TroubleShooterData`

Defined in `module/apps/TroubleShooter.ts:379`

### static exportTroubleShooterData

```ts
exportTroubleShooterData(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:116`

### static getDetailedSettings

```ts
getDetailedSettings(moduleId: string): any
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `moduleId` | `string` |  |

**Returns** `any`

Defined in `module/apps/TroubleShooter.ts:149`

### static importTroubleShooterDataFromJSONDialog

```ts
importTroubleShooterDataFromJSONDialog(): Promise<boolean>
```

*No comment in the source.*

**Returns** `Promise<boolean>`

Defined in `module/apps/TroubleShooter.ts:121`

### static logErrors

```ts
logErrors(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:113`

### static recordError

```ts
recordError(err: any, message?: string | undefined): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `err` | `any` |  |
| `message?` | `string \| undefined` |  |

**Returns** `void`

Defined in `module/apps/TroubleShooter.ts:98`

### static troubleShooter

```ts
troubleShooter(app: any): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `app` | `any` |  |

**Returns** `Promise<void>`

Defined in `module/apps/TroubleShooter.ts:161`

### overWriteMidiSettings

```ts
overWriteMidiSettings(): Promise<boolean>
```

*No comment in the source.*

**Returns** `Promise<boolean>`

Defined in `module/apps/TroubleShooter.ts:256`
