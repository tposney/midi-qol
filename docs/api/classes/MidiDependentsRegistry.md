# Class MidiDependentsRegistry

[midi-qol API](../README.md) / Classes / MidiDependentsRegistry

Documents whose `flags.dnd5e.dependentOn` names a parent that is not an ActiveEffect (dnd5e's DependentsRegistry covers those). midi's delete hooks delete the dependents when the parent is deleted.

Defined in `module/lib/MidiDependentsRegistry.ts:17`

## Index

| Name | Summary |
|---|---|
| [static clear](#static-clear) | *no comment* |
| [static deleteDependents](#static-deletedependents) | Delete all dependents of a deleted parent. |
| [static get](#static-get) | The dependents of a document (or UUID) that still exist. |
| [static getAll](#static-getall) | *no comment* |
| [static size](#static-size) | Number of parents tracked. |
| [static track](#static-track) | *no comment* |
| [static untrack](#static-untrack) | *no comment* |

## Properties and accessors

### static size

```ts
static size: number
```

Number of parents tracked.

Defined in `module/lib/MidiDependentsRegistry.ts:97`

## Methods

### static clear

```ts
clear(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/lib/MidiDependentsRegistry.ts:80`

### static deleteDependents

```ts
deleteDependents(parentUuid: string): Promise<void>
```

Delete all dependents of a deleted parent.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `parentUuid` | `string` | UUID of the deleted parent |

**Returns** `Promise<void>`

Defined in `module/lib/MidiDependentsRegistry.ts:60`

### static get

```ts
get(document: foundry.abstract.Document.Any | string): foundry.abstract.Document.Any[]
```

The dependents of a document (or UUID) that still exist.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `foundry.abstract.Document.Any \| string` | the parent document, or its UUID |

**Returns** `foundry.abstract.Document.Any[]`

Defined in `module/lib/MidiDependentsRegistry.ts:25`

### static getAll

```ts
getAll(): Array<{ parentUuid: string; dependentUuids: string[] }>
```

*No comment in the source.*

**Returns** `Array<{ parentUuid: string; dependentUuids: string[] }>`

Defined in `module/lib/MidiDependentsRegistry.ts:86`

### static track

```ts
track(parentUuid: string, dependent: foundry.abstract.Document.Any): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `parentUuid` | `string` |  |
| `dependent` | `foundry.abstract.Document.Any` |  |

**Returns** `void`

Defined in `module/lib/MidiDependentsRegistry.ts:33`

### static untrack

```ts
untrack(parentUuid: string, dependent: foundry.abstract.Document.Any): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `parentUuid` | `string` |  |
| `dependent` | `foundry.abstract.Document.Any` |  |

**Returns** `void`

Defined in `module/lib/MidiDependentsRegistry.ts:46`
