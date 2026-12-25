# MidiQOL.reactions

[midi-qol API](../README.md) / Namespaces / reactions

A creature's reaction offered against another outside a use's own steps (a world generic action it may punish)

Defined in `midi-qol.ts:603`

## Index

| Name | Summary |
|---|---|
| [offerOpportunity](#offeropportunity) | One creature's reaction offered against another: its melee attacks at it and its reaction items for an opportunity (the rule action, a world generic action it may punish: a failed pickpocket). |

## Functions

### offerOpportunity

```ts
offerOpportunity(reactor: TokenDocument.Implementation, against: TokenDocument.Implementation, cause?: string): Promise<{ taken: boolean, name?: string }>
```

One creature's reaction offered against another: its melee attacks at it and its reaction items for an opportunity (the rule action, a world generic action it may punish: a failed pickpocket). The usual checks: incapacitated, reaction used, its owner's reaction setting.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `reactor` | `TokenDocument.Implementation` |  |
| `against` | `TokenDocument.Implementation` |  |
| `cause?` | `string` |  |

**Returns** `Promise<{ taken: boolean, name?: string }>`

Defined in `module/lib/entries/movementEvents.ts:232`
