# MidiQOL.interactions

[midi-qol API](../README.md) / Namespaces / interactions

Interactions (Hide, Search, Help, Grapple; a module adds doors, locks, objects): register, available, run

Defined in `midi-qol.ts:568`

## Namespaces

| Name | Summary |
|---|---|
| [config](interactions-config.md) | *no comment* |
| [reach](interactions-reach.md) | *no comment* |

## Index

| Name | Summary |
|---|---|
| [available](#available) | What the subject is offered against the target (none: itself): every interaction for that kind of target, with the reason it can't be done now |
| [has](#has) | Whether the subject has anything to do with the target at all (wherever it stands) |
| [list](#list) | *no comment* |
| [register](#register) | *no comment* |
| [registerTargetKind](#registertargetkind) | *no comment* |
| [run](#run) | Do an interaction: refused with its reason when it can't be done now |
| [searchSkills](#searchskills) | The skills a Search can be made with (the GM's setting: Perception and Investigation by default) |
| [targetKind](#targetkind) | *no comment* |
| [unregister](#unregister) | *no comment* |

## Functions

### available

```ts
available(subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): InteractionOffer[]
```

What the subject is offered against the target (none: itself): every interaction for that kind of target, with the reason it can't be done now

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subjectRef` | `TargetRef` | the creature interacting: its token or token document |
| `targetRef?` | `TargetRef` | what it would act on: a document or its placeable; none: the subject itself |
| `options?` | `Record<string, unknown>` | passed to each interaction's definition in its context. Default `{}` |

**Returns** `InteractionOffer[]`

Defined in `module/services/interactions/registry.ts:425`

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

Defined in `module/services/interactions/registry.ts:411`

### list

```ts
list(): { id: string, label: string, targets: InteractionTargetKind[], range?: number | "reach", sight?: boolean }[]
```

*No comment in the source.*

**Returns** `{ id: string, label: string, targets: InteractionTargetKind[], range?: number | "reach", sight?: boolean }[]`

Defined in `module/services/interactions/registry.ts:499`

### register

```ts
register(id: string, definition: InteractionDefinition): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `definition` | `InteractionDefinition` |  |

**Returns** `() => void`

Defined in `module/services/interactions/registry.ts:119`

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

Defined in `module/services/interactions/registry.ts:149`

### run

```ts
run(id: string, subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): Promise<InteractionResult>
```

Do an interaction: refused with its reason when it can't be done now

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the interaction's id, or a variant's offer id (`<id>#<variant>`) |
| `subjectRef` | `TargetRef` | the creature interacting: its token or token document |
| `targetRef?` | `TargetRef` | what it acts on: a document or its placeable; none: the subject itself |
| `options?` | `Record<string, unknown>` | passed to the interaction's definition in its context. Default `{}` |

**Returns** `Promise<InteractionResult>`

Defined in `module/services/interactions/registry.ts:456`

### searchSkills

```ts
searchSkills(): string[]
```

The skills a Search can be made with (the GM's setting: Perception and Investigation by default)

**Returns** `string[]`

Defined in `module/services/interactions/registry.ts:504`

### targetKind

```ts
targetKind(subject: TargetRef, ref: TargetRef): InteractionTargetKind | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subject` | `TargetRef` |  |
| `ref` | `TargetRef` |  |

**Returns** `InteractionTargetKind | undefined`

Defined in `module/services/interactions/registry.ts:517`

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

Defined in `module/services/interactions/registry.ts:124`
