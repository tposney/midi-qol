# MidiQOL.internals

[midi-qol API](../README.md) / Namespaces / internals

midi's own functions for modules released with it (api/internals.ts): not a public contract

Defined in `module/api/internals.ts:46`

## Namespaces

| Name | Summary |
|---|---|
| [knowledgeStore](internals-knowledgeStore.md) | What the party knows about creatures: the stored records, and records merged in (the active GM) |

## Index

| Name | Summary |
|---|---|
| [actionFields](#actionfields) | *no comment* |
| [actionLabel](#actionlabel) | *no comment* |
| [actionModel](#actionmodel) | *no comment* |
| [actionProblems](#actionproblems) | *no comment* |
| [activityOvertimeEntries](#activityovertimeentries) | *no comment* |
| [addWorldTerm](#addworldterm) | *no comment* |
| [adoptOverlay](#adoptoverlay) | *no comment* |
| [applyingActivity](#applyingactivity) | *no comment* |
| [ask](#ask) | *no comment* |
| [askTermWords](#asktermwords) | *no comment* |
| [automationNotes](#automationnotes) | *no comment* |
| [canEditEntries](#caneditentries) | *no comment* |
| [ConditionBuilder](#conditionbuilder) | *no comment* |
| [conditionInWords](#conditioninwords) | *no comment* |
| [conditionText](#conditiontext) | *no comment* |
| [CONFIG_PARTS](#config_parts) | *no comment* |
| [configOptions](#configoptions) | *no comment* |
| [configSchema](#configschema) | *no comment* |
| [configSettings](#configsettings) | *no comment* |
| [contributedEventText](#contributedeventtext) | *no comment* |
| [convertOnUse](#convertonuse) | *no comment* |
| [convertOvertime](#convertovertime) | *no comment* |
| [convertRegionRules](#convertregionrules) | *no comment* |
| [defineService](#defineservice) | *no comment* |
| [describeRuleFor](#describerulefor) | *no comment* |
| [drawRulesSummary](#drawrulessummary) | *no comment* |
| [editorSections](#editorsections) | *no comment* |
| [effectSourceActor](#effectsourceactor) | *no comment* |
| [effectSourceItem](#effectsourceitem) | *no comment* |
| [engineWho](#enginewho) | *no comment* |
| [entries](#entries) | *no comment* |
| [entriesOfDocument](#entriesofdocument) | *no comment* |
| [entryFields](#entryfields) | *no comment* |
| [entryHomeOf](#entryhomeof) | *no comment* |
| [entryRoot](#entryroot) | *no comment* |
| [entrySentence](#entrysentence) | *no comment* |
| [eventRecord](#eventrecord) | *no comment* |
| [formatRuleText](#formatruletext) | Rule text: rules written with unquoted keys, and read from that or strict JSON (lib/entries/ruleText.ts) |
| [i18n](#i18n) | *no comment* |
| [isActivity](#isactivity) | *no comment* |
| [isOwnSheet](#isownsheet) | *no comment* |
| [isReactionRule](#isreactionrule) | *no comment* |
| [matchesRole](#matchesrole) | *no comment* |
| [mergeOverlay](#mergeoverlay) | *no comment* |
| [mountConditionRows](#mountconditionrows) | *no comment* |
| [mountEntries](#mountentries) | *no comment* |
| [onUseConversion](#onuseconversion) | *no comment* |
| [onUseMacroOptions](#onusemacrooptions) | *no comment* |
| [onUseTable](#onusetable) | A document's on-use macro lines as read (lib/onUseTable.ts) |
| [openRulesAt](#openrulesat) | *no comment* |
| [optionList](#optionlist) | A named option list as the rules form offers it ("creatureKinds", "damageTypes"...) |
| [overlayBase](#overlaybase) | *no comment* |
| [overlayModeOf](#overlaymodeof) | *no comment* |
| [overlayNoteFor](#overlaynotefor) | *no comment* |
| [overlayReach](#overlayreach) | *no comment* |
| [overlayRemovedParts](#overlayremovedparts) | *no comment* |
| [overlaysOn](#overlayson) | *no comment* |
| [overlaySummary](#overlaysummary) | *no comment* |
| [overtimeConversion](#overtimeconversion) | *no comment* |
| [overtimeEntries](#overtimeentries) | *no comment* |
| [parseRuleText](#parseruletext) | *no comment* |
| [recipe](#recipe) | *no comment* |
| [recipeHint](#recipehint) | *no comment* |
| [recipeLabel](#recipelabel) | *no comment* |
| [recipesFor](#recipesfor) | *no comment* |
| [recognisedTrigger](#recognisedtrigger) | *no comment* |
| [refreshCreatureKinds](#refreshcreaturekinds) | The creature kinds list swept now (it is otherwise swept in the background, at most once a minute) |
| [regionRuleCount](#regionrulecount) | *no comment* |
| [regionRulesAsEntries](#regionrulesasentries) | *no comment* |
| [register](#register) | *no comment* |
| [registerConfigPart](#registerconfigpart) | *no comment* |
| [registeredActionKeys](#registeredactionkeys) | *no comment* |
| [registeredEvents](#registeredevents) | *no comment* |
| [reportServiceProblem](#reportserviceproblem) | *no comment* |
| [ruleFor](#rulefor) | *no comment* |
| [rulesInWords](#rulesinwords) | *no comment* |
| [sectionValues](#sectionvalues) | *no comment* |
| [setOverlayChange](#setoverlaychange) | *no comment* |
| [setOverlayOpener](#setoverlayopener) | *no comment* |
| [setRulesOpener](#setrulesopener) | *no comment* |
| [setSentenceDrawer](#setsentencedrawer) | *no comment* |
| [specialDurationChoices](#specialdurationchoices) | *no comment* |
| [storedWhoName](#storedwhoname) | *no comment* |
| [termName](#termname) | *no comment* |
| [triggerGroups](#triggergroups) | *no comment* |
| [triggersFor](#triggersfor) | *no comment* |
| [triggerTypeOf](#triggertypeof) | *no comment* |
| [unusedRuleFor](#unusedrulefor) | *no comment* |
| [version](#version) | Raised when a name here is removed or changes what it means: a module built on another number says so and doesn't load |
| [workingItem](#workingitem) | *no comment* |
| [writeOverlayFrom](#writeoverlayfrom) | *no comment* |

## Functions

### actionFields

```ts
actionFields(type: unknown): Fields | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `unknown` |  |

**Returns** `Fields | undefined`

Defined in `module/api/internals.ts:59`

### actionLabel

```ts
actionLabel(key: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `key` | `string` |  |

**Returns** `string`

Defined in `module/api/internals.ts:57`

### actionModel

```ts
actionModel(key: string): { model?: ActionModel, initial: Record<string, unknown>, variants?: string, templates?: string }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `key` | `string` |  |

**Returns** `{ model?: ActionModel, initial: Record<string, unknown>, variants?: string, templates?: string }`

Defined in `module/api/internals.ts:58`

### actionProblems

```ts
actionProblems(list: unknown): string[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `list` | `unknown` |  |

**Returns** `string[]`

Defined in `module/api/internals.ts:63`

### activityOvertimeEntries

```ts
activityOvertimeEntries(effect: ActiveEffect.Implementation): Entry[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |

**Returns** `Entry[]`

Defined in `module/api/internals.ts:64`

### addWorldTerm

```ts
addWorldTerm(term: { fact: VocabularyFact } | { trigger: VocabularyTrigger } | { verb: VocabularyVerb }): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `term` | `{ fact: VocabularyFact } \| { trigger: VocabularyTrigger } \| { verb: VocabularyVerb }` |  |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:65`

### adoptOverlay

```ts
adoptOverlay(item: Item.Implementation): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `Promise<boolean>`

Defined in `module/api/internals.ts:66`

### applyingActivity

```ts
applyingActivity(effect: ActiveEffect.Implementation): Activity | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |

**Returns** `Activity | undefined`

Defined in `module/api/internals.ts:67`

### ask

```ts
ask(serviceId: string, call: (provider: P) => R | undefined): { id: string, result: R }[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `call` | `(provider: P) => R \| undefined` |  |

**Returns** `{ id: string, result: R }[]`

Defined in `module/api/internals.ts:68`

### askTermWords

```ts
askTermWords(title: string, hint: string): Promise<string | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `title` | `string` |  |
| `hint` | `string` |  |

**Returns** `Promise<string | undefined>`

Defined in `module/api/internals.ts:69`

### automationNotes

```ts
automationNotes(document: object): AutomationNote[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `object` |  |

**Returns** `AutomationNote[]`

Defined in `module/api/internals.ts:70`

### canEditEntries

```ts
canEditEntries(document: { isOwner?: boolean } | null | undefined): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `{ isOwner?: boolean } \| null \| undefined` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:74`

### conditionInWords

```ts
conditionInWords(expression: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `expression` | `string` |  |

**Returns** `string`

Defined in `module/api/internals.ts:85`

### conditionText

```ts
conditionText(expression: string, context?: EntryOptionsContext): { text: string, known: boolean }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `expression` | `string` |  |
| `context?` | `EntryOptionsContext` |  |

**Returns** `{ text: string, known: boolean }`

Defined in `module/api/internals.ts:86`

### configOptions

```ts
configOptions(field: ConfigField, item?: ConfigItem): FieldOption[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `field` | `ConfigField` |  |
| `item?` | `ConfigItem` |  |

**Returns** `FieldOption[]`

Defined in `module/api/internals.ts:87`

### configSchema

```ts
configSchema(item: ConfigItem): foundry.data.fields.DataSchema
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `ConfigItem` |  |

**Returns** `foundry.data.fields.DataSchema`

Defined in `module/api/internals.ts:88`

### contributedEventText

```ts
contributedEventText(eventId: string, subject: string, home: EntryHome): string | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `string` |  |
| `subject` | `string` |  |
| `home` | `EntryHome` |  |

**Returns** `string | undefined`

Defined in `module/api/internals.ts:90`

### convertOnUse

```ts
convertOnUse(item: Item.Implementation): Promise<{ converted: number, problems: string[] }>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `Promise<{ converted: number, problems: string[] }>`

Defined in `module/api/internals.ts:76`

### convertOvertime

```ts
convertOvertime(effect: ActiveEffect.Implementation): Promise<{ converted: number, problems: string[] }>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |

**Returns** `Promise<{ converted: number, problems: string[] }>`

Defined in `module/api/internals.ts:75`

### convertRegionRules

```ts
convertRegionRules(activity: Activity): Promise<number>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` |  |

**Returns** `Promise<number>`

Defined in `module/api/internals.ts:83`

### defineService

```ts
defineService(id: string, options: { kind: ServiceKind, label?: string, description: string, selector?: () => string | undefined, contract?: number, settings?: ServiceSettings, step?: ServiceStep, setBy?: readonly string[], failed?: Readonly<Record<string, () => unknown>> }): { register: (providerId: string, provider: P, providerOptions?: ProviderOptions | undefined) => void; get: () => P | undefined; all: () => P[]; }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `options` | `{ kind: ServiceKind, label?: string, description: string, selector?: () => string \| undefined, contract?: number, settings?: ServiceSetting…` |  |

**Returns** `{ register: (providerId: string, provider: P, providerOptions?: ProviderOptions | undefined) => void; get: () => P | undefined; all: () => …`

Defined in `module/api/internals.ts:91`

### describeRuleFor

```ts
describeRuleFor(item: ItemLike): { source: string, identifier: string, alias?: string } | { automatedBy: string } | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `ItemLike` |  |

**Returns** `{ source: string, identifier: string, alias?: string } | { automatedBy: string } | undefined`

Defined in `module/api/internals.ts:92`

### drawRulesSummary

```ts
drawRulesSummary(app: TabbedApp, document: Ruled, place?: HTMLElement | null): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `app` | `TabbedApp` |  |
| `document` | `Ruled` |  |
| `place?` | `HTMLElement \| null` |  |

**Returns** `void`

Defined in `module/api/internals.ts:93`

### editorSections

```ts
editorSections(): EditorSection[]
```

*No comment in the source.*

**Returns** `EditorSection[]`

Defined in `module/api/internals.ts:94`

### effectSourceActor

```ts
effectSourceActor(effect: ActiveEffect.Implementation): Actor.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |

**Returns** `Actor.Implementation | undefined`

Defined in `module/api/internals.ts:106`

### effectSourceItem

```ts
effectSourceItem(effect: ActiveEffect.Implementation): Item.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |

**Returns** `Item.Implementation | undefined`

Defined in `module/api/internals.ts:105`

### engineWho

```ts
engineWho(who: T, home: EntryHome): T
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `who` | `T` |  |
| `home` | `EntryHome` |  |

**Returns** `T`

Defined in `module/api/internals.ts:95`

### entries

```ts
entries(serviceId: string): { id: string, provider: P }[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |

**Returns** `{ id: string, provider: P }[]`

1 more overload in the source.

Defined in `module/api/internals.ts:96`

### entriesOfDocument

```ts
entriesOfDocument(document: EntryDocument): Entry[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `EntryDocument` |  |

**Returns** `Entry[]`

Defined in `module/api/internals.ts:97`

### entryFields

```ts
entryFields(): Fields
```

*No comment in the source.*

**Returns** `Fields`

Defined in `module/api/internals.ts:60`

### entryHomeOf

```ts
entryHomeOf(document: unknown): EntryHomeProvider | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `unknown` |  |

**Returns** `EntryHomeProvider | undefined`

Defined in `module/api/internals.ts:98`

### entryRoot

```ts
entryRoot(document: EntryDocument): Item.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `EntryDocument` |  |

**Returns** `Item.Implementation | undefined`

Defined in `module/api/internals.ts:99`

### entrySentence

```ts
entrySentence(entry: Entry, context: SentenceContext): EntrySentence
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entry` | `Entry` |  |
| `context` | `SentenceContext` |  |

**Returns** `EntrySentence`

Defined in `module/api/internals.ts:100`

### eventRecord

```ts
eventRecord(id: string): EventRecord
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `EventRecord`

Defined in `module/api/internals.ts:101`

### formatRuleText

```ts
formatRuleText(value: unknown, options?: RuleTextOptions): string
```

Rule text: rules written with unquoted keys, and read from that or strict JSON (lib/entries/ruleText.ts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `value` | `unknown` |  |
| `options?` | `RuleTextOptions` | Default `{}` |

**Returns** `string`

Defined in `module/api/internals.ts:72`

### i18n

```ts
i18n(key: SelectOptionValue): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `key` | `SelectOptionValue` |  |

**Returns** `string`

Defined in `module/api/internals.ts:102`

### isActivity

```ts
isActivity(document: EntryDocument): document is EntryDocument & { item?: Item.Implementation }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `EntryDocument` |  |

**Returns** `document is EntryDocument & { item?: Item.Implementation }`

Defined in `module/api/internals.ts:103`

### isOwnSheet

```ts
isOwnSheet(app: unknown, document: unknown): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `app` | `unknown` |  |
| `document` | `unknown` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:48`

### isReactionRule

```ts
isReactionRule(entry: { on?: unknown, do?: unknown }): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entry` | `{ on?: unknown, do?: unknown }` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:104`

### matchesRole

```ts
matchesRole(document: { type?: string, name?: string, statuses?: Set<string>, identifier?: string, id?: string | null }, match: RoleMatch): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `{ type?: string, name?: string, statuses?: Set<string>, identifier?: string, id?: string \| null }` |  |
| `match` | `RoleMatch` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:107`

### mergeOverlay

```ts
mergeOverlay(base: Stored, overlay: Stored): { merged: Stored, marks: OverlayMarks }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `base` | `Stored` |  |
| `overlay` | `Stored` |  |

**Returns** `{ merged: Stored, marks: OverlayMarks }`

Defined in `module/api/internals.ts:108`

### mountConditionRows

```ts
mountConditionRows(host: HTMLElement, options: { value: string, label?: string, parent?: Actor | Item | null, scope?: readonly string[], onChange: (value: string) => void, keep?: { tree?: unknown } }): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `host` | `HTMLElement` |  |
| `options` | `{ value: string, label?: string, parent?: Actor \| Item \| null, scope?: readonly string[], onChange: (value: string) => void, keep?: { tree?…` |  |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:109`

### mountEntries

```ts
mountEntries(container: HTMLElement, host: EntriesHost): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `container` | `HTMLElement` |  |
| `host` | `EntriesHost` |  |

**Returns** `void`

Defined in `module/api/internals.ts:110`

### onUseConversion

```ts
onUseConversion(item: Item.Implementation): { entries: OnUseRule[], problems: string[], remaining: OnUseLine[] }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `{ entries: OnUseRule[], problems: string[], remaining: OnUseLine[] }`

Defined in `module/api/internals.ts:77`

### onUseTable

```ts
onUseTable(holder: Holder | null | undefined): OnUseTable
```

A document's on-use macro lines as read (lib/onUseTable.ts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `holder` | `Holder \| null \| undefined` | the actor or item whose lines are read |

**Returns** `OnUseTable`

Defined in `module/api/internals.ts:82`

### openRulesAt

```ts
openRulesAt(doc: Ruled & { uuid: string }, rule?: { uuid: string, id: string }): ObjectSettings
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `doc` | `Ruled & { uuid: string }` |  |
| `rule?` | `{ uuid: string, id: string }` |  |

**Returns** `ObjectSettings`

Defined in `module/api/internals.ts:132`

### optionList

```ts
optionList(listId: string, context?: EntryOptionsContext): FieldOption[]
```

A named option list as the rules form offers it ("creatureKinds", "damageTypes"...)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `listId` | `string` | the list's name (damageTypes, a module's own) |
| `context?` | `EntryOptionsContext` | the document being edited, for lists that depend on it |

**Returns** `FieldOption[]`

Defined in `module/lib/entries/editorServices.ts:146`

### overlayBase

```ts
overlayBase(overlay: Item.Implementation, flag: OverlayFlag): Promise<Item.Implementation | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `overlay` | `Item.Implementation` |  |
| `flag` | `OverlayFlag` |  |

**Returns** `Promise<Item.Implementation | undefined>`

Defined in `module/api/internals.ts:112`

### overlayModeOf

```ts
overlayModeOf(item: Item.Implementation): OverlayMode
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `OverlayMode`

Defined in `module/api/internals.ts:113`

### overlayNoteFor

```ts
overlayNoteFor(item: Item.Implementation): { name: string, version: string, stands: boolean, uuid: string } | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `{ name: string, version: string, stands: boolean, uuid: string } | undefined`

Defined in `module/api/internals.ts:114`

### overlayReach

```ts
overlayReach(overlay: Item.Implementation): number
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `overlay` | `Item.Implementation` |  |

**Returns** `number`

Defined in `module/api/internals.ts:115`

### overlayRemovedParts

```ts
overlayRemovedParts(item: Item.Implementation): { activities: Set<string>, effects: Set<string> }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `{ activities: Set<string>, effects: Set<string> }`

Defined in `module/api/internals.ts:116`

### overlaysOn

```ts
overlaysOn(): boolean
```

*No comment in the source.*

**Returns** `boolean`

Defined in `module/api/internals.ts:118`

### overlaySummary

```ts
overlaySummary(overlay: Item.Implementation): Promise<OverlaySummary | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `overlay` | `Item.Implementation` |  |

**Returns** `Promise<OverlaySummary | undefined>`

Defined in `module/api/internals.ts:117`

### overtimeConversion

```ts
overtimeConversion(effect: ActiveEffect.Implementation): { entries: ConvertedEntry[], problems: string[] }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |

**Returns** `{ entries: ConvertedEntry[], problems: string[] }`

Defined in `module/api/internals.ts:84`

### overtimeEntries

```ts
overtimeEntries(effect: ActiveEffect.Implementation, actor: Actor.Implementation): Entry[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` |  |
| `actor` | `Actor.Implementation` |  |

**Returns** `Entry[]`

Defined in `module/api/internals.ts:119`

### parseRuleText

```ts
parseRuleText(text: string): unknown
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `text` | `string` |  |

**Returns** `unknown`

Defined in `module/api/internals.ts:73`

### recipe

```ts
recipe(id: string): Recipe | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `Recipe | undefined`

Defined in `module/api/internals.ts:122`

### recipeHint

```ts
recipeHint(r: Recipe): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `r` | `Recipe` |  |

**Returns** `string`

Defined in `module/api/internals.ts:123`

### recipeLabel

```ts
recipeLabel(r: Recipe): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `r` | `Recipe` |  |

**Returns** `string`

Defined in `module/api/internals.ts:124`

### recipesFor

```ts
recipesFor(home: EntryHome): Recipe[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `home` | `EntryHome` |  |

**Returns** `Recipe[]`

Defined in `module/api/internals.ts:125`

### recognisedTrigger

```ts
recognisedTrigger(entry: Entry, home: EntryHome): RecognisedTrigger | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entry` | `Entry` |  |
| `home` | `EntryHome` |  |

**Returns** `RecognisedTrigger | undefined`

Defined in `module/api/internals.ts:126`

### refreshCreatureKinds

```ts
refreshCreatureKinds(): Promise<string[]>
```

The creature kinds list swept now (it is otherwise swept in the background, at most once a minute)

**Returns** `Promise<string[]>`

Defined in `module/lib/entries/editorServices.ts:191`

### regionRuleCount

```ts
regionRuleCount(activity: Activity): number
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` |  |

**Returns** `number`

Defined in `module/api/internals.ts:120`

### regionRulesAsEntries

```ts
regionRulesAsEntries(rules: readonly RegionRule[] | undefined | null): Entry[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rules` | `readonly RegionRule[] \| undefined \| null` |  |

**Returns** `Entry[]`

Defined in `module/api/internals.ts:121`

### register

```ts
register(serviceId: string, providerId: string, provider: P, options?: ProviderOptions): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `providerId` | `string` |  |
| `provider` | `P` |  |
| `options?` | `ProviderOptions` |  |

**Returns** `void`

1 more overload in the source.

Defined in `module/api/internals.ts:127`

### registerConfigPart

```ts
registerConfigPart(id: string, definition: ConfigPartDefinition): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition` | `ConfigPartDefinition` |  |

**Returns** `() => void`

Defined in `module/api/internals.ts:128`

### registeredActionKeys

```ts
registeredActionKeys(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/api/internals.ts:61`

### registeredEvents

```ts
registeredEvents(): EventRecord[]
```

*No comment in the source.*

**Returns** `EventRecord[]`

Defined in `module/api/internals.ts:129`

### reportServiceProblem

```ts
reportServiceProblem(serviceId: string, providerId: string, message: string, err?: unknown): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `serviceId` | `string` |  |
| `providerId` | `string` |  |
| `message` | `string` |  |
| `err?` | `unknown` |  |

**Returns** `void`

Defined in `module/api/internals.ts:130`

### ruleFor

```ts
ruleFor(item: ItemLike | undefined | null): Registered | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `ItemLike \| undefined \| null` |  |

**Returns** `Registered | undefined`

Defined in `module/api/internals.ts:131`

### rulesInWords

```ts
rulesInWords(document: Item.Implementation | ActiveEffect.Implementation | Activity | foundry.abstract.Document.Any): RulesGroup[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `Item.Implementation \| ActiveEffect.Implementation \| Activity \| foundry.abstract.Document.Any` |  |

**Returns** `RulesGroup[]`

Defined in `module/api/internals.ts:133`

### sectionValues

```ts
sectionValues(id: string, data: Record<string, unknown>): Record<string, unknown> | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `data` | `Record<string, unknown>` |  |

**Returns** `Record<string, unknown> | undefined`

Defined in `module/api/internals.ts:134`

### setOverlayChange

```ts
setOverlayChange(overlay: Item.Implementation, index: number, value: string | undefined): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `overlay` | `Item.Implementation` |  |
| `index` | `number` |  |
| `value` | `string \| undefined` |  |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:135`

### setOverlayOpener

```ts
setOverlayOpener(open: (overlay: Item.Implementation) => void): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `open` | `(overlay: Item.Implementation) => void` |  |

**Returns** `void`

Defined in `module/api/internals.ts:136`

### setRulesOpener

```ts
setRulesOpener(open: RulesOpener): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `open` | `RulesOpener` |  |

**Returns** `() => void`

Defined in `module/api/internals.ts:137`

### setSentenceDrawer

```ts
setSentenceDrawer(drawer: SentenceDrawer | undefined): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `drawer` | `SentenceDrawer \| undefined` |  |

**Returns** `void`

Defined in `module/api/internals.ts:62`

### storedWhoName

```ts
storedWhoName(who: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `who` | `string` |  |

**Returns** `string`

Defined in `module/api/internals.ts:139`

### termName

```ts
termName(words: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `words` | `string` |  |

**Returns** `string`

Defined in `module/api/internals.ts:140`

### triggerGroups

```ts
triggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `home` | `EntryHome` |  |
| `registered` | `readonly string[]` |  |

**Returns** `TriggerGroup[]`

Defined in `module/api/internals.ts:141`

### triggersFor

```ts
triggersFor(type: string): Set<string>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` |  |

**Returns** `Set<string>`

Defined in `module/api/internals.ts:143`

### triggerTypeOf

```ts
triggerTypeOf(document: unknown): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `unknown` |  |

**Returns** `string`

Defined in `module/api/internals.ts:142`

### unusedRuleFor

```ts
unusedRuleFor(item: ItemLike | undefined | null): { source: string, by: string } | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `ItemLike \| undefined \| null` |  |

**Returns** `{ source: string, by: string } | undefined`

Defined in `module/api/internals.ts:144`

### workingItem

```ts
workingItem(data: Record<string, unknown>): Item.Implementation
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `Record<string, unknown>` |  |

**Returns** `Item.Implementation`

Defined in `module/api/internals.ts:145`

### writeOverlayFrom

```ts
writeOverlayFrom(overlay: Item.Implementation, working: Item.Implementation, base: Item.Implementation): Promise<string[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `overlay` | `Item.Implementation` |  |
| `working` | `Item.Implementation` |  |
| `base` | `Item.Implementation` |  |

**Returns** `Promise<string[]>`

Defined in `module/api/internals.ts:146`

## Variables

### ConditionBuilder

```ts
ConditionBuilder: class ConditionBuilder
```

*No comment in the source.*

Defined in `module/api/internals.ts:56`

### CONFIG_PARTS

```ts
CONFIG_PARTS: { readonly search: 10; readonly access: 15; readonly lock: 20; readonly trap: 25; readonly object: 30; readonly rules: 40; }
```

*No comment in the source.*

Defined in `module/api/internals.ts:53`

### configSettings

```ts
configSettings: ConfigSettings
```

*No comment in the source.*

Defined in `module/api/internals.ts:89`

### onUseMacroOptions

```ts
onUseMacroOptions: SelectOptions
```

*No comment in the source.*

Defined in `module/api/internals.ts:111`

### specialDurationChoices

```ts
specialDurationChoices: Record<string, string>
```

*No comment in the source.*

Defined in `module/api/internals.ts:138`

### version

```ts
version: number
```

Raised when a name here is removed or changes what it means: a module built on another number says so and doesn't load

Defined in `module/api/internals.ts:44`
