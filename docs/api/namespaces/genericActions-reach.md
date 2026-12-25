# MidiQOL.genericActions.reach

[midi-qol API](../README.md) / Namespaces / genericActions.reach

*No comment in the source.*

Defined in `module/services/genericActions/registry.ts:674`

## Index

| Name | Summary |
|---|---|
| [defaultRule](#defaultrule) | A generic action's rule as its definition gives it |
| [reason](#reason) | Whether the subject reaches the target under the generic action's rule (or the given one): the reason it doesn't |
| [rows](#rows) | The Generic Actions tab's rows: one per reach group or ungrouped generic action, its rule and default (its first member's) |
| [rule](#rule) | A generic action's rule: the GM's row (its group's), else the definition's default |
| [set](#set) | *no comment* |

## Functions

### defaultRule

```ts
defaultRule(id: string): GenericActionReachRule
```

A generic action's rule as its definition gives it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the generic action's id |

**Returns** `GenericActionReachRule`

Defined in `module/services/genericActions/registry.ts:350`

### reason

```ts
reason(id: string, subject: TokenDocument.Implementation, target: GenericActionTarget, kind: GenericActionTargetKind, rule?: GenericActionReachRule): string | undefined
```

Whether the subject reaches the target under the generic action's rule (or the given one): the reason it doesn't

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the generic action's id |
| `subject` | `TokenDocument.Implementation` | the token of the creature interacting |
| `target` | `GenericActionTarget` | what the generic action acts on |
| `kind` | `GenericActionTargetKind` | the target's kind (creature, door, wall, a module's own): how points and distance are measured |
| `rule?` | `GenericActionReachRule` | the range and sight rule checked (default: the generic action's). Default `reachRule(id)` |

**Returns** `string | undefined`

Defined in `module/services/genericActions/registry.ts:423`

### rows

```ts
rows(): { id: string, label: string, targets: GenericActionTargetKind[], rule: GenericActionReachRule, fallback: GenericActionReachRule }[]
```

The Generic Actions tab's rows: one per reach group or ungrouped generic action, its rule and default (its first member's)

**Returns** `{ id: string, label: string, targets: GenericActionTargetKind[], rule: GenericActionReachRule, fallback: GenericActionReachRule }[]`

Defined in `module/services/genericActions/registry.ts:370`

### rule

```ts
rule(id: string): GenericActionReachRule
```

A generic action's rule: the GM's row (its group's), else the definition's default

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the generic action's id |

**Returns** `GenericActionReachRule`

Defined in `module/services/genericActions/registry.ts:365`

### set

```ts
set(id: string, rule: Partial<GenericActionReachRule> | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `rule` | `Partial<GenericActionReachRule> \| null` |  |

**Returns** `Promise<void>`

Defined in `module/services/genericActions/registry.ts:394`
