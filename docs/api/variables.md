# MidiQOL variables

[midi-qol API](README.md) / Variables

## Index

| Name | Summary |
|---|---|
| [actionQueue](#actionqueue) | *no comment* |
| [activityTypes](#activitytypes) | dnd5e's activity type entries (CONFIG.DND5E.activityTypes), whose classes carry midi's members |
| [apiVersion](#apiversion) | The plugin contract: what other modules may rely on. |
| [apps](#apps) | midi's application classes: panels, dialogs and editors |
| [cardNoteKinds](#cardnotekinds) | The kinds of midi's own card notes, by name: `influence`, the Influence action's check |
| [ChatClasses](#chatclasses) | midi's ChatMessage document class and its damage application element |
| [currentConfigSettings](#currentconfigsettings) | midi's current settings (ConfigSettings), read live |
| [enableWorkflow](#enableworkflow) | Retired: roll automation is always supported (how much is automated is the Table settings'). |
| [humanoid](#humanoid) | Race and creature type names that count as humanoid; condition data has them as `humanoid` |
| [incapacitatedConditions](#incapacitatedconditions) | Statuses and effect names that make a creature incapacitated for `checkIncapacitated` and the concentration check on incapacitation |
| [InvisibleDisadvantageVisionModes](#invisibledisadvantagevisionmodes) | The detection modes that are not imprecise: a use's attacker and targets sense each other only through these |
| [logEvaluationData](#logevaluationdata) | Set true to have `evalCondition` log each expression with its sandbox, and its result, to the console |
| [midiBonusActionEffect](#midibonusactioneffect) | The bonus action marker effect, built from the `bonusaction` status at ready when bonus actions are enforced |
| [midiFlags](#midiflags) | The `flags.midi-qol.*` effect change keys midi registers with DAE, each with the field type DAE applies it as |
| [midiFlankedEffect](#midiflankedeffect) | The Flanked status effect, built at ready and rebuilt when the flanking settings change |
| [midiFlankingEffect](#midiflankingeffect) | The Flanking status effect, built at ready and rebuilt when the flanking settings change |
| [midiPropertiesOptions](#midipropertiesoptions) | The choices for an activity's triggered activity Targets and Roll As fields, as `{ value, label }` lists |
| [midiReactionEffect](#midireactioneffect) | The reaction marker effect, built from the `reaction` status at ready when reactions are enforced |
| [MidiRegionActivityBehaviorType](#midiregionactivitybehaviortype) | `midi-qol.regionActivity`: what an area does to the tokens entering or leaving it, or on their turns in it. |
| [MidiRegionLightBehaviorType](#midiregionlightbehaviortype) | `midi-qol.regionLight`: an AmbientLight (or darkness source) in the region while it is viewed, moved with the region's boundary, deleted when the region is unviewed or deleted. |
| [midiSoundSettings](#midisoundsettings) | The world setting MidiSoundSettings: midi's sound configuration |
| [MQdefaultDamageType](#mqdefaultdamagetype) | The damage type of an untyped damage roll when the use has nothing typed to take one from: "none" (midi's No Type) |
| [MQOnUseOptions](#mqonuseoptions) | The onUse macro passes with their labels: midi's named passes and a pre/post pair for each workflow state. |
| [UNMEASURABLE_DISTANCE](#unmeasurable_distance) | getDistance / computeDistance for tokens that can't be measured: out of any range, as `d <= range` and `d > range` both read it |
| [updatesCache](#updatescache) | Each card's changes not yet written, by uuid |
| [WallsBlockConditions](#wallsblockconditions) | Statuses whose creatures can't be targeted, by range or by an area, while Walls block range is on |
| [Workflows](#workflows) | midi's workflow classes by name |

## Variables

### actionQueue

```ts
actionQueue: Semaphore
```

*No comment in the source.*

Defined in `globals.ts:1023`

### activityTypes

```ts
activityTypes: Record<string, { documentClass?: unknown; }> & { MidiActivityMixin: <T>(Base: T) => T; }
```

dnd5e's activity type entries (CONFIG.DND5E.activityTypes), whose classes carry midi's members

Defined in `globals.ts:1025`

### apiVersion

```ts
apiVersion: string
```

The plugin contract: what other modules may rely on. `MIDI_API_VERSION` is semver for the plugin API (services, hooks, exports listed in docs/surface.json), independent of midi's release version: major = something listed was removed or changed shape, minor = something was added, patch = behaviour fix with no surface change.

Defined in `module/api/contract.ts:7`

### apps

```ts
apps: { ConditionEditor: typeof ConditionEditor; ConditionBuilder: typeof ConditionBuilder; ConfigPanel: typeof ConfigPanel; DependentsExplorer: …
```

midi's application classes: panels, dialogs and editors

Defined in `midi-qol.ts:635`

### cardNoteKinds

```ts
cardNoteKinds: { influence: string; }
```

The kinds of midi's own card notes, by name: `influence`, the Influence action's check

Defined in `midi-qol.ts:417`

### ChatClasses

```ts
ChatClasses: { ChatMessageMidi: ChatMessageMidiClass; DamageApplicationElementMidi: typeof DamageApplicationElementMidi; }
```

midi's ChatMessage document class and its damage application element

Defined in `midi-qol.ts:626`

### currentConfigSettings

```ts
currentConfigSettings: ConfigSettings
```

midi's current settings (ConfigSettings), read live

Defined in `globals.ts:1040`

### enableWorkflow

```ts
enableWorkflow: boolean
```

Retired: roll automation is always supported (how much is automated is the Table settings'). Kept, and true, for modules that still read it

Defined in `module/settings.ts:47`

### humanoid

```ts
humanoid: string[]
```

Race and creature type names that count as humanoid; condition data has them as `humanoid`

Defined in `midi-qol.ts:1528`

### incapacitatedConditions

```ts
incapacitatedConditions: string[]
```

Statuses and effect names that make a creature incapacitated for `checkIncapacitated` and the concentration check on incapacitation

Defined in `midi-qol.ts:1559`

### InvisibleDisadvantageVisionModes

```ts
InvisibleDisadvantageVisionModes: string[]
```

The detection modes that are not imprecise: a use's attacker and targets sense each other only through these

Defined in `midi-qol.ts:1528`

### logEvaluationData

```ts
logEvaluationData: boolean
```

Set true to have `evalCondition` log each expression with its sandbox, and its result, to the console

Defined in `midi-qol.ts:654`

### midiBonusActionEffect

```ts
midiBonusActionEffect: ActiveEffect<"base" | ModuleSubType>
```

The bonus action marker effect, built from the `bonusaction` status at ready when bonus actions are enforced

Defined in `globals.ts:1032`

### midiFlags

```ts
midiFlags: { name: string; type?: string | Any | (abstract new (...args: never[]) => unknown) | undefined; }[]
```

The `flags.midi-qol.*` effect change keys midi registers with DAE, each with the field type DAE applies it as

Defined in `midi-qol.ts:297`

### midiFlankedEffect

```ts
midiFlankedEffect: ActiveEffect<"base" | ModuleSubType>
```

The Flanked status effect, built at ready and rebuilt when the flanking settings change

Defined in `globals.ts:1034`

### midiFlankingEffect

```ts
midiFlankingEffect: ActiveEffect<"base" | ModuleSubType>
```

The Flanking status effect, built at ready and rebuilt when the flanking settings change

Defined in `globals.ts:1036`

### midiPropertiesOptions

```ts
midiPropertiesOptions: { triggeredActivityTargetOptions: { value: string; label: string; }[]; triggeredActivityRollAsOptions: { value: string; label: string; }[];…
```

The choices for an activity's triggered activity Targets and Roll As fields, as `{ value, label }` lists

Defined in `midi-qol.ts:1564`

### midiReactionEffect

```ts
midiReactionEffect: ActiveEffect<"base" | ModuleSubType>
```

The reaction marker effect, built from the `reaction` status at ready when reactions are enforced

Defined in `globals.ts:1038`

### MidiRegionActivityBehaviorType

```ts
MidiRegionActivityBehaviorType: typeof MidiRegionActivityBehaviorType
```

`midi-qol.regionActivity`: what an area does to the tokens entering or leaving it, or on their turns in it. Once its filters pass (who it affects, reach, line of effect) it raises the area's event for the rules of the activity that placed it (`engine`; lib/entries/areaEvents.ts), then runs its own `rules`: the uses midi itself gives an area (an over-time activity's, a barrier's side), each { trigger, action: "useActivity", targetUuid }. Effects applied while inside are dnd5e's `applyActiveEffect` behaviour, created alongside (see `attachRegionActivityBehavior`). A region placed before areas had rules has neither `engine` nor anything but `rules`, effects among them.

Defined in `module/regionBehaviors/MidiRegionActivityBehaviorType.ts:23`

### MidiRegionLightBehaviorType

```ts
MidiRegionLightBehaviorType: typeof MidiRegionLightBehaviorType
```

`midi-qol.regionLight`: an AmbientLight (or darkness source) in the region while it is viewed, moved with the region's boundary, deleted when the region is unviewed or deleted.

Defined in `module/regionBehaviors/MidiRegionLightBehaviorType.ts:39`

### midiSoundSettings

```ts
midiSoundSettings: Record<string, any>
```

The world setting MidiSoundSettings: midi's sound configuration

Defined in `globals.ts:1042`

### MQdefaultDamageType

```ts
MQdefaultDamageType: string
```

The damage type of an untyped damage roll when the use has nothing typed to take one from: "none" (midi's No Type)

Defined in `globals.ts:1030`

### MQOnUseOptions

```ts
MQOnUseOptions: Record<string, string>
```

The onUse macro passes with their labels: midi's named passes and a pre/post pair for each workflow state. Filled at ready

Defined in `midi-qol.ts:316`

### UNMEASURABLE_DISTANCE

```ts
UNMEASURABLE_DISTANCE: number
```

getDistance / computeDistance for tokens that can't be measured: out of any range, as `d <= range` and `d > range` both read it

Defined in `module/services/distance/service.ts:33`

### updatesCache

```ts
updatesCache: Record<string, object>
```

Each card's changes not yet written, by uuid

Defined in `globals.ts:1045`

### WallsBlockConditions

```ts
WallsBlockConditions: string[]
```

Statuses whose creatures can't be targeted, by range or by an area, while Walls block range is on

Defined in `midi-qol.ts:1587`

### Workflows

```ts
Workflows: { Workflow: typeof Workflow; DamageOnlyWorkflow: typeof DamageOnlyWorkflow; TrapWorkflow: typeof TrapWorkflow; DummyWorkflow: typeof DummyW…
```

midi's workflow classes by name

Defined in `midi-qol.ts:624`
