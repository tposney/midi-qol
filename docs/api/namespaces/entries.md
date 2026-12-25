# MidiQOL.entries

[midi-qol API](../README.md) / Namespaces / entries

`mount(container, host)`: a document's rules edited in place (apps/entriesForm.ts: sentences, or the form)

Defined in `midi-qol.ts:511`

## Index

| Name | Summary |
|---|---|
| [actions](#actions) | *no comment* |
| [audit](#audit) | The registry checked against a search of the creature: what differs (tests) |
| [branchKeys](#branchkeys) | The keys holding an action's branches: a type's own (save: ifSaved, ifFailed), or every one with no type (branches.ts) |
| [collect](#collect) | The entries a event would run for this context, before conditions and limits (MidiQOL.entries.collect) |
| [editorSections](#editorsections) | The registered panes, higher priority first, then in the order registered |
| [editToggles](#edittoggles) | The sheet's Toggles and choices control: each toggle entry a checkbox; each standing choice a select; each remembered choice kept or forgotten; saved on the actor |
| [events](#events) | *no comment* |
| [eventsOf](#eventsof) | The events an item's entries are on |
| [extendAction](#extendaction) | Fields added to an action another owner registered, with their part of its sentence (actionExtensions.ts) |
| [fields](#fields) | midi's field classes for an action's model (registerAction's `model`): formulas, lists, combos, conditions... |
| [formatText](#formattext) | Rule text (lib/entries/ruleText.ts): `formatText(rules, { width, indent })` writes keys unquoted; `parseText(text)` reads that or strict JSON |
| [fromOnUse](#fromonuse) | On-use macro text as the rules that say the same, and the effect change giving them (lib/entries/onUseConvert.ts) |
| [inWords](#inwords) | A registered home's document's rules in words, one line each (an object's config) |
| [listening](#listening) | What of a creature's (items, activities, effects, by uuid) answers which event |
| [mount](#mount) | The entries of one document, edited in `container` |
| [objectsAnswering](#objectsanswering) | The documents of entry homes (a module's objects) that answer an event, optionally one scene's |
| [of](#of) | Every entry an item has, an overlay's included (`source`) |
| [parseText](#parsetext) | Rule text read back: strict JSON, or with unquoted keys, single-quoted strings, trailing commas and comments (`//`, `/* *\/`). |
| [problems](#problems) | What in a document's rules its schema can't hold: a rule that is not one, an action of no registered type, a value its field can't show, a creature's data read without naming the creature and a name a rule's data does not have (MidiQOL.entries.problems). |
| [registerAction](#registeraction) | An action: its handler, and optionally its data model (`model`, the entries form's fields; `initial`, a new action's values), its words (a `sentence` function, or sentence templates in its lang file: `templates` their keys, `variants` which of them says it; sentenceTemplates.ts) and its label. |
| [registerEditorSection](#registereditorsection) | A pane in the entry editor: a template at the end of the item view, its fields saved by the editor's Save |
| [registerEvent](#registerevent) | *no comment* |
| [registerHome](#registerhome) | A module's documents that hold entries (an object's record): read and saved there by the entry editor |
| [registerTriggers](#registertriggers) | Adds events to the triggers the editor offers for a type: actor, actor.<type>, object, object.<type> |
| [registerVocabulary](#registervocabulary) | A module's terms in one call: its events' and actions' words, its recipes, and its facts, triggers and verbs |
| [responders](#responders) | The registry: per event, the uuids of the items and effects that may answer it, anywhere in the world |
| [restrictEditing](#restrictediting) | Keep some documents' rules to the GM (a carried container's): homes.ts |
| [run](#run) | Run a event's entries for this context (MidiQOL.entries.run): what ran, in order |
| [setToggle](#settoggle) | *no comment* |
| [state](#state) | An effect's state for an entry: its counts (saves, fails, stages) and uses |
| [takeAction](#takeaction) | Take an action entry (MidiQOL.entries.takeAction): `effect` the effect holding it (or its uuid), `entryId` its id, `taker` who takes it (default the bearer). |
| [toggles](#toggles) | The actor's toggles: key, label, on (MidiQOL.entries.toggles) |
| [triggersFor](#triggersfor) | The triggers offered for a type |
| [unregisterEditorSection](#unregistereditorsection) | *no comment* |
| [vocabularies](#vocabularies) | The vocabularies loaded, with what each adds and what was wrong with it (the TroubleShooter) |

## Functions

### actions

```ts
actions(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/lib/entries/engine.ts:1941`

### audit

```ts
audit(actor: Actor.Implementation): string[]
```

The registry checked against a search of the creature: what differs (tests)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature searched |

**Returns** `string[]`

Defined in `module/lib/entries/engine.ts:810`

### branchKeys

```ts
branchKeys(type?: string): string[]
```

The keys holding an action's branches: a type's own (save: ifSaved, ifFailed), or every one with no type (branches.ts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type?` | `string` |  |

**Returns** `string[]`

Defined in `module/lib/entries/branches.ts:16`

### collect

```ts
collect(eventId: string, context: EventContext): FoundEntry[]
```

The entries a event would run for this context, before conditions and limits (MidiQOL.entries.collect)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `string` | the event's id |
| `context` | `EventContext` | who and what the event is about: its `actor`, and its use, target and filters (`only`, `mine`, `quiet`) if any |

**Returns** `FoundEntry[]`

Defined in `module/lib/entries/engine.ts:946`

### editorSections

```ts
editorSections(): EditorSection[]
```

The registered panes, higher priority first, then in the order registered

**Returns** `EditorSection[]`

Defined in `module/lib/entries/editorSections.ts:67`

### editToggles

```ts
editToggles(actor: Actor.Implementation): Promise<void>
```

The sheet's Toggles and choices control: each toggle entry a checkbox; each standing choice a select; each remembered choice kept or forgotten; saved on the actor

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose toggles and choices are edited |

**Returns** `Promise<void>`

Defined in `module/lib/entries/offers.ts:290`

### events

```ts
events(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/lib/entries/engine.ts:1930`

### eventsOf

```ts
eventsOf(item: Item.Implementation): string[]
```

The events an item's entries are on

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the item whose rules are read |

**Returns** `string[]`

Defined in `module/lib/entries/engine.ts:1940`

### extendAction

```ts
extendAction(extension: ActionExtension, source?: string): () => void
```

Fields added to an action another owner registered, with their part of its sentence (actionExtensions.ts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `extension` | `ActionExtension` | the action it adds to, its id, fields and sentence; an invalid one throws |
| `source?` | `string` | who adds it, for layering and removal by source; the extension's id when not given. Default `extension.id` |

**Returns** `() => void`

Defined in `module/lib/entries/actionExtensions.ts:75`

### fields

```ts
fields(): ModelFieldClasses
```

midi's field classes for an action's model (registerAction's `model`): formulas, lists, combos, conditions...

**Returns** `ModelFieldClasses`

Defined in `module/lib/entries/engine.ts:1943`

### formatText

```ts
formatText(value: unknown, options?: RuleTextOptions): string
```

Rule text (lib/entries/ruleText.ts): `formatText(rules, { width, indent })` writes keys unquoted; `parseText(text)` reads that or strict JSON

**Parameters**

| Name | Type | Description |
|---|---|---|
| `value` | `unknown` | the rule, rules or any part of one (JSON-safe; undefined members are left out, as JSON does) |
| `options?` | `RuleTextOptions` | indent and line width. Default `{}` |

**Returns** `string`

Defined in `module/lib/entries/ruleText.ts:22`

### fromOnUse

```ts
fromOnUse(text: string, options?: { home?: "item" | "actor", id?: string }): FromOnUse
```

On-use macro text as the rules that say the same, and the effect change giving them (lib/entries/onUseConvert.ts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `text` | `string` | the on-use macro text: a table, or an effect change's value |
| `options?` | `{ home?: "item" \| "actor", id?: string }` | `home`: "item" or "actor", what the rules are about; `id`: the base of the rules' ids. Default `{}` |

**Returns** `FromOnUse`

Defined in `module/lib/entries/onUseConvert.ts:68`

### inWords

```ts
inWords(document: foundry.abstract.Document.Any): string[]
```

A registered home's document's rules in words, one line each (an object's config)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `foundry.abstract.Document.Any` | the document whose rules are put in words |

**Returns** `string[]`

Defined in `module/lib/entries/engine.ts:1916`

### listening

```ts
listening(actor: Actor.Implementation, eventId?: string): Record<string, EntryLink[]>
```

What of a creature's (items, activities, effects, by uuid) answers which event

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature |
| `eventId?` | `string` | only this event; every event when not given |

**Returns** `Record<string, EntryLink[]>`

Defined in `module/lib/entries/engine.ts:782`

### mount

```ts
mount(container: HTMLElement, host: EntriesHost): void
```

The entries of one document, edited in `container`

**Parameters**

| Name | Type | Description |
|---|---|---|
| `container` | `HTMLElement` | the element the editor is drawn in |
| `host` | `EntriesHost` | reads and stores the list (`get`, `set`) and says what the editor offers |

**Returns** `void`

Defined in `module/apps/entriesForm.ts:171`

### objectsAnswering

```ts
objectsAnswering(eventId: string, under?: { uuid?: string | null }): foundry.abstract.Document.Any[]
```

The documents of entry homes (a module's objects) that answer an event, optionally one scene's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `string` | the event's id |
| `under?` | `{ uuid?: string \| null }` | a scene or other parent: only the documents whose uuid is under its uuid |

**Returns** `foundry.abstract.Document.Any[]`

Defined in `module/lib/entries/engine.ts:656`

### of

```ts
of(item: Item.Implementation): ItemEntryView[]
```

Every entry an item has, an overlay's included (`source`)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the item whose rules are listed |

**Returns** `ItemEntryView[]`

Defined in `module/lib/entries/engine.ts:1935`

### parseText

```ts
parseText(text: string): unknown
```

Rule text read back: strict JSON, or with unquoted keys, single-quoted strings, trailing commas and comments (`//`, `/* *\/`). Throws a SyntaxError naming the line and column, with the character `offset`.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `text` | `string` | the text |

**Returns** `unknown`

Defined in `module/lib/entries/ruleText.ts:57`

### problems

```ts
problems(entries: unknown, settings?: unknown): string[]
```

What in a document's rules its schema can't hold: a rule that is not one, an action of no registered type, a value its field can't show, a creature's data read without naming the creature and a name a rule's data does not have (MidiQOL.entries.problems). Keys a model doesn't name are a module's own and are not reported.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entries` | `unknown` | the document's stored rules: a list; undefined or null has no problems |
| `settings?` | `unknown` | the document's settings (its `flags.midi-qol.configSpec`, or the item): a setting text a rule's data evaluates is read too, each default and byCreature value |

**Returns** `string[]`

Defined in `module/lib/entries/entryModel.ts:146`

### registerAction

```ts
registerAction(key: string, handler: ActionHandler, options?: { priority?: number, label?: string, sentence?: ActionSentence, model?: ActionModel, initial?: Record<string, unknown>, variants?: string, templates?: string, reaction?: boolean }): () => void
```

An action: its handler, and optionally its data model (`model`, the entries form's fields; `initial`, a new action's values), its words (a `sentence` function, or sentence templates in its lang file: `templates` their keys, `variants` which of them says it; sentenceTemplates.ts) and its label. Its stored form is `{ type: key, ...its fields }`.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `key` | `string` | the action's type, as stored in a rule's actions |
| `handler` | `ActionHandler` | runs the action; its result's `success` picks the action's branch (`then` or `else`; with `rolled`, the roll's own pair). Registered over an action that exists, it takes its place and is given that one as `run.base` (what it returns puts the first back) |
| `options?` | `{ priority?: number, label?: string, sentence?: ActionSentence, model?: ActionModel, initial?: Record<string, unknown>, variants?: string, …` | `priority`: its order among the registered actions (higher first); `label`; `sentence`; `model`; `initial`; `variants`; `templates`; `reaction`: it takes the creature's reaction. Default `{}` |

**Returns** `() => void`

Defined in `module/lib/entries/engine.ts:258`

### registerEditorSection

```ts
registerEditorSection(section: EditorSection): void
```

A pane in the entry editor: a template at the end of the item view, its fields saved by the editor's Save

**Parameters**

| Name | Type | Description |
|---|---|---|
| `section` | `EditorSection` |  |

**Returns** `void`

Defined in `module/lib/entries/editorSections.ts:56`

### registerEvent

```ts
registerEvent(id: string, definition?: EventDefinition): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition?` | `EventDefinition` | Default `{}` |

**Returns** `() => void`

Defined in `module/lib/entries/engine.ts:204`

### registerHome

```ts
registerHome(id: string, provider: EntryHomeProvider): () => void
```

A module's documents that hold entries (an object's record): read and saved there by the entry editor

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `provider` | `EntryHomeProvider` |  |

**Returns** `() => void`

Defined in `module/lib/entries/homes.ts:78`

### registerTriggers

```ts
registerTriggers(type: string, eventIds: readonly string[]): () => void
```

Adds events to the triggers the editor offers for a type: actor, actor.<type>, object, object.<type>

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` | what the rule is on: `actor.<actor type>`, `object.<kind>`, or the bare `actor` / `object` |
| `eventIds` | `readonly string[]` | ids of the events to offer for it |

**Returns** `() => void`

Defined in `module/lib/entries/triggerTypes.ts:19`

### registerVocabulary

```ts
registerVocabulary(source: string, vocabulary: CodeVocabulary, label?: string): LoadedVocabulary
```

A module's terms in one call: its events' and actions' words, its recipes, and its facts, triggers and verbs

**Parameters**

| Name | Type | Description |
|---|---|---|
| `source` | `string` | who gives it (a module's id); registering again replaces what the source gave before |
| `vocabulary` | `CodeVocabulary` | its facts, triggers, verbs, fields, templates, form hints, options and recipes, and its events' and actions' words |
| `label?` | `string` | the vocabulary's name as shown; the source when not given, the vocabulary's own `label` over both. Default `source` |

**Returns** `LoadedVocabulary`

Defined in `module/lib/entries/vocabulary.ts:243`

### responders

```ts
responders(eventId?: string): Record<string, string[]>
```

The registry: per event, the uuids of the items and effects that may answer it, anywhere in the world

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId?` | `string` | only this event; every event when not given |

**Returns** `Record<string, string[]>`

Defined in `module/lib/entries/engine.ts:798`

### restrictEditing

```ts
restrictEditing(id: string, guard: (document: object) => boolean | undefined): () => void
```

Keep some documents' rules to the GM (a carried container's): homes.ts

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the guard's id; registering the same id again replaces it |
| `guard` | `(document: object) => boolean \| undefined` | given a document a player owns: false keeps its rules to the GM, anything else leaves it alone |

**Returns** `() => void`

Defined in `module/lib/entries/homes.ts:33`

### run

```ts
run(eventId: string, context: EventContext): Promise<EntryRunResult[]>
```

Run a event's entries for this context (MidiQOL.entries.run): what ran, in order

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `string` | the event's id |
| `context` | `EventContext` | who and what the event is about: its `actor`, and its use, target and event data if any; `offers` limits which offers run |

**Returns** `Promise<EntryRunResult[]>`

Defined in `module/lib/entries/engine.ts:1595`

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

Defined in `module/lib/entries/offers.ts:49`

### state

```ts
state(effect: ActiveEffect.Implementation, entryId: string): Record<string, number>
```

An effect's state for an entry: its counts (saves, fails, stages) and uses

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effect` | `ActiveEffect.Implementation` | the effect holding the rule |
| `entryId` | `string` | the rule's id |

**Returns** `Record<string, number>`

Defined in `module/lib/entries/engine.ts:1033`

### takeAction

```ts
takeAction(effectRef: ActiveEffect.Implementation | string, entryId: string, taker?: Actor.Implementation, options?: { spent?: boolean, outcome?: boolean }): Promise<boolean>
```

Take an action entry (MidiQOL.entries.takeAction): `effect` the effect holding it (or its uuid), `entryId` its id, `taker` who takes it (default the bearer). Spends the taker's action when the economy tracks it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effectRef` | `ActiveEffect.Implementation \| string` | the effect holding the rule, or its uuid; it must be on an actor (the bearer) |
| `entryId` | `string` | the rule's id |
| `taker?` | `Actor.Implementation` | who takes it; the bearer when not given |
| `options?` | `{ spent?: boolean, outcome?: boolean }` | `spent`: the action is already charged, so none is spent; `outcome`: the result of a roll already made. Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/lib/entries/activityActions.ts:373`

### toggles

```ts
toggles(actor: Actor.Implementation): { key: string, label: string, on: boolean }[]
```

The actor's toggles: key, label, on (MidiQOL.entries.toggles)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose items in use and applied effects offer the toggles |

**Returns** `{ key: string, label: string, on: boolean }[]`

Defined in `module/lib/entries/offers.ts:276`

### triggersFor

```ts
triggersFor(type: string): Set<string>
```

The triggers offered for a type

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` | what the rule is on, as given to registerTriggers; its kind's and (for a bare kind) its types' lists count too |

**Returns** `Set<string>`

Defined in `module/lib/entries/triggerTypes.ts:33`

### unregisterEditorSection

```ts
unregisterEditorSection(id: string): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `boolean`

Defined in `module/lib/entries/editorSections.ts:62`

### vocabularies

```ts
vocabularies(): LoadedVocabulary[]
```

The vocabularies loaded, with what each adds and what was wrong with it (the TroubleShooter)

**Returns** `LoadedVocabulary[]`

Defined in `module/lib/entries/vocabulary.ts:266`
