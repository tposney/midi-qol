<h2>What is this document?</h2>

This guide is for new users of midi-qol (midi-next, 14.20 on) who need some guidance on the very many options it has. It
covers what midi does, which modules to install, the settings window's front page (the **Overview**), a tour of each
settings tab in the order a first setup needs them, and each player's own settings. Every setting is listed in the
README's [Configuration Reference](README.md#configuration-reference).

## Table of contents

- [What can midi-qol do?](#what-can-midi-qol-do)
- [The quickest start](#the-quickest-start)
- [Modules](#modules)
- [Where the settings are](#where-the-settings-are)
- [The Overview: the front page](#the-overview-the-front-page)
- [A tour of the tabs](#a-tour-of-the-tabs)
- [Player settings](#player-settings)
- [When something goes wrong: the TroubleShooter](#when-something-goes-wrong-the-troubleshooter)
- [Now what: items that use the automation](#now-what-items-that-use-the-automation)

## What can midi-qol do?
Quite a lot, depending on how you configure it; at its simplest, it can speed up rolling by reducing the number of clicks/popups. To help illustrate some of its capabilities, here's an example: a spider attacking a goblin using the base dnd5e system.
![dnd5e spider bite](GettingStartedPics/Base%20Spider%20Bite.png)
dnd5e has displayed a chat card with Attack and Damage buttons for the bite. The poison is a second activity on the same item, a Constitution save with its own damage. You go through the following steps
  * Press the attack button which prompts you to decide if the attack is made with advantage or disadvantage and whether there are any special bonuses, like luck/bardic inspiration.
  * Decide if the attack hit remembering to deal with any reactions the target might take, like a shield spell.
  * If the attack hit, roll the damage remembering to check if it is a critical hit and if there are any special bonuses for the damage, like a mace of disruption/dragon slayer sword.
  * Apply the damage using the system damage tray
  * Roll the saving throw, remembering if the save is made with advantage/disadvantage and any bonuses to apply
  * Use the poison save activity and roll its damage, taking half on a successful save
  * Apply the poison damage using the system damage tray, remembering to use 0.5x if the save succeeded
  * Manually apply any special effects that the attack might have, e.g. the poisoned condition (not in this example).

Midi-qol exists to help you automate some or all of these steps. Here is the same attack done with midi-qol with full automation, all accomplished with a single click of the item button.

![midi-qol spider bite](GettingStartedPics/Auto%20Spider%20Bite.png)

Here's what happened with that single click:
  * The attack roll was made (16)
  * The attack was determined to have hit the goblin (AC 15)
  * Because of that, damage was rolled: the bite (4 piercing) and, from the poison save activity, the poison (8). The attack runs the save activity after it because the attack's *Other Activity* is the poison save (see *Other Activity Default* below)
  * A Constitution save was rolled for the goblin against DC 11, and the goblin succeeded (17)
  * Damage was applied to the goblin accordingly (full piercing damage, as the goblin has no resistances, and half poison damage, as the goblin succeeded the save): 8 in all, which took the goblin from 7 HP to 0
  * A damage card (below the attack card) was displayed showing precisely what damage was done, and giving the option to reverse or revise it
  * If there _had_ been an effect that should be applied only on a failed save, it would automatically have done so

While this was only a single click, it can be exactly as "automatic" as the table wants. Players may still want the normal attack popup rather than "fast-forwarding"; they may want to click a button to roll their damage; they will likely object to their saves being rolled for them; a GM may prefer damage to be calculated but not applied. All of that is configurable, and the Overview (below) sets the common combinations in one go.

## The quickest start
1. Install the required modules (socketlib, libWrapper and Dynamic Active Effects); midi-qol won't activate without them.
2. In **Configure Settings › Midi QOL**, open **Table settings**.
3. On the **Overview** tab pick the profile *Full automation*, press **Use this profile**, then **Save and close**. Target an opponent and use a weapon: midi rolls the attack, checks the hit, rolls and applies the damage.
4. Optionally, each player opens **Player settings** (same place) to choose their combat HUD, target confirmation and sound.

There is no "Enable roll automation support" switch to tick per player any more (14.7 had one): automation is always on, and the Overview decides how much of it is used.

Then come back and read the rest: the tabs hold many more choices than the profiles touch.

## Modules

### Required
This version of midi-qol is for Foundry v14 (14.369 or later) with dnd5e 6.1. Worlds on dnd5e 6.0 stay on midi-qol 14.6.x.
* Dynamic Active Effects (14.6.10 or later)
* libWrapper
* socketlib

### No longer required or supported
* Advanced Macros
* ItemMacro
* Times-up (duration management is now handled by DAE)

### Midi's companion modules
midi-next moves features out of midi into optional modules: **Midi QOL Content** (sample items, overlays and sample effects), **Midi QOL Editor** (an item's activities, effects and rules read as sentences in one window; activities edited from their sentences), **Midi QOL World** (looting and attackable objects), **Midi QOL DAS HUD** (an action bar, party portraits and initiative strip), **Midi QOL Roll Statistics**, **Readied Actions** and the **Midi QOL Setup Wizard**. The README's [Companion Modules](README.md#companion-modules) says what each adds. Most tables want Midi QOL Content at least.

Before installing any of the modules below, check that the version you get supports Foundry v14 and dnd5e 6.1.

### Modules you really should install
* **Coven's Automation Toolkit (CAT)** (0.1.8 or later) runs the automation behind many items: midi's sample items whose description ends *Automation requires Coven's Automation Toolkit (CAT)*, and the item automation modules below.

* **Simple Calendar** and/or **Small Time** if you want time to advance in your world.

### Modules that are nice to have
* **Item automation modules**: **Cauldron of Plentiful Resources (CPR)**, **Midi Item Showcase Community (MISC)** and **Gambit's Premades** provide ready-made automated spells, features and items (Gambit's handles awkward reactions such as Counterspell and Opportunity Attacks), so you don't have to build them yourself.

* **Convenient Effects** provides status effects (blinded, charmed, etc.) pre-configured with midi-qol flags, which can be applied to targets as a result of using an item.

* **Monks Token Bar** or **Epic Rolls 5e**: when automating saving throws these let players roll their own saving throws, and midi-qol prompts for and records them.

* **Automated Animations** (with **JB2A** and **D&D5e Animations**) adds animations to item and spell use and works with midi-qol. **Token Magic FX** adds visual effects (glow, distortion, fire and so on) to tokens and templates.

* **Dice So Nice** for 3D dice rolled to the screen.

* **Active Token Effects** adds effects for things like vision and lighting.

* **Effect Macro** runs a macro when an effect is applied, created or toggled.

* **Aura Effects** applies effects to nearby tokens without having to trigger any items. Think Paladin's Aura of Protection.

* **Automated Conditions 5e** automates how conditions (blinded, frightened, prone, restrained and so on) affect rolls.

* **Cover**: **AutoCover**, **Simple Cover 5e** or **Alternative Token Cover** work out cover, which midi adds to the target's AC (see *Calculate Cover*).

* **Rideable** lets tokens ride other tokens and moves riders with their mounts. With *Mounted creatures use their mount's space* (Measurement & Cover tab) on, midi measures a rider's range and reach from its mount.

* **Levels - Volumetric Templates**: 3D template targeting; midi leaves template targeting to it when it's installed.

* **DDB-Importer** imports characters, spells, items and monsters from D&D Beyond.

* **Hide NPC Names** hides the names of creatures you don't want revealed to your players; midi's chat cards and damage tray use the name it gives them.

## Where the settings are
All of midi's settings are in Foundry's **Configure Settings › Midi QOL**:

| Button | Who | What |
|---|---|---|
| **Table settings** | GM | How the table plays: the Overview and the tabs below |
| **Player settings** | everyone | Each player's own settings. A player sees their own; a GM sees and can change everyone's |
| **TroubleShooter** | everyone | Diagnostics, what automates each item, export for bug reports |
| **Setup Wizard** | GM | Only when the Midi QOL Setup Wizard module is active |

In the Table settings window:
- **Search Settings**, at the bottom, filters every tab. It also finds a setting by its 14.7 tab's name ("misc", "mechanics"), if you are used to the old layout.
- **Rows appear as they apply**: a setting that only matters when another is on (the timeout when players roll saves) is shown when that one is on.
- **Nothing is stored until you press Save or Save and close**, so you can change things and look at each tab first.

[Settings](docs/Settings-2026-12-08.md) has more on the window, and a table of where each 14.7 tab's settings went.

## The Overview: the front page

![The Overview tab](GettingStartedPics/settings/overview.png)

The Overview reads the table's settings back in plain words, a row per feature, and is the quickest way to set them.

**Profile.** The box at the top sets how automated the table is, a level for each of the first six rows:

| Profile | The GM's rolls | Players' rolls | Hits | Saves | Damage | Effects |
|---|---|---|---|---|---|---|
| Full automation | automatic | automatic | shown to all | shown to all | applied | on |
| Players roll, GM automatic | automatic | by hand | shown to all | shown to all | applied | on |
| Rolls by hand | by hand | by hand | off | off | off | off |

- **Use this profile** sets those levels and nothing else: optional rules, roll hiding and the rest stay as they are.
- **Save as…** keeps the whole window as a profile of your own (for another world, or to switch between a "full" and a "light" table). Applying it sets every setting it holds.
- **Undo** puts back what was there before a profile was applied.
- The line under the profile says whether the settings match one.

**Import and export.** Save the table's settings to a JSON file or load them (another world, a bug report), or reset every setting to its default.

**The feature rows.** The GM's rolls, players' rolls, hits, saves, damage, effects applied, GM roll hiding, concentration, reactions, actions/bonus actions/reactions, multiattack, legendary creatures, undo, movement, opportunity attacks, generic actions, click to attack, flanking and active defence. Each shows its levels, with the current one highlighted:

- Pick a level to set the settings behind it (*Hits: Shown to all* turns on hit checking with the result shown to everyone).
- **Custom** means those settings match no level, usually because something was set by hand on a tab. That's fine; it is just a reminder that the row is not one of the standard levels.
- The **arrow** at the end of a row opens the tab and section holding its settings, to fine-tune them.

A good first setup: pick a profile, go through the rows for the features you want on or off, then follow the arrows for anything marked Custom, and Save.

## A tour of the tabs
The tabs in the order a first setup needs them. Each gives the settings worth looking at first; the README's
[Configuration Reference](README.md#configuration-reference) lists every one.

midi calls a use of an attack, spell or feature a **workflow**: targeting, the attack, hits, saves, damage, effects.

### Rolls: who rolls automatically

![Who rolls automatically](GettingStartedPics/settings/rolls-rolling.png)

Each row has a **GM** column (the GM's uses) and a **Player** column (every player's uses).

- **Auto fast forward rolls**: which rolls skip their roll dialog (Attack Rolls, Damage Rolls, Ability Checks, Saving Throws, Skill Rolls, Tool Rolls).
- **Auto roll attack**: the attack is rolled as soon as the item is used.
- **Auto roll damage**:
  - *Never*: damage is rolled from the damage button
  - *Always*: damage is always rolled if the item has damage (but not applied if it shouldn't be)
  - *Saving Throw Only*: the save damage is rolled automatically when the normal damage is rolled
  - *Damage Roll Needed*: damage is rolled when it should be (a target was hit, or a save is needed)
- **Skip consume resource dialog**: whether spell slots and item uses are consumed without asking.
- **Confirm Ammunition choice** / **Require ammunition available**: ask which ammunition to use; refuse a ranged attack without any.
- **Remove chat card buttons after roll**: which buttons go once they are used.

Fast forwarding and auto rolling can always be reversed for one roll: hold the **Roll Toggle** key (default F, changeable in Configure Controls) when clicking the item. Alt and Ctrl work as in dnd5e (advantage, disadvantage, no dialog); Shift+Alt+Ctrl forces a normal roll.

![The GM's rolls](GettingStartedPics/settings/playersSee-gmRolls.png)

**The GM's rolls** (on the **What players see** tab) decides what players see of the GM's rolls: *GM Attack Roll Display* (Full Roll down to Hidden) and *GM Damage Roll Display*, each with a Dice So Nice choice (*Show Dice*, *Ghost Dice*, *No Dice*); *Show players when the GM rolls privately* (a "rolled some dice" stand-in); fake dice for Dice So Nice; *All damage/critical rolls are 'average' results* for statblock-style average damage.

**Waiting on players**: when midi waits for a player (a save, a reaction), the GM sees it in the player list and can answer for them; players can see who midi is waiting for.

### Workflow

**Targeting.** Midi expects you to target before using an item. It can target for you:

![Targeting](GettingStartedPics/settings/workflow-targets.png)

- **Auto target on template draw**: tokens inside a placed template are targeted (*Always*, ignoring the dead/incapacitated, or only where walls don't block).
- **Auto target for radius/emanation spells/attacks**: the same for self-centred areas.
- **Require targets to be selected**: *Never*, *In combat*, *Tokens in scene*, *Always*.
- **Weapons attack single target**.
- **Other Activity Default**: many items pair an attack with a save (poison, say) without linking them. *Auto - roll a single matching activity* rolls the save after the attack hits.

Players who forget to target can turn on **Target Confirmation** in their [Player settings](#player-settings).

**Effects, templates and summons.**

![Effects, templates and summons](GettingStartedPics/settings/workflow-special.png)

- **Auto apply item effects**: apply an item's effects to targets that were hit, failed their save or get no save. Without this the GM applies them from a button.
- **Auto remove placed template on spell expiry** / **Auto remove instantaneous templates**.
- **Auto remove summoned creatures** when the summoning effect or concentration ends.
- **Auto undo transformations** when their effect or concentration ends.

**Hits.**

![Hits](GettingStartedPics/settings/workflow-hits.png)

- **Auto check if attack hits target**: *Check - all see result*, *Check - only GM sees results*, *Check - only GM sees anything*, or *None* (midi assumes a hit).
- **Roll a separate attack per target** for attacks against several targets.
- **DND5E Attack Result Visibility** and the colour coding decide how much of the result players see.

**Saves.**

![Saves](GettingStartedPics/settings/workflow-saves.png)

- **Auto check Saves**: whether midi decides who saved, and what everyone sees (result, total, rolls). Off: every target is treated as failing.
- **Prompt Players to Roll Saves**: *None* (midi rolls it), *Auto roll and show roll dialog* (the dialog pops up on the player's screen), *Chat Message* (the player rolls from a whispered prompt), or Monks Token Bar / Flash Token Bar / Epic Rolls. When no player who owns the actor is logged in, the GM's setting is used instead.
- **Prompt GM to Roll Saves (Unlinked/Linked)**: the same for the GM's creatures.
- **Timeout before rolling for players**: how long before midi rolls a player's save for them.

**Damage.**

![Damage](GettingStartedPics/settings/workflow-damage.png)

- **Auto apply damage to target**: *Yes* applies it; *No* only calculates it; *+ damage card* adds a card showing what each target took, with undo and change buttons.
- **Show a player's damage card**: a simpler card for players.
- **Choose critical damage for Players / GM**: how criticals are rolled (dnd5e's rule, maximised dice, exploding dice and more).
- **Apply Damage immunities**: resistances, immunities and vulnerabilities, physical included.

**Finishing a use**: a confirm button for attack and damage rolls, expiring "1 attack/1 hit" effects at the roll rather than the damage, and automatic activities for rest, encounter and turn activation costs.

### Measurement & Cover

![Distance and range](GettingStartedPics/settings/measurement-distance.png)

- **Distance measurement method** (Foundry's own, grid square centres, or token perimeters for large tokens), gridless scenes and the fudge factor.
- **Check weapon range when attacking**: beyond long range fails, or has disadvantage.
- **Include height difference** and **Mounted creatures use their mount's space** (with Rideable).

![Walls and cover](GettingStartedPics/settings/measurement-cover.png)

- **Walls block ranged attacks** and **Calculate Cover**: from midi's own check, dnd5e's cover statuses or a cover module.

Heights (vision test point, where templates start, the hidden-ground cue) and template placement (constrained to range, grid snapping) are also here.

### Rules
The optional rules, grouped by the step of a use each changes: targeting (targets you can see), the attack roll (unseen and hidden attackers, nearby foes), flanking, active defence, hits and criticals, saves (death saves on damage at 0 HP), damage (challenge mode armour), vitality, wounded/unconscious/dead conditions, and rules throughout a use (incapacitated actors, condition rules, two-handed weapons and shields).

![Attack roll rules](GettingStartedPics/settings/rules-attack.png)

![Flanking](GettingStartedPics/settings/rules-flanking.png)

Each rule is off or at its standard setting until you change it; the README's [Optional Rules](README.md#optional-rules) explains the bigger ones. Rules other modules declare appear at the end.

### Concentration

![Concentration](GettingStartedPics/settings/combat-concentration.png)

- **Force a concentration save when damage taken**: *Never*, *Chat Message Only* (dnd5e's button), *Chat Message + Auto Roll*, or *Roll Concentration Item* (midi's).
- **Remove concentration on failed concentration save**, and **when incapacitated status applied**.
- **Single Concentration Check**: one save for an attack with attached save damage, not two.
- **Remove concentration when effects removed**: when the spell's effects (and templates) are all gone.

### Reactions

![Reactions](GettingStartedPics/settings/combat-reactions.png)

- **Player reactions** / **NPC and GM reactions**: prompt for reactions (Shield, Counterspell...) when they could be used, with magic items or without.
- **Reaction check timeout**: how long to wait for an answer.
- **Show attack roll**: how much of the attack the reaction prompt shows.

### Combat

![Actions, bonus actions and reactions](GettingStartedPics/settings/combat-economy.png)

- **Enforce Actions / Bonus Actions / Reactions**: track each per turn; show a status icon, or also prompt when a character (or any actor) tries to use one twice.
- **Multiattack**: run a creature's Multiattack as a plan for the turn, with an optional run sheet.
- **Legendary creatures**: offer legendary and lair actions to the GM at the right points, and legendary resistance on a failed save.
- **Undo**: keep what each use did so it can be undone, by the GM or (optionally) the player.
- **HUDs**: the table's default combat HUD, party portraits and turn order HUD (each player chooses their own combat HUD in Player settings).

### Movement, and Generic Actions

![Movement](GettingStartedPics/settings/movement-movement.png)

- **Movement budget**: in combat, show the movement left, warn past a creature's speed, or refuse the move (one more speed per Dash; the GM's moves, forced movement and teleports are never limited). Also standing up from prone, and who handles pushes and pulls.
- **Opportunity attacks**: a creature leaving a hostile's reach by its own movement stops at the edge while the hostile is offered a melee attack as its reaction.
- **Generic actions**: Hide, Search, Stabilize, Help, Grapple and Shove on the Token HUD's Generic Actions button, with their reach, rules and skills.
- **Click to attack**: allowed at the table here; a player picks an attack in their HUD and clicks the target (each player can turn it off for themselves in Player settings).
- Doors, locks, traps and objects; picking a token from a stack.

### Chat & Display

![Chat cards](GettingStartedPics/settings/chat-cards.png)

- **Chat cards**: item details on the card, condensed attack and damage rolls, collapsible targets, coloured borders in the player's colour, the roll formula in the tooltip.
- **Names and portraits**: token names on cards, the name players see for NPCs, actor portraits.
- **Blind rolls**: which checks, saves and skills are always rolled blind, and how they look to players.
- **Sounds and visuals**: midi's custom sounds, effect visuals on tokens, how long a use waits for animations.
- **Authoring**: a window for how items are written and handled: overlays (and protecting overlaid items from CAT's Mass Apply), who may edit rules, the condition editor, filling in missing rules text.

### Services and Modules
**Services** lists the parts of midi another module can provide or add to (area targeting, cover, distance, perception, roll bonus prompts...), which module provides each, and a choice where several do. Most tables leave these on *Automatic*. **Modules** holds settings other modules register with midi; it is empty unless one does.

## Player settings
Each player's own midi settings: **Configure Settings › Midi QOL › Player settings**. They are saved as soon as they are changed (there is no Save button) and follow the player to whatever computer they log in from.

![Player settings](GettingStartedPics/settings/player-settings.png)

- **Sound and animation**: the volume of midi's sounds, animations on or off, reduced motion.
- **Targeting**:
  - **Target Confirmation** (the pen button): a dialog to check targets before a use goes ahead, always or only when it matters (no targets, an area, a target at long range or in cover, an ally among them...). It shows each target's range, cover and flanking; Shift-click tokens to add them.
  - **Un-target at end of turn**, **Click to attack** (when the GM allows it), **Drag and Drop Targeting**.

![Player settings: your turn and the hub](GettingStartedPics/settings/player-settings-2.png)

- **Your turn**: the **Combat HUD** this player uses (midi's hub, the Midi QOL DAS HUD, Argon, Foundry's hotbar or none), popping out the combat tracker when combat starts.
- **Midi's hub** (shown while midi's hub is the player's HUD): layout (Normal, Compact, Tablet), size, number keys, the "since your last turn" card, reminders, the Around me tab, what is known about a creature on hover.
- Modules add their own groups and tabs (the DAS HUD's appearance and strip settings, the hidden-ground cue's colours).

**As GM** you see your own column; **Also show** adds a column per player, so you can set a player's settings for them or put one back to the default. The party portraits and turn order HUD are the GM's choice for the whole table (Combat tab › HUDs).

## When something goes wrong: the TroubleShooter
**Configure Settings › Midi QOL › TroubleShooter** checks the world for problems: conflicting modules and settings (with an **Auto Fix** where one exists), what automates each item, and items missing their rules text. Its **export** is what to attach to a bug report, along with the settings export from the Overview. When midi and another module are set to do the same job (marking dead creatures, rerolling initiative, average damage), the GM is also whispered a card listing them.

## Now what: items that use the automation
With combat configured, simple combats work straight away: hits, damage rolls and damage application with the standard SRD weapons, and spells that do damage or healing.

Beyond that you want items whose effects midi applies: a spell's conditions on its targets, a feature's bonus on its user.

### Sources of items
* **Midi QOL Content**: midi's sample items, and **overlays** that add automation to matching items already in your world. Overlays need *Overlay items* on (Chat & Display › Authoring).
* **The SRD compendiums**: many items come with active effects. These are often "transfer effects", created on the actor that has the item; for a spell you usually want the effect applied to the target instead (turn off *Apply Effect to Actor* on the effect). The Bless spell is a good example.
* **Coven's Automation Toolkit (CAT)** and the modules that use it: **Cauldron of Plentiful Resources (CPR)**, **Gambit's Premades (GPS)**, **Midi Item Showcase Community (MISC)**. CAT's medkit offers an automation for an item from any of them, midi's sample items included.
* **D&D Beyond Importer (DDBi)**.
* **@Crymic**'s spell, item and feature automations (Patreon).
* **Homebrew content modules**: Bossloot Magic Items, Elkan 5e, Shayne's Box of Everything, Stroud's DnD Helpers, and many others.

### Using CPR and CAT automations in preference to midi's
midi already gives way to them item by item: an item with a CPR or CAT automation applied (from CAT's medkit or Mass Apply) never gets a midi overlay or overlay rule, and an overlay already on it stands down. The same goes for an item with its own macro or rules.

**The quick way:** Services tab › *Where midi and CAT both automate* › **Prefer CAT's** (or **Prefer midi's**). It lists the settings it will change and, when you confirm, saves them all: pushes and pulls, grapples, weapon masteries, CAT's legendary actions prompt, and whether CAT's Mass Apply may replace items midi's overlays automate (step 1). It is shown while CAT is active. The steps below are what it does and what it leaves to you.

To have CPR and CAT supply as much as possible:

1. **Let Mass Apply replace overlaid items.** *Protect overlaid items from CAT's Mass Apply* (Chat & Display › Authoring) is on by default: it marks each item an overlay automates as *Ignore item* in CAT, so Mass Apply skips it. Turn it off (midi unticks the items it marked), then run CAT's Mass Apply. Applying an automation to one item from the medkit works either way.
2. **Turn midi's overlays down or off.** In the same window, the sources table switches each overlay source on or off and sets its priority: turn off *Midi QOL Content* to drop midi's overlays but keep your world's own. Untick *Overlay items* to stop every overlay. One item can be set to *Disable* (or *Enable*) on its sheet, whatever the world setting.
3. **Put CPR ahead of midi in CAT.** Midi QOL Content registers its sample items with CAT as an automation source (its overlays aren't offered). In CAT's automation source settings, rank CPR (and GPS, MISC) ahead of midi's (CAT tries the lowest priority number first), or switch midi's source off there.
4. **Choose CAT for the features both modules have.** Where both do the same job midi makes sure only one acts: a CAT feature you switch on (most are off by default) wins and midi's steps aside, without either module's settings being changed behind your back.
   - **Legendary actions** (CAT 0.1.14): turn on CAT's *Legendary Actions Prompt* and midi's legendary action offers (Combat › Legendary creatures) stay closed, so only CAT asks at the end of each turn. Lair actions and Legendary Resistance stay midi's; CAT has neither.
   - **Weapon masteries** (Services tab): choose Coven's Automation Toolkit. midi's masteries then never fire, and CAT's own weapon mastery setting is turned back on as it was (choosing midi's turns it off, so they never both apply).
   - **Pushes and pulls made by** and **Grapples made by** (the Movement and Generic Actions tabs): *Automatic* already uses CAT's while CAT is active (midi's Grapple and Shove generic actions then call CAT's); choose CAT to make it explicit.
   - **Sounds**: for a player who turns on CAT's *Enable Sound FX* (a per-user setting), midi's own sounds don't play for an item whose CAT animation has a sound, so it is heard once. Other items keep midi's sounds.
   - **Attacks through obscured areas and magical darkness**: CAT applies its own Advantage/Disadvantage on every attack. Leave midi's *Unseen or invisible* (Rules › Attack) off, or both are listed on the roll (the result is the same). midi's flanking needs the attacker to see its target, so an obscured area cancels flanking as CAT intends.
   - **Animations**: CAT's *CAT Animations* setting decides between CAT's animations and Automated Animations; midi has no animations of its own.
   - **Optional bonuses** (luck, inspiration, bonuses an item offers on a roll): CAT has its own bonus dialog and midi has its prompt, and a roll can show both. midi can't choose between them yet (that needs a change in CAT); the TroubleShooter warns when both are in use.
   - Nothing to choose: cover, distance, sight and nearby checks (CAT uses midi's), Convenient Effects on CAT items (midi leaves them to CAT), Dice So Nice for CAT's damage rolls, the action economy after a use is cancelled (midi hands back what it charged, so CAT finds nothing to restore).
5. **Check.** The TroubleShooter's automation list shows what automates each item: CPR, CAT, a midi overlay (and which source), or nothing.

### There is nothing I can find that does what I want....
Then you'll make your own. midi and DAE give you quite a lot of tools:

* **Does the effect apply while a character has the item?** (Cloak of Protection.) Use a "transfer" effect (*Apply Effect to Actor* checked). Take the SRD Cloak of Protection: its effect adds 1 to AC and saves; once the item is attuned and equipped, the character's AC and saves go up by 1.
* **Does the effect apply when the item is used?** Use a non-transfer effect. Take the SRD Bless spell: on its effect, untick *Effect Suspended*; make sure *Auto apply item effects* (Workflow › Specials) is not *Don't auto apply effects*; target someone and cast it. The bonuses appear on the target with the spell's duration.
* An item that targets "self" always applies its effects to the user.
* **Rules** do what effects alone can't: at a point of a use or a turn (turn start, a damage roll, the end of a use), do something (heal, deal extra damage, apply an effect, use an activity), optionally only if a condition holds or after asking a question. Each sheet has a form for them; the **Midi QOL Editor** shows a whole item as sentences and edits it there. See [Rules](https://github.com/tposney/midi-qol/wiki/midi-next-Rules) and [From on-use macros to rules](docs/OnUseToRules-2026-12-04.md).

The DAE and midi-qol readmes list the fields effects can change; [the dnd5e system wiki](https://github.com/foundryvtt/dnd5e/wiki/Active-Effect-Guide) has many commonly used ones, and DAE's field explorer helps find keys.

### Midi-qol special active effects
Midi defines many flags that change how combat is adjudicated, for example granting advantage or disadvantage. See the README's [Flags Reference](README.md#flags-reference).
