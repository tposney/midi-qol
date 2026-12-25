# MidiQOL.genericActions

[midi-qol API](../README.md) / Namespaces / genericActions

Generic actions (Hide, Search, Help, Grapple; a module adds doors, locks, objects): register, available, run

Defined in `midi-qol.ts:592`

## Namespaces

| Name | Summary |
|---|---|
| [config](genericActions-config.md) | *no comment* |
| [providers](genericActions-providers.md) | *no comment* |
| [reach](genericActions-reach.md) | *no comment* |

## Index

| Name | Summary |
|---|---|
| [available](#available) | What the subject is offered against the target (none: itself): every generic action for that kind of target, with the reason it can't be done now |
| [has](#has) | Whether the subject has anything to do with the target at all (wherever it stands) |
| [list](#list) | *no comment* |
| [register](#register) | *no comment* |
| [registerTargetKind](#registertargetkind) | *no comment* |
| [run](#run) | Do a generic action: refused with its reason when it can't be done now |
| [searchSkills](#searchskills) | The skills a Search can be made with (the GM's setting: Perception and Investigation by default) |
| [targetKind](#targetkind) | *no comment* |
| [unregister](#unregister) | *no comment* |

## Functions

### available

```ts
available(subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): GenericActionOffer[]
```

What the subject is offered against the target (none: itself): every generic action for that kind of target, with the reason it can't be done now

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subjectRef` | `TargetRef` | the creature interacting: its token or token document |
| `targetRef?` | `TargetRef` | what it would act on: a document or its placeable; none: the subject itself |
| `options?` | `Record<string, unknown>` | passed to each generic action's definition in its context. Default `{}` |

**Returns** `GenericActionOffer[]`

Defined in `module/services/genericActions/registry.ts:551`

### has

```ts
has(subjectRef: TargetRef, targetRef: TargetRef): boolean
```

Whether the subject has anything to do with the target at all (wherever it stands)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subjectRef` | `TargetRef` | the creature interacting: its token or token document |
| `targetRef` | `TargetRef` | what it would act on: a document or its placeable |

**Returns** `boolean`

Defined in `module/services/genericActions/registry.ts:537`

### list

```ts
list(): { id: string, label: string, targets: GenericActionTargetKind[], range?: number | "reach", sight?: boolean }[]
```

*No comment in the source.*

**Returns** `{ id: string, label: string, targets: GenericActionTargetKind[], range?: number | "reach", sight?: boolean }[]`

Defined in `module/services/genericActions/registry.ts:655`

### register

```ts
register(id: string, definition: GenericActionDefinition): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition` | `GenericActionDefinition` |  |

**Returns** `() => void`

Defined in `module/services/genericActions/registry.ts:124`

### registerTargetKind

```ts
registerTargetKind(id: string, definition: TargetKindDefinition): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition` | `TargetKindDefinition` |  |

**Returns** `() => void`

Defined in `module/services/genericActions/registry.ts:234`

### run

```ts
run(id: string, subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): Promise<GenericActionResult>
```

Do a generic action: refused with its reason when it can't be done now

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the generic action's id, or a variant's offer id (`<id>#<variant>`) |
| `subjectRef` | `TargetRef` | the creature interacting: its token or token document |
| `targetRef?` | `TargetRef` | what it acts on: a document or its placeable; none: the subject itself |
| `options?` | `Record<string, unknown>` | passed to the generic action's definition in its context; `paid: true`: already paid for (a rule's `act`), so it costs nothing more, whichever way it is carried out. Default `{}` |

**Returns** `Promise<GenericActionResult>`

Defined in `module/services/genericActions/registry.ts:593`

### searchSkills

```ts
searchSkills(): string[]
```

The skills a Search can be made with (the GM's setting: Perception and Investigation by default)

**Returns** `string[]`

Defined in `module/services/genericActions/registry.ts:660`

### targetKind

```ts
targetKind(subject: TargetRef, ref: TargetRef): GenericActionTargetKind | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subject` | `TargetRef` |  |
| `ref` | `TargetRef` |  |

**Returns** `GenericActionTargetKind | undefined`

Defined in `module/services/genericActions/registry.ts:673`

### unregister

```ts
unregister(id: string): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `boolean`

Defined in `module/services/genericActions/registry.ts:129`
