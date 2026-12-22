import { RollModifierTracker } from "../lib/RollModifierTracker.js";
import { AnyMutableObject } from "fvtt-types/utils";
import { i18n, i18nFormat, GameSystemConfig, MODULE_ID } from "../../midi-qol.js";
import { pendingSaveCover } from "../lib/saveCover.js";
import { PreComputedAdvantageData } from "../../globals.js";
import { getToolLabel, configLabel } from "../utils.js";

/** A choice in the roll dialog's dropdown */
export interface RollChoice {
  value: string;
  label: string;
  modifier: string;
}

/** Alias of PreComputedAdvantageData (globals.ts) */
export type PreComputedAdvantage = PreComputedAdvantageData;

/**
 * A D20 roll dialog with a dropdown of the abilities, skills or tools a save/check may use, as dnd5e's
 * SkillToolRollConfigurationDialog. Used via `dialog.applicationClass = MidiRollChoiceDialog` with
 * `dialog.options.rollChoices`, `advantageByChoice` and `choiceType` ("ability" (default), "skill" or "tool").
 */
//@ts-expect-error D20RollConfigurationDialog is not typed
const D20RollConfigurationDialog = dnd5e.applications?.dice?.D20RollConfigurationDialog;
export class MidiRollChoiceDialog extends D20RollConfigurationDialog {
  // For the linter only
  static get rollType() { return super.rollType; }

  get config(): any { return super.config; }
  get message(): any { return super.message; }
  get rolls(): any { return super.rolls; }

  /** midi's options, typed */
  get midiOptions(): { rollChoices: RollChoice[], choiceType: string, advantageByChoice?: Record<string, PreComputedAdvantage>, abilityForChoice?: (id: string) => string | undefined } {
    const opts = (this as any).options;
    return {
      rollChoices: opts.rollChoices ?? [],
      choiceType: opts.choiceType ?? "ability",
      advantageByChoice: opts.advantageByChoice,
      abilityForChoice: opts.abilityForChoice
    };
  }

  private _midiUpdateFrame(options: { window: { title: string } }): void {
    (this as any)._updateFrame(options);
  }

  private _midiRenderParts(parts: string[]): void {
    (this as any).render({ parts });
  }

  /** The default button: ApplicationV2's options are frozen */
  _midiDefaultButton: string | undefined;

  /** @override */
  static DEFAULT_OPTIONS = {
    rollChoices: [] as RollChoice[],
    advantageByChoice: {} as Record<string, PreComputedAdvantage>,
    choiceType: "ability" as "ability" | "skill" | "tool"
  };

  /** Refocuses the autofocus button after a buttons-only render */
  _syncPartState(partId, newElement, priorElement, state) {
    super._syncPartState(partId, newElement, priorElement, state);
    if (partId === "buttons") {
      (newElement.querySelector("[autofocus]") as HTMLElement | null)?.focus();
    }
  }

  async _prepareButtonsContext(context, options) {
    context = await super._prepareButtonsContext(context, options);
    const overrideButton = this._midiDefaultButton;
    if (overrideButton) {
      for (const [key, btn] of Object.entries(context.buttons ?? {}) as [string, any][]) {
        btn.default = (key === overrideButton);
      }
    }
    return context;
  }

  /** @override */
  async _prepareConfigurationContext(context, options) {
    context = await super._prepareConfigurationContext(context, options);
    const { rollChoices: choices, choiceType } = this.midiOptions;

    // A skill/tool roll's ability dropdown, as SkillToolRollConfigurationDialog
    if (choiceType === "skill" || choiceType === "tool") {
      context.fields.unshift({
        field: new foundry.data.fields.StringField({
          required: true, blank: false, label: game.i18n.localize("DND5E.Abilities")
        }),
        name: "ability",
        options: Object.entries(CONFIG.DND5E.abilities).map(([value, { label }]) => ({ value, label })),
        value: this.config.ability
      });
    }

    if (choices?.length > 1) {
      context.fields.unshift({
        field: new foundry.data.fields.StringField({
          required: true, blank: false, label: i18n("midi-qol.RollChoice")
        }),
        name: choiceType,
        options: choices.map(c => ({
          value: c.value,
          label: `${c.label} (${c.modifier})`
        })),
        value: choiceType === "skill" ? this.config.skill : choiceType === "tool" ? this.config.tool : this.config.ability
      });
    }
    return context;
  }

  /** @override */
  _onChangeForm(formConfig, event) {
    const { choiceType, advantageByChoice, abilityForChoice } = this.midiOptions;
    // A check activity's skill or tool brings its ability, before the rolls are rebuilt from the form
    if ((choiceType === "skill" || choiceType === "tool") && event.target?.name === choiceType) {
      const ability = abilityForChoice?.(event.target.value);
      const select = event.target.form?.elements.namedItem("ability");
      if (ability && select instanceof HTMLSelectElement) {
        select.value = ability;
        this.config.ability = ability;
      }
    }
    super._onChangeForm(formConfig, event);

    if ((choiceType === "skill" || choiceType === "tool") && event.target?.name === "ability") {
      const ability = event.target.value ?? this.config.ability;
      if (this.config.skill) {
        const skillLabel = GameSystemConfig.skills[this.config.skill]?.label ?? "";
        const abilityLabel = configLabel("ability", ability);
        const flavor = i18nFormat("DND5E.SkillPromptTitle", { skill: skillLabel, ability: abilityLabel });
        foundry.utils.setProperty(this.message, "data.flavor", flavor);
        this._midiUpdateFrame({ window: { title: flavor } });
      }
    }

    if (event.target?.name === choiceType) {
      const newValue = event.target.value;

      if (choiceType === "tool") {
        this.config.tool = newValue;
        const toolLabel = getToolLabel(newValue);
        const flavor = i18nFormat("DND5E.ToolPromptTitle", { tool: toolLabel });
        foundry.utils.setProperty(this.message, "data.flavor", flavor);
        this._midiUpdateFrame({ window: { title: flavor } });
      } else if (choiceType === "skill") {
        this.config.skill = newValue;
        const skillLabel = GameSystemConfig.skills[newValue]?.label ?? "";
        const abilityLabel = configLabel("ability", this.config.ability ?? "");
        const flavor = i18nFormat("DND5E.SkillPromptTitle", { skill: skillLabel, ability: abilityLabel });
        foundry.utils.setProperty(this.message, "data.flavor", flavor);
        this._midiUpdateFrame({ window: { title: flavor } });
      } else {
        this.config.ability = newValue;
        const abilityLabel = configLabel("ability", newValue);
        const flavor = i18nFormat("DND5E.SavePromptTitle", { ability: abilityLabel });
        foundry.utils.setProperty(this.message, "data.flavor", flavor);
        this._midiUpdateFrame({ window: { title: flavor } });
      }

      const preComputed = advantageByChoice?.[newValue];
      if (preComputed) {
        this._midiDefaultButton = preComputed.defaultButton;
        this._midiRenderParts(["buttons"]);
      }
    }
  }

  /** Sets a roll config's advantageMode from pre-computed advantage, for D20Roll.fromConfig → configureModifiers() */
  static applyPreComputedAdvantage(rollConfig: any, preComputed: PreComputedAdvantage | undefined): void {
    if (!preComputed) return;
    // The live tracker (with any held keys), else the values computed before the roll
    const tracker = preComputed.tracker instanceof RollModifierTracker ? preComputed.tracker : undefined;
    const hasAdvantage = tracker ? !!tracker.hasAdvantage : preComputed.hasAdvantage;
    const hasDisadvantage = tracker ? !!tracker.hasDisadvantage : preComputed.hasDisadvantage;
    // Neither: left to the keyboard modifiers
    if (!hasAdvantage && !hasDisadvantage) return;

    rollConfig.options ??= {};
    // @ts-expect-error CONFIG.Dice.D20Roll not typed
    const ADV_MODE: { DISADVANTAGE: number, NORMAL: number, ADVANTAGE: number } = CONFIG.Dice.D20Roll.ADV_MODE;
    if (hasAdvantage && !hasDisadvantage) {
      rollConfig.options.advantageMode = ADV_MODE.ADVANTAGE;
    } else if (!hasAdvantage && hasDisadvantage) {
      rollConfig.options.advantageMode = ADV_MODE.DISADVANTAGE;
    }
    // Both: they cancel out. The flags are cleared so configureModifiers() uses advantageMode
    delete rollConfig.options.advantage;
    delete rollConfig.options.disadvantage;
  }

  /**
   * A buildConfig callback rebuilding the roll's parts when the dropdown's choice changes: dnd5e's
   * actor._buildSkillToolConfig() for a skill/tool, midi's own for a save/check (dnd5e has no public method).
   * @param advantageByChoice - Pre-computed advantage by choice id
   */
  static createBuildConfig(
    actor: Actor.Implementation,
    rollType: "save" | "check" | "skill" | "tool",
    advantageByChoice?: Record<string, PreComputedAdvantage>
  ): (processConfig: any, rollConfig: any, formData: FormData | null, index: number) => void {
    // The ability the dialog's roll configuration was built for. dnd5e builds the rolls again from a copy of that
    // configuration at each change of the form and when a button is pressed
    let builtFor: string | undefined;
    return (processConfig, rollConfig, formData, index) => {
      if (index !== 0) return;

      let choiceId: string;

      if (rollType === "skill" || rollType === "tool") {
        const formField = rollType;
        const newChoice = formData?.get?.(formField) ?? processConfig[formField];
        if (!newChoice || typeof newChoice !== "string") return;

        // For polymorph skill merging, as dnd5e's _buildSkillTool
        //@ts-expect-error no dnd5e-types
        const hostActor = actor.isPolymorphed && actor.flags?.dnd5e?.transformOptions?.mergeSkills && (rollType === "skill")
          //@ts-expect-error no dnd5e-types
          ? game.actors.get(actor.flags.dnd5e?.originalActor) : null;

        //@ts-expect-error no dnd5e-types
        actor._buildSkillToolConfig(rollType, hostActor, processConfig, rollConfig, formData, index);

        choiceId = newChoice;

      } else {
        // Rebuilt for an ability other than the one the configuration was built for (dnd5e builds those parts in #rollD20Test)
        builtFor ??= processConfig.ability;
        const formAbility = formData?.get?.("ability") as string | null;
        choiceId = formAbility ?? processConfig.ability;
        if (!choiceId) return;
        if (formAbility) processConfig.ability = formAbility;

        if (formAbility && formAbility !== builtFor) {
          //@ts-expect-error no dnd5e-types
          const abilityData = actor.system.abilities?.[formAbility];
          if (!abilityData) return;

          // As dnd5e 6 builds an ability check or save (Actor5e#rollD20Test).
          const prof = abilityData[rollType]?.prof;
          //@ts-expect-error no dnd5e-types
          const rollData: AnyMutableObject = actor.getRollData({ roll: true });
          foundry.utils.mergeObject(rollData, { roll: { ability: formAbility, proficient: prof?.multiplier >= 1, type: "ability" } });
          const { bonus } = globalThis.dnd5e.dataModels.shared.D20RollModificationField.combineFields(actor.system, [
            `abilities.${formAbility}.${rollType}.roll`, `rolls.ability.${rollType}`
          ], { rules: { category: rollType, actor, rollData } });

          // A Dexterity save a use waits for has the use's cover (lib/saveCover.ts), else the cover status
          const useCover = formAbility === "dex" && rollType === "save" ? pendingSaveCover(actor) : undefined;
          //@ts-expect-error no dnd5e-types
          const statusCover: number | null = actor.system.attributes?.ac?.cover ?? null;
          //@ts-expect-error no dnd5e-types
          const { parts, data } = CONFIG.Dice.D20Roll.constructParts({
            mod: abilityData.mod,
            prof: prof?.hasProficiency ? prof.term : null,
            ruleBonus: bonus,
            cover: (formAbility === "dex" && rollType === "save") ? useCover ?? statusCover : null
          }, rollData);
          const midiOptions = { ...(rollConfig.options?.[MODULE_ID] ?? {}) };
          if (useCover === undefined) delete midiOptions.saveCover;
          else midiOptions.saveCover = useCover;
          rollConfig.options = { ...(rollConfig.options ?? {}), [MODULE_ID]: midiOptions };

          //@ts-expect-error no dnd5e-types
          actor.addConditionRollReduction(parts, data);
          rollConfig.parts = parts;
          rollConfig.data = data;
        }
      }

      // Only for the open dialog's choice: a fast forwarded roll has its mode from dnd5e, with the held keys
      if (formData) MidiRollChoiceDialog.applyPreComputedAdvantage(rollConfig, advantageByChoice?.[choiceId]);
    };
  }

  /** @deprecated Use createBuildConfig(actor, "save", advantageByChoice) instead */
  static createSaveBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>) {
    return MidiRollChoiceDialog.createBuildConfig(actor, "save", advantageByChoice);
  }

  /** @deprecated Use createBuildConfig(actor, "check", advantageByChoice) instead */
  static createCheckBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>) {
    return MidiRollChoiceDialog.createBuildConfig(actor, "check", advantageByChoice);
  }

  /** @deprecated Use createBuildConfig(actor, "skill", advantageByChoice) instead */
  static createSkillBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>) {
    return MidiRollChoiceDialog.createBuildConfig(actor, "skill", advantageByChoice);
  }

  /** @deprecated Use createBuildConfig(actor, "tool", advantageByChoice) instead */
  static createToolBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>) {
    return MidiRollChoiceDialog.createBuildConfig(actor, "tool", advantageByChoice);
  }
}
