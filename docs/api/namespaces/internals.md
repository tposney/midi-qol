# MidiQOL.internals

[midi-qol API](../README.md) / Namespaces / internals

midi's own functions for modules released with it (api/internals.ts): not a public contract

Defined in `module/api/internals.ts:82`

## Namespaces

| Name | Summary |
|---|---|
| [hudApi](internals-hudApi.md) | *no comment* |
| [knowledgeStore](internals-knowledgeStore.md) | What the party knows about creatures: the stored records, and records merged in (the active GM) |
| [turnModelApi](internals-turnModelApi.md) | *no comment* |

## Index

| Name | Summary |
|---|---|
| [actionFields](#actionfields) | *no comment* |
| [actionLabel](#actionlabel) | *no comment* |
| [actionModel](#actionmodel) | *no comment* |
| [actionProblems](#actionproblems) | *no comment* |
| [activeHud](#activehud) | *no comment* |
| [activityOvertimeEntries](#activityovertimeentries) | *no comment* |
| [activityTargetFilter](#activitytargetfilter) | *no comment* |
| [addWorldTerm](#addworldterm) | *no comment* |
| [adoptOverlay](#adoptoverlay) | *no comment* |
| [applyingActivity](#applyingactivity) | *no comment* |
| [ask](#ask) | *no comment* |
| [askTermWords](#asktermwords) | *no comment* |
| [autoChoices](#autochoices) | *no comment* |
| [automationNotes](#automationnotes) | *no comment* |
| [bonusActionHint](#bonusactionhint) | *no comment* |
| [budget](#budget) | *no comment* |
| [canEditEntries](#caneditentries) | *no comment* |
| [checkActivityRange](#checkactivityrange) | *no comment* |
| [checkIncapacitated](#checkincapacitated) | *no comment* |
| [combatOfToken](#combatoftoken) | *no comment* |
| [computeSkillAdvantage](#computeskilladvantage) | *no comment* |
| [ConditionBuilder](#conditionbuilder) | *no comment* |
| [conditionInWords](#conditioninwords) | *no comment* |
| [conditionText](#conditiontext) | *no comment* |
| [CONFIG_PARTS](#config_parts) | *no comment* |
| [configLabel](#configlabel) | *no comment* |
| [configOptions](#configoptions) | *no comment* |
| [configSchema](#configschema) | *no comment* |
| [configSettings](#configsettings) | *no comment* |
| [contributedEventText](#contributedeventtext) | *no comment* |
| [convertOnUse](#convertonuse) | *no comment* |
| [convertOvertime](#convertovertime) | *no comment* |
| [convertRegionRules](#convertregionrules) | *no comment* |
| [coverFor](#coverfor) | *no comment* |
| [creatureKnowledge](#creatureknowledge) | *no comment* |
| [deferredUses](#deferreduses) | *no comment* |
| [defineService](#defineservice) | *no comment* |
| [describeRuleFor](#describerulefor) | *no comment* |
| [displayTokenName](#displaytokenname) | *no comment* |
| [drawRulesSummary](#drawrulessummary) | *no comment* |
| [dropDeferred](#dropdeferred) | *no comment* |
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
| [fieldFor](#fieldfor) | A form field for a registered setting, as core's SettingsConfig builds one |
| [forgetChoice](#forgetchoice) | *no comment* |
| [formatRuleText](#formatruletext) | Rule text: rules written with unquoted keys, and read from that or strict JSON (lib/entries/ruleText.ts) |
| [genericActionTarget](#genericactiontarget) | *no comment* |
| [getDistance](#getdistance) | *no comment* |
| [getTokenPlayerName](#gettokenplayername) | *no comment* |
| [hands](#hands) | *no comment* |
| [heldRequests](#heldrequests) | *no comment* |
| [heldUses](#helduses) | *no comment* |
| [HoldPanel](#holdpanel) | *no comment* |
| [hudChanged](#hudchanged) | *no comment* |
| [i18n](#i18n) | *no comment* |
| [incomingRequests](#incomingrequests) | *no comment* |
| [isActivity](#isactivity) | *no comment* |
| [isCastingOption](#iscastingoption) | *no comment* |
| [isFlanking](#isflanking) | *no comment* |
| [isMultiattackItem](#ismultiattackitem) | *no comment* |
| [isOwnSheet](#isownsheet) | *no comment* |
| [isReactionRule](#isreactionrule) | *no comment* |
| [listToggles](#listtoggles) | *no comment* |
| [matchesRole](#matchesrole) | *no comment* |
| [mergeOverlay](#mergeoverlay) | *no comment* |
| [MidiActivityChoiceDialog](#midiactivitychoicedialog) | *no comment* |
| [mountConditionRows](#mountconditionrows) | *no comment* |
| [mountEntries](#mountentries) | *no comment* |
| [OFFER_DIALOG](#offer_dialog) | *no comment* |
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
| [possibleReactors](#possiblereactors) | *no comment* |
| [preview](#preview) | *no comment* |
| [recipe](#recipe) | *no comment* |
| [recipeHint](#recipehint) | *no comment* |
| [recipeLabel](#recipelabel) | *no comment* |
| [recipesFor](#recipesfor) | *no comment* |
| [recognisedTrigger](#recognisedtrigger) | *no comment* |
| [recordEvents](#recordevents) | *no comment* |
| [refreshCreatureKinds](#refreshcreaturekinds) | The creature kinds list swept now (it is otherwise swept in the background, at most once a minute) |
| [regionRuleCount](#regionrulecount) | *no comment* |
| [regionRulesAsEntries](#regionrulesasentries) | *no comment* |
| [register](#register) | *no comment* |
| [registerConfigPart](#registerconfigpart) | *no comment* |
| [registeredActionKeys](#registeredactionkeys) | *no comment* |
| [registeredEvents](#registeredevents) | *no comment* |
| [registerHud](#registerhud) | *no comment* |
| [registerRequestPresenter](#registerrequestpresenter) | *no comment* |
| [releaseDeferred](#releasedeferred) | *no comment* |
| [reportServiceProblem](#reportserviceproblem) | *no comment* |
| [reveals](#reveals) | *no comment* |
| [ruleFor](#rulefor) | *no comment* |
| [rulesInWords](#rulesinwords) | *no comment* |
| [runGenericAction](#rungenericaction) | *no comment* |
| [sectionValues](#sectionvalues) | *no comment* |
| [setOfferCloser](#setoffercloser) | *no comment* |
| [setOfferPresenter](#setofferpresenter) | *no comment* |
| [setOverlayChange](#setoverlaychange) | *no comment* |
| [setOverlayOpener](#setoverlayopener) | *no comment* |
| [setRulesOpener](#setrulesopener) | *no comment* |
| [setSentenceDrawer](#setsentencedrawer) | *no comment* |
| [setStandingChoice](#setstandingchoice) | *no comment* |
| [setToggle](#settoggle) | *no comment* |
| [skillBonusSources](#skillbonussources) | *no comment* |
| [specialDurationChoices](#specialdurationchoices) | *no comment* |
| [spellSlots](#spellslots) | *no comment* |
| [STANDING_CHOICES](#standing_choices) | *no comment* |
| [storedStandings](#storedstandings) | *no comment* |
| [storedWhoName](#storedwhoname) | *no comment* |
| [termName](#termname) | *no comment* |
| [tokenFor](#tokenfor) | *no comment* |
| [triggerGroups](#triggergroups) | *no comment* |
| [triggersFor](#triggersfor) | *no comment* |
| [triggerTypeOf](#triggertypeof) | *no comment* |
| [unTimedExecuteAsGM](#untimedexecuteasgm) | *no comment* |
| [unusedRuleFor](#unusedrulefor) | *no comment* |
| [usableNow](#usablenow) | *no comment* |
| [useOrPrime](#useorprime) | *no comment* |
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

Defined in `module/api/internals.ts:95`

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

Defined in `module/api/internals.ts:93`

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

Defined in `module/api/internals.ts:94`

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

Defined in `module/api/internals.ts:99`

### activeHud

```ts
activeHud(role?: HudRole): { id: string, provider: HudProvider } | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `role?` | `HudRole` | Default `"combat"` |

**Returns** `{ id: string, provider: HudProvider } | undefined`

Defined in `module/api/internals.ts:185`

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

Defined in `module/api/internals.ts:100`

### activityTargetFilter

```ts
activityTargetFilter(activity: Activity | undefined, workflow?: Workflow): TokenFilter | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity \| undefined` |  |
| `workflow?` | `Workflow` |  |

**Returns** `TokenFilter | undefined`

Defined in `module/api/internals.ts:236`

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

Defined in `module/api/internals.ts:101`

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

Defined in `module/api/internals.ts:102`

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

Defined in `module/api/internals.ts:103`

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

Defined in `module/api/internals.ts:104`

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

Defined in `module/api/internals.ts:105`

### autoChoices

```ts
autoChoices(actor: Actor.Implementation | null | undefined): RememberedChoice[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `RememberedChoice[]`

Defined in `module/api/internals.ts:223`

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

Defined in `module/api/internals.ts:106`

### bonusActionHint

```ts
bonusActionHint(item: Item.Implementation | null | undefined, activation: string): string | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation \| null \| undefined` |  |
| `activation` | `string` |  |

**Returns** `string | undefined`

Defined in `module/api/internals.ts:218`

### budget

```ts
budget(ref: ActorRef, kindId: BudgetKindId): BudgetState
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `ActorRef` |  |
| `kindId` | `BudgetKindId` |  |

**Returns** `BudgetState`

Defined in `module/api/internals.ts:199`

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

Defined in `module/api/internals.ts:110`

### checkActivityRange

```ts
checkActivityRange(activityIn: Activity, tokenRef: TokenOrDocument | string | undefined, targetsRef: Set<TokenOrDocument | string> | undefined, showWarning?: boolean): RangeCheckResult
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activityIn` | `Activity` |  |
| `tokenRef` | `TokenOrDocument \| string \| undefined` |  |
| `targetsRef` | `Set<TokenOrDocument \| string> \| undefined` |  |
| `showWarning?` | `boolean` | Default `true` |

**Returns** `RangeCheckResult`

Defined in `module/api/internals.ts:205`

### checkIncapacitated

```ts
checkIncapacitated(actorRef?: Actor.Implementation | TokenOrDocument | string | null, logResult?: boolean, warning?: boolean): string | false
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorRef?` | `Actor.Implementation \| TokenOrDocument \| string \| null` |  |
| `logResult?` | `boolean` | Default `true` |
| `warning?` | `boolean` | Default `false` |

**Returns** `string | false`

Defined in `module/api/internals.ts:206`

### combatOfToken

```ts
combatOfToken(token: TokenDocument.Implementation | null | undefined): Combat.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation \| null \| undefined` |  |

**Returns** `Combat.Implementation | undefined`

Defined in `module/api/internals.ts:202`

### computeSkillAdvantage

```ts
computeSkillAdvantage(actor: Actor.Implementation, skillId: string, options: MidiOptions, tracker?: RollModifierTracker, ability?: string): Promise<RollModifierTracker>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `skillId` | `string` |  |
| `options` | `MidiOptions` |  |
| `tracker?` | `RollModifierTracker` |  |
| `ability?` | `string` |  |

**Returns** `Promise<RollModifierTracker>`

Defined in `module/api/internals.ts:233`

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

Defined in `module/api/internals.ts:121`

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

Defined in `module/api/internals.ts:122`

### configLabel

```ts
configLabel(kind: "damage" | "skill" | "ability" | "condition", id: string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"damage" \| "skill" \| "ability" \| "condition"` |  |
| `id` | `string` |  |

**Returns** `string`

Defined in `module/api/internals.ts:207`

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

Defined in `module/api/internals.ts:123`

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

Defined in `module/api/internals.ts:124`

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

Defined in `module/api/internals.ts:126`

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

Defined in `module/api/internals.ts:112`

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

Defined in `module/api/internals.ts:111`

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

Defined in `module/api/internals.ts:119`

### coverFor

```ts
coverFor(attacker: TokenOrDocument | undefined, target: TokenOrDocument, options?: { activity?: Activity, origin?: CoverPosition }): CoverAnswer & { from: "status" | "geometry" | "none" }
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `attacker` | `TokenOrDocument \| undefined` |  |
| `target` | `TokenOrDocument` |  |
| `options?` | `{ activity?: Activity, origin?: CoverPosition }` | Default `{}` |

**Returns** `CoverAnswer & { from: "status" | "geometry" | "none" }`

Defined in `module/api/internals.ts:200`

### creatureKnowledge

```ts
creatureKnowledge(tokenUuid: string): Knowledge | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenUuid` | `string` |  |

**Returns** `Knowledge | undefined`

Defined in `module/api/internals.ts:211`

### deferredUses

```ts
deferredUses(filter?: { actor?: Actor.Implementation }): DeferredUse[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `filter?` | `{ actor?: Actor.Implementation }` | Default `{}` |

**Returns** `DeferredUse[]`

Defined in `module/api/internals.ts:227`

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

Defined in `module/api/internals.ts:127`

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

Defined in `module/api/internals.ts:128`

### displayTokenName

```ts
displayTokenName(uuid: string | undefined, name: string, viewer?: User.Implementation | null | undefined): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid` | `string \| undefined` |  |
| `name` | `string` |  |
| `viewer?` | `User.Implementation \| null \| undefined` | Default `game.user` |

**Returns** `string`

Defined in `module/api/internals.ts:208`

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

Defined in `module/api/internals.ts:129`

### dropDeferred

```ts
dropDeferred(id: string, options?: { refund?: boolean }): Promise<string | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `options?` | `{ refund?: boolean }` | Default `{}` |

**Returns** `Promise<string | undefined>`

Defined in `module/api/internals.ts:228`

### editorSections

```ts
editorSections(): EditorSection[]
```

*No comment in the source.*

**Returns** `EditorSection[]`

Defined in `module/api/internals.ts:130`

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

Defined in `module/api/internals.ts:142`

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

Defined in `module/api/internals.ts:141`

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

Defined in `module/api/internals.ts:131`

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

Defined in `module/api/internals.ts:132`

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

Defined in `module/api/internals.ts:133`

### entryFields

```ts
entryFields(): Fields
```

*No comment in the source.*

**Returns** `Fields`

Defined in `module/api/internals.ts:96`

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

Defined in `module/api/internals.ts:134`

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

Defined in `module/api/internals.ts:135`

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

Defined in `module/api/internals.ts:136`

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

Defined in `module/api/internals.ts:137`

### fieldFor

```ts
fieldFor(setting: SettingConfig): Any
```

A form field for a registered setting, as core's SettingsConfig builds one

**Parameters**

| Name | Type | Description |
|---|---|---|
| `setting` | `SettingConfig` |  |

**Returns** `Any`

Defined in `module/api/internals.ts:238`

### forgetChoice

```ts
forgetChoice(actor: Actor.Implementation, key: string): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `key` | `string` |  |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:224`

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

Defined in `module/api/internals.ts:108`

### genericActionTarget

```ts
genericActionTarget(subject: TokenDocument.Implementation | undefined): GenericActionTarget | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subject` | `TokenDocument.Implementation \| undefined` |  |

**Returns** `GenericActionTarget | undefined`

Defined in `module/api/internals.ts:226`

### getDistance

```ts
getDistance(t1: any, t2: any, options?: DistanceOptions): number
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `t1` | `any` |  |
| `t2` | `any` |  |
| `options?` | `DistanceOptions` | Default `{}` |

**Returns** `number`

Defined in `module/api/internals.ts:197`

### getTokenPlayerName

```ts
getTokenPlayerName(token: TokenOrDocument, checkGM?: boolean): string | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument` |  |
| `checkGM?` | `boolean` | Default `false` |

**Returns** `string | undefined`

Defined in `module/api/internals.ts:209`

### heldRequests

```ts
heldRequests(): MidiRequest<unknown>[]
```

*No comment in the source.*

**Returns** `MidiRequest<unknown>[]`

Defined in `module/api/internals.ts:194`

### heldUses

```ts
heldUses(): { card: ChatMessage.Implementation, hold: UseHold }[]
```

*No comment in the source.*

**Returns** `{ card: ChatMessage.Implementation, hold: UseHold }[]`

Defined in `module/api/internals.ts:230`

### hudChanged

```ts
hudChanged(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:187`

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

Defined in `module/api/internals.ts:138`

### incomingRequests

```ts
incomingRequests(): IncomingRequest[]
```

*No comment in the source.*

**Returns** `IncomingRequest[]`

Defined in `module/api/internals.ts:195`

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

Defined in `module/api/internals.ts:139`

### isCastingOption

```ts
isCastingOption(item: Item.Implementation | null | undefined): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation \| null \| undefined` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:219`

### isFlanking

```ts
isFlanking(attacker: Token.Implementation, target: Token.Implementation): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `attacker` | `Token.Implementation` |  |
| `target` | `Token.Implementation` |  |

**Returns** `Promise<boolean>`

Defined in `module/api/internals.ts:201`

### isMultiattackItem

```ts
isMultiattackItem(item: Item.Implementation): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:193`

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

Defined in `module/api/internals.ts:84`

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

Defined in `module/api/internals.ts:140`

### listToggles

```ts
listToggles(actor: Actor.Implementation): { key: string, label: string, on: boolean }[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |

**Returns** `{ key: string, label: string, on: boolean }[]`

Defined in `module/api/internals.ts:216`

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

Defined in `module/api/internals.ts:143`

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

Defined in `module/api/internals.ts:144`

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

Defined in `module/api/internals.ts:145`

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

Defined in `module/api/internals.ts:146`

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

Defined in `module/api/internals.ts:113`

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

Defined in `module/api/internals.ts:118`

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

Defined in `module/api/internals.ts:168`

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

Defined in `module/api/internals.ts:148`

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

Defined in `module/api/internals.ts:149`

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

Defined in `module/api/internals.ts:150`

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

Defined in `module/api/internals.ts:151`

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

Defined in `module/api/internals.ts:152`

### overlaysOn

```ts
overlaysOn(): boolean
```

*No comment in the source.*

**Returns** `boolean`

Defined in `module/api/internals.ts:154`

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

Defined in `module/api/internals.ts:153`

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

Defined in `module/api/internals.ts:120`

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

Defined in `module/api/internals.ts:155`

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

Defined in `module/api/internals.ts:109`

### possibleReactors

```ts
possibleReactors(mover: TokenDocument.Implementation): { token: TokenDocument.Implementation, reach: number }[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `mover` | `TokenDocument.Implementation` |  |

**Returns** `{ token: TokenDocument.Implementation, reach: number }[]`

Defined in `module/api/internals.ts:198`

### preview

```ts
preview(activity: Activity, targets?: Iterable<Token.Implementation | TokenDocument.Implementation>, options?: PreviewOptions): Promise<UsePreview>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` |  |
| `targets?` | `Iterable<Token.Implementation \| TokenDocument.Implementation>` | Default `[]` |
| `options?` | `PreviewOptions` | Default `{}` |

**Returns** `Promise<UsePreview>`

Defined in `module/api/internals.ts:212`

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

Defined in `module/api/internals.ts:158`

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

Defined in `module/api/internals.ts:159`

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

Defined in `module/api/internals.ts:160`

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

Defined in `module/api/internals.ts:161`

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

Defined in `module/api/internals.ts:162`

### recordEvents

```ts
recordEvents(query: Omit<EventsQuery, "viewer"> & { viewer?: User.Implementation }): RecordEvent[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `query` | `Omit<EventsQuery, "viewer"> & { viewer?: User.Implementation }` |  |

**Returns** `RecordEvent[]`

Defined in `module/api/internals.ts:235`

### refreshCreatureKinds

```ts
refreshCreatureKinds(): Promise<string[]>
```

The creature kinds list swept now (it is otherwise swept in the background, at most once a minute)

**Returns** `Promise<string[]>`

Defined in `module/lib/entries/editorServices.ts:192`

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

Defined in `module/api/internals.ts:156`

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

Defined in `module/api/internals.ts:157`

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

Defined in `module/api/internals.ts:163`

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

Defined in `module/api/internals.ts:164`

### registeredActionKeys

```ts
registeredActionKeys(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/api/internals.ts:97`

### registeredEvents

```ts
registeredEvents(): EventRecord[]
```

*No comment in the source.*

**Returns** `EventRecord[]`

Defined in `module/api/internals.ts:165`

### registerHud

```ts
registerHud(id: string, provider: HudProvider): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `provider` | `HudProvider` |  |

**Returns** `() => void`

Defined in `module/api/internals.ts:188`

### registerRequestPresenter

```ts
registerRequestPresenter(fn: Presenter): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fn` | `Presenter` |  |

**Returns** `() => void`

Defined in `module/api/internals.ts:196`

### releaseDeferred

```ts
releaseDeferred(id: string, options?: { targets?: string[], reaction?: boolean }): Promise<string | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `options?` | `{ targets?: string[], reaction?: boolean }` | Default `{}` |

**Returns** `Promise<string | undefined>`

Defined in `module/api/internals.ts:229`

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

Defined in `module/api/internals.ts:166`

### reveals

```ts
reveals(query: QueryFor<RevealQuery>): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `query` | `QueryFor<RevealQuery>` |  |

**Returns** `boolean`

Defined in `module/api/internals.ts:214`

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

Defined in `module/api/internals.ts:167`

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

Defined in `module/api/internals.ts:169`

### runGenericAction

```ts
runGenericAction(id: string, subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): Promise<GenericActionResult>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `subjectRef` | `TargetRef` |  |
| `targetRef?` | `TargetRef` |  |
| `options?` | `Record<string, unknown>` | Default `{}` |

**Returns** `Promise<GenericActionResult>`

Defined in `module/api/internals.ts:225`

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

Defined in `module/api/internals.ts:170`

### setOfferCloser

```ts
setOfferCloser(close: (() => void) | undefined): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `close` | `(() => void) \| undefined` |  |

**Returns** `void`

Defined in `module/api/internals.ts:191`

### setOfferPresenter

```ts
setOfferPresenter(next: OfferPresenter | undefined): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `next` | `OfferPresenter \| undefined` |  |

**Returns** `void`

Defined in `module/api/internals.ts:192`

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

Defined in `module/api/internals.ts:171`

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

Defined in `module/api/internals.ts:172`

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

Defined in `module/api/internals.ts:173`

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

Defined in `module/api/internals.ts:98`

### setStandingChoice

```ts
setStandingChoice(actor: Actor.Implementation, key: string, choice: StandingChoice, label: string): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `key` | `string` |  |
| `choice` | `StandingChoice` |  |
| `label` | `string` |  |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:220`

### setToggle

```ts
setToggle(actor: Actor.Implementation, key: string, on: boolean): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` |  |
| `key` | `string` |  |
| `on` | `boolean` |  |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:217`

### skillBonusSources

```ts
skillBonusSources(actor: Actor.Implementation | undefined | null, skill: string, ability: string | undefined): BonusSource[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| undefined \| null` |  |
| `skill` | `string` |  |
| `ability` | `string \| undefined` |  |

**Returns** `BonusSource[]`

Defined in `module/api/internals.ts:234`

### spellSlots

```ts
spellSlots(actor: Actor.Implementation | null | undefined): SpellSlot[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `SpellSlot[]`

Defined in `module/api/internals.ts:210`

### storedStandings

```ts
storedStandings(actor: Actor.Implementation | undefined): StoredStanding[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| undefined` |  |

**Returns** `StoredStanding[]`

Defined in `module/api/internals.ts:222`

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

Defined in `module/api/internals.ts:175`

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

Defined in `module/api/internals.ts:176`

### tokenFor

```ts
tokenFor(ref: TokenRef, options?: TokenForOptions): TokenDocument.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `TokenRef` |  |
| `options?` | `TokenForOptions` | Default `{}` |

**Returns** `TokenDocument.Implementation | undefined`

Defined in `module/api/internals.ts:203`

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

Defined in `module/api/internals.ts:177`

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

Defined in `module/api/internals.ts:179`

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

Defined in `module/api/internals.ts:178`

### unTimedExecuteAsGM

```ts
unTimedExecuteAsGM(toDo: string, ...args: unknown[]): Promise<any>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `toDo` | `string` |  |
| `...args` | `unknown[]` |  |

**Returns** `Promise<any>`

Defined in `module/api/internals.ts:215`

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

Defined in `module/api/internals.ts:180`

### usableNow

```ts
usableNow(activity: UsableActivity, actor?: Actor.Implementation | undefined, options?: { ignoreSpellLimits?: boolean }): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `UsableActivity` |  |
| `actor?` | `Actor.Implementation \| undefined` | Default `activity.actor ?? undefined` |
| `options?` | `{ ignoreSpellLimits?: boolean }` | Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/api/internals.ts:204`

### useOrPrime

```ts
useOrPrime(activity: Activity & { use?(usage?: object): Promise<unknown> }, usage?: object): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity & { use?(usage?: object): Promise<unknown> }` |  |
| `usage?` | `object` | Default `{}` |

**Returns** `Promise<void>`

Defined in `module/api/internals.ts:213`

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

Defined in `module/api/internals.ts:181`

### writeOverlayFrom

```ts
writeOverlayFrom(overlay: Item.Implementation, working: Item.Implementation, base: Item.Implementation, diff?: OverlayDiff): Promise<string[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `overlay` | `Item.Implementation` |  |
| `working` | `Item.Implementation` |  |
| `base` | `Item.Implementation` |  |
| `diff?` | `OverlayDiff` | Default `overlayDiff(working, base)` |

**Returns** `Promise<string[]>`

Defined in `module/api/internals.ts:182`

## Variables

### ConditionBuilder

```ts
ConditionBuilder: class ConditionBuilder
```

*No comment in the source.*

Defined in `module/api/internals.ts:92`

### CONFIG_PARTS

```ts
CONFIG_PARTS: { readonly search: 10; readonly access: 15; readonly lock: 20; readonly trap: 25; readonly object: 30; readonly rules: 40; }
```

*No comment in the source.*

Defined in `module/api/internals.ts:89`

### configSettings

```ts
configSettings: ConfigSettings
```

*No comment in the source.*

Defined in `module/api/internals.ts:125`

### hands

```ts
hands: typeof import("/tmp/claude-1000/-home-timp-foundry-data-foundryalpha-Data-modulesrc-midi-qol-14x/8c239a7b-bad5-47d9-807f-26191e2692ec/scrat…
```

*No comment in the source.*

Defined in `module/api/internals.ts:184`

### HoldPanel

```ts
HoldPanel: class HoldPanel
```

*No comment in the source.*

Defined in `module/api/internals.ts:231`

### MidiActivityChoiceDialog

```ts
MidiActivityChoiceDialog: class MidiActivityChoiceDialog
```

*No comment in the source.*

Defined in `module/api/internals.ts:232`

### OFFER_DIALOG

```ts
OFFER_DIALOG: string
```

*No comment in the source.*

Defined in `module/api/internals.ts:190`

### onUseMacroOptions

```ts
onUseMacroOptions: SelectOptions
```

*No comment in the source.*

Defined in `module/api/internals.ts:147`

### specialDurationChoices

```ts
specialDurationChoices: Record<string, string>
```

*No comment in the source.*

Defined in `module/api/internals.ts:174`

### STANDING_CHOICES

```ts
STANDING_CHOICES: readonly StandingChoice[]
```

*No comment in the source.*

Defined in `module/api/internals.ts:221`

### version

```ts
version: number
```

Raised when a name here is removed or changes what it means: a module built on another number says so and doesn't load

Defined in `module/api/internals.ts:80`
