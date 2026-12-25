# MidiQOL.genericActions.config

[midi-qol API](../README.md) / Namespaces / genericActions.config

*No comment in the source.*

Defined in `midi-qol.ts:592`

## Index

| Name | Summary |
|---|---|
| [check](#check) | *no comment* |
| [isOwnSheet](#isownsheet) | Whether an application is one of a document's own sheets that take midi's additions (configSection.ts) |
| [number](#number) | *no comment* |
| [open](#open) | *no comment* |
| [parts](#parts) | *no comment* |
| [registerPart](#registerpart) | A part for the settings window; the returned function takes it off again |
| [row](#row) | A compact row: one label, several labelled inputs side by side |
| [status](#status) | A status line under a part (what has happened to it), with an optional reset button |
| [text](#text) | *no comment* |

## Functions

### check

```ts
check(name: string, value: unknown): HTMLInputElement
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `string` |  |
| `value` | `unknown` |  |

**Returns** `HTMLInputElement`

Defined in `module/services/genericActions/configSection.ts:127`

### isOwnSheet

```ts
isOwnSheet(app: unknown, document: unknown): boolean
```

Whether an application is one of a document's own sheets that take midi's additions (configSection.ts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `app` | `unknown` | the application asked about |
| `document` | `unknown` | the document it may be a sheet of |

**Returns** `boolean`

Defined in `module/services/genericActions/configSection.ts:142`

### number

```ts
number(name: string, value: unknown, placeholder?: string): HTMLInputElement
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `string` |  |
| `value` | `unknown` |  |
| `placeholder?` | `string` | Default `""` |

**Returns** `HTMLInputElement`

Defined in `module/services/genericActions/configSection.ts:117`

### open

```ts
open(document: Parameters<typeof ObjectSettings.open>[0], part?: string): ObjectSettings
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `Parameters<typeof ObjectSettings.open>[0]` |  |
| `part?` | `string` |  |

**Returns** `ObjectSettings`

Defined in `midi-qol.ts:592`

### registerPart

```ts
registerPart(id: string, definition: ConfigPartDefinition): () => void
```

A part for the settings window; the returned function takes it off again

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the part's id; registering it again replaces the part |
| `definition` | `ConfigPartDefinition` | its place among the tabs, the documents it applies to and how its fields are built |

**Returns** `() => void`

Defined in `module/services/genericActions/configSection.ts:47`

### row

```ts
row(label: string, ...cells: (HTMLElement | [string, HTMLElement])[]): HTMLElement
```

A compact row: one label, several labelled inputs side by side

**Parameters**

| Name | Type | Description |
|---|---|---|
| `label` | `string` | the row's label |
| `...cells` | `(HTMLElement \| [string, HTMLElement])[]` | the inputs, each alone or as [its caption, the input] |

**Returns** `HTMLElement`

Defined in `module/services/genericActions/configSection.ts:75`

### status

```ts
status(text: string, reset?: { label: string, onClick: () => unknown }): HTMLElement
```

A status line under a part (what has happened to it), with an optional reset button

**Parameters**

| Name | Type | Description |
|---|---|---|
| `text` | `string` | the line's text |
| `reset?` | `{ label: string, onClick: () => unknown }` | the reset button's label and what a click on it does |

**Returns** `HTMLElement`

Defined in `module/services/genericActions/configSection.ts:102`

### text

```ts
text(name: string, value: unknown, placeholder?: string): HTMLInputElement
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `string` |  |
| `value` | `unknown` |  |
| `placeholder?` | `string` | Default `""` |

**Returns** `HTMLInputElement`

Defined in `module/services/genericActions/configSection.ts:122`

## Variables

### parts

```ts
parts: { readonly search: 10; readonly access: 15; readonly lock: 20; readonly trap: 25; readonly object: 30; readonly rules: 40; }
```

*No comment in the source.*

Defined in `module/services/genericActions/configSection.ts:10`
