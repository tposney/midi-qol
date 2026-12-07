# Midi-QOL

![](https://img.shields.io/badge/Foundry-v14.369+-informational)
![](https://img.shields.io/badge/Dnd5e-v6.1.x-informational)
![](https://img.shields.io/badge/DAE-v14.6.10+-informational)
![Latest release](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fgithub.com%2Ftposney%2Fmidi-qol%2Freleases%2Fdownload%2Flatest-next-beta%2Fmodule.json&query=%24.version&label=Latest%20beta&prefix=v&color=blue)
![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Fmidi-qol&colorB=4aa94a)

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/tposney)

### Join our Discord community
<a href="https://discord.gg/Xd4NEvw5d7"><img src="https://img.shields.io/discord/915186263609454632?logo=discord" alt="chat on Discord"></a>

**Midi-QOL** is an automation module for D&D 5e in Foundry VTT that streamlines combat and spellcasting.

## Key Features

| Feature | Description |
|---------|-------------|
| **Automated Rolls** | Auto-roll attacks, damage, and saving throws with configurable fast-forward options |
| **Hit Detection** | Automatic hit/miss calculation comparing attack rolls against target AC |
| **Damage Application** | One-click damage application with support for resistances, immunities, and vulnerabilities |
| **Saving Throws** | Automated save prompts with configurable player/GM rolling and timeout options |
| **Active Effects** | Automatic application of item effects to targets based on hits/saves |
| **Concentration** | Automatic concentration tracking with constitution save prompts on damage |
| **Reactions** | Support for reaction prompts (opportunity attacks, Shield, Counterspell, etc.) |
| **Targeting** | Template-based auto-targeting, range checking, and cover calculation |
| **Combo Cards** | Consolidated chat cards showing attack, damage, hits, and saves in one message |
| **Flanking/Flanked** | Optional flanking/flanked rules with multiple calculation methods |
| **OverTime Effects** | Damage/saves at start/end of turn (burning, poison, hold person, etc.) |
| **Undo System** | Revert recent rolls and damage application |
| **Rules** | Automation as data on actors, activities, items, effects and world objects: events, conditions and actions, no macro needed ([Rules](#rules)) |
| **Macro Integration** | OnUse macros, damage bonus macros, and hooks for extending item functionality |

Midi-QOL is highly configurable with quick-start presets for common play styles, from full automation to completely manual rolling.

---

## Table of Contents

- [Quick Start](#quick-start)
- [Installation & Compatibility](#installation--compatibility)
- [Configuration Reference](#configuration-reference)
- [Rules](#rules)
- [Features Guide](#features-guide)
- [Flags Reference](#flags-reference)
- [Optional Rules](#optional-rules)
- [Troubleshooting & FAQ](#troubleshooting--faq)
- [For Developers](#for-developers)
- [Changelog & Credits](#changelog--credits)

## Other Pages

- [Flags](/FLAGS.md)
- [Flowchart](/docs/flowchart.md) ([with saves before damage](/docs/flowchart_save-before-dmg.md))
- [Getting Started](/Getting%20Started.md)
- [Macros](/MACROS.md)
- [Roll Toggle and dnd5e's roll keys](/docs/RollToggle-2026-10-16.md)
- [Rules](https://github.com/tposney/midi-qol/wiki/midi-next-Rules) and [From on-use macros to rules](/docs/OnUseToRules-2026-12-04.md)
- [Workflow Fields](/docs/workflowfields-2026-11-17.md)

---

# Quick Start

New to midi-qol? The [Getting Started](/Getting%20Started.md) guide walks through what midi does, which modules to install, and every settings tab, with screenshots of the recommended setup.

## Minimum Setup

1. **Install required modules:**
   - DAE (Dynamic Active Effects)
   - libwrapper
   - socketlib

2. **Pick a profile** (recommended for new users):
   - Configure Settings > Midi QOL > **Table settings**, **Overview** tab
   - Pick *Full automation*, *Players roll, GM automatic* or *Rolls by hand*, look over the tabs, and Save
   - Automation is always on: the 14.7 per-player "Enable roll automation support" setting is gone

The window, its profiles and each player's own settings are described in [Settings](/docs/Settings-2026-12-08.md).

## Quick Settings Presets (14.7)

midi-next replaces these with the Overview's profiles and feature levels ([Settings](/docs/Settings-2026-12-08.md#overview-and-profiles)).
On 14.7 the **Quick Settings** tab provides one-click presets:

| Preset | Description |
|--------|-------------|
| **Full Automation: As few button presses as possible** | Minimal button presses - everything automated |
| **No Automation: All rolls manual** | All rolls manual - traditional play |
| **GM Attack/Damage: Automatic** | GM auto rolls attack and damage (Damage Roll Needed), fast forwards both, removes attack and damage buttons, applies effects |
| **GM Attack/Damage: Manual** | GM rolls manual |
| **Show Item Info in chat card** | Item details on cards for all item types |
| **Player Attack/Damage Roll: Automatic** | Player auto rolls attack and damage (Damage Roll Needed), fast forwards both, removes attack and damage buttons |
| **Player Attack/Damage Roll: Manual** | Player rolls manual |
| **Automatic Hits/Saves/damage application** | Checks hits and saves, players prompted by chat message (30 second timeout), NPC saves auto rolled, auto targets templates, applies effects, Yes + damage card |
| **No Hits/Saves/damage application automation** | No hit/save checks, effects or damage applied; saves prompted by chat message |
| **Turn on Reaction processing** | Player and GM reactions on, 30 second timeout, enforce reactions, record attacks of opportunity; turns on hit/save checks, save prompts and the damage card if off |
| **Turn off Reaction processing** | Reactions off |
| **Enable Concentration Automation** | Enables dnd5e concentration tracking, remove concentration on a failed save, single concentration check |
| **Allow GM to fudge damage application (display but no auto apply)** | Auto apply damage: No + damage card |
| **Disable Concentration Automation** | Disables dnd5e concentration tracking |
| **Secret Squirrel: Hide most GM roll info from players** | GM attack/damage rolls Hidden with No Dice, NPC names hidden, hit/save results GM only (when auto checked), dnd5e Challenge Visibility Hide all |
| **Full Disclosure: Players see the details of all GM rolls and the results** | GM attack/damage rolls Full Roll with Show Dice, NPC names shown, hit/save results shown to all (when auto checked), dnd5e Challenge Visibility Show all |

Each preset lists the changes and asks before applying them.

## Manual Configuration

If you prefer to configure settings manually, here's the recommended full automation setup ([Getting Started](/Getting%20Started.md) describes every setting). The Tab column names 14.7's tabs: in midi-next the GM and Player settings are on the **Rolls** tab, and *Search Settings* finds any of them by name:

| Setting | Tab | Value |
|---------|-----|-------|
| Auto target on template draw | Workflow | Walls Block - Ignore Dead |
| Auto roll attack | GM | Checked |
| Auto roll damage | GM | Damage Roll Needed |
| Auto fast forward rolls | GM | Attack Rolls, Damage Rolls, Ability Checks, Saving Throws, Skill Rolls, Tool Rolls |
| Auto roll attack | Player | Checked |
| Auto roll damage | Player | Damage Roll Needed |
| Auto fast forward rolls | Player | Attack Rolls, Damage Rolls, Ability Checks, Saving Throws, Skill Rolls, Tool Rolls |
| Auto check if attack hits target | Workflow | Check - all see result |
| Auto check Saves | Workflow | Save - All see result + save total |
| Prompt Players to Roll Saves | Workflow | Auto roll and show roll dialog (private roll) |
| Timeout before rolling for players | Workflow | 30 seconds |
| Auto apply damage to target | Workflow | Yes + damage card |
| Apply Damage immunities | Workflow | apply immunities + physical |
| Auto apply item effects | Workflow | Apply Effects and remove button |

> [!tip] Navigation
> See [Configuration Reference](#configuration-reference) for all available settings.

---

# Installation & Compatibility

## Available Versions

| Version | Foundry | DnD5e | Manifest |
|---------|---------|-------|----------|
| v11.4.48 | v12 | up to v3.2.x | - |
| v11.6.x | v12 | v3.3.x | [manifest](https://gitlab.com/tposney/midi-qol/raw/v11.6/package/module.json) |
| v12.4.27+ | v12 | v4.2+ | [manifest](https://gitlab.com/tposney/midi-qol/raw/v12dnd4/package/module.json) |
| v13.0.52+ | v13 | v5.2.4+ / v5.3 | [manifest](https://github.com/tposney/midi-qol/releases/download/latest-v13/module.json) |
| v14.0.x | v14 (14.368+) | v5.3 | [manifest](https://github.com/tposney/midi-qol/releases/download/latest-v14/module.json) |
| v14.6.x | v14 (14.369+) | v6.0.x | [manifest](https://github.com/tposney/midi-qol/releases/download/v14.6.13/module.json) (14.6.13 is the last 14.6 release) |
| v14.7.x | v14 (14.369+) | v6.1.x | [manifest](https://github.com/tposney/midi-qol/releases/download/latest-dnd6/module.json) |
| v14.20 beta | v14 (14.369+) | v6.1.x | [manifest](https://github.com/tposney/midi-qol/releases/download/latest-next-beta/module.json) (midi-next: 14.20.0 on is published here) |

## Required Modules

| Module | Notes |
|--------|-------|
| **DAE** | Dynamic Active Effects - required (14.6.10+) |
| **libwrapper** | Required |
| **socketlib** | Required |

## Recommended Modules

**Strongly recommended:** [Covens Automation Toolkit (CAT)](https://github.com/chrisk123999/covens-automation-toolkit) — see [Pre-Built Automations](#pre-built-automations).

### Effect Timing & Expiry

| Module | Description |
|--------|-------------|
| **Calendar Module** | Any module that advances game time (Simple Calendar, SmallTime, etc.) - recommended if you want effects to expire based on world time. |

> **Note (v14):** Times-up is not supported on Foundry 14: disable or uninstall it. Duration management (effect expiry, seconds/rounds conversion, combat start/end handling) has moved from Times-up into DAE, which handles it automatically.

### Auras & Proximity Effects

| Module | Description |
|--------|-------------|
| [**Aura Effects**](https://foundryvtt.com/packages/auraeffects) | **Recommended.** Converts Active Effects into auras with automatic range-based application. Features disposition filtering (friendly/hostile), stacking control ("best aura wins" logic), visual aura boundaries, and formula evaluation at the source for stat-based bonuses. |
| [**Active Auras**](https://foundryvtt.com/packages/ActiveAuras) | *Foundry 13 only* (not available for Foundry 14). Items that used it should be converted to Aura Effects. |

### Visual Effects & Animations

| Module | Description |
|--------|-------------|
| [**Automated Animations**](https://foundryvtt.com/packages/autoanimations) | Provides a visual interface to assign animations to attacks and spells. Requires Sequencer module and JB2A animated assets. No animations included - designed to work with JB2A. |
| [**JB2A**](https://foundryvtt.com/packages/JB2A_DnD5e/) | Jules & Ben's Animated Assets - provides animated spell effects, weapon attacks, explosions, and more. Free version available; Patreon version has extended library. |
| [**D&D5e Animations**](https://foundryvtt.com/packages/dnd5e-animations) | Over 1,000 pre-configured animation setups for D&D 5e spells and abilities. Works with Automated Animations and JB2A. Falls back to free JB2A if Patreon version not installed. |
| [**Token Magic FX**](https://foundryvtt.com/packages/tokenmagic) | Adds visual effects (bloom, distortion, glow, fire, smoke, lightning, etc.) to tokens, tiles, templates, and drawings. Effects can be animated. Includes macro compendium for easy effect application. |

### Macro & Automation Extensions

| Module | Description |
|--------|-------------|
| [**Automated Conditions 5e**](https://foundryvtt.com/packages/automated-conditions-5e) | Automates D&D 5e status effects (Blinded, Frightened, Prone, Restrained, etc.) to dynamically influence rolls. Highlights correct roll buttons, handles range checks, extended conditions (Dodging, Hiding), and supports custom AC5e flags for complex scenarios. Compatible with Midi-QOL (check the [compatibility notes](https://github.com/thatlonelybugbear/automated-conditions-5e/wiki/Compatibility-with-MidiQOL-and-Cauldron-of-Plentiful-Resources-(CPR)) and [wiki](https://github.com/thatlonelybugbear/automated-conditions-5e/wiki)). |
| [**Effect Macro**](https://foundryvtt.com/packages/effectmacro) | Embed macros directly into Active Effects that trigger on creation, deletion, or toggle. Provides pre-defined variables: token, scene, origin, speaker, item. Essential for complex conditional effects. |

### Content Import

| Module | Description |
|--------|-------------|
| [**DDB-Importer**](https://foundryvtt.com/packages/ddb-importer) | Import D&D Beyond content: characters, spells, items, monsters, adventures, and encounters. Character imports include complete features, weapons, and spells. Works well with DAE and DFreds Convenient Effects for automation layers. Patreon tier unlocks monster/class/feat importing. |

### Pre-Built Automations

| Module | Description |
|--------|-------------|
| [**Covens Automation Toolkit (CAT)**](https://github.com/chrisk123999/covens-automation-toolkit) | **Strongly recommended.** midi's CAT integration needs CAT 0.1.8 or later. Midi's sample items that say *Automation requires Coven's Automation Toolkit (CAT)* (Search, Attack, Magic, …) only work with it; without it they still load, but that part of their automation does nothing. Shared automation framework used by CPR 2 and other automation packs. Its CatKit matches items to automations by identifier and updates them; midi registers its own sample items with CAT. See the [CAT wiki](https://github.com/chrisk123999/covens-automation-toolkit/wiki). |
| [**Cauldron of Plentiful Resources**](https://foundryvtt.com/packages/chris-premades) | Comprehensive collection of automated spells, class features, and monster abilities. Includes custom roll resolver for in-person games, fancy Eskiemoh animations, and quality-of-life UI extensions. Extends Midi-QOL's workflow API. Has its own [wiki](https://github.com/chrisk123999/chris-premades/wiki). |
| [**Midi Item Showcase Community**](https://foundryvtt.com/packages/midi-item-showcase-community) | Community-contributed automations from the Posney's Foundry Automation Discord. Growing collection of user-submitted items, spells, and scripts. |
| [**Gambit's Premades**](https://foundryvtt.com/packages/gambits-premades) | Curated library of automated spells, items, and feats. Handles difficult "3rd party reaction" items like Counterspell, Opportunity Attacks, and Silvery Barbs. Features custom AppV2 dialogs with animated countdown timers for reactions. |

## Good to Have

| Module | Purpose |
|--------|---------|
| Active Token Effects | Effects that change a token's light, vision and so on |
| DFreds Convenient Effects | Custom effects |
| Dice So Nice | 3D dice rolling |
| Levels - Volumetric Templates | 3D template targeting (midi leaves template targeting to it when installed) |
| Monks Token Bar | Save management |
| Alternative Token Cover / Simple Cover 5e | Cover calculation |
| AutoCover (levelsautocover) 5.0.1 or later | Cover calculation and walls blocking. A save against an area is covered from the template's origin. AutoCover's own *Apply effects* can also put dnd5e cover statuses on targets; midi uses the larger of the two bonuses, so nothing counts twice |
| Hide NPC Names | Hides creature names from players; midi's chat cards and damage tray use the name it gives them |

## Known Incompatibilities

| Module | Issue |
|--------|-------|
| Cautious GM | Breaks blind chats by hidden GM |
| Chat Portraits | Overwrites midi-qol token name changes |

## Compatible Modules

| Module | Notes |
|--------|-------|
| Dice So Nice | Works with merge card (complex interactions) |
| Monks Token Bar | Use for save rolls; adv/dis now supported |
| Convenient Effects | Matches effects by name; toggle per-item |
| Epic Rolls 5e | Players and the GM can roll saves and checks through Epic Rolls: choose *Rippers Epic Rolls* in *Prompt Players to Roll Saves* or *Prompt GM to Roll Saves (Unlinked)* / *(Linked)* |
| Hide NPC Names | midi's chat cards and damage tray show the name it gives a creature. Without it, midi's *Hide NPC names* setting names creatures with no player owner |
| Rideable | Marks riders and moves them with their mounts. With *Mounted creatures use their mount's space* (Mechanics) on, midi measures a rider's range and reach, and distances to it, from its mount's space (familiars included; grappled tokens and riders moving within their mount keep their own space) |
| Custom D&D 5e | Mostly compatible. Some of its options clash with midi (its Conditions config, average/mob damage, custom dice); midi reports the clashing settings on a GM card and in the TroubleShooter (Auto Fix) |

---

# Configuration Reference

> [!note] midi-next
> This reference is grouped by the 14.7 tabs. midi-next's settings window has different tabs (Overview, Rolls,
> Workflow, Measurement & Cover, Rules, Concentration, Reactions, Combat, Movement & Interactions, Chat & Display,
> Services, Modules): [Settings](/docs/Settings-2026-12-08.md) says where each 14.7 tab's settings went, and the
> window's *Search Settings* finds a setting by its name or its 14.7 tab's name.

## GM Tab

| Setting | Description |
|---------|-------------|
| Auto fast forward rolls | Multi-select: which roll types to fast-forward (Attack Rolls/Damage Rolls/Ability Checks/Saving Throws/Skill Rolls/Tool Rolls). Skills are separate from ability checks for finer control. (Restructured in 13.0.43 from a single toggle to per-roll-type multi-select) |
| Auto roll attack | When item is rolled, automatically roll the attack |
| Skip consume resource dialog | No Auto consume, Auto consume spell slot, Auto consume resources/uses, Auto consume resources/spell slots |
| Confirm Ammunition choice when rolling attack - shows attack roll configuration | Prompt before consuming ammunition |
| Require ammunition available to roll attack | Require ammunition for ranged attacks |
| Auto roll damage | Never/Always/Saving Throw Only/Damage Roll Needed |
| All damage/critical rolls are 'average' results | None/NPC only damage rolls/Character ony damage rolls/All damage rolls |
| Remove chat card buttons after roll | Off/Attack Only/Damage Only/Attack and Damage/All Buttons |
| GM Attack Roll Display | GM Roll Hiding: what players see for GM attack rolls (Full Roll, Hide Formula, D20 Only, Attack Total Only, Hit/Miss Only, Hit/Miss/Critical/Fumble, Hidden), plus a Dice So Nice select (Show Dice/Ghost Dice/No Dice) |
| GM Damage Roll Display | GM Roll Hiding: what players see for GM damage rolls (Full Roll/Damage Total Only/Hidden), plus a Dice So Nice select (Show Dice/Ghost Dice/No Dice) |
| Show players when the GM rolls privately | When the GM rolls with a private, self or blind roll mode, other players see the card as a "rolled some dice" stand-in instead of nothing. "Really Hide private/blind/self-rolls" still hides it |
| Chat card summaries | Each user's choice (dnd5e's client setting *Summarize chat cards*)/Always/Never: forces *Summarize chat cards* on or off for every user; a user's own choice is restored when set back to Each user's choice |
| Add fake dice to GM Dice So Nice rolls | Adds random extra dice to the DSN animation so players can't count dice to deduce modifiers |
| Preferred GM | Preferred GM for socket calls. If 'none' the first GM on the current scene will be used. (Migrated from module settings into the config panel in 13.0.43) |

"GM Sees all whispered messages" is a module setting (Configure Settings → midi-qol), not on this tab.

## Player Tab

| Setting | Description |
|---------|-------------|
| Auto fast forward rolls | Multi-select: which roll types to fast-forward (Attack Rolls/Damage Rolls/Ability Checks/Saving Throws/Skill Rolls/Tool Rolls). Also applies to chat card buttons. Skills are separate from ability checks for finer control. (Restructured in 13.0.43 from a single toggle to per-roll-type multi-select) |
| Auto roll attack | When item is rolled, automatically roll the attack |
| Skip consume resource dialog | No Auto consume, Auto consume spell slot, Auto consume resources/uses, Auto consume resources/spell slots |
| Confirm Ammunition choice when rolling attack - shows attack roll configuration | Prompt before consuming ammunition |
| Require ammunition available to roll attack | Require ammunition for ranged attacks |
| Auto roll damage | Never/Always/Saving Throw Only/Damage Roll Needed |
| Remove chat card buttons after roll | Off/Attack Only/Damage Only/Attack and Damage/All Buttons |

## Workflow Tab

### Targeting

| Setting | Description |
|---------|-------------|
| Auto target on template draw | When placing a template auto-target tokens inside (None, Always, Always - Ignore Incapacitated/Dead, Always - Ignore Dead, Walls Block, Walls Block - Ignore Incapacitated/Dead, Walls Block - Ignore Dead, Use Walled Templates). Now uses a Hook for better compatibility with other modules (13.0.47). Supports multiple templates per item (13.0.43). |
| Auto target for radius/emanation spells/attacks | Auto-target for radius/emanation spells if target type is creature/enemy/ally (same options, without Use Walled Templates) |
| Require targets to be selected | Require tokens to be targeted before rolls (Never/In combat/Tokens in scene/Always) |
| Weapons attack single target | Weapons with no target specification can only attack one target |

### Target Confirmation

Target Confirmation displays a dialog before completing an item roll, allowing you to review and adjust your targets. The dialog shows each target with useful information like range, cover status, and flanking.

**Configuration:** Access via Configure Settings → Module Settings → midi-qol → "Target Confirmation" button.

**Enable Target Confirmation** - Master toggle for the feature.

**Always confirm targets** - If enabled, shows confirmation for every roll. If disabled, you can select specific conditions:

| Option | When Confirmation Shows |
|--------|------------------------|
| Confirm targets if none selected | You haven't selected any targets before using the item. Useful to ensure you don't accidentally roll without targeting, especially for attack spells or weapon strikes. |
| Confirm targets if rolled item has an attack | The item includes an attack roll (weapons, attack spells like Fire Bolt, etc.). Helps verify targets before committing to an attack action. |
| Confirm targets if rolled item has 'creature' target | Item's target type is set to "creature" in the item configuration. Catches spells like Hold Person that specifically target creatures. |
| Confirm targets if self is targeted | You have included yourself in the target selection. Prevents accidental self-targeting with harmful effects, or confirms intentional self-buffs. |
| Confirm targets if item has an AoE | Item uses an area of effect template (cone, sphere, cylinder, etc.). Allows review of all tokens caught in the template before applying effects. |
| Confirm targets if item has ranged AoE | Item has an AoE that originates at range (like Fireball) rather than emanating from the caster (like Spirit Guardians). Useful for positioning confirmation. |
| Confirm targets if any target is long range | Any selected target is beyond normal range, meaning the attack would be at disadvantage. The dialog shows "Long Range" status for affected targets. |
| Confirm targets if any target has cover | Any target has cover from the attacker's position. The dialog displays cover level (Half/Three-Quarters/Full) so you can reconsider or reposition. |
| Confirm targets if any target is an ally | Any selected target has friendly disposition relative to your token. Prevents accidentally hitting party members with damaging effects. |
| Confirm targets if targeting allies and hostiles | You've selected a mix of friendly and hostile tokens. Important for area effects where you might want to exclude allies or include specific enemies. |

**Dialog Position** - Use the 3x3 grid to choose where the confirmation dialog appears on screen (corners, edges, or center).

**Dialog Features:**
- Shows target name, image, and disposition (friendly/hostile)
- Displays range status (Normal/Long/Out of Range)
- Shows cover status (Half/Three-Quarters/Full/None)
- Shows flanking status if flanking rules enabled
- Shift-click tokens on canvas to add targets
- Right-click target in list to remove
- Click target image to ping its location on canvas
- Hover over target to highlight on canvas

### Specials

| Setting | Description |
|---------|-------------|
| Other Activity Default | What *Default* means in an activity's Other Activity field: Auto - roll a single matching activity (default; an attack with exactly one compatible activity rolls it) or None - roll nothing |
| Auto remove placed template on spell expiry | Auto remove placed template on spell expiry |
| Auto remove instantaneous templates | Remove instantaneous spell templates at the end of the item roll |
| Auto remove summoned creatures on item expiry/concentration removal (for dnd5e summons items) | Auto remove summoned creatures on item expiry/concentration removal |
| Auto apply item effects | Apply item active effects to targets if hit, failed save, or no save required (Don't auto apply effects/Apply effects do not show button/Apply Effects and remove button/Apply effects but leave button) |
| Auto undo transformations on effect/concentration expiry/removal | Auto revert target to original form on effect/concentration expiry |
| Apply Convenient Effects | Shown when Convenient Effects is installed. Apply Convenient Effects matching activity/item name (Only activity effects; Apply activity effects, if absent apply CE; Apply CE, if absent apply activity effects; Apply CE and activity effects). Requires Auto apply item effects |

### Hits

| Setting | Description |
|---------|-------------|
| DND5E Attack Result Visibility | dnd5e setting: Show results & target ACs/Show only results/Hide all |
| Color code Hit/Miss/Save Display | Hits/saves in green, misses/failed saves in red |
| Only highlight critical/fumble hits | Only highlight critical/fumble attack rolls, not normal hits/misses |
| Auto check if attack hits target | None/Check - all see result/Check - only GM sees results/Check - only GM sees anything. Damage rolls if one+ targets hit and auto roll damage enabled; if None, midi assumes the attack hits |
| Roll a separate attack per target | Roll a separate attack per target (an attack activity's *Attack Roll Per Target* overrides it). The use places its template, chooses its targets and spends its cost; each target then gets its own use and card, linked to the first card, which shows each target's hit or miss as its attack resolves. An attack activity's *Ammunition* (weapons that use ammunition) sets what this spends: one per attack roll (default), one per use, or one per target (a single roll against several targets then needs and spends one each). Later targets use the ammunition chosen for the first. A target's attack that can't be made (not enough ammunition) waits at its attack button; cancelling it or deleting its card skips the remaining targets |
| Walls block ranged attacks | No/Center Check/Levels Auto Cover/Alternative Token Cover/Simple Cover 5e. Only walls that block movement (total cover) block the attack: darkness and sight-only walls (curtains) don't, a window does. With a cover module, its total cover blocks the attack |
| Calculate Cover | None/dnd5e cover status only/Simple Cover 5e/Levels Auto Cover/Alternative Token Cover. AC bonus for targets in cover. Unless None, a target with total cover (dnd5e's Total Cover status, or the module's) can't be targeted by an activity that targets creatures directly (not an area template or emanation); *dnd5e cover status only* uses the status alone. An activity's *Ignore total cover* skips this |
| Vision test point height | Elevation tested for token visibility, for Foundry's rendering and midi's vision checks: Center (default) or Top |
| Height of Areas Placed at a Point | Where an area placed at a point within range is measured from: Floor of the level (default) or Caster's height (Template Origin Height). Areas that start from the caster always use the caster's height. Every area is kept between the floor and ceiling of its level; an area that follows a token is measured again as the token moves |
| Template Origin Height | Caster height that areas starting from the caster (and placed areas with Caster's height) are measured from: Caster's base (default)/Caster's top/Caster's eye level. An activity can override this in its Region settings |
| Occlude upper floor surfaces | Multi-level scenes: upper floor surfaces are transparent when viewed from a lower floor, even if the token is not directly underneath (default on) |
| Mark lower floors where creatures can't be seen | Per-player settings (Configure Settings › midi-qol), off by default. Scenes with levels: core draws a lower floor wherever an opening shows it but hides creatures standing there when a floor edge or wall blocks the line from your tokens' eyes; the squares where a medium creature would be hidden are marked, using core's own sight test. Style (tint, dim, hatch, outline, hatch and outline), colour and opacity are set per player |
| Show attack roll details | On by default. Icons beside an attack roll's total for its unusual parts (flanking, a target's granted attack bonus, an effect's attack bonus by the effect's image, exhaustion), green for a bonus and red for a penalty, and a tooltip on the total listing every term of the roll (ability, proficiency, roll bonus with the effects behind it, …) with advantage or disadvantage. The shown formula leaves the terms' labels out |

### Saves

| Setting | Description |
|---------|-------------|
| DND5E Challenge Visibility | dnd5e setting: which roll DCs players see and whether successes/failures are highlighted (Show all/Show only from other players/Hide all) |
| Auto check Saves | Off/Save - All see result only/Save - All see result + save total/Save - All see Result + Rolls/Save - only GM sees results + rolls/Save - only GM sees anything. If Off, midi assumes all targets failed. Supports multiple saves per activity (e.g., dex or con) — auto-selects the best modifier or prompts the player via dropdown. (Multiple saves added in 13.0.43) |
| Save summary style | With dnd5e's "Summarize chat cards" on, a card's saves are shown on the card: *midi saves section* (default) or *dnd5e summaries* (midi's section then lists only saves rolled through other modules) |
| Default saving throw multiplier | Damage multiplier on save (default 0.5) |
| Prompt Players to Roll Saves | How player saves are rolled (see below) |
| Prompt GM to Roll Saves (Unlinked) | How unlinked NPC saves are rolled (Chat Message/Auto/Auto roll and show roll dialog/Monks Token Bar/Flash Token Bar/Rippers Epic Rolls) |
| Prompt GM to Roll Saves (Linked) | How linked NPC saves are rolled (same options) |
| Timeout before rolling for players | Seconds before midi rolls the player's save for them |

**Who sees a save result:** a card's challenge (its DC and its NPC targets' results) belongs to the caster: under dnd5e's Challenge Visibility *Show only from other players* players see it on cards used by a player-owned caster (whoever clicked), never on an NPC's; the caster's owners always see it. *Auto check saves* then decides how much of an NPC's save players see (outcome, total, dice). Player characters, including player-owned NPCs, always show their roll as their save message does (blind and private rolls stay hidden); the outcome follows the settings. Target names are always shown.

**Prompt Players to Roll Saves Options:**
- **None (private roll)** / **None (public roll)** - midi rolls the save, shown privately (GM only) or publicly
- **Auto roll and show roll dialog** (public/private/self/blind roll) - midi rolls the save after showing the roll configuration dialog
- **Chat Message** - Players prompted via chat message button
- **Monks Token Bar** - Use Monks Token Bar (requires module)
- **Flash Token Bar** - Use the Flash Rolls 5e pop-up (requires module)
- **Rippers Epic Rolls** - Use Epic Rolls 5e (requires module)

### Damage

| Setting | Description |
|---------|-------------|
| Choose critical damage for Players | How critical hits calculate damage for player characters (DND5e Settings Only/Max Normal Damage/Max Critical Dice/Max All Dice/Double Rolled Damage/Explode all critical dice/etc.). (Migrated from module settings into the config panel in 13.0.43) |
| Choose critical damage for GM | How critical hits calculate damage for GM-controlled actors. (Migrated from module settings into the config panel in 13.0.43) |
| Auto apply damage to target | No/No + damage card/No + damage card + misses/Yes/Yes + damage card/Yes + damage card + misses/Yes(NPC) No(PC) + damage card |
| Show a player's damage card | Simpler damage card for players, shown only if the GM card is shown, not shown to the GM (Don't show/Show player results/Show player results + buttons/Show player and npc results/Show player and npc + buttons) |
| Display the player damage card if the rolled damage does not match the applied damage for some target | Show player damage card if rolled damage differs from applied damage |
| Apply Damage immunities | Apply target's damage immunity/vulnerability/resistance (Never/apply immunities/apply immunities + physical) |
| Immunity reduces damage to | Default 0 |
| Resistance reduces damage to | Default 0.5 |
| Vulnerability multiplies damage by | Default 2 |
| Single Damage Calculation | Calculate base, other and bonus damage in one pass; damage modification (dm) and midi damage reduction are shared across all of an activity's damage instead of applied per category (default on) |
| Damage Reduction Save Order | Order of save multiplier vs damage reduction calculation |
| Require 'Magical' property | Off: Non-weapons do magical damage/Non spells do non-magical damage/All Items do non-magical damage |

## Concentration Tab

With dnd5e concentration tracking disabled the tab shows only a notice; midi's concentration automation needs it.

| Setting | Description |
|---------|-------------|
| Force a concentration save when damage taken | Never/Chat Message Only (dnd5e default behaviour)/Chat Message + Auto Roll/Roll Concentration Item |
| Remove concentration on failed concentration save | Remove concentration on failed concentration save |
| Remove concentration when incapacitated status applied | Incapacitated, Dead, Unconscious, Petrified, Paralysed and Stunned remove concentration |
| Single Concentration Check | Single check for combined damage from attack + save + other/versatile |
| Temporary HP Concentration Check | Loss of temporary HP triggers concentration check (RAW: enabled) |
| Remove concentration when effects removed | Never/Check Effects/Check Effects and Templates: if all the spell's effects (and templates) are gone, remove concentration |

**Force a concentration save when damage taken Options:**
- **Never** - No concentration checks
- **Chat Message Only (dnd5e default behaviour)** - Display chat message with button
- **Chat Message + Auto Roll** - Display chat message and auto-roll the save
- **Roll Concentration Item** - Roll concentration as an item with Constitution save targeting the damaged actor at the correct DC

## Reactions Tab

| Setting | Description |
|---------|-------------|
| Check PLAYER reactions | Give attacked actor option to use reaction before adjudicating roll (On/On + Magic Items/off) |
| Check NPC/GM reactions | Check NPC/GM reactions (On/On + Magic Items/off) |
| Reaction check timeout | How long to wait before assuming no reaction taken (seconds) |
| Show Chat prompt for reactions | Show chat prompt for reactions |
| Show attack roll | What attack info to show (Attack Hits/d20 roll/Attack Roll Total/Attack Roll Total + Critical) |
| Allow any reaction spell to be used | Allow any reaction spell without checking slots/preparation |
| Enforce Reactions | Prompt when using reaction if already used this round (Do not check/Display status icon/Characters: prompt if used/All actors: prompt if used) |
| Enforce Bonus Actions | Prompt when using bonus action if already used this round (same options) |
| Record Attacks of Opportunity | Mark reaction used when attacking outside your turn (Do not check/Characters only/All actors) |

## Misc Tab

| Setting | Description |
|---------|-------------|
| Roll saves before damage (Experimental) | Calculate saves before damage rolls |
| Export/Import midi-qol settings to/from json file | Buttons to save or load all midi-qol settings |
| Activity Prefix | Prefix midi-qol activity names with Midi. Requires reload |
| Condition Editor | Show condition editor button on condition fields in activity sheets (default on) |
| Fill in missing rules text | When a midi sample item for content outside the SRD (no rules text of its own) is added to an actor, copy its text from the world's official D&D modules (Player's Handbook, Tasha's…), then the SRD, then the *Rules text compendium* (below); the item notes where the text came from (default on). The item sheet's *Fill in rules text* button and the TroubleShooter's Auto Fix (every item in the world) work whatever this is set to |
| Rules text compendium | An Item compendium of your own to take missing rules text from when the official modules and the SRD don't have it (default None). Items are matched by type and identifier, then by name. See [Rules text for sample items](#rules-text-for-sample-items) |
| Lowest User role for Item's properties | Lowest user role that can access an item's midi-qol properties tab. Requires reload |
| Add actor on use macro to sheet | Add actor on use macro field to sheet |
| Add item on use macro to sheet | Add item on use macro field to sheet |
| Show Item details in chat card | None/Card Only/Details: PC Only/Details: NPC + PC; Show Details chooses the item types |
| Display Item Properties | Display item properties in chat card |
| Condense Attack/Damage Rolls | Conserve chat log space with smaller attack/damage rolls |
| Add Item/Activity Buttons | Add Info/Attack/Damage buttons to items and activities on character sheets. (Added in 13.0.40) |
| Add extra buttons to merge card | Add advantage/disadvantage and critical/no critical buttons to the item card |
| Collapsible Targets | Make target list collapsible in chat (default: false since 13.0.39) |
| Display Confirm Roll Button | Pause after rolling attack/damage for confirmation (No confirmation/Only GM can confirm/GM and Player can confirm) |
| Autocomplete workflow if required | Workflows rolled before completion are marked complete; no extra rolls are performed (default: true since 13.0.39) |
| Colored Border Messages | Chat messages have colored borders/text in the player character's color (None/Borders Only/Border + Name Text/Border + Name Background). (Migrated from module settings into the config panel in 13.0.43) |
| Move roll formula to tooltip | default tooltip/Formula -> tooltip/Advantage Attribution/Formula -> tooltip + adv attribution |
| Show Fast Forward | Show fast-forward indicator on attack/damage buttons |
| Chat cards use token name | Chat card titles and target names use token name not actor name |
| Hide NPC names | Name players see for creatures with no player owner, on chat cards and the damage tray. Blank shows the real name. Hide NPC Names, when active, decides instead |
| Use Actor portrait in chat cards | Use actor portrait instead of token image for characters |
| Enable midi-qol custom sounds | Override system sounds; configure them with "Configure Midi Custom Sounds" (see [Custom Sounds](#custom-sounds)) |

Roll statistics are the **Midi Roll Statistics** module's (see [Roll Statistics](#roll-statistics)); midi-qol has no setting for them.

### Rules text for sample items

Midi's sample items include automations for content that isn't in the SRD (Vow of Enmity, Metamagic Adept, Arcane Ward, …). Midi can't ship their rules text, so their description holds only midi's automation notes and a line saying the rules text is missing. When such an item is added to an actor, midi fills the description in from content you already have in your world.

**Where the text comes from**, in this order:
1. Your official D&D modules: the Player's Handbook, Tasha's Cauldron of Everything and the others (modules whose id starts with `dnd-`).
2. The dnd5e system's own compendiums (the SRD).
3. The *Rules text compendium* you choose on the Misc tab, for anything the first two don't have.

**How an item is matched:**
- The same item type (spell, feat, …) and the same identifier (`system.identifier`, shown on the item sheet's details as *Identifier*, for example `vow-of-enmity`; a blank identifier counts as the one dnd5e makes from the item's name). An item for the same rules version (2014 or 2024) is preferred; one for the other version is used if nothing else matches, and the item's notes say so.
- Otherwise, the same item type and the same name, ignoring case; the notes say it was matched by name.

The matching item's description replaces the placeholder, midi's automation notes are kept after it, and a line says which compendium the text came from (with a link to the entry).

**Setting up a rules text compendium.** Use one when you own the rules text in some other form: your own homebrew copies, a purchased module that isn't one of the official D&D modules, or text you type in yourself.
1. In the Compendium Packs sidebar, create a compendium of type **Item** (or use an existing Item compendium, in your world or in a module).
2. Add an item for each sample item you want filled: drag it in from wherever you have it, or create it. Set its entries as in the table below.
3. On midi's config panel, Misc tab, choose the compendium in *Rules text compendium*.

What each entry in the compendium needs:

| Field | Required | What to set |
|---|---|---|
| Item type | Yes | The same type as the midi sample item: Feature for Metamagic Adept, Equipment for Dragonhide Belt, and so on. An entry of another type is never matched. |
| Identifier (`system.identifier`, item sheet: Details tab, *Identifier*) | Yes | The same identifier as the midi sample item (for example `metamagic-adept`). Left blank, the field shows, greyed, the identifier dnd5e makes from the item's name, and midi matches on that: an entry named exactly like the sample item ("Metamagic Adept") needs nothing typed here. dnd5e lowercases the name, drops brackets and punctuation and joins the words with hyphens, so "Detect Magic (Vision)" gives `detect-magic-vision`. Type one in when the names differ. |
| Name | No | Any name, if the identifier is typed in. With a blank identifier, the name makes the identifier, so it must match the sample item's name. As a last resort an entry with the same name (case doesn't matter) is used even when the identifiers differ; the item's notes then say it was matched by name. |
| Description (`system.description.value`, item sheet: Description tab) | Yes | The full rules text, as you want it shown on the item. An entry with an empty description is skipped. |
| Rules version (`system.source.rules`, item sheet: Description tab, *Source*, the cog button (*Configure Source*) → *Rules*) | No | 2014 or 2024. When set on both, an entry for the sample item's version is preferred; one for the other version is still used if nothing else matches, and the notes say so. |

Nothing else on the entry is used: only its description is copied. The sample item keeps its own activities, effects, macros and other data.

**When it happens:**
- Automatically, when a sample item without its rules text is added to an actor, while *Fill in missing rules text* (Misc tab, on by default) is on.
- For an item already on an actor or in the Items directory: the *Fill in rules text* button in the item sheet's header.
- For every item in the world at once: the TroubleShooter's Auto Fix, which also lists the items no source had text for.
- From a macro: `await MidiQOL.fillRulesText(item)`.

An item that already has its rules text is never changed. Turn *Fill in missing rules text* off if another module fills the text in; the button and the Auto Fix still work.

## Mechanics Tab

| Setting | Description |
|---------|-------------|
| Enforce death saves | A character at 0 HP that takes damage suffers a death save failure, two from a critical hit, three if the damage equals or exceeds its hit point maximum. Massive damage: a character dropped to 0 HP dies outright (three failures and Dead) when the damage left over equals or exceeds its hit point maximum. Characters only; not with the Vitality Item, which takes the overflow. Undo on the damage card reverses it |
| Add effect when hp falls below % | Add the selected status (as icon or overlay) when HP falls to or below this % of max (0 disables) |
| Add effect when HP = 0 | Status for Player Controlled and GM Controlled actors at 0 HP (Do Not Update/Add effect as overlay/Add effect as icon) |
| Mark defeated in combat tracker | Separate checkboxes for player and GM controlled tokens |
| Which ability checks are rolled blind | Which ability checks are rolled blind |
| Which ability saves are rolled blind | Which saves (including death saves) are rolled blind |
| Which skill checks are rolled blind | Which skill checks are rolled blind |
| Blind roll display | How rolls forced blind by the settings above appear to players: Hidden (players see nothing) (default) or Obscured (card shown, result ??) |
| Expire 1Hit/1Attack/1Action on roll | Expire 1Hit/1Attack/1Action on roll, don't wait for damage |
| Wait for damage application | Wait for damage application before continuing workflow |
| Require no shield equipped for two-handed/off-hand attacks | Enforce two-handed weapon rules |
| Distance measurement method | How distances are measured between tokens: Default (Foundry Core) (center-to-center), Grid Square Centers (default; center of all covered grid squares), or Token Perimeters (shortest distance between token boundary polygons). (Added in 13.0.45) |
| Gridless Grid | Use the square grid for all distance calculations in gridless scenes |
| Fudge factor | Subtracted from measured distances when checking range, on every grid type. Edge-to-edge token distances never drop below one grid unit. In grid units (ft/m) |
| Include height difference in distance calculations | Include height difference in distance calculations |
| Mounted creatures use their mount's space | On by default. A rider's range and reach, and distances to it, are measured from its mount's space, with every distance measurement method. Riders are marked by Rideable (familiars included; grappled tokens and riders of a mount that lets them move within it keep their own space) or by `flags.midi-qol.mount` on the rider's token (the mount's token id). Cover is unchanged: a cover module checks the rider's own token (Simple Cover 5e gives no cover from the rider's own mount) |
| Constrain Template Placement | Anchor cone/ray templates with range Self/None to the caster's token border, and keep all templates within the activity's range during preview. (Renamed from "Anchor Ray/Cone Templates" in 13.0.45) |
| Template Grid Snapping | Full Grid (default) snaps to grid vertices only; Half Grid to centres, vertices, corners and side midpoints. (Added in 13.0.47) |
| Show before and after optional bonus chat card | Show the roll before and after an optional bonus. For a roll made for a use card (attack, damage, a target's save or check, AC) it is a one-line note beside that roll naming the bonus and the totals (click a total for its dice); a save's shows each viewer as much as that target's save row (expandable totals, plain totals, the bonus's name alone, or nothing). Otherwise a chat message with both rolls |
| Auto reroll initiative | Reroll initiative for all combatants at start of new round. Can break round/turn effect expiry |
| Support undoing item rolls | Store undo data for all item/activity rolls. Undo via `MidiQOL.undoMostRecentWorkflow()` |
| Undo Chat Cards Color | Delete removes the chat card on undo; otherwise undone cards are recoloured |
| Activation Cost Automation | Short/long rest, encounter start and turn start/end activation costs (No Automation/No Chat, Default dnd5e behavior, Auto trigger self targeted activities) |

## Rules Tab

On dnd5e 6 midi's advantage and disadvantage sources (flanking, unseen/invisible, hidden, nearby foe, range) count alongside dnd5e's roll mode fields and advantage rules, and dnd5e decides the result.

The tab starts with *Rules always applied*, which apply whether or not *Optional Game Rules* is on:

| Setting | Description |
|---------|-------------|
| When an Incapacitated actor takes an action, MidiQOL should | Allow it/Enforce no actions/Post a warning only |
| Check weapon range when attacking | Do not check range/target range > long range: fail (default)/target range > long range: disadvantage |
| Targets you can see | For activities with *Targets you can see* set on their Targeting tab: Do not check/Unseen targets can't be targeted (default)/Post a warning only. Visibility follows *Force vision when checking* |
| Force vision when checking | Behave as if all tokens have vision enabled when checking; unchecked, tokens without vision see everything |

| Setting | Description |
|---------|-------------|
| Check Flanking | Check if you and allies flank opponent. Options: none, Advantage Only, Midi Flanking effect, Midi Flanked effect, Midi Flanked + no conga line, or Convenient Effects variants (if installed). Supports hex grids |
| Flanking Bonus Type | What benefit flanking gives: Advantage (default) or +1 to +5 added to the attack roll (labelled Flanking or Flanked). Flanking applies to melee attacks against a single target; with *Roll a separate attack per target* each roll counts |
| Flanking requires target can sense flanker | An ally only counts as a flanker if the target can sense them |
| Show Flanking Positions | Highlight grid cells where an ally would create flanking against your current target |
| Unseen/Invisible attackers have advantage/disadvantage on attacks | Do not apply/RAW (2014)/RAW (2024)/Use Token Vision. The 2024 mode (the default) checks visibility rather than the invisible condition. (2024 mode added in 13.0.43) |
| Hidden attackers have adv/disadv on attacks | Do not apply/Hiding is Invisible to whoever doesn't perceive it (default)/As above, and a passive Perception at least the hide's DC perceives it (house rule)/Perceptive |
| Apply condition rules | The condition rules dnd5e doesn't apply (see Optional Rules › Condition Rules). Off by default |
| Ranged attacks when a foe is closer than this have disadvantage. 0 disables | Distance in grid units (default 5) |
| (House rule) Enabling this means that only the most effective Damage Reduction will apply. Off means DR accumulates | Max DR value |
| (House Rule) Critical/Fumble always succeed/fail for saving throws | Natural 20/1 always succeed/fail on saves |
| (House Rule) Critical Roll Margin | Attack rolls this much above AC are critical (-1 disables) |
| (House Rule) Allow normal critical rolls | A roll above the critical threshold still crits even if the margin is not met |
| (House Rule) Ranged Attacks at foes near allies have disadvantage | Applies to targets with an ally within 5 ft, smaller than this size (w*h); 0 disables |
| Active Defence | Players roll defence instead of GM rolling attack |
| Active Defence Modifier | Modifier for DC and roll calculation (suggest 12, 10, or 0) |
| Show Active Defence DC | Show active defence DC in chat card |
| Default display for active defence rolls | Roll visibility mode for active defence |
| Enable Challenge Mode Armor Class | Alternative armor class rules (No Challenge Mode Armor/Challenge Mode Armor (Base)/Challenge Mode Armor (Scaled)/Challenge Mode Armor (Scaled No AR)) |
| (House Rule) Vitality Item | Name of a feature item on the actor to track vitality (overflow damage at 0 HP reduces vitality). Item uses.max = max vitality, uses.spent = vitality lost |
| Vitality Exhausted Condition | Condition to apply when vitality reaches 0 (default: Dead) |
| Vitality Death Requires | When actor is dead: "Vitality of 0" or "Vitality of 0 AND HP of 0" |

## Custom Sounds

Midi-QOL provides a flexible system for playing sounds during workflow events. Enable with "Enable midi-qol custom sounds" on the Misc settings tab. Many of the supporting modules that provide visual effects also apply sound effects, so if using those you will not want midi custom sounds.

### Getting Started

1. Enable "Enable midi-qol custom sounds" in Midi-QOL Misc settings
2. Open the Sound Configuration panel with "Configure Midi Custom Sounds" (Configure Settings → midi-qol)
3. Go to the "Quick Settings" tab and click "Create Sample Playlist" to create the "Midi Item Tracks" playlist
4. Choose a preset configuration: Basic, Detailed, or Full
5. Switch to the "Sounds" tab to customize individual sound mappings

### Sound Configuration Panel

The configuration panel has two tabs:

**Quick Tab** - Fast setup options:
| Button | Action |
|--------|--------|
| Create Sample Playlist | Creates "Midi Item Tracks" playlist with included sound files |
| Basic Settings | Loads minimal sound configuration |
| Detailed Settings | Loads expanded configuration with consumable differentiation |
| Full Settings | Loads complete configuration with all triggers per item type |

**Sounds Tab** - Detailed configuration table with columns:
| Column | Description |
|--------|-------------|
| Char Type | Actor type filter: `Any`, `NPC`, or `Character` |
| Item Type | Item category: `All`, `Weapon`, `Spell`, `Consumable`, `Feat`, `Tool`, etc. |
| Sub Type | Specific subtype (weapon type, spell school, consumable type, or `Any`) |
| Event | The trigger event (see Sound Triggers below) |
| Playlist | Foundry playlist containing the sound |
| Sound | Specific sound from playlist, or `random` for random selection |

Use the **Add Row** button to create new mappings and the trash icon to delete rows. Click **Save Changes** to apply.

### Sound Triggers

Sounds can be configured for these workflow events:

| Trigger | When Played |
|---------|-------------|
| `itemRoll` | When an item is used/rolled |
| `attack` | When an attack roll is made (generic) |
| `damage` | When a damage roll is made (generic) |
| `critical` | When an attack is a critical hit |
| `fumble` | When an attack is a fumble |
| `hit` | When an attack hits (non-critical) |
| `miss` | When an attack misses |

**Action Type Triggers** (played during the attack roll, so only for activities with an attack; the activity's action type):

| Trigger | Action Type |
|---------|-------------|
| `mwak` | Melee Weapon Attack |
| `rwak` | Ranged Weapon Attack |
| `msak` | Melee Spell Attack |
| `rsak` | Ranged Spell Attack |

**Damage Type Triggers** (played during damage roll based on damage type):

`acid`, `bludgeoning`, `cold`, `fire`, `force`, `lightning`, `necrotic`, `piercing`, `poison`, `psychic`, `radiant`, `slashing`, `thunder`

### Sound Lookup Hierarchy

When a sound is needed, midi-qol searches in this order (first match wins):

1. **Actor Type** → **Weapon Base Type** → **Trigger**
   - e.g., `character.weapon.longsword.mwak`
2. **Actor Type** → **Item Type.Subtype** → **Trigger**
   - e.g., `character.spell.evocation.rsak`
3. **Actor Type** → **Item Type.any** → **Trigger**
   - e.g., `character.weapon.any.attack`
4. **Actor Type** → **all.any** → **Trigger**
   - e.g., `character.all.any.damage`
5. **any** → (repeat above with "any" as actor type)

**Actor Types:** `any`, `npc`, `character`

**Item Types and Subtypes:**
| Item Type | Subtypes |
|-----------|----------|
| `weapon` | `simpleM`, `simpleR`, `martialM`, `martialR`, or specific base types (longsword, shortbow, etc.) |
| `spell` | School abbreviations: `abj`, `con`, `div`, `enc`, `evo`, `ill`, `nec`, `trs` |
| `consumable` | `ammo`, `food`, `poison`, `potion`, `rod`, `scroll`, `trinket`, `wand` |
| `tool` | Tool type values |
| `feat` | `any` |
| `all` | `any` (matches everything) |

### Preset Configurations

| Preset | Description |
|--------|-------------|
| **Basic** | Essential sounds: dice for rolls, swing/bowshot/spell for action types, drink for consumables |
| **Detailed** | Basic + more consumable differentiation (rod, scroll, wand use spell sound) |
| **Full** | Detailed + all damage types configured, hit/miss events, all action types per item type |

### Sound Specification

Each sound mapping specifies:
- **Playlist Name**: The Foundry playlist containing the sound
- **Sound Name**: The specific sound within the playlist, or `"random"` to play a random sound from the playlist

### Included Sounds

The "Midi Item Tracks" sample playlist includes:

| Sound | Use Case |
|-------|----------|
| `dice` | Generic roll sound |
| `swing` | Melee weapon attacks |
| `bowshot` | Ranged weapon attacks |
| `spell` | Spell casting |
| `drink` | Potions/consumables |
| `use` | Generic item use |
| `success-drums` | Critical hits |
| `good-results` | Successful outcomes |
| `fail1`, `fail2`, `fail3` | Fumbles/failures |

### Example Configuration

To have longbows play a custom sound while other ranged weapons use the default:

```
Actor Type: any
  weapon:
    longbow:
      rwak: { playlistName: "My Sounds", soundName: "longbow-twang" }
    any:
      rwak: { playlistName: "Midi Item Tracks", soundName: "bowshot" }
```

---

# Rules

midi-next's biggest change: much automation that needed a macro can now be a **rule**, a few lines of data that midi runs
itself. A rule says *when* something happens (`on`), *whose* event it is (`who`), *whether* it applies (`if`) and
*what* midi does (`do`). The entry editor shows rules as sentences ("When the bearer is hit, if the attacker applied
this, deal 1d6 necrotic damage to the target"), as a form, and as JSON. The JSON is short enough that the examples
here use it: it is what you paste into a rule.

The full guide, with many more worked examples, every event, action and condition name, offers, costs and limits:
[Rules](https://github.com/tposney/midi-qol/wiki/midi-next-Rules). Bringing on-use macros across: [From on-use macros to rules](/docs/OnUseToRules-2026-12-04.md).

## Where rules live

A rule belongs to a document, and hears that document's events. Before midi-next automation hung off an item's use;
now each of these can carry rules of its own:

| Home | Hears by default | Example |
|---|---|---|
| **Activity** (its Rules tab) | uses of the activity | a save made at advantage by Large targets |
| **Item** (sheet header menu → Rules) | uses of the item; with `who: { "is": "self" }` every use its owner makes | Dragon Slayer's extra damage; Blessed Healer |
| **Effect** (its Midi QOL settings) | events of the creature it is on, wherever it is applied | Hex on the hexed creature; Sanctuary's ward; Regeneration |
| **Enchantment** | the enchanted item's uses, while it lasts | a spell that enchants a weapon |
| **Actor** (`flags.midi-qol.entries`, set by a module or script) | the creature's own events | creature-wide behaviour |
| **World object** (Midi QOL World) | the creature acting on it | a lever that opens a door, a chest's trap, an inscription |
| **Overlay / registered rule** | items matched by identifier, with nothing written to them | Midi QOL Content's overlays for SRD items |

## Worked examples

A weapon that deals more damage to dragons (on the item):

```json
{ "id": "dragon-slayer", "on": "use.target.hit", "if": "isA(target, 'dragon')",
  "do": [{ "type": "damage", "formula": "3d6", "to": "target" }] }
```

Hex (on the effect Hex applies to its target): the caster's hits deal 1d6 necrotic, and the curse ends when the target
drops to 0 hit points so the caster can move it.

```json
[
  { "id": "hex.damage", "on": "hit", "if": "source.actor?.uuid === origin.actor?.uuid",
    "do": [{ "type": "damage", "formula": "1d6", "damageType": "necrotic", "to": "target" }] },
  { "id": "hex.drop", "on": "droppedToZero", "do": [{ "type": "end" }] }
]
```

Spirit Guardians (on the casting activity): the area's save when a creature enters it or ends its turn there.

```json
[
  { "id": "area-1", "on": "area.entered", "do": [{ "type": "use", "activity": "spirit-guardians-save" }] },
  { "id": "area-2", "on": "area.turnEnd", "do": [{ "type": "use", "activity": "spirit-guardians-save" }] }
]
```

A Troll's Regeneration (on its effect): heals at the start of its turn unless fire or acid damaged it since its last
turn started.

```json
{ "id": "regeneration", "on": "turnStart",
  "if": "attributes.hp.value < attributes.hp.effectiveMax && !((takenSinceTurn.fire ?? 0) > 0 || (takenSinceTurn.acid ?? 0) > 0)",
  "do": [{ "type": "use", "activity": "5cGvjZJIJVicjJ3d", "to": "self" }] }
```

Song of Defense (on the item): a reaction that reduces damage the bearer is about to take, while Bladesong is up.

```json
{ "id": "song", "on": "damaging", "offer": "reaction", "activity": "mqeSongDefense00",
  "if": "self.actor.appliedEffects.some(e => e.name === 'Bladesong')",
  "do": [{ "type": "damageChange", "stage": "flatReduction", "amount": "-5" }] }
```

Quickened Spell (an overlay on the feature): a checkbox in the casting dialog, paid in sorcery points.

```json
{ "id": "quickened", "who": { "is": "self" }, "offer": "casting", "group": "metamagic",
  "cost": { "amount": 2, "from": ["metamagic-adept", "font-of-magic"] },
  "on": "use.configure", "if": "tags.use.kind === 'spell' && tags.use.activation === 'action'",
  "do": [{ "type": "change", "activation": "bonus" }] }
```

## What rules can do

- **Events**: a use's steps (`use.configure`, `use.hit`, `use.target.saveFailed`, `use.end`...), what happens to the
  bearer (`targeted`, `hit`, `damaging`, `damaged`, `healing`, `droppedToZero`, `gainsCondition`...), what it does
  (`attacks`, `casts`, rolls), turns and rounds, movement (`entersReach`, `moved`), areas (`area.entered`,
  `area.turnEnd`), and actions offered on the bearer's turn (`action`).
- **Actions**: damage and healing, saves and checks with `then`/`else`, using another activity, applying and removing
  effects, ending the effect, advantage and other roll modifiers, bonuses and rerolls, changing damage about to be
  taken, changing the use (range, activation, damage type), retargeting, moving creatures, counters, tables, and
  `macro` for anything else.
- **Conditions** read the creature that has the rule (`self`), the actor (`source`), the target, whoever applied the
  effect (`origin`), the event, facts about the use (`tags.use.*`), damage taken (`taken.<type>`,
  `takenSinceTurn.<type>`) and choices made.
- **Offers and limits**: ask the player, spend a reaction, a toggle on the sheet, a checkbox when casting; once per
  turn, round, use, effect or day; a cost in uses or resources; one of a group per use.

---

# Features Guide

## Midi Properties Tab (Activities)

When midi-qol is installed, each activity on an item gains a "Midi" tab with additional configuration options. These settings override global midi-qol settings for that specific activity.

### Use Conditions

| Field | Description |
|-------|-------------|
| **Use Condition** | A roll expression that must evaluate to true for the activity to proceed. If false, the roll is blocked. Useful for conditional abilities (e.g., `raceOrType === "undead"`). |
| **Use Condition Reason** | Message displayed to the user when the use condition fails, explaining why the activity cannot be used. |
| **Active Effect Condition** | Condition that must be true for active effects to be applied to targets. Allows selective effect application. |
| **Choose Effects** | When enabled, presents a dialog to select which of the item's active effects to apply (useful for items with multiple optional effects). |
| **Toggle Effect** | If the target already has the effect, remove it instead of reapplying. Creates on/off toggle behavior for buffs. |
| **No Concentration Save** | Damage from this activity does not trigger concentration saving throws. Useful for environmental or secondary damage effects. |
| **Skip Concentration Check** | When the activity consumes HP (via consumption targets), skip the concentration check that would normally be triggered by the HP loss. Only appears when the activity has HP consumption configured. |

### Roll Behavior

| Field | Description |
|-------|-------------|
| **Roll Mode** | Override the chat message visibility (Public/GM Only/Blind/Self). "Default" uses the global setting. |
| **Remove Chat Buttons** | Which buttons to remove from the chat card: Off/Attack Only/Damage Only/Attack and Damage/All Buttons. Useful for streamlining automated activities. |
| **Display Activity Name** | Show the activity name in the chat card header (useful when items have multiple activities). |
| **Identifier** | A custom identifier string for the activity, used by macros and automation to reference specific activities. |
| **Auto Consume** | Automatically consume resources (spell slots, item uses, etc.) without prompting. |
| **Force Consume Dialog** | Override: Always show the configuration dialog for consumption choices. Options: Default/Never/Always. |
| **Force Roll Config** | Override: Always show the attack/roll configuration dialog. Options: Default/Never/Always. |
| **Force Damage Config** | Override: Always show the damage configuration dialog. Options: Default/Never/Always. |
| **Target Confirmation** | Override target confirmation behavior for this activity. Options: Default/Never/Always. |

### Area of Effect (AoE) Options

These fields appear only for activities with area targets (templates):

| Field | Description |
|-------|-------------|
| **AoE Target Type** | Which tokens the template targets, relative to the caster: Any/Ally/Not Ally/Enemy/Not Enemy/Neutral/Not Neutral/Hostile/Not Hostile/Friendly/Not Friendly. |
| **Target on Template Draw** | When to auto-target tokens in the template: Default/None/Always/Walls Block (each with Ignore Incapacitated/Ignore Dead variants)/Walled Templates. |

### Region Behaviour (AoE)

An activity with a template can attach a **Midi Region Activity** behaviour to the region it places (activity sheet, *Region Behaviour* section). The region then runs activities or effects as creatures interact with it, as spells such as Spirit Guardians, Moonbeam and Cloudkill need. A creature with dnd5e's antimagic status is unaffected by a magical area's rules.

| Field | Description |
|-------|-------------|
| **Enable Region Behaviour** | Attach the behaviour to the placed region. |
| **Region Rules** | Each rule pairs a trigger (*Token Enters*, *Token Exits*, *Turn Start*, *Turn End*) with an action (*Use Activity*, *Apply Effect*, *Remove Effect*) and the activity or effect it uses. |
| **Once Per Turn** | Each activity triggers at most once per turn for each creature, whether by entering or at turn start/end. |
| **Entry On Activation** | Creatures already inside count as entering when the region is created or the behaviour enabled. Turn it off when the casting activity already affects them (e.g. a save on cast). |
| **Move Each Turn** / **Move Direction** / **Move On** | In combat, the region moves this far at the start or end of the caster's turn: away from the caster, or in a direction the caster's owner picks. Creatures it passes over or lands on enter it. 0 never moves. |
| **Disposition Filter** / **Exclude Source Token** | Which creatures the rules affect, relative to the caster. |
| **Attach Region To** | Keep the region on a token (the caster or a target) as it moves. |
| **Template Origin Height** | Where the template is measured from: the floor of the level, or a caster height; *Default* follows the *Height of Areas Placed at a Point* and *Template Origin Height* optional rules. |
| **Wall Restriction** / **Region Visibility** | The region's edge restriction and when it is shown. |

A spell whose effect comes only from its region (Moonbeam, Cloudkill) can use a utility activity to place the region and let the region's rules make the saves, including for creatures inside when it is cast.

### Damage Options

These fields appear only for activities that deal damage:

| Field | Description |
|-------|-------------|
| **Ignore Full Cover** | Targets with total cover can still be targeted and walls don't block the attack; spells ignore all cover, other activities treat total cover as three-quarters cover. |
| **Ignore Damage Traits** | Per damage type (or all types): ignore the target's Immunity, Resistance, Vulnerability, Absorption or Modification, or *Downgrade Immunity* (immunity treated as resistance). |
| **Magic Damage** | Treat damage as magical for overcoming resistance to non-magical damage. |

### Other Options

| Field | Description |
|-------|-------------|
| **Apply Convenient Effects** | Auto-apply Convenient Effects matching the activity name (or item name if no match). Requires the Convenient Effects module. |
| **Automation Only** | Mark the activity as internal/hidden - not intended for manual use from the character sheet. Useful for triggered or secondary activities. |
| **Other Activity Compatible** | Allow this activity to be used as an "Other Activity" by another activity (for bonus damage, etc.). |
| **Use Other Activity** / **Override action type** | The activity used for this one's "other" damage, and whether it takes this activity's action type. |
| **Magic Effect** | (Save activities) Saves against it are saves against magic (Magic Resistance). |
| **Friendly Save** | (Save and check activities) Roll save/Friends Succeed/Friends Fail for the caster's allies. |
| **Friendly Summons** | (Summon activities) The summoned token takes the caster's disposition. |
| **Targets you can see** | On dnd5e's *Targeting* tab (*Midi Targeting*): the activity can only be used on targets its token can see ("a creature you can see"). Enforced by the Rules tab setting *Targets you can see*. |

### Triggered Activities

Configure an activity to automatically trigger another activity on the same item:

| Field | Description |
|-------|-------------|
| **Trigger Activity** | Select another activity on this item to execute after this one completes. |
| **Trigger Condition** | Condition that must be true for the triggered activity to run, evaluated with the workflow's data (e.g., `workflow.hitTargets.count > 0` to only trigger on a hit). |
| **Trigger Targets** | Target item owner/Same targets/Hit targets/Missed targets/Target failed saves/Target successful saves/Generate new targets. |
| **Roll As** | Roll the activity as if owned by: Item Owner/First target/First hit target/First missed target/First saved target/First failed save target. |
| **Consume Resources** | Consume uses/slots when the triggered activity runs. |
| **Show Configure Dialog** | Show the configuration/consume dialog when the triggered activity runs. |

### Follow-up Buttons

An optional extra a creature may use after one of its item's activities (bonus damage once per rest after a hit, a rider after a failed save) is offered as a button on that activity's card instead of a prompt: the workflow finishes as usual and the button can be used or ignored.

| Field | Description |
|-------|-------------|
| **Follow-up Button** | When another of this item's activities is used, offer this activity as a button on its card. |
| **Follow-up Targets** | Who it runs at: by default the creatures an attack hit, else all the targets; or the user, all targets, hit, missed, failed or successful saves. It isn't offered when that is no one after a use that had targets (an attack that missed); after a use with no targets it is offered at no one. |
| **Follow-up Condition** | Offer it only when this condition is true, evaluated as the use finishes (the first of the Follow-up Targets is the target). |

The button is shown to the attacker's owners and the GM, greyed out when the activity's uses (its own or its item's) are spent. Clicking runs the activity at its targets, as a critical if the use was one, spends its uses and links its card under the first; the button then goes. Automations can offer any activity, e.g. after checking that an attack qualifies, with `MidiQOL.addFollowUp(workflow, activity, { label, targets })` (from `midi-qol.RollComplete` or a later workflow event; `targets` defaults as Follow-up Targets does; returns false if the card is gone or the activity is already offered).

### Over Time Effects (Activity Tab)

For activities that repeat on subsequent turns (like ongoing damage, regeneration, or repeated saves). Marking an activity *Is Over Time* does not run it by itself: an effect must name it with the change `flags.midi-qol.ActivityOverTime` (Override), value the activity's identifier (shown on its Midi tab) or its UUID. While a creature has that effect, midi-qol uses the activity at the chosen point of that creature's turn. The *Regeneration (activity over time)* sample item shows the setup.

| Field | Description |
|-------|-------------|
| **Is Over Time** | Enable over-time processing for this activity. When enabled, additional options appear. |
| **Turn Choice** | When the effect triggers: **Start of Turn** or **End of Turn**. |
| **Save Removes** | If checked, a successful save removes the entire effect (not just prevents this turn's damage). |
| **Roll As** | Who rolls the activity: the Effect Token or the Source Token. |
| **Pre activity remove condition** | Tested before the activity is rolled; if true the effect is removed. |
| **Post activity remove condition** | Tested after the activity is rolled; if true the effect is removed. |

**Common Use Cases:**
- **Ongoing Damage**: Apply damage each turn (burning, poison, bleeding)
- **Regeneration**: Heal HP at start/end of turn
- **Repeated Saves**: Allow saves to end conditions (Hold Person, Paralysis)
- **Condition Removal**: Remove effects when conditions are met (e.g., effect ends when target takes damage)

**Example - Burning (End of Turn, Save Ends):**
1. Create a Save activity with damage and appropriate save DC
2. Enable "Is Over Time" and set "Turn Choice" to "End of Turn"
3. Check "Save Removes" so a successful save ends the burning
4. On the activity that sets the target alight, apply an effect with the change `flags.midi-qol.ActivityOverTime` = the save activity's identifier

**Example - Regeneration (Start of Turn):**
1. Create a Heal activity with healing formula
2. Enable "Is Over Time" and set "Turn Choice" to "Start of Turn"
3. Give the item a transfer effect with the change `flags.midi-qol.ActivityOverTime` = the heal activity's identifier

**Example - Remove on Damage Taken:**
1. Set *Pre activity remove condition* (checked before the activity runs) or *Post activity remove condition* (checked after) to e.g. `@attributes.hp.value < @attributes.hp.max`

### Activity Macro

The pencil button opens a macro editor for the activity. This macro runs during the workflow with access to workflow data, allowing custom automation logic.

## Teleport Activity

On dnd5e 6, midi runs dnd5e's Teleport activity as a workflow (targets, on-use macros, effects, concentration) and adds:

| Field | Description |
|-------|-------------|
| **Who Teleports** | *Controlled Tokens* (dnd5e's default), *Caster*, *Caster and Targets* (each target lands within 5 ft of the caster's destination) *Targets* (each placed within the teleport distance of the caster) or *Swap Caster and Target* (the caster and the first target, within the teleport distance, trade places). To move only creatures that fail a save, trigger the teleport from a save activity. |
| **Teleport** | *From the Card's Button* (dnd5e's) or *During the Use*: planned in the workflow after its effects and damage, before RollComplete; dismissing it leaves the button. A made teleport hides the card's Teleport button. |
| **Destination Must Be Seen** | The caster must be able to see each destination (Misty Step). |
| **Blocked Destination** | *Refuse*: an occupied space, a wall or (with *Destination Must Be Seen*) a space the caster can't see is refused and you pick again. *Fail*: the teleport fails for everyone and the item's damage activity is used on the travellers (Dimension Door). |

The caster plans their own move; you place the others, and the GM moves tokens you don't own. Square and hex grids are checked by grid space; gridless scenes by the tokens' bounds. A teleport used as a reaction pauses the reaction timeout while it is placed. `completeActivityUse` takes `midiOptions.teleport`: `{ destinations: { [tokenUuid]: { x, y, elevation } } }` (moves there without planning or picking, checked as picks are) or `"button"` (leaves a *During the Use* teleport to the button). On-use macro passes `preTeleport` (can cancel or change who moves) and `postTeleport`, and hooks `midi-qol.preTeleport` / `midi-qol.postTeleport`, fire around it.

## Concentration Automation

Uses dnd5e's concentration tracking (it must be enabled). The Concentration tab sets:

| Setting | Description |
|---------|-------------|
| Force a concentration save when damage taken | Never/Chat Message Only/Chat + Auto Roll/Roll Concentration Item |
| Remove concentration on failed save | End concentration when the save fails |
| Remove when incapacitated status applied | End concentration when the actor is incapacitated |
| Single Concentration Check | One check for several damage instances in a workflow |
| Temporary HP Concentration Check | Damage absorbed by temporary HP still forces a check |
| Remove concentration when effects removed | Never/Effects/Effects and Templates: end concentration when its effects (and templates) are gone |

Effects and templates that depend on the concentration are removed when it ends.

## Reactions

Enable in config to prompt targets for reaction items when hit.

**Reaction Triggers:**
| Trigger | When Called |
|---------|-------------|
| `preAttack` | Before attack roll |
| `isAttacked` | After attack roll, before hit check |
| `isMissed` | Attack misses |
| `isHit` | Attack hits |
| `isDamaged` | Damage dealt |
| `isHealed` | Healing received |
| `isSave` | Before save result |
| `isSaveSuccess` | Save succeeded |
| `isSaveFail` | Save failed |

**Usage:** In MidiQOL item details, add condition like `reaction === 'isHit'`

**Default:** Reaction activities with no use condition default to `reaction === "isHit"` (changed from `isAttacked` in 13.0.49). Activities with an explicit use condition are unchanged.

**Requirements:**
- Reaction type requires Auto Check Hits enabled
- Reaction Damaged requires Auto Check Hits + Saves + Apply Damage

A creature with dnd5e's *No Reactions* effect is offered no reactions. A reaction dnd5e won't allow (a spell under the antimagic status) is not offered.

## Roll Statistics

Roll statistics are no longer part of midi-qol: they are kept by the **Midi Roll Statistics** module (`midi-roll-stats`).
midi-qol reports what happens (attack rolls, uses, damage taken, saves, concentration and death saves) through its
`statistics` service whenever a module provides one, and keeps nothing itself.

A world that used midi-qol's own statistics has its figures and its Roll statistics mode taken over by the module the
first time a GM loads the world with it enabled.

**The module's API** (`game.modules.get("midi-roll-stats").api`): `stats` (the counts, with `clearStats()`,
`clearActorStats(id)`, `endSession()`, `exportToJSON()`, `exportToCSV()`), `show()` and `RollStatsDisplay`. Its hook
`midi-roll-stats.updated` replaces `midi-qol.StatsUpdated`.

**Another module's own statistics:** `MidiQOL.services.register("statistics", "my-module", { record: event => ... })`.

## Magic Resistance

Advantage on saves against magic (a spell, or an activity with *Magic Effect*) for an actor with a feat named "Magic Resistance", custom damage resistance text `magic-resistant`, or `flags.midi-qol.magicResistance.all`/`.<ability>`. Disadvantage likewise with `flags.midi-qol.magicVulnerability.*` or custom vulnerability text "Magic Vulnerable".

## Special Effect Expiry

midi adds these special durations to DAE, which expires the effects:

| Trigger | Description |
|---------|-------------|
| `1Action`, `Bonus Action`, `Reaction`, `Turn Action` | After the actor takes that kind of action |
| `1Attack`, `1Hit`, `1Miss`, `1Critical`, `1Fumble`, `1Spell`, `1Reaction` | After the actor's next attack, hit, miss, critical, fumble, spell or reaction |
| `1Attack:mwak` (`rwak`/`msak`/`rsak`), `1Hit:…`, `1Miss:…` | The same, for one attack type |
| `isAttacked`, `isHit`, `isHitCritical`, `isMissed` (also `:mwak` etc. for attacked/hit) | When the actor is attacked, hit, critically hit or missed |
| `isDamaged`, `isDamaged.<type>`, `isHealed`, `zeroHP`, `DamageDealt` | When the actor takes damage (of a type), is healed, drops to 0 HP, or deals damage |
| `isSave`, `isSaveSuccess`, `isSaveFailure` (also `.str` etc.) | After a save, or its success/failure |
| `isConcentrationSave`, `isConcentrationSaveSuccess`, `isConcentrationSaveFailure` | After a concentration save |
| `isCheck`, `isCheck.dex`, `isSkill`, `isSkill.acr` | After an ability check or skill roll |
| `isInitiative`, `isMoved` | After rolling initiative, or moving |
| `shortRest`, `longRest`, `newDay` | On a rest or new day |

*Expire 1Hit/1Attack/1Action on roll* (Mechanics tab) expires these when the roll is made instead of waiting for damage.

## Hide and Search

**A hide** is dnd5e's Hiding condition carrying the DC to find the creature (`flags.midi-qol.hidden.dc`; none, as from the token HUD, is 15). Whoever applies it (midi's Hide, CPR's generic hide, a rule, a macro), midi treats it the same way:

- A creature that doesn't perceive the hider treats it as Invisible (setting *Hidden attackers have adv/disadv on attacks*): allies perceive it, and with the house rule a passive Perception at least the DC does too.
- It ends when the hider makes an attack roll, casts a spell with a Verbal component, or is found by a Search.
- The GM is told of each hide with a DC: the DC, and the enemies it doesn't fool and why.

**Where a creature can hide** (setting *Where a creature can hide*): every enemy must be unable to see it (walls, darkness, its senses), or the creature must have three-quarters or total cover from that enemy (the cover service). *Enforced* (the default) refuses a hide in the open and tells the creature's owners who sees it. *Reported to the GM* lets the hide go ahead and tells the GM. *Not checked* skips this. A hide set from the token HUD is never checked. A feature can widen it, per enemy that sees the creature:

| Flag | Meaning |
|---|---|
| `flags.midi-qol.hide.dimLight` | Dim light or darkness where the creature stands is enough (Skulker, Mask of the Wild) |
| `flags.midi-qol.hide.behindLarger` | A creature at least one size larger between it and the enemy is enough (Naturally Stealthy) |

**Search** is a check with one of the skills the GM allows (setting *Skills a Search uses*: Perception and Investigation by default). It finds what is hidden within Search's reach that the searcher could see there:

- hiding enemies, by Perception only;
- whatever other modules make findable, such as Midi QOL World's secret doors, traps and hidden objects.

Each hidden thing says which skills find it and its DC. A check with a skill the GM doesn't allow finds nothing. What the total finds is revealed once the GM confirms it (setting *The GM confirms what a Search finds*). The finds are announced; the misses are told to the GM only.

**The Hide and Search items** (Midi QOL Content › Actions) are check activities with one rule each: `{ on: "use.end", do: [{ type: "hide" }] }` and `{ type: "search" }`. The rule reads the use's own check:

- `hide` hides the user, the check's total the DC to find it. It does so only when the check met its DC and the creature can hide where it stands; otherwise the rule fails, for its `else`. Give `dc` to use another DC.
- `search` searches with the check's skill and total.

Any item can hide or search this way, for example a bonus-action Hide (Cunning Action) or a feature that hides with Advantage. The token HUD's Hide and Search use the creature's Hide or Search item (`system.identifier` `hide` / `search`) when it has one: its activation is the cost, and with several Search skills the HUD asks which. Without one, they roll the check themselves.

The rule action `hideToken` is something else: it hides or shows a token from players (a corpse that rises).

## Stanching Wounds (flags.midi-qol.stanch)

An effect a check ends, such as a wound that can be stanched: the affected creature's own check, or another creature's. Put it on the effect as a change (key `flags.midi-qol.stanch`) or as the effect's own flag.

```
dc=15, skill=med, range=5, healing=spell
```

| Field | Meaning | Default |
|---|---|---|
| `dc` | The check's DC (a bare number is the DC) | 10 |
| `skill` | The skill rolled | `med` |
| `range` | How close, in feet, another creature must be | 5 |
| `healing` | Restoring hit points also ends the effect: `none`, `spell`, `magical` (a spell or a magic item) or `any` | `none` |

The effect ends when the affected creature rolls that skill and reaches the DC, or when a creature within range rolls it with the affected creature targeted. Any roll of the skill counts, from the sheet or an item. Every stack of a stacking effect ends. Undoing damage on the damage card is not healing. *Infernal Glaive*, *Infernal Tail* and *Devil's Glaive* use it.

## Item Description Keywords

Save damage comes from the activity's *Damage on save* field (none/half/full); descriptions are no longer read for it, nor for "auto fail friendly": friendly tokens failing the save is the activity's *Friendly Save* field.

---

# Flags Reference

> [!tip] Navigation
> For a more complete reference of `flags.midi-qol.*` flags, see [FLAGS.md](FLAGS.md).

## Quick Reference

Set via active effects using **CUSTOM** or **OVERRIDE** mode.

**Common Flag Categories:**
| Category | Example | Description |
|----------|---------|-------------|
| Advantage | `flags.midi-qol.advantage.attack.all` | Grant advantage on rolls |
| Disadvantage | `flags.midi-qol.disadvantage.save.all` | Grant disadvantage on rolls |
| No Advantage | `flags.midi-qol.noAdvantage.attack.all` | Suppress advantage even when other sources grant it (13.0.38+) |
| No Disadvantage | `flags.midi-qol.noDisadvantage.save.all` | Suppress disadvantage even when other sources grant it (13.0.38+) |
| Critical | `flags.midi-qol.critical.mwak` | Force critical hits |
| No Critical | `flags.midi-qol.noCritical.all` | Prevent critical hits |
| Auto-Fail | `system.abilities.dex.save.roll.fail` | Force automatic failure (a condition) |
| Auto-Success | `system.rolls.attack.success` | Force automatic success (a condition) |
| Grants | `flags.midi-qol.grants.advantage.attack.all` | Effects on attackers targeting you |
| Absorption | `system.traits.da.value` (add `fire`, or `ALL`) | Convert damage to healing; midi's Damage Absorption trait on the actor sheet. `system.traits.da.fire` sets that type's multiplier (default -1) |
| Super Saver | `flags.midi-qol.superSaver.dex` | No damage on save, half on fail |
| Magic Resistance | `flags.midi-qol.magicResistance.all` | Advantage vs magic saves |
| Min/Max | `system.rolls.ability.save.min` | Set min/max d20 values (dnd5e) |
| Range | `flags.midi-qol.range.all` | Modify item range |
| Optional | `flags.midi-qol.optional.NAME.attack.all` | Prompted bonus effects |
| Damage Mod | `system.traits.dm.midi.all` | Reduce/increase damage (use negative values to reduce) |
| Save by School | `flags.midi-qol.advantage.save.school.nec` | Advantage/disadvantage on saves vs specific spell schools (13.0.52+) |
| Tool Checks | `flags.midi-qol.advantage.tool.thief` | Per-tool advantage/disadvantage (13.0.38+); fail/success/min/max are `system.tools.thief.roll.*` |

Advantage, disadvantage, noAdvantage and noDisadvantage flags for saves and checks are `…save.dex` / `…check.dex`. They are conditions midi evaluates per roll; dnd5e then decides the roll's advantage from them together with its own roll mode fields (`system.abilities.dex.save.roll.mode` and the like: Add ±1, Downgrade/Upgrade, Override) and advantage rules. For unconditional advantage prefer dnd5e's fields.

Fail and success are conditions on dnd5e's roll fields, beside its `bonus`, `min`, `max` and `mode`, and are combined as dnd5e combines those (an ability's check fields also apply to its skills and tools):

| Roll | Fields |
|------|--------|
| Save | `system.abilities.<id>.save.roll`, `system.rolls.ability.save` |
| Ability check | `system.abilities.<id>.check.roll`, `system.rolls.ability.check` |
| Skill / tool | the ability's check fields, `system.rolls.ability.skill` / `.tool`, `system.skills.<id>.roll` / `system.tools.<id>.roll` |
| Concentration | the CON save fields, `system.attributes.concentration.roll` |
| Death save | `system.attributes.death.roll` |
| Attack | `system.abilities.<id>.attack.roll`, `system.rolls.attack`, `system.rolls.attack.<mwak/rwak/msak/rsak>` |

e.g. `system.abilities.dex.save.roll.fail` = `1`. The old `flags.midi-qol.fail/success/min/max.(ability.save|ability.check|skill|tool|attack|deathSave|concentration).*` keys are deprecated; DAE moves them to these fields. `fail.all`, `success.all`, `fail.ability.all`, `success.ability.all` and `fail/success.save.school.<school>` remain midi flags.

**Special Flags:**
| Flag | Effect |
|------|--------|
| `flags.midi-qol.uncanny-dodge` | Halve incoming damage |
| `flags.midi-qol.ignoreNearbyFoes` | No disadvantage from nearby enemies |
| `flags.dnd5e.sharpShooter` | No disadvantage at long range (the older `flags.midi-qol.sharpShooter` is still read; DAE converts it) |
| `flags.midi-qol.sculptSpells` | Evocation sculpt spell feature |
| `flags.midi-qol.carefulSpells` | Metamagic careful spell |
| `flags.midi-qol.potentCantrip` | Cantrips do half on save |
| `flags.midi-qol.concentrationSaveBonus` | Deprecated: use `system.attributes.concentration.roll.bonus` |
| `flags.midi-qol.deathSaveBonus` | Add to death saves |
| `flags.midi-qol.stanch` | On an effect: a skill check ends it (`dc=15, skill=med, range=5, healing=spell`); see [Stanching Wounds](#stanching-wounds-flagsmidi-qolstanch) |
| `flags.midi-qol.bloodsense` | Range (e.g. 30): no disadvantage against hidden/invisible creatures that aren't at full HP within that range |

> [!tip] Navigation 
> See [FLAGS.md](FLAGS.md) for complete documentation of all flags.

---

# Optional Rules

Enabled by the **Optional Game Rules** checkbox on the Rules tab.

Targeting rules that don't need it: with *Calculate Cover* set, a target with total cover (dnd5e's Total Cover status, or the cover module's) can't be targeted by an activity that targets creatures directly (not an area template or emanation); *Walls block ranged attacks* blocks an attack only at walls that block movement; *Targets you can see* (Rules tab) checks activities that need a target their token can see.

| Rule | Description |
|------|-------------|
| Check Flanking | Flanking grants advantage, a to-hit bonus, or a Flanking/Flanked effect |
| Unseen/Invisible attackers have advantage/disadvantage on attacks | Advantage for unseen attackers, disadvantage against targets they can't see |
| Hidden attackers have adv/disadv on attacks | Advantage for hidden attackers, disadvantage if the target is hidden |
| Apply condition rules | The condition rules dnd5e doesn't apply, for conditions added after it is turned on (see below) |
| Ranged attacks when a foe is closer than this have disadvantage. 0 disables | Nearby foes give ranged attacks disadvantage |
| (House rule) Enabling this means that only the most effective Damage Reduction will apply. Off means DR accumulates | Max DR value |
| (House Rule) Critical/Fumble always succeed/fail for saving throws | Nat 20/1 on saves auto succeed/fail |
| (House Rule) Critical Roll Margin | Attack rolls this much above AC are critical |
| (House Rule) Allow normal critical rolls | With a margin set, rolls above the critical threshold still crit |
| (House Rule) Ranged Attacks at foes near allies have disadvantage | Disadvantage shooting at foes next to allies |
| Active Defence | See below |
| Enable Challenge Mode Armor Class | See below |
| (House Rule) Vitality Item | Damage at 0 HP reduces the Vitality Item's uses |

"When an Incapacitated actor takes an action, MidiQOL should", "Check weapon range when attacking" and "Targets you can see" (Rules tab › Rules always applied) and "Include height difference in distance calculations" and "Mounted creatures use their mount's space" (Mechanics tab) apply whether or not optional rules are on.

## Condition Rules

*Apply condition rules* adds the parts of each condition dnd5e doesn't apply itself to the condition's effect when it is created, however the condition is set (token HUD, sheet, an activity). Conditions already on tokens when it is turned on are unchanged; toggle them off and on. dnd5e already applies speed, petrified's resistances, restrained's Dexterity save disadvantage, poisoned's ability check disadvantage, exhaustion and initiative.

| Condition | Added |
|-----------|-------|
| Blinded | Attacks have disadvantage, attacks against it advantage; only when *Unseen/Invisible attackers* is *Do not apply* (otherwise those rules cover it) |
| Frightened | Attacks and ability checks have disadvantage (whether or not the source of fear is in sight) |
| Paralyzed, Unconscious (and Dead) | Fails Strength and Dexterity saves, attacks against it have advantage, a hit within 5 ft is critical |
| Petrified, Stunned | Fails Strength and Dexterity saves, attacks against it have advantage |
| Prone | Attacks have disadvantage, attacks against it have advantage within 5 ft and disadvantage beyond |
| Restrained | Attacks have disadvantage, attacks against it have advantage |
| Silenced | Can't cast spells with a verbal component |

The rule also applies the attack disadvantage dnd5e lists among its condition effects but doesn't roll: poisoned, 2014 exhaustion level 3 and above, and heavily encumbered (Strength and Dexterity attacks). Grappled (2024: disadvantage attacking anyone but the grappler) is not included.

## Active Defence

Variant rule where defenders roll instead of attackers.
- DC = attack bonus + Active Defence Modifier (12 by default: DC = 12 + attack bonus)
- Roll = 1d20 + AC - (22 - Active Defence Modifier) (1d20 + AC - 10 by default)
- Attacker advantage = defender disadvantage
- Critical defence = fumbled attack

## Challenge Mode Armor Class

Alternative AC system with Evasion Class (EC) and Armor Resistance (AR):
- Roll < EC: Miss
- Roll >= EC and <= AC: Glancing blow
- Roll > AC (or a critical): Full hit

| Mode | EC / AR | Glancing blow | Full hit |
|------|---------|---------------|----------|
| Challenge Mode Armor (Base) | EC = 10 + Dex (as the armor allows) + shield; AR = the rest of the AC | damage less AR | full damage |
| Challenge Mode Armor (Scaled) | EC = AC without the armor's and shield's bonus; AR = that bonus | damage scaled by how far from EC to AC the attack got, then less AR | damage less AR (none off a critical) |
| Challenge Mode Armor (Scaled No AR) | as Scaled | damage scaled | full damage |

EC and AR come from dnd5e's armor, shield and Dex values, so a magic armor's bonus counts as armor and is lost under antimagic.

---

# Migration Notes

## Foundry 14 (midi-qol 14)

- Chat message visibility is a *message mode*: core's `ChatMessage.create`/`Roll#toMessage` take `messageMode` (`public`, `gm`, `blind`, `self`). dnd5e keeps its `rollMode` field, but its values are message modes too; legacy names (`gmroll` etc.) are converted.
- `Roll#evaluateSync` can't roll dice on Foundry 14. `MidiQOL.addRollTo` is for dice-free rolls only; use `MidiQOL.addRollToAsync` for rolls with dice.
- Times-up is not supported on Foundry 14 (disable or uninstall it): DAE manages effect durations and special durations.
- Boolean midi-qol flags use DAE's `BooleanFormulaField`: several effects on one flag combine with `||` (ADD/UPGRADE) and `&&` (MULTIPLY/DOWNGRADE).

## dnd5e 6 (midi-qol 14.6)

- `flags.midi-qol.fail/success/min/max` keys for saves, checks, skills, tools, attacks, death saves and concentration are deprecated: use dnd5e's roll fields (e.g. `system.abilities.dex.save.roll.fail`, `system.skills.ste.roll.success`, `system.rolls.attack.fail`). DAE converts the old keys.
- `flags.midi-qol.concentrationSaveBonus` is deprecated: use `system.attributes.concentration.roll.bonus`.
- dnd5e decides advantage: midi's flags and its own sources (flanking, range, visibility) count alongside dnd5e's roll mode fields and advantage rules.

## dnd5e 6.1 (midi-qol 14.7)

- midi-qol 14.7 requires dnd5e 6.1 and DAE 14.6.10; worlds on dnd5e 6.0 stay on midi-qol 14.6.x. midi's CAT integration needs CAT 0.1.8.
- Ignoring or downgrading a target's immunity, resistance or vulnerability is a dnd5e rule on the attacker's effects. DAE's `system.traits.idi.value`, `idr` and `idv` are deprecated; DAE 14.6.10 migrates them. Ignoring immunity gives full damage to a target that is only immune (it was half).
- The damage card has one resistance button per damage type; the *All Damage Resistance* button is gone.
- Workflow token sets and target hooks give canvas Tokens in 14.7 (TokenDocuments after `MidiQOL.setTokenDocumentSets(true)`), always TokenDocuments from 14.8.0; `member.document` on a TokenDocument is removed in 14.9.0. `set.documents`, `set.tokens`, `set.uuids` and `set.count` read the same throughout.
- Damage entries: `damages`, `options` and `calculatedDamages` replace `rawDamageDetail`, `calcDamageOptions` and `damageDetail` (aliases until 14.9.0).
- `MidiQOL.getDistance` / `computeDistance` return `Infinity` when the tokens can't be measured (-1 still means walls block); `MidiQOL.measureTokens` says why.
- The *Replace dnd5e activities with midi-qol equivalents* setting is removed: midi always uses its own activities.
- Sample items now automated by Cauldron of Plentiful Resources were removed (see the [Changelog](Changelog.md)); the macros of copies on actors stay until 14.8.0.
- See [Migrating to midi-qol 14.7](https://github.com/tposney/midi-qol/wiki/Token-Sets-Document-Mode).

## Removed Flags (13.0.49)

The following deprecated flags have been removed and will no longer function:

| Removed Flag | Replacement |
|-------------|-------------|
| `flags.midi-qol.absorption.{damageType}` | `system.traits.da.{damageType}` (multiplier for midi's Damage Absorption) |
| `flags.midi-qol.advantage.ability.save.{ability}` | `flags.midi-qol.advantage.save.{ability}` |
| `flags.midi-qol.advantage.ability.check.{ability}` | `flags.midi-qol.advantage.check.{ability}` |
| `flags.midi-qol.disadvantage.ability.save.{ability}` | `flags.midi-qol.disadvantage.save.{ability}` |
| `flags.midi-qol.disadvantage.ability.check.{ability}` | `flags.midi-qol.disadvantage.check.{ability}` |

The `.ability.` prefix was redundant and inconsistent with the attack/skill/tool flag naming pattern.

Earlier 13.x changes (removed settings, changed defaults, settings moved into the config panel) are in the [Changelog](Changelog.md).

---

# Troubleshooting & FAQ

## Common Issues

### Midi-QOL disappeared after update
Update your dnd5e system to the latest version.

### Nothing works after upgrade
Check that "Enable roll automation support" is **on** for each player (it's a per-player setting). Use SocketSettings module to force-set on all clients.

### Works for some players, not others
Same issue - check workflow automation is enabled on all clients.

### Sample compendium items don't work
- On the Misc tab, enable "Add item on use macro to sheet" (and "Add actor on use macro to sheet" for actor macros)
- Item macros are stored on the item (`flags.dae.macro`); use a current copy from the sample compendium

### Double effects applied
If using Convenient Effects + DAE effects on same item, you'll get both. Choose one approach per item.

### Setting conflicts
When midi and another system or module are both set to do the same job (marking wounded or dead creatures, rerolling initiative, average or replaced damage), or midi is set to use a status that no longer exists, the GM is whispered a card listing them. *Open TroubleShooter* shows each conflict, with an **Auto Fix** where one is available; *Don't remind me* hides that card until the settings involved change.

## Bug Reports

**Always include either:**
- Exported Troubleshooter data file (from MidiQOL settings menu)
- OR exported midi-qol settings (from Misc tab)

No world information is exported. Module list helps with debugging.

---

# For Developers

## OnUse macro names

An onUse macro entry is `[pass]name` (item or actor *On Use Macros*), or `name, pass` in an effect change on `flags.midi-qol.onUseMacroName`. Besides `ItemMacro`, `ActivityMacro`, `function.…` and world macro names:
- A **blank name** stands for the item's own macro: the macro of the activity being used if it has one, else the item macro. In an effect change it is the effect's activity macro, else the macro of the effect's item (its parent for a transfer effect, else its origin). With no such macro the entry does nothing.
- An effect change with no pass (`""`, `","`) is ignored and reported to the TroubleShooter.

## Roll Modifier Tracker (13.0.40+)

Attack rolls, saves, checks and skill rolls use a `RollModifierTracker` API for advantage/disadvantage/critical/fumble attribution. The tracker is available as `workflow.tracker` or `workflow.attackRollModifierTracker`.

```js
tracker.advantage.add(source, displayName)     // Add advantage source
tracker.disadvantage.add(source, displayName)   // Add disadvantage source
tracker.advantage.suppress(source, displayName) // Suppress advantage
tracker.critical.force(source, displayName)     // Force critical hit
tracker.critical.suppress(source, displayName)  // Prevent critical
tracker.modifiers.fail(source, displayName)     // Auto-fail the roll
```

`tracker.advantage.setOverride(source, displayName)` forces a side as a dnd5e override does, so a suppression of that side still applies. Each side counts its sources (`tracker.counts`).

Query state: `tracker.hasAdvantage`, `tracker.hasDisadvantage`, `tracker.advantageMode` are dnd5e's verdict (midi's sources plus dnd5e's roll mode fields and advantage rules), then the roll as made (`reconcileWithRoll`); `tracker.isCritical`, `tracker.isFumble`. `processKeys` is removed. Auto fail/success/min/max come from dnd5e's roll fields; `tracker.modifiers.fail()` still forces a result.

Use the `midi-qol.preAttackRollConfig` hook or on-use pass to modify the tracker before the roll is made (return `false` to cancel the attack).

## Macro Writing

> [!tip] Navigation
> See [MACROS.md](MACROS.md) for macro documentation including:
- Item roll options
- MidiQOL API functions
- Hooks reference
- Workflow types (TrapWorkflow, DamageOnlyWorkflow, DummyWorkflow)
- OnUse macros
- Damage bonus macros
- Adding to chat cards (card notes, renderers, token names as each viewer may see them)
- DAE vs Midi-QOL macro comparison

## Hooks Reference

Workflow state and workflow event hooks receive the workflow; others take the arguments noted. Workflow, state and activity hooks can be made item-specific by appending `.{item.uuid}` or `.{activity.uuid}`; cancellable workflow hooks also fire with `.{workflow.id}`.

### Workflow State Hooks

These hooks fire before (`pre`) and after (`post`) each workflow state. Return `false` from either to abort.

| Hook Pattern | States Available |
|--------------|------------------|
| `midi-qol.preStart` / `midi-qol.postStart` | Workflow begins |
| `midi-qol.prePreambleComplete` / `midi-qol.postPreambleComplete` | Targeting complete |
| `midi-qol.preWaitForAttackRoll` / `midi-qol.postWaitForAttackRoll` | Before attack roll |
| `midi-qol.preAttackRollComplete` / `midi-qol.postAttackRollComplete` | Attack roll finished |
| `midi-qol.preWaitForDamageRoll` / `midi-qol.postWaitForDamageRoll` | Before damage roll |
| `midi-qol.preDamageRollComplete` / `midi-qol.postDamageRollComplete` | Damage roll finished |
| `midi-qol.preWaitForSaves` / `midi-qol.postWaitForSaves` | Before saves |
| `midi-qol.preSavesComplete` / `midi-qol.postSavesComplete` | Saves finished |
| `midi-qol.preAllRollsComplete` / `midi-qol.postAllRollsComplete` | All rolls done |
| `midi-qol.preApplyDynamicEffects` / `midi-qol.postApplyDynamicEffects` | Before/after effects |
| `midi-qol.preRollFinished` / `midi-qol.postRollFinished` | Roll finishing |
| `midi-qol.preCleanup` / `midi-qol.postCleanup` | Cleanup phase |
| `midi-qol.preCompleted` / `midi-qol.postCompleted` | Workflow complete |

Additional states: `AwaitTemplate`, `TemplatePlaced`, `AoETargetConfirmation`, `ValidateRoll`, `ConfirmRoll`, `RollConfirmed`, `DamageRollStarted`, `WaitForUtilityRoll`, `UtilityRollComplete`, `Abort`, `Cancel`

### Activity Hooks

| Hook | When | Return `false` to... |
|------|------|----------------------|
| `midi-qol.preTargeting` | Before targeting phase; args `{activity, token, config, dialog, message}` | Cancel workflow |
| `midi-qol.preTargetingV2` | Before targeting; args `{workflow, usage, dialog, message}` | Cancel workflow |
| `midi-qol.preItemRoll` | Before item roll; args `{activity, token, config, dialog, message}` | Cancel workflow |
| `midi-qol.preItemRollV2` | Before item roll; args `{workflow, usage, dialog, message}` | Cancel workflow |
| `midi-qol.preAttackRoll` | Before attack roll | Cancel attack |
| `midi-qol.preAttackRollConfig` | After `preAttackRoll`, before the attack's advantage/disadvantage is final (the tracker may be modified) | Cancel attack |
| `midi-qol.preDamageRoll` | Before damage roll; args `(workflow, activity, config, dialog, message)` | Cancel damage |
| `midi-qol.preFormulaRoll` | Before utility formula roll | Cancel roll |

### Workflow Event Hooks

| Hook | When Called | Notes |
|------|-------------|-------|
| `midi-qol.targetingComplete` | After targets confirmed | Return `false` to abort |
| `midi-qol.preCheckHits` | Before hit checking | |
| `midi-qol.premades.checkHitTarget` | Each target in the hit check, after cover, AC bonuses, reactions, auto success/failure and criticals, before the result is recorded | Args `(hitCheck)`: `{workflow, target, attackTotal, targetAC, isHit, isHitEC, isCritical, isFumble}`; a changed `targetAC` or `isCritical` is tested again (unless an auto success/failure decided it), a changed `isHit`/`isHitEC` is kept |
| `midi-qol.hitsChecked` | After hits determined | |
| `midi-qol.AttackRollComplete` | After attack roll complete | |
| `midi-qol.DamageRollComplete` | After damage roll complete | |
| `midi-qol.preCheckSaves` | Before save rolls | |
| `midi-qol.preTargetSave` | Before each target's save; args `(target, workflow, saveDetails)`: `target` is the target's canvas Token, or its TokenDocument when it has none (another scene or level); always its TokenDocument after `MidiQOL.setTokenDocumentSets(true)`, and from 14.8.0 | `saveDetails` can be changed (advantage, tracker) |
| `midi-qol.postCheckSaves` | After save rolls | |
| `midi-qol.postActiveEffects` | After effects applied | |
| `midi-qol.RollComplete` | Workflow fully complete | |
| `midi-qol.preTargetDamageApplication` | Before damage to target | Args: target, {item, workflow, damageItem}; `target` as for preTargetSave |
| `midi-qol.isHealed` | After healing applied | Args: target, {item, workflow, damageItem, ditem}; `target` as for preTargetSave |
| `midi-qol.isDamaged` | After damage applied | Args: target, {item, workflow, damageItem, ditem}; `target` as for preTargetSave |
| `midi-qol.conditionData` | Condition data being built | Args: (conditionData, {workflow, actor, item, target}); add fields conditions can refer to |

### Teleport Hooks

| Hook | When | Return `false` to... |
|------|------|----------------------|
| `midi-qol.preTeleport` | Before a Teleport activity moves anyone; args `(workflow, config)` | Cancel the teleport (can change who moves) |
| `midi-qol.postTeleport` | After the moves; args `(workflow, results)` | |

### Damage Calculation Hooks

| Hook | When | Return `false` to... |
|------|------|----------------------|
| `midi-qol.dnd5ePreCalculateDamage` | Before damage calculation; args `(actor, damages, options)` | Cancel damage calc |
| `midi-qol.dnd5eCalculateDamage` | After damage calculation; args `(actor, damages, options)` | Cancel damage calc |

midi's own damage calculation is a list of steps, `MidiQOL.damageCalculation`: `get(id)`, `register(id, run, placement?)`, `remove(id)`, `order(phase, saveDROrder)`. A step is `run({ actor, sourceActor, damages, options })`; returning `false` cancels the damage. Registering one of midi's ids (`order("calculate", "SaveDrDR")` lists them) replaces it in place; a new id runs only with a placement, `{ before: id }` or `{ after: id }` (it follows that step into whichever phase the save/DR order setting puts it), or `{ phase: "pre" | "calculate" }` to run at the end of that phase.

### Reaction Hooks

| Hook | When | Notes |
|------|------|-------|
| `midi-qol.ReactionFilter` | Filtering available reactions; args `(reactions, options, triggerType, reactionActivityList)` | Return `false` to skip all |
| `midi-qol.preSetReactionUsed` | Before marking reaction used | Args: actor, reactionEffect. AsyncHooksCall, effect is live (updateSource applies). (13.0.52+) |
| `midi-qol.setReactionUsed` | After marking reaction used | Args: actor, reactionEffect. (13.0.52+) |
| `midi-qol.preSetBonusActionUsed` | Before marking bonus action used | Args: actor, bonusActionEffect. (13.0.52+) |
| `midi-qol.setBonusActionUsed` | After marking bonus action used | Args: actor, bonusActionEffect. (13.0.52+) |

### System Hooks

| Hook | When | Args |
|------|------|------|
| `midi-qol.setup` | Module setup | `MidiQOL` global |
| `midi-qol.ready` | Foundry ready | - |
| `midi-qol.midiReady` | Midi-QOL fully ready | - |
| `midi-qol.ConfigSettingsChanged` | Settings changed | - |
| `midi-qol.addUndoEntry` | Undo entry added | undo data |
| `midi-qol.removeUndoEntry` | Undo entry removed | undo data |
| `midi-qol.itemUseActivitySelect` | Activity selection dialog | {activities, item} |
| `midi-qol.dependentsRegistryChanged` | An effect/template dependency added or removed | {type, parentUuid, dependentUuid} |
| `midi-qol.TroubleShooter.recordError` | An error recorded for the TroubleShooter | errorDetail |

### Premade Hooks

All workflow state hooks also have `midi-qol.premades.{pre|post}{StateName}` variants for use by premade effect libraries.

> [!tip] Navigation
> See [MACROS.md](MACROS.md#hooks-reference) for detailed hook usage examples.

## Enhanced Traits

### DR/DI/DV
System traits support expressions evaluated with actor roll data.

dnd5e 6.1 effects on the attacker can ignore a target's immunity, resistance or vulnerability to a damage type, or downgrade immunity to resistance; midi applies them to all the damage it applies, including `applyTokenDamage` and `DamageOnlyWorkflow`. DAE's `system.traits.idi.value`, `idr` and `idv` keys are deprecated for these. Falling damage has its own resistance, immunity and vulnerability.

An activity's *Ignore Damage Traits* can ignore a target's immunity, resistance, vulnerability, absorption or modification, per damage type or for all, or downgrade immunity to resistance (see [Damage Options](#damage-options)).

### Spell Sculpting
- `flags.midi-qol.sculptSpells` - Evocation sculpt spell
- `flags.midi-qol.carefulSpells` - Metamagic careful spell

### OverTime Effects (Flag-Based)

`flags.midi-qol.OverTime` - Configure effects that trigger automatically on turn start/end during combat. This is the flag-based approach for creating overtime effects without using the activity system.

**Syntax:** Parameters are comma-separated `key=value` pairs. You can also use `#` as a separator.

```
turn=start/end, damageRoll=formula, damageType=type, saveDC=number, saveAbility=ability, label="Name"
```

#### Core Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `turn` | When to trigger: `start` or `end` | `start` |
| `label` / `name` | Display name for the effect (use quotes for spaces) | Effect name |
| `applyCondition` / `condition` | Condition that must be true for the effect to process | - |

#### Damage Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `damageRoll` | Damage roll formula (e.g., `2d6`, `1d8+@abilities.con.mod`) | - |
| `damageType` | Damage type: fire, cold, poison, necrotic, etc. | untyped |
| `damageBeforeSave` | `true/false` - Apply damage before the save roll | `false` |
| `saveDamage` | Damage on save: `nodamage`, `halfdamage`, `fulldamage` | `nodamage` |

#### Save/Check Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `saveDC` | DC for the save (supports @-field expressions like `@attributes.spelldc`) | - |
| `saveAbility` | Ability for save: str/dex/con/int/wis/cha. Use `\|` for choices (e.g., `con\|wis`) | - |
| `rollType` | Type of roll: `save`, `check`, or `skill` | `save` (if saveAbility set) |
| `saveMagic` | `true/false` - Treat as magical for magic resistance | `false` |
| `saveRemove` | `true/false` - Successful save removes the effect (deprecated: use `saveCount=1-`) | `true` |

#### Save/Fail Count Parameters

Control effect removal or permanence based on cumulative save successes or failures:

| Parameter | Description | Default |
|-----------|-------------|---------|
| `saveCount` | `N[-+]effectSpec` - Action after N successful saves | - |
| `failCount` | `N[-+]effectSpec` - Action after N failed saves | - |

**Syntax:** `saveCount=N[-+]effectSpec` or `failCount=N[-+]effectSpec`

- **N** - Number of saves/fails required to trigger the action
- **-** (minus) - Remove the overtime effect when count is reached
- **+** (plus) - Make the overtime effect permanent (no more saves rolled)
- **effectSpec** (optional) - Effect/status to add to the actor when count is reached

**Effect Spec Options:**
- `statusId` - Apply a status effect (e.g., `petrified`, `prone`, `stunned`)
- `statusId|overlay` - Apply status as token overlay
- `effectUuid` - Apply effect by Active Effect UUID
- `function.functionName` - Call a global function
- `Macro.macroName` - Execute a world macro by name
- `ItemMacro` - Execute the macro from the item that created this effect
- `ItemMacro.itemNameOrUuid` - Execute a specific item's macro
- `ActivityMacro` - Execute the macro from the activity that created this effect
- `ActivityMacro.uuid` - Execute a specific activity's macro

**Examples:**
```
saveCount=3-           # Remove effect after 3 successful saves
failCount=2+           # Make permanent after 2 failed saves (no more saves)
failCount=3-petrified  # After 3 fails: add petrified AND remove effect
failCount=3+stunned    # After 3 fails: add stunned AND make permanent
saveCount=2-prone      # After 2 saves: add prone AND remove effect
```

**Notes:**
- When `saveCount` or `failCount` is specified, `saveRemove=true` is ignored
- The effectSpec is always **added** to the actor (it doesn't replace the overtime effect)
- Use `removeCondition` alongside permanent effects to allow later removal

#### Action Save Parameters

For effects where the player must use their action to attempt a save (like escaping a grapple):

| Parameter | Description | Default |
|-----------|-------------|---------|
| `actionSave` | `dialog` - Prompt player to use action; `roll` - Player rolls manually via chat card | - |

When `actionSave=dialog`: Player is prompted at turn start to use their action for the save.
When `actionSave=roll`: A chat card is created at turn start; player clicks to roll when using their action. The card is removed at the end of the turn.

The action save's prompt or card always comes at the start of the creature's turn; `turn` sets when the effect's damage or macro is applied. For a save repeated at the end of each turn (no action needed), leave out `actionSave` and use `turn=end` with `saveCount`.

#### Display Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `chatFlavor` | Flavor text for chat messages | - |
| `rollMode` | Roll visibility: `public`, `gm`, `blind`, `self` (legacy `publicroll`/`gmroll`/`blindroll`/`selfroll` accepted) | - |

#### Advanced Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `removeCondition` | Condition expression - if true, effect is removed | - |
| `itemName` | UUID or name of item to use as template for the overtime roll | - |
| `macro` | Macro to call during overtime processing (see Macro Options below) | - |
| `killAnim` | `true/false` - Suppress Sequencer animations | `false` |
| `allowIncapacitated` | `true/false` - Process even if target is incapacitated | `false` |
| `fastForwardDamage` | `true/false` - Skip damage dialog | `true` |
| `fastForwardAttack` | `true/false` - Skip attack dialog | `true` |
| `autoRollAttack` / `autoRollDamage` | `true/false` - Roll the attack/damage automatically | `true` |

**Macro Options:**

The `macro` parameter supports the following formats:
- `function.functionName` - Call a global function (e.g., `function.myModule.overTimeHandler`)
- `ItemMacro` - Execute the macro from the item that created this effect
- `ItemMacro.itemNameOrUuid` - Execute a specific item's macro by name or UUID
- `ActivityMacro` - Execute the macro from the activity that created this effect
- `ActivityMacro.uuid` - Execute a specific activity's macro by UUID
- `Macro.macroName` - Execute a world macro by name

#### Examples

**Simple Burning (damage each turn, save ends):**
```
turn=end, damageRoll=1d6, damageType=fire, saveDC=12, saveAbility=dex, saveCount=1-, label="Burning"
```

**Poison (damage + save, half damage on save):**
```
turn=start, damageRoll=2d6, damageType=poison, saveDC=14, saveAbility=con, saveDamage=halfdamage, saveCount=1-, label="Poisoned"
```

**Regeneration (healing, no save, only when damaged):**
```
turn=start, damageRoll=2d6, damageType=healing, applyCondition=@attributes.hp.value < @attributes.hp.max, label="Regeneration"
```

**Hold Person (save at the end of each turn):**
```
turn=end, saveDC=@attributes.spelldc, saveAbility=wis, saveCount=1-, label="Hold Person"
```

**Damage with Condition (only if below max HP):**
```
turn=start, damageRoll=1d6, damageType=necrotic, applyCondition=@attributes.hp.value < @attributes.hp.max, label="Lingering Wound"
```

**Grapple Escape (action save, STR or DEX choice):**
```
turn=start, saveDC=14, saveAbility=str|dex, rollType=check, actionSave=dialog, saveCount=1-, label="Grappled"
```

**Flesh to Stone (3 failed saves = petrified):**
```
turn=end, saveDC=@attributes.spelldc, saveAbility=con, saveCount=2-, failCount=3-petrified, label="Flesh to Stone"
```
*After 3 failed saves, the target becomes petrified and the effect ends. After 2 successful saves, the effect simply ends.*

**Contagion (fail 3 saves = permanent disease):**
```
turn=end, saveDC=@attributes.spelldc, saveAbility=con, saveCount=3-, failCount=3+, damageRoll=2d6, damageType=poison, label="Contagion"
```
*After 3 failed saves, the disease becomes permanent (no more saves). After 3 successful saves, the effect ends.*

**Progressive Curse (permanent with removeCondition escape):**
```
turn=end, saveDC=15, saveAbility=wis, failCount=2+, removeCondition=@attributes.hp.value < 2, label="Creeping Curse"
```
*After 2 failed saves, becomes permanent. Can only be removed if HP drops below 2 (or by other means like Remove Curse).*

#### Notes

- All @-field expressions are evaluated against the affected actor's roll data
- Multiple OverTime flags can exist on the same effect (use different keys like `flags.midi-qol.OverTime.burn` and `flags.midi-qol.OverTime.poison`)
- The `itemName` parameter can reference items by UUID or by name (searches actor items first, then world items)
- For activity-based overtime effects (recommended), see the Over Time Effects section in Activity configuration

> [!tip] Navigation
> See [docs/workflowfields-2026-11-17.md](docs/workflowfields-2026-11-17.md) for available workflow data in conditions.

---

# Changelog & Credits


## Changelog
https://github.com/tposney/midi-qol/blob/dnd5e-6.1/Changelog.md

## Credits

Reaction and BonusAction images by DFreds, sourced from https://game-icons.net/ (CC-BY licence).

**Sound files (CC-BY 3.0):**
- `fail1.ogg` - [Freesound #178687](https://freesound.org/s/178687/) by Soundb
- `success-drums.ogg` - [Freesound #270467](https://freesound.org/people/LittleRobotSoundFactory/sounds/270467/) by LittleRobotSoundFactory
- `drink.wav` - [Freesound #433645](https://freesound.org/people/dersuperanton/sounds/433645/) by dersuperanton
- `use.wav` - [Freesound #180831](https://freesound.org/people/32cheeseman32/sounds/180831/) by 32cheeseman32
