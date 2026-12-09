# MidiQOL.interactions.reach

[midi-qol API](../README.md) / Namespaces / interactions.reach

*No comment in the source.*

Defined in `module/services/interactions/registry.ts:518`

## Index

| Name | Summary |
|---|---|
| [defaultRule](#defaultrule) | An interaction's rule as its definition gives it |
| [reason](#reason) | Whether the subject reaches the target under the interaction's rule (or the given one): the reason it doesn't |
| [rule](#rule) | An interaction's rule: the GM's row (its group's), else the definition's default |
| [set](#set) | *no comment* |

## Functions

### defaultRule

```ts
defaultRule(id: string): InteractionReachRule
```

An interaction's rule as its definition gives it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the interaction's id |

**Returns** `InteractionReachRule`

Defined in `module/services/interactions/registry.ts:265`

### reason

```ts
reason(id: string, subject: TokenDocument.Implementation, target: InteractionTarget, kind: InteractionTargetKind, rule?: InteractionReachRule): string | undefined
```

Whether the subject reaches the target under the interaction's rule (or the given one): the reason it doesn't

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the interaction's id |
| `subject` | `TokenDocument.Implementation` | the token of the creature interacting |
| `target` | `InteractionTarget` | what the interaction acts on |
| `kind` | `InteractionTargetKind` | the target's kind (creature, door, wall, a module's own): how points and distance are measured |
| `rule?` | `InteractionReachRule` | the range and sight rule checked (default: the interaction's). Default `reachRule(id)` |

**Returns** `string | undefined`

Defined in `module/services/interactions/registry.ts:324`

### rule

```ts
rule(id: string): InteractionReachRule
```

An interaction's rule: the GM's row (its group's), else the definition's default

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the interaction's id |

**Returns** `InteractionReachRule`

Defined in `module/services/interactions/registry.ts:280`

### set

```ts
set(id: string, rule: Partial<InteractionReachRule> | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `rule` | `Partial<InteractionReachRule> \| null` |  |

**Returns** `Promise<void>`

Defined in `module/services/interactions/registry.ts:295`
