# MidiQOL.choices

[midi-qol API](../README.md) / Namespaces / choices

Choices: `registerKind` (a preset of a choice's fields), `registerSource` (where options come from), `kinds`, `sources`

Defined in `midi-qol.ts:582`

## Index

| Name | Summary |
|---|---|
| [kinds](#kinds) | *no comment* |
| [registerKind](#registerkind) | Add (or replace) a kind: a preset of a declaration's fields, or a kind with its own form |
| [registerSource](#registersource) | Add (or replace) a source of options |
| [sources](#sources) | *no comment* |

## Functions

### kinds

```ts
kinds(): { id: string, label: string }[]
```

*No comment in the source.*

**Returns** `{ id: string, label: string }[]`

Defined in `module/lib/choices.ts:110`

### registerKind

```ts
registerKind(id: string, definition: ChoiceKindDefinition): void
```

Add (or replace) a kind: a preset of a declaration's fields, or a kind with its own form

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition` | `ChoiceKindDefinition` |  |

**Returns** `void`

Defined in `module/lib/choices.ts:109`

### registerSource

```ts
registerSource(id: string, definition: ChoiceSourceDefinition): void
```

Add (or replace) a source of options

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition` | `ChoiceSourceDefinition` |  |

**Returns** `void`

Defined in `module/lib/choices.ts:107`

### sources

```ts
sources(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/lib/choices.ts:112`
