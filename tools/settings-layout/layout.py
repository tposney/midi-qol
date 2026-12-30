"""
Generates src/module/lib/settingsLayout.ts and the MIDI_SETTINGS table of src/module/lib/settingsTable.ts (never edit
either by hand: change this file or its data and run it).

  python3 tools/settings-layout/layout.py        (from anywhere: paths are taken from this file's place)

- `layout` below: the Table settings tabs' sections, in order: (tab, section id, label key, rows, options). A row is a
  config setting's key, {"setting": "<game setting key>"}, {"part": "<rows/<part>.hbs>"}, or {"open": "<a window of
  apps/ConfigPanel.ts SETTINGS_OPENERS>"}; options: pairs (settings
  drawn side by side), shownWhen / when / unless (reveals; a shownWhen name with "!" in front: shown while that one is off).
- table.json: each config setting's control (label, hint, control, choices, choiceHints, hintItems, step/min/max ...): a setting is added or
  changed here, never in settingsTable.ts (test/settingsRegistry.test.ts fails when the two differ).
- rows.json: the settings' rows as they were in the old tab templates (labels and hints the table falls back to).

settingsTable.ts keeps its own head (the types, above `export const MIDI_SETTINGS`): only the table is rewritten.
"""
import json,os,re,sys
S=os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.join(S,"..",".."))
O="optionalRules."
L="midi-qol.Config.Section."
# (tab, id, label key or None, rows, options)
layout=[
 ("rolls","rolling",L+"rolling",[{"setting":"ShowAllBonusOffers"}], {"pairs":[["gmAutoFastForward","autoFastForward"],["gmAutoAttack","autoRollAttack"],["gmAutoDamage","autoRollDamage"],["gmConsumeResource","consumeResource"],["gmConfirmAmmunition","confirmAmmunition"],["gmRequireAmmunition","playerRequireAmmunition"],["gmRemoveButtons","removeButtons"]]}),
 ("rolls","gmOptions",L+"gmOptions",["averageDamage","chatCardSummaries"],{}),
 ("rolls","waits","midi-qol.PlayerWaits.Heading",["playerWaitGM","playerWaitGambit","preferredGM"],{}),
 # What players see: one section per thing a player learns; where dnd5e has a setting for it, dnd5e's and midi's are side by side (the stricter applies)
 ("playersSee","gmRolls","midi-qol.GMRollHiding",["gmAttackDisplay","gmDamageDisplay","addFakeDice","gmAttackDamageCards"],{}),
 ("playersSee","attacks","midi-qol.Hits",[{"part":"dnd5eAttackRollVisibility"},"hitResults","showReactionAttackRoll"],{"note":"midi-qol.PlayersSee.Stricter"}),
 ("playersSee","saves","midi-qol.Saves",[{"part":"dnd5eChallengeVisibility"},"saveResults"],{"note":"midi-qol.PlayersSee.Stricter"}),
 ("playersSee","damage","midi-qol.Damage",["playerDamageCard",{"key":"playerDamageButtons","shownWhen":"playerDamageCard"},{"key":"playerCardDamageDifferent","shownWhen":"playerDamageCard"}],{}),
 ("playersSee","names",L+"names",["hideNPCNames","useTokenNames","showItemDetails",{"part":"dnd5eConcealItemDescriptions"}],{}),
 ("playersSee","hidden",L+"blind",["rollChecksBlind","rollSavesBlind","rollSkillsBlind","blindRollDisplay",{"setting":"ForceHideRoll"},{"setting":"showGM"},"playerWaitShowPlayers"],{}),
 ("playersSee","exceptions","midi-qol.PlayersSee.Section.exceptions",["friendlyAsPlayers",{"open":"playerView"}],{}),
 ("workflow","targets","midi-qol.Targeting",["autoTarget","rangeTarget","requiresTargets","enforceSingleWeaponTarget","defaultOtherActivity"],{}),
 ("workflow","special","midi-qol.Special",["autoRemoveTemplate","autoRemoveInstantaneousTemplate","autoRemoveSummonedCreature","autoItemEffects","autoUndoTransformations",{"key":"autoCEEffects","when":"hasConvenientEffects"}],{}),
 ("workflow","hits","midi-qol.Hits",["highlightSuccess","highLightCriticalAttackOnly","showAttackRollDetails","autoCheckHit","attackPerTarget"],{}),
 ("workflow","saves","midi-qol.Saves",["autoCheckSaves","saveSummaryStyle","defaultSaveMult","playerRollSaves","rollNPCSaves","rollNPCLinkedSaves","playerSaveTimeout","savesBeforeDamage"],{}),
 ("workflow","damage","midi-qol.Damage",["criticalDamage","criticalDamageGM","autoApplyDamage","damageImmunities","damageImmunityMultiplier","damageResistanceMultiplier","damageVulnerabilityMultiplier","singleDamageCalculation","saveDROrder","requireMagical","waitForDamageApplication"],{}),
 ("workflow","completion",L+"completion",["confirmAttackDamage","autoCompleteWorkflow",O+"actionSpecialDurationImmediate","activationAutomation"],{}),
 ("measurement","distance",L+"distance",[O+"distanceMeasurement","griddedGridless","gridlessFudge",O+"distanceIncludesHeight",O+"mountedUseMountSpace",O+"checkRange"],{}),
 ("measurement","cover",L+"cover",[O+"wallsBlockRange",O+"coverCalculation"],{}),
 ("measurement","heights",L+"heights",[O+"visionTestHeight",O+"templateOriginHeight",O+"templatePlacedOrigin",{"open":"hiddenGround"}],{}),
 ("measurement","templates",L+"templates",["constrainTemplatePlacement","templateSnapping"],{}),
 ("rules","targeting","midi-qol.Config.Step.targeting",[O+"targetMustBeSeen",O+"areaConeSpan",{"part":"rulesCopies"}],{}),
 ("rules","attack","midi-qol.Config.Step.attack",[O+"invisAdvantage",O+"hiddenAdvantage",O+"invisVision",O+"nearbyFoe",O+"nearbyAllyRanged"],{}),
 ("rules","flanking","midi-qol.Flanking",[O+"checkFlanking",{"key":O+"flankingBonus","shownWhen":O+"checkFlanking"},{"key":O+"flankingRequiresVisibility","shownWhen":O+"checkFlanking"},{"key":O+"showFlankingHighlight","shownWhen":O+"checkFlanking"}],{}),
 ("rules","activeDefence",L+"activeDefence",[O+"activeDefence",{"key":O+"activeDefenceModifier","shownWhen":O+"activeDefence"},{"key":O+"activeDefenceDC","shownWhen":O+"activeDefence"},{"key":O+"activeDefenceShow","shownWhen":O+"activeDefence"}],{}),
 ("rules","hit","midi-qol.Config.Step.hit",[O+"optionalCritRuleOn",{"key":O+"optionalCritRule","shownWhen":O+"optionalCritRuleOn"},{"key":O+"criticalNat20","shownWhen":O+"optionalCritRuleOn"}],{}),
 ("rules","saves","midi-qol.Config.Step.saves",[O+"criticalSaves","enforceDeathSaves"],{}),
 ("rules","damage","midi-qol.Config.Step.damage",[O+"challengeModeArmor",O+"maxDRValue"],{}),
 ("rules","vitality",L+"vitality",[O+"vitalityItem",{"key":O+"vitalityDeadCondition","shownWhen":O+"vitalityItem"},{"key":O+"vitalityDeathRequires","shownWhen":O+"vitalityItem"}],{}),
 ("rules","wounded",L+"wounded",["addWounded",{"part":"dnd5eBloodied"},{"part":"deadConditions"},{"part":"dnd5eAutoApplyDowned"}],{}),
 ("rules","use","midi-qol.Config.Step.use",[O+"incapacitated",O+"raging",O+"conditionRules","checkTwoHanded",{"setting":"DispelEndsWholeSpell"},{"setting":"playerControlsInvisibleTokens"}],{}),
 ("rules","declared","midi-qol.Services.DeclaredRules",[{"part":"declaredRules"}],{"when":"hasDeclaredRules"}),
 ("combat","economy",L+"economy",["enforceActions","enforceBonusActions","enforceReactions"],{}),
 ("combat","reactions","midi-qol.Reactions",["doReactions","gmDoReactions",{"key":"reactionTimeout","shownWhen":"doReactions,gmDoReactions"},{"key":"showReactionChatMessage","shownWhen":"doReactions,gmDoReactions"},{"key":"ignoreSpellReactionRestriction","shownWhen":"doReactions,gmDoReactions"}],{"note":"midi-qol.DoReactions.Hint"}),
 ("combat","concentrationOff",None,[],{"when":"concentrationDisabled","note":"midi-qol.dnd5eConcentrationTrackingDisabled"}),
 ("combat","concentration","midi-qol.Config.Tabs.concentration",[{"part":"dnd5eDisableConcentration"}]+[{"key":k,"shownWhen":"!dnd5eDisableConcentration"} for k in ["doConcentrationCheck", "removeConcentration", "singleConcentrationRoll", "tempHPDamageConcentrationCheck", "removeConcentrationEffects"]],{}),
 ("combat","multiattack","midi-qol.Config.Box.multiattack",["multiattack",{"key":"multiattackRunSheet","shownWhen":"multiattack"}],{}),
 ("combat","legendary","midi-qol.Config.Box.legendary",["legendaryActions","lairActions","legendaryResistance"],{}),
 ("combat","turns",L+"turns",[O+"autoRerollInitiative"],{}),
 ("combat","undo",L+"undo",["undoWorkflow",{"key":"playerUndo","shownWhen":"undoWorkflow"},{"key":"undoChatColor","shownWhen":"undoWorkflow"}],{}),
 ("combat","hud","midi-qol.Config.Box.hud",[{"part":"hudRoles"}],{"note":"midi-qol.Hud.TableHint"}),
 ("genericActions","genericActions","midi-qol.Config.Box.genericActions",["genericActions",{"key":"grappleProvider","shownWhen":"genericActions"},{"key":"hideRequirement","shownWhen":"genericActions"},{"key":"searchSkills","shownWhen":"genericActions"},{"key":"searchConfirm","shownWhen":"genericActions"}],{}),
 ("genericActions","actionProviders","midi-qol.Config.Box.actionProviders",[{"part":"actionProviders"}],{"shownWhen":"genericActions","when":"hasActionProviders"}),
 ("genericActions","genericActionReach","midi-qol.Config.Box.genericActionReach",[{"part":"genericActionReach"}],{"shownWhen":"genericActions"}),
 ("movement","movement","midi-qol.Config.Box.movement",["enforceMovement","proneStanding","forcedMovementProvider"],{}),
 ("movement","opportunityAttacks","midi-qol.Config.Box.opportunityAttacks",["opportunityAttacks","recordAOO"],{}),
 ("movement","clickToAttack","midi-qol.ClickToAttack.Name",["clickToAttack"],{}),
 ("services","services",None,[{"part":"services"}],{"note":"midi-qol.Services.Blurb"}),
 ("movement","objects","midi-qol.Config.Box.objects",["objectInteractions"],{}),
 ("movement","overlap",L+"overlap",[{"setting":"stackPicker"},{"setting":"insideGhost"}],{}),
 ("chat","cards",L+"cards",["usePlayerPortrait","displayProperties","mergeCardCondensed","mergeCardMulti","collapsibleTargets","coloredBorders","showFastForward","rollAlternate",O+"displayBonusRolls","addSheetButtons","chatScanLimit"],{}),
 ("chat","extras",L+"extras",["useCustomSounds",{"open":"sounds","shownWhen":"useCustomSounds"},{"setting":"TokenVisualsOff"},{"setting":"PresentationWait"}],{}),
 ("chat","authoringWindow",None,[{"open":"authoring"}],{}),
 ("authoring","authoring",None,[{"setting":"OverlayItems"},{"setting":"OverlayCatGuard"},{"part":"overlaySources"},{"setting":"EntryEditorPlayers"},"conditionEditorEnabled","rulesTextFill","rulesTextCompendium","midiPropertiesTabRole"],{}),
]
tabs=["overview","rolls","playersSee","workflow","measurement","rules","genericActions","combat","movement","chat","services","modules"]
table=json.load(open(S+"/table.json")); [table.pop(k,None) for k in ("optionalRulesEnabled","rollStatistics")]
for k in ("midiUnconsciousCondition","midiDeadCondition","addDead","markPlayerDefeated","markNonPlayerDefeated"): table[k]["part"]="deadConditions"; placed_extra=True
for k in ("autoFastForward","gmAutoFastForward"):
    table[k].update({"label":"midi-qol.AutoFastForward.Name","control":"multiselect","choices":"fastForwardOptions","plain":True}); table[k].pop("part",None)
placed={}; table["itemTypeList"]["group"]="chat"
# Edited in the Hidden ground window, with the cue it goes with
so=table["optionalRules.surfaceOcclusion"]; so.pop("control",None); so["editor"]="hidden ground window"
def keys_of(rows):
    for r in rows:
        k=r if isinstance(r,str) else r.get("key")
        if k: yield k
for tab,sid,label,rows,opt in layout:
    for k in list(keys_of(rows))+[k for p in opt.get("pairs",[]) for k in p]:
        assert k in table, k
        assert k not in placed, ("twice",k)
        placed[k]=tab
    for r in rows:
        if isinstance(r,dict) and r.get("part") and not r.get("key"):
            for o,e in table.items():
                if e.get("part")==r["part"] and o not in placed: placed[o]=tab
    # the other controls of a multi-control part
    for k in list(keys_of(rows)):
        part=table[k].get("part")
        if part:
            for o,e in table.items():
                if e.get("part")==part and o not in placed: placed[o]=tab
unplaced=[k for k,e in table.items() if (e.get("control") or e.get("part")) and k not in placed]
print("unplaced with a row:",unplaced)
oldrows=json.load(open(S+"/rows.json"))["rows"]
for k,e in table.items():
    if k in placed:
        e["group"]=placed[k]
        was=oldrows.get(k,{}).get("tab")
        if was and was!=placed[k]: e["was"]=was
# emit table
def ts(v):
    if isinstance(v,dict): return "{ "+", ".join(f"{k}: {ts(x)}" for k,x in v.items())+" }"
    if isinstance(v,list): return "["+", ".join(ts(x) for x in v)+"]"
    return json.dumps(v)
lines=[]
order=["group","was","label","hint","control","choices","choiceHints","hintItems","midiSelect","plain","step","min","max","placeholder","part","editor"]
# a list or an object of lang keys goes on a line of its own
own=lambda e,f: f in ("choiceHints","hintItems") and isinstance(e[f],dict)
for k,e in table.items():
    assert not set(e)-set(order), (k,set(e)-set(order))
    body=", ".join(f"{f}: {ts(e[f])}" for f in order if f in e and not own(e,f))
    more="".join(f",\n    {f}: {ts(e[f])}" for f in order if f in e and own(e,f))
    lines.append(f"  {ts(k)}: {{ {body}{more} }},")
src=open("src/module/lib/settingsTable.ts").read(); head=src[:src.index("export const MIDI_SETTINGS")]
head=head.replace(''' * Groups: the panel's tabs (gm, player, workflow, concentration, reactions, genericActions, combat, misc, mechanics, rules); "rollStats" (the''',''' * Groups: the panel's tabs (lib/settingsLayout.ts: rolls, workflow, measurement, rules, concentration, reactions, combat, interactions, chat); "rollStats" (the''')
if 'control?:' not in head: head=head.replace('''  /** Edited by its own window, not a panel field */''','''  /** The tab it was on before the 2026-11 reorganisation (the panel's search finds it by that tab's name) */
  was?: string;
  /** How the panel draws it (absent: no row of its own) */
  control?: "checkbox" | "select" | "multiselect" | "number" | "text";
  /** select: drawn with midi's option helper (hints on the options); plain: its labels are not lang keys */
  midiSelect?: boolean;
  plain?: boolean;
  step?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  /** Drawn by its own template (templates/apps/ConfigPanel/rows/<part>.hbs): several controls in a row, or one the row can't draw */
  part?: string;
  /** Edited by its own window, not a panel field */''')
open("src/module/lib/settingsTable.ts","w").write(head+"export const MIDI_SETTINGS: Record<string, MidiSettingEntry> = {\n"+"\n".join(lines)+"\n};\n")
# emit layout
def row_ts(r):
    if isinstance(r,str): return ts(r)
    return "{ "+", ".join(f"{k}: {ts(v)}" for k,v in r.items())+" }"
out=['''/*
 * GENERATED by tools/settings-layout/layout.py: change that and run it, never this file.
 * The settings panel's layout: its tabs, each tab's sections (a box with a heading) and each section's rows, in order.
 * A row is a setting of lib/settingsTable.ts (how it is drawn is declared there), a template of its own (`part`),
 * one of midi's game settings (`setting`: drawn from how it is registered), or a button for a window (`open`).
 * `shownWhen`: first settings (comma separated) the row or section is shown with (any of them on: a ticked box, a
 * choice other than none / off, a number above 0, some text). `when` / `unless`: a flag of the panel's context, decided
 * when it is drawn. test/settingsLayout.test.ts: every setting with a row is in one section, and only one.
 */
export interface SettingRowLayout {
  key?: string;
  part?: string;
  /** One of midi's own game settings (not a key of the stored config): drawn from its registration, saved as that setting */
  setting?: string;
  /** A button opening a window that holds settings of its own (apps/ConfigPanel.ts SETTINGS_OPENERS) */
  open?: string;
  shownWhen?: string;
  when?: string;
  unless?: string;
}
export interface SettingSectionLayout {
  tab: string;
  id: string;
  /** Its heading (a lang key) */
  label?: string;
  note?: string;
  rows: readonly (string | SettingRowLayout)[];
  /** A table of the same setting for the GM and for players: [GM's key, players' key] */
  pairs?: readonly (readonly [string, string])[];
  shownWhen?: string;
  when?: string;
  unless?: string;
}

/** Sections drawn in a window of their own (Configure Settings: midi-qol, Authoring), not a tab of the panel */
export const SETTINGS_WINDOWS = ["authoring"] as const;

/** The tabs, in order; overview (lib/settingsFeatures.ts) and modules have templates of their own */
export const SETTINGS_TABS = '''+ts(tabs)+''' as const;

export const SETTINGS_SECTIONS: readonly SettingSectionLayout[] = [''']
for tab,sid,label,rows,opt in layout:
    f=[f"tab: {ts(tab)}", f"id: {ts(sid)}"]
    if label: f.append(f"label: {ts(label)}")
    for k in ("note","shownWhen","when","unless"):
        if k in opt: f.append(f"{k}: {ts(opt[k])}")
    f.append("rows: ["+", ".join(row_ts(r) for r in rows)+"]")
    if "pairs" in opt: f.append("pairs: ["+", ".join(f"[{ts(a)}, {ts(b)}]" for a,b in opt["pairs"])+"]")
    out.append("  { "+", ".join(f)+" },")
out.append("];\n")
open("src/module/lib/settingsLayout.ts","w").write("\n".join(out))
print(sorted({l for _,_,l,_,_ in layout if l and l.startswith(L)}))
