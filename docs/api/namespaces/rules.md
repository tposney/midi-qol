# MidiQOL.rules

[midi-qol API](../README.md) / Namespaces / rules

Rules as data: entries for an item by its identifier, registered by a source; overlay items registered as rules; the automation report

Defined in `midi-qol.ts:517`

## Namespaces

| Name | Summary |
|---|---|
| [aliases](rules-aliases.md) | Other identifiers of the same items: `register(source, { <other identifier>: <identifier> })`, `of(identifier)`, `registered()` by source |

## Index

| Name | Summary |
|---|---|
| [applyOverlayData](#applyoverlaydata) | Add (or replace, for a new version) the data part of the overlay matching the item, if it lacks anything. |
| [automation](#automation) | For the TroubleShooter: the world's actors and the viewed scene's unlinked tokens, those with anything to show |
| [for](#for) | For MidiQOL.rules.for(item): the rule automating it and its source, or what automates it instead |
| [overlayDiff](#overlaydiff) | What an overlay of the item against its base carries; nothing is written. |
| [overlaySources](#overlaysources) | Every source with an overlay or a rule, highest priority first, for the settings panel |
| [overlayToEdit](#overlaytoedit) | Edit an item as an overlay: the world's overlay for its identifier (made empty when there is none, against the item's compendium source), to open in the entry editor as the item it makes. |
| [register](#register) | *no comment* |
| [registerCreatureSettings](#registercreaturesettings) | Register settings for an automation's creatures (also an overlay compendium's item with `flags.midi-qol.creatureSettings`) |
| [registerOverlay](#registeroverlay) | An overlay item as a rule, and its data part kept for the items it overlays |
| [registerOverlays](#registeroverlays) | The overlays in a compendium, registered as rules of `source` (a module's id; midi's own pack at ready), and their data parts brought to the world's items (the active GM, once registrations settle) |
| [report](#report) | For the TroubleShooter: what automates each of the actor's items (a rule's source, or another automation) |
| [saveAsOverlay](#saveasoverlay) | The difference between an item and its base (its compendium source) as a world overlay item: the item's entries if changed; an effect or activity the base has, as a stub with its entries if they changed; one the base lacks, whole (the data part). |
| [sources](#sources) | *no comment* |
| [unregisterOverlays](#unregisteroverlays) | A compendium's overlays no longer registered (the GM unmarked it) |

## Functions

### applyOverlayData

```ts
applyOverlayData(item: Item.Implementation, upkeep?: ItemUpkeep[]): Promise<boolean>
```

Add (or replace, for a new version) the data part of the overlay matching the item, if it lacks anything. One check at a time per item: settings changes and item updates each start one, and two at once would both change its marker.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | an actor's item; one not on an actor is left alone |
| `upkeep?` | `ItemUpkeep[]` | given: what is to be kept on the item itself (itemUpkeep) is added to it, for its actor's one write |

**Returns** `Promise<boolean>`

Defined in `module/lib/entries/overlays.ts:348`

### automation

```ts
automation(): Promise<{ actors: { name: string, rows: AutomationRow[] }[], overlays: OverlayRow[] }>
```

For the TroubleShooter: the world's actors and the viewed scene's unlinked tokens, those with anything to show

**Returns** `Promise<{ actors: { name: string, rows: AutomationRow[] }[], overlays: OverlayRow[] }>`

Defined in `module/lib/entries/overlays.ts:1300`

### for

```ts
for(item: ItemLike): { source: string, identifier: string, alias?: string } | { automatedBy: string } | undefined
```

For MidiQOL.rules.for(item): the rule automating it and its source, or what automates it instead

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `ItemLike` | the item asked about |

**Returns** `{ source: string, identifier: string, alias?: string } | { automatedBy: string } | undefined`

Defined in `module/lib/entries/rules.ts:244`

### overlayDiff

```ts
overlayDiff(item: Item.Implementation, base: Item.Implementation): OverlayDiff
```

What an overlay of the item against its base carries; nothing is written. A part the base has with other data is carried whole and the base's removed (an activity also when its applied effects or a list differ).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the changed item |
| `base` | `Item.Implementation` | the item it was made from |

**Returns** `OverlayDiff`

Defined in `module/lib/entries/overlays.ts:966`

### overlaySources

```ts
overlaySources(): OverlaySourceRow[]
```

Every source with an overlay or a rule, highest priority first, for the settings panel

**Returns** `OverlaySourceRow[]`

Defined in `module/lib/entries/overlays.ts:824`

### overlayToEdit

```ts
overlayToEdit(item: Item.Implementation): Promise<Item.Implementation | undefined>
```

Edit an item as an overlay: the world's overlay for its identifier (made empty when there is none, against the item's compendium source), to open in the entry editor as the item it makes.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the item to overlay: a compendium's own, or one with a compendium source |

**Returns** `Promise<Item.Implementation | undefined>`

Defined in `module/lib/entries/overlays.ts:1157`

### register

```ts
register(source: string, rule: Rule, options?: { appliesTo?: (item: ItemLike) => boolean }): () => void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `source` | `string` |  |
| `rule` | `Rule` |  |
| `options?` | `{ appliesTo?: (item: ItemLike) => boolean }` | Default `{}` |

**Returns** `() => void`

Defined in `module/lib/entries/rules.ts:110`

### registerCreatureSettings

```ts
registerCreatureSettings(source: string, settings: CreatureSettings): () => void
```

Register settings for an automation's creatures (also an overlay compendium's item with `flags.midi-qol.creatureSettings`)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `source` | `string` | who provides them: a module's id; its source switch and priority apply |
| `settings` | `CreatureSettings` | the automation's identifier and each creature's values (keyed as byCreature is) |

**Returns** `() => void`: unregisters them

Defined in `module/lib/entries/config.ts:81`

### registerOverlay

```ts
registerOverlay(item: Item.Implementation, source: string): (() => void) | undefined
```

An overlay item as a rule, and its data part kept for the items it overlays

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the overlay item (its `flags.midi-qol.overlay` names the identifier); registering it again replaces its earlier registration |
| `source` | `string` | who provides it: "world", or a module's id |

**Returns** `(() => void) | undefined`

Defined in `module/lib/entries/overlays.ts:77`

### registerOverlays

```ts
registerOverlays(packId: string, source: string, options?: { quiet?: boolean }): Promise<number>
```

The overlays in a compendium, registered as rules of `source` (a module's id; midi's own pack at ready), and their data parts brought to the world's items (the active GM, once registrations settle)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `packId` | `string` | the Item compendium's id |
| `source` | `string` | who provides the overlays: a module's id |
| `options?` | `{ quiet?: boolean }` | `quiet`: no world pass of its own (registerOverlayPacks: one after them all). Default `{}` |

**Returns** `Promise<number>`

Defined in `module/lib/entries/overlays.ts:740`

### report

```ts
report(actor: Actor.Implementation): { item: string, identifier?: string, rule?: string, automatedBy?: string }[]
```

For the TroubleShooter: what automates each of the actor's items (a rule's source, or another automation)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose items are reported |

**Returns** `{ item: string, identifier?: string, rule?: string, automatedBy?: string }[]`

Defined in `module/lib/entries/rules.ts:329`

### saveAsOverlay

```ts
saveAsOverlay(item: Item.Implementation): Promise<Item.Implementation | undefined>
```

The difference between an item and its base (its compendium source) as a world overlay item: the item's entries if changed; an effect or activity the base has, as a stub with its entries if they changed; one the base lacks, whole (the data part). Saving again for the same identifier updates that overlay and its version. Registered at once.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the changed item; it needs a compendium source to compare with |

**Returns** `Promise<Item.Implementation | undefined>`

Defined in `module/lib/entries/overlays.ts:1184`

### sources

```ts
sources(): { source: string; identifier: string; rules: "2014" | "2024" | undefined; type: string | undefined; }[]
```

*No comment in the source.*

**Returns** `{ source: string; identifier: string; rules: "2014" | "2024" | undefined; type: string | undefined; }[]`

Defined in `module/lib/entries/rules.ts:343`

### unregisterOverlays

```ts
unregisterOverlays(packId: string): number
```

A compendium's overlays no longer registered (the GM unmarked it)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `packId` | `string` | the compendium's id |

**Returns** `number`

Defined in `module/lib/entries/overlays.ts:769`
