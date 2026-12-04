# Class MidiSounds

[midi-qol API](../README.md) / Classes / MidiSounds

midi's sound effects, all static: plays the playlist sounds the sound settings choose for item uses, attack results and damage types, and creates the default playlist and sound settings.

Defined in `module/midi-sounds.ts:17`

## Index

| Name | Summary |
|---|---|
| [static ActionTypes](#static-actiontypes) | *no comment* |
| [static createDefaultPlayList](#static-createdefaultplaylist) | *no comment* |
| [static getItemBaseTypes](#static-getitembasetypes) | *no comment* |
| [static getSound](#static-getsound) | *no comment* |
| [static getSpecFor](#static-getspecfor) | *no comment* |
| [static getSubtype](#static-getsubtype) | *no comment* |
| [static getWeaponBaseTypes](#static-getweaponbasetypes) | *no comment* |
| [static midiSoundsReadyHooks](#static-midisoundsreadyhooks) | Registers MidiSounds.presenter as the default sound presenter. |
| [static playRandomSound](#static-playrandomsound) | *no comment* |
| [static playSound](#static-playsound) | *no comment* |
| [static playSpec](#static-playspec) | *no comment* |
| [static presenter](#static-presenter) | midi's sounds as the default sound presenter: Midi Sound Settings' lookups, played on this client |
| [static selectorsFor](#static-selectorsfor) | The selectors a cue plays, in order, each the first of its alternatives that has a sound (the action type, else "attack"; the damage type, else "damage"). |
| [static setupBasicSounds](#static-setupbasicsounds) | *no comment* |
| [static setupDetailedSounds](#static-setupdetailedsounds) | *no comment* |
| [static setupFullSounds](#static-setupfullsounds) | *no comment* |
| [static specForCue](#static-specforcue) | The sound settings' spec for a cue's item keys and a selector (itemRoll, attack, hit, a damage type...) |
| [static weaponBaseTypes](#static-weaponbasetypes) | *no comment* |

## Properties and accessors

### static presenter

```ts
static presenter: Presenter
```

midi's sounds as the default sound presenter: Midi Sound Settings' lookups, played on this client

Defined in `module/midi-sounds.ts:162`

### static weaponBaseTypes

```ts
static weaponBaseTypes: {}
```

*No comment in the source.*

Defined in `module/midi-sounds.ts:18`

## Methods

### static ActionTypes

```ts
ActionTypes(): Record<string, string>
```

*No comment in the source.*

**Returns** `Record<string, string>`

Defined in `module/midi-sounds.ts:33`

### static createDefaultPlayList

```ts
createDefaultPlayList(): Promise<Playlist.Implementation | undefined>
```

*No comment in the source.*

**Returns** `Promise<Playlist.Implementation | undefined>`

Defined in `module/midi-sounds.ts:186`

### static getItemBaseTypes

```ts
getItemBaseTypes(type: string, weaponType: string): Promise<{ [k: string]: string; }>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` |  |
| `weaponType` | `string` |  |

**Returns** `Promise<{ [k: string]: string; }>`

Defined in `module/midi-sounds.ts:96`

### static getSound

```ts
getSound(playListName: string, soundName: string): { playlist: Playlist | undefined; sound: GetReturn<_Override<PlaylistSound, { readonly id: string; _id: string; readonly uuid: string; _source: _Override<{ _id: InitializedType<DefaultOptions>; ... 10 more ...; flags: _TwoLevelPartial<...>; }, { ...; }>; ... 5 more ...; readonly compendium: CompendiumCollection<...>...
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `playListName` | `string` |  |
| `soundName` | `string` |  |

**Returns** `{ playlist: Playlist | undefined; sound: GetReturn<_Override<PlaylistSound, { readonly id: string; _id: string; readonly uuid: string; _sou…`

Defined in `module/midi-sounds.ts:20`

### static getSpecFor

```ts
getSpecFor(actorType: string, type: string, subtype: string, weaponSubType: string, selector: string): SoundSpec | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorType` | `string` |  |
| `type` | `string` |  |
| `subtype` | `string` |  |
| `weaponSubType` | `string` |  |
| `selector` | `string` |  |

**Returns** `SoundSpec | undefined`

Defined in `module/midi-sounds.ts:113`

### static getSubtype

```ts
getSubtype(item?: Item.Implementation): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item?` | `Item.Implementation` |  |

**Returns** `string`

Defined in `module/midi-sounds.ts:61`

### static getWeaponBaseTypes

```ts
getWeaponBaseTypes(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/midi-sounds.ts:80`

### static midiSoundsReadyHooks

```ts
midiSoundsReadyHooks(): void
```

Registers MidiSounds.presenter as the default sound presenter.

**Returns** `void`

Defined in `module/midi-sounds.ts:182`

### static playRandomSound

```ts
playRandomSound(playListName: string, broadcast?: boolean, volumeScale?: number): Promise<void | Sound | null>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `playListName` | `string` |  |
| `broadcast?` | `boolean` | Default `true` |
| `volumeScale?` | `number` | Default `1` |

**Returns** `Promise<void | Sound | null>`

Defined in `module/midi-sounds.ts:50`

### static playSound

```ts
playSound(playListName: string, soundName: string, broadcast?: boolean, volumeScale?: number): Promise<void | Sound | null>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `playListName` | `string` |  |
| `soundName` | `string` |  |
| `broadcast?` | `boolean` | Default `true` |
| `volumeScale?` | `number` | Default `1` |

**Returns** `Promise<void | Sound | null>`

Defined in `module/midi-sounds.ts:25`

### static playSpec

```ts
playSpec(spec: SoundSpec, broadcast?: boolean, volumeScale?: number): Promise<void | Sound | null>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `spec` | `SoundSpec` |  |
| `broadcast?` | `boolean` | Default `true` |
| `volumeScale?` | `number` | Default `1` |

**Returns** `Promise<void | Sound | null>`

Defined in `module/midi-sounds.ts:126`

### static selectorsFor

```ts
selectorsFor(cue: Cue): string[][]
```

The selectors a cue plays, in order, each the first of its alternatives that has a sound (the action type, else "attack"; the damage type, else "damage"). The attack's own sound plays with the roll under Dice So Nice, else with its result.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `cue` | `Cue` | the cue played |

**Returns** `string[][]`

Defined in `module/midi-sounds.ts:149`

### static setupBasicSounds

```ts
setupBasicSounds(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/midi-sounds.ts:529`

### static setupDetailedSounds

```ts
setupDetailedSounds(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/midi-sounds.ts:324`

### static setupFullSounds

```ts
setupFullSounds(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/midi-sounds.ts:399`

### static specForCue

```ts
specForCue(cue: Cue, selector: string): SoundSpec | undefined
```

The sound settings' spec for a cue's item keys and a selector (itemRoll, attack, hit, a damage type...)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `cue` | `Cue` | the cue whose `sound` keys are looked up |
| `selector` | `string` | the sound wanted for those keys |

**Returns** `SoundSpec | undefined`

Defined in `module/midi-sounds.ts:138`
