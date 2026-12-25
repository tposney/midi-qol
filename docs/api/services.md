# Services

[midi-qol API](README.md) / Services

Replaceable or extendable parts of midi. `MidiQOL.services.register(serviceId, providerId, provider)`, `wrap`, `list()`.

| Id | Description | Defined in |
|---|---|---|
| `areaTargetRules` | Changes to which creatures an area contains: each rule adds or removes creatures | module/services/areaTargets/service.ts:67 |
| `areaTargets` | Which creatures an area contains: the test used for targeting by an area | module/services/areaTargets/service.ts:63 |
| `attackOutcome` | Whether a hit is a critical, at the hit check with the target's AC | module/services/outcomeRules/service.ts:70 |
| `bonusPrompt` | The window optional roll bonuses are offered in | module/services/rollBonuses/prompt.ts:38 |
| `chooseTokens` | Ask the user to pick some of a list of tokens | module/services/targetConfirmation/chooseTokens.ts:105 |
| `combatRecord` | What happened in a combat (the hub's since my last turn); what is known about creatures is midi's own | module/services/combatRecord/service.ts:55 |
| `conditions` | Runs condition expressions (activation, effect and reaction conditions, flag values). DAE's evaluator runs only a checked subset of JavaScript unless the expression is approved (DAE's Approve scripts setting) | module/services/conditions/service.ts:50 |
| `cover` | Cover a target has from an attacker or a point | module/services/cover/service.ts:131 |
| `damageContributions` | Damage a module adds to a use at its damage step, each its own damage message | module/services/damageContributions/service.ts:51 |
| `damageModifiers` | Damage bonuses and reductions per target, in stages (bonus, flat reduction, percent reduction, complete), shown on the damage card | module/services/damageModifiers/service.ts:43 |
| `deferredTriggers` | What sets off a readied use: a creature's turn, use or move matched against readied uses, and the owner asked | module/lib/deferredTriggers.ts:260 |
| `diceReroll` | Picks which dice of a roll (or a use's damage rolls) to reroll: the roller's user, here or on their client | module/services/diceReroll/service.ts:257 |
| `distance` | The distance between two tokens, as midi's range, reach and nearby checks measure it | module/services/distance/service.ts:79 |
| `entryAutomations` | Other automation on an item, activity or effect, described in the entry editor | module/lib/entries/automations.ts:46 |
| `entryOptions` | Named option lists the entry editor's fields pick from (merged across contributors) | module/lib/entries/editorServices.ts:77 |
| `entryRecipes` | Rule templates the entry editor offers where a rule is added | module/lib/entries/editorServices.ts:78 |
| `entryTriggers` | Groups of triggers the entry editor's picker offers | module/lib/entries/editorServices.ts:76 |
| `entryWording` | How an entry's actions and events read in the entry editor's sentences | module/lib/entries/editorServices.ts:75 |
| `flanking` | Whether an attacker flanks a target, and whether a target is flanked | module/services/flanking/service.ts:43 |
| `forcedMovement` | Moves a creature without its own movement: push, pull, slide (a movement action costing nothing; never provokes) | module/services/forcedMovement/service.ts:161 |
| `genericActionAccess` | An object's own access: GM only, its range | module/services/genericActions/objectSurface.ts:50 |
| `genericActionReach` | Whether a creature reaches what a generic action acts on: range and sight | module/services/genericActions/registry.ts:442 |
| `genericActionTarget` | The user's non-token target for generic actions (a door, a tile) | module/services/genericActions/objectSurface.ts:49 |
| `itemDrop` | What a creature told to drop what it holds does with it (midi: unequipped and out of hand; a module may put it on the ground) | module/services/itemDrop.ts:76 |
| `lifeState` | Whether a creature is down (out of hit points, or a variant rule) and the status that marks it | module/services/lifeState/service.ts:32 |
| `movement` | How far a creature has moved and may move: midi's is the combat turn (speed, plus speed again per Dash taken); another module can give one outside combat | module/services/economy/movement.ts:89 |
| `multiattack` | What using a creature's Multiattack does: which uses cost no action, what they record, what the HUDs show | module/services/multiattack/service.ts:50 |
| `multiattackPlans` | Multiattack plans for creatures, asked in priority order before the description is read | module/services/multiattack/plans.ts:66 |
| `objectTargets` | Uses that target objects, and the tokens standing in for them | module/services/genericActions/objectSurface.ts:48 |
| `perception` | Which detection modes a token senses another with, hiding, imprecise detection modes, whether a token could see a place | module/services/perception/service.ts:127 |
| `presenters` | Animations, sounds and text for a use's cues | module/services/presenters/service.ts:46 |
| `promptControls` | Controls shown in a prompt's row with an offered entry or an optional bonus (the dice of a reroll), read as offer.<name> / @bonus.inputs.<name> | module/services/promptControls/service.ts:173 |
| `range` | Whether an activity's targets are in range, at long range or out of reach | module/services/range/service.ts:43 |
| `responses` | The reactions a creature is offered when it is attacked, hit, missed, damaged or saves: activities, (contract 2) offers that aren't whole activities, and (contract 3) adjusting what the others offered | module/services/responses/service.ts:110 |
| `revealPolicy` | What a user may learn of a use: DCs, save and hit results, AC, names, table results | module/services/revealPolicy/service.ts:86 |
| `rollBonuses` | Bonuses offered on a roll (added dice, rerolls, a changed result), optional or automatic, by phase | module/services/rollBonuses/service.ts:273 |
| `rollModifiers` | Advantage, disadvantage, critical, fumble, success/fail and min/max for a d20 roll, with the reason shown | module/services/rollModifiers/service.ts:51 |
| `rollRequests` | How a target's save or check is asked for: the player's dialog, a chat card, Monk's TokenBar, Flash Rolls, Epic Rolls or a module's adapter; midi rolls the rest itself | module/services/rollRequests/service.ts:27 |
| `saveOutcome` | Whether a save succeeded once rolled, and what it lets through of damage a save halves (midi's: total >= DC; a rule or a feature such as Sculpt Spells may decide instead) | module/services/outcomeRules/service.ts:66 |
| `searchables` | What a Search can find: hidden creatures, traps, objects | module/services/genericActions/search.ts:61 |
| `settingNeeds` | The midi settings a module needs: listed in the TroubleShooter when not met, with an Auto Fix | module/services/settingNeeds/service.ts:37 |
| `statistics` | Roll statistics: attacks, damage, saves, damage taken, concentration and death saves | module/services/statistics/service.ts:40 |
| `targetAC` | Changes to the AC an attack is tested against, each shown on the hit card | module/services/targetAC/service.ts:37 |
| `targetConfirmation` | Confirm or change a use's targets before it goes on | module/services/targetConfirmation/service.ts:33 |
| `tokenNames` | The name a user is shown for a token (name hiding) | module/services/tokenNames/service.ts:64 |
| `tokenVisuals` | Draws what effects show on their bearer's token (Mirror Image's duplicates, Blur, a glow); each kind by the best provider that draws it | module/services/tokenVisuals/service.ts:62 |
| `useFlow` | Which flow a use runs (active defence, saves before damage, a module's own) | module/services/useFlow/service.ts:36 |
| `weaponMastery` | Which weapon masteries apply: midi's (the Weapon Mastery feature's activities, from midi's content overlay) or Coven's Automation Toolkit's. Choosing one turns the other off. | module/services/weaponMastery/service.ts:44 |
