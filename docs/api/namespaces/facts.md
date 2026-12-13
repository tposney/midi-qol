# MidiQOL.facts

[midi-qol API](../README.md) / Namespaces / facts

Hear what happened: raised once, after it happened; a handler can't change or cancel it (api/contracts.ts). World facts (lib/worldFacts.ts) are raised on every client: `on` (one of `places`) says which runs the handler

Defined in `midi-qol.ts:367`

## Index

| Name | Summary |
|---|---|
| [define](#define) | Declare a fact (MidiQOL.facts.define): the call midi declares its own with. |
| [list](#list) | *no comment* |
| [next](#next) | The next time a fact is raised (MidiQOL.facts.next): its payload, or undefined when the wait is dropped (dropAbout, `timeout`) |
| [once](#once) | Hear a fact once (MidiQOL.facts.once), as Hooks.once: removed as it runs; what it returns removes it before then |
| [placedOn](#placedon) | midi's placement for a fact a module declares (`here: MidiQOL.facts.placedOn`): its payload names `actorUuid` and `userId` |
| [places](#places) | *no comment* |
| [register](#register) | Hear a fact (MidiQOL.facts.register); what it returns stops hearing it |

## Functions

### define

```ts
define(id: string, description: string, options?: Parameters<typeof defineFact<P>>[2]): ReturnType<typeof defineFact<P>>
```

Declare a fact (MidiQOL.facts.define): the call midi declares its own with. A fact already declared is refused (a module can't redefine another's or midi's). Every declared fact is also a rule event, `fact:<id>`, run for the creature its payload's `actorUuid` names (lib/entries/contractEvents.ts).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `description` | `string` |  |
| `options?` | `Parameters<typeof defineFact<P>>[2]` | Default `{}` |

**Returns** `ReturnType<typeof defineFact<P>>`

Defined in `module/api/contracts.ts:329`

### list

```ts
list(): Declared[]
```

*No comment in the source.*

**Returns** `Declared[]`

Defined in `module/api/contracts.ts:334`

### next

```ts
next(fact: string, options?: FactOptions & OnceOptions): Promise<Readonly<P> | undefined>
```

The next time a fact is raised (MidiQOL.facts.next): its payload, or undefined when the wait is dropped (dropAbout, `timeout`)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fact` | `string` | the fact's id |
| `options?` | `FactOptions & OnceOptions` | as register's, and `timeout`: milliseconds after which the wait is dropped. Default `{}` |

**Returns** `Promise<Readonly<P> | undefined>`

Defined in `module/api/contracts.ts:222`

### once

```ts
once(fact: string, handler: FactHandler<P>, options?: FactOptions & OnceOptions): () => void
```

Hear a fact once (MidiQOL.facts.once), as Hooks.once: removed as it runs; what it returns removes it before then

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fact` | `string` | the fact's id |
| `handler` | `FactHandler<P>` | called with the fact's frozen payload |
| `options?` | `FactOptions & OnceOptions` | as register's, and `timeout`: milliseconds after which a handler that hasn't run is dropped. Default `{}` |

**Returns** `() => void`

Defined in `module/api/contracts.ts:213`

### placedOn

```ts
placedOn(place: string, payload: Readonly<About>): boolean
```

midi's placement for a fact a module declares (`here: MidiQOL.facts.placedOn`): its payload names `actorUuid` and `userId`

**Parameters**

| Name | Type | Description |
|---|---|---|
| `place` | `string` |  |
| `payload` | `Readonly<About>` |  |

**Returns** `boolean`

Defined in `module/lib/worldFacts.ts:129`

### register

```ts
register(fact: string, id: string, handler: FactHandler<P>, options?: FactOptions): () => void
```

Hear a fact (MidiQOL.facts.register); what it returns stops hearing it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fact` | `string` | the fact's id |
| `id` | `string` | the handler's id; registering it again replaces the handler |
| `handler` | `FactHandler<P>` | called with the fact's frozen payload |
| `options?` | `FactOptions` | `priority`: higher is called first; `on`: the client that runs it for a placed fact (default "gm"); `about`: the roles it is narrowed to. Default `{}` |

**Returns** `() => void`

Defined in `module/api/contracts.ts:203`

## Variables

### places

```ts
places: readonly ["gm", "owner", "user", "all"]
```

*No comment in the source.*

Defined in `module/lib/worldFacts.ts:127`
