# Which mechanism to use (midi-next, for content and module authors)

Written 2026-11-20, reviewed 2026-12-08 for rules and the facts / points contracts.

midi has several ways to change what happens. They overlap; this is which one to reach for. The first question is
whether the behaviour belongs to a **thing in the game** (an item, an effect, a creature, an object), or to **your
module** as a whole.

- **A thing in the game:** start with a **rule** (`flags.midi-qol.entries` on an item, effect or activity): data that
  midi runs, edited as sentences, a form or JSON. The guide with worked examples is the wiki's [Rules](https://github.com/tposney/midi-qol/wiki/midi-next-Rules) page.
  A rule can still run a macro for the part data can't say.
- **Your module:** facts (react after), points (step in before), services (answer a question midi asks), steps
  (add or change work in a use). `FactsAndPoints-2026-12-03.md`, `StepsAndReactions-2026-11-19.md`.

## For an item, an effect or a creature

| I want to… | Reach for | Not always: when something else fits better |
|---|---|---|
| add damage when the item hits (against a creature type, once a turn) | a rule: `damage` at `use.target.hit`, with `if` and `limit` | a flat, unconditional bonus is the activity's own damage part or an effect change to a dnd5e bonus field |
| add to or change rolls (a bonus, advantage, auto-success) | a rule: `modifier` or `bonus` at `roll.preRoll` / a use's events, with `if` | always-on and unconditional: an effect change to dnd5e's roll fields (`system.abilities.dex.save.roll.mode`...) or `flags.midi-qol.advantage.*` |
| offer the player a choice to use something (Lucky, a manoeuvre, metamagic) | a rule with `offer` (`ask`, `reaction`, `casting`, `toggle`), `activity` or `cost` to pay for it | `flags.midi-qol.optional.*` effect keys still work for an optional roll bonus |
| react to being attacked, hit or damaged (Shield, reduce damage, a riposte) | a rule at `attacked` / `hit` / `damaging` with `offer: "reaction"` | a plain reaction activity dnd5e already offers needs nothing from midi |
| apply or remove an effect when something happens | a rule: `effect` (apply / remove) at the event | applied by the use itself: the activity's own effects |
| end an effect when its item is let go, or keep one at a time | a duration, not a rule: the special duration **Unequipped** (`flags.dae.specialDuration`); a single-application effect (`flags.dae.stackable: "noneName"`) that others depend on (dnd5e's `dependentOn`) | the wiki's Rules page, Shillelagh example |
| damage or a save each turn, ending on a success | a rule on the effect at `turnStart` / `turnEnd` (`damage`, `save` with `then: end`) | old `flags.midi-qol.OverTime` changes are still read (as rules) |
| something when a creature enters, leaves or stays in an area | rules on the activity that places it (`area.entered`, `area.turnEnd`, `area.ended`) | |
| change the use itself (range, activation, damage type or die, spell level) | a rule: `change` at `use.configure` / `use.damageRolled` | |
| ask a question first (a damage type, targets, an option) | the rule's `choose`, or an `ask` action | |
| remember something between events (counts, charges) | a rule's `counter` (kept on the rule's effect, the use's area, or the creature for a turn or round; read as `counts.<name>`) | |
| logic no action can say (a custom dialog, another module's data, a one-off world script) | a `macro` action inside a rule: the rule still says when, whose and whether | the on-use macro table is read until 14.22.0 only (`OnUseToRules-2026-12-04.md`) |
| automate items your module doesn't ship | `MidiQOL.rules.register(source, rule)` or overlay items, matched by identifier | |
| a new action or event for rules | `MidiQOL.entries.registerAction` / `registerEvent` (your words and form fields included) | |

## From your module's code

| I want to… | Use | Where it lives |
|---|---|---|
| react after something happened (log it, show something, record a result) | a **fact**: `MidiQOL.facts.register(factId, handlerId, handler)` | your module |
| change or prevent something before it happens | a **point**: `MidiQOL.interception.register(pointId, handlerId, handler)` (a use's `use.pre<Step>` / `use.post<Step>`, a target's `target.<pass>`) | your module |
| (older code) the `midi-qol.pre<Step>` / `post<Step>` hooks | still called, deprecated: removed in 14.21.0 or 14.24.0 (`Deprecations-2026-12-03.md`); move to the matching point or fact | your module |
| add work to every use, or to uses that match | a step of your own inserted around midi's (`MidiQOL.steps.register`, `MidiQOL.steps.insert`, optional `when`) | your module |
| add work to every use of one item or activity, from data | the same step, named in the document's data (`flags.midi-qol.steps`, the activity's `midiSteps`); for most item behaviour a rule is simpler | the item |
| do midi's step differently | replace or wrap it (`MidiQOL.steps.replace` / `wrap`); remove it (`remove`) | your module |
| change one use only | `midiOptions.steps` on `completeActivityUse` | the call |
| decide a mechanic (cover, range, flanking, perception, distance, save outcome) | a service provider (`MidiQOL.services.register(name, id, provider)` in `midi-qol.registerServices`) | your module |
| add bonuses, rerolls or advantage to rolls for many items | the `rollBonuses` / `rollModifiers` services (contributors) | your module |
| add damage to uses | the `damageContributions` service: its own roll under its label | your module |
| offer or change reactions | the `responses` service; reaction steps (`midi-qol.reaction.*`) for how they are asked | your module |
| ask a player to roll or choose | the request core (`rollRequests`, `MidiQOL.playerWaits`), never a socket of your own | your module |
| automate a new activity type | `MidiQOL.registerActivityPolicy(type, policy)` (below) | your module |
| give your provider a setting | `MidiQOL.settings.register(module, { key, group, label, default })`: your game setting, shown in midi's settings Modules tab | your module |
| test any of the above | `workflowOptions.fixedDice`, `MidiQOL.useTrace(workflow)` (the steps that ran and who changed them) | your tests |
| know why a use came out as it did | `MidiQOL.why(workflow)`: each roll's labelled terms, the sources behind a combined bonus, the advantage sources, changes after the roll; the targets' AC | your module |
| know what a use would do before it is made (a HUD, NPC tactics) | `MidiQOL.preview(activity, targets)`: range and reach, AC and cover, advantage and its sources, the attack's make-up, a save's DC, cost and blockers, the steps; nothing rolled or written | your module |

## Rules of thumb

- Behaviour of one thing in the game is a rule; behaviour of every use, or a mechanic, is module code (a service or a
  step). A module can also give things rules (`MidiQOL.rules.register`, overlays).
- Reach for a macro only for the part no action says, and keep it inside a rule so when, whose and whether stay
  readable.
- A fact can't change anything; a point can, within what the point allows. If you are setting workflow fields from a
  handler to steer midi, you want a point or a step change.
- Rules, step changes and a rule's counts (`counter`) are data that survive a reload; a macro or hook holding state between
  passes doesn't.
- Narrowest wins for replace and remove (the call, the activity, the item, then global); inserts and wraps all run.
- Prefer a service when the question is "what is the answer" (is the target in cover, how far), and a step change
  when it is "what happens next".

## Naming what you add to a roll

The card explains each roll's total where it is shown (the attack total's and save rows' tooltips, icons beside the
total), so name what you add:
- an effect changing a roll field (`system.rolls.attack.bonus`…): named by the effect, nothing to do;
- a `rollBonuses` contributor: named by its `label`, prompted or not; a reroll or replacement it makes is recorded on
  the roll (`options.midi-qol.changes`);
- a part you push into dnd5e's roll config in a hook: give it a flavour (`"1d4[Bless]"`), or it shows as "Bonus";
- damage: a `damageContributions` contribution (its own roll under its label), not a term pushed into midi's roll.

A `rollModifiers` contributor is also asked by `MidiQOL.preview`, with `preview: true` on the query and a stand-in
workflow (actor, token, item, activity, targets, sight, long range, flanking); answer as for the use, or nothing if
you need a use in progress.

## A new activity type

midi adopts any activity type whose policy says it is automated: its uses run midi's workflow, its card gets midi's
buttons, its sheet gets midi's tab. A dnd5e type midi doesn't know, or a module's own, needs:

```js
Hooks.once("setup", () => MidiQOL.registerActivityPolicy("my-module.ritual", {
  automated: true,
  // dnd5e does more after the use (places a template, summons, opens a dialog): true leaves those to dnd5e
  subsequentActions: activity => false,
  // Where midi restarts a use a check stopped and the user retried: "preUseActivity" (default), "preUseLinkedSpell"
  // for a type that hands its use to a spell, false for none
  useRestart: "preUseActivity",
  // Optional: can be another activity's pair; never one; can be triggered by another activity; forced target confirmation
  possibleOtherActivity: false, neverOtherActivity: false, triggerable: true
}));
```

Registering it after midi's setup is fine: the type is adopted then. Which steps act for the type follows from its
fields (an `attack` field brings the attack steps, `damage` the damage roll steps, `save` the save steps); the table
below is generated from those (`MidiQOL.activityTypeStepsMarkdown()`), so a module's type shows in it when its policy
is registered.

## Each activity type against the steps

✔ the step acts for the type; ◐ when the use's data has it (a template or emanation; damage or a save from the activity
it is paired with); blank: the step passes the use on. A module's step declares what it acts on with `actsOn` when it
is registered (`attack`, `damage`, `healing`, `save`, `check`, `utilityRoll`, `area`, `transform`); without it, it acts
for every use. Generated on dnd5e 6.1 (midi-next 14.20):

<!-- activity-type-steps: generated by MidiQOL.activityTypeStepsMarkdown() -->
| step | attack | check | damage | enchant | heal | save | summon | teleport | transform | utility |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| NoAction | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Start | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Transform |  |  |  |  |  |  |  |  | ✔ |  |
| PlaceEmanation | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ |
| AwaitTemplate | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ |
| TemplatePlaced | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ |
| AoETargetConfirmation | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ |
| ValidateRoll | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| PreambleComplete | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| WaitForUtilityRoll |  |  |  |  |  |  |  |  |  | ✔ |
| UtilityRollComplete |  |  |  |  |  |  |  |  |  | ✔ |
| WaitForAttackRoll | ✔ |  |  |  |  |  |  |  |  |  |
| AttackRollComplete | ✔ |  |  |  |  |  |  |  |  |  |
| WaitForDamageRoll | ✔ | ✔ | ✔ | ◐ | ✔ | ✔ | ◐ | ◐ | ◐ | ◐ |
| ConfirmRoll | ✔ | ✔ | ✔ | ◐ | ✔ | ✔ | ◐ | ◐ | ◐ | ◐ |
| RollConfirmed | ✔ | ✔ | ✔ | ◐ | ✔ | ✔ | ◐ | ◐ | ◐ | ◐ |
| DamageRollStarted | ✔ | ✔ | ✔ | ◐ | ✔ | ✔ | ◐ | ◐ | ◐ | ◐ |
| DamageRollComplete | ✔ | ✔ | ✔ | ◐ | ✔ | ✔ | ◐ | ◐ | ◐ | ◐ |
| WaitForSaves | ◐ | ✔ | ◐ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ |
| SavesComplete | ◐ | ✔ | ◐ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ |
| AllRollsComplete | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| ApplyDynamicEffects | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| RollFinished | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Cleanup | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Completed | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| reaction.preAttack | ✔ |  |  |  |  |  |  |  |  |  |
| reaction.attacked | ✔ |  |  |  |  |  |  |  |  |  |
| reaction.hit | ✔ |  |  |  |  |  |  |  |  |  |
| reaction.missed | ✔ |  |  |  |  |  |  |  |  |  |
| reaction.damaged | ✔ | ✔ | ✔ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ |
| reaction.healed | ◐ | ◐ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ | ◐ |
| reaction.save | ◐ | ✔ | ◐ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ |
| reaction.saveSuccess | ◐ | ✔ | ◐ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ |
| reaction.saveFail | ◐ | ✔ | ◐ | ◐ | ◐ | ✔ | ◐ | ◐ | ◐ | ◐ |

- cast: its use is handed to the spell's activity, whose column applies
- forward: its use is handed to the activity it forwards to, whose column applies
- order: not automated (no midi workflow)
<!-- /activity-type-steps -->
