import { configSettings } from "../../settings.js";
import { getDeadStatus, getUnconsciousStatus, getVitalityDeadStatus, getVitalityItem, vitalityUses } from "../../utils.js";
import { lifeStateService, type LifeStateProvider } from "./service.js";

/** midi's rules for lifeState, from its settings */
const midiLifeState: LifeStateProvider = {
  /** 0 HP; with a vitality item: 0 vitality ("vitalityOnly"), or 0 vitality and 0 HP ("vitalityAndHP") */
  isDown(actor) {
    // @ts-expect-error no dnd5e-types
    const hp: number | undefined = actor.system.attributes?.hp?.value;
    const vitalityItem = getVitalityItem(actor);
    if (!vitalityItem) return (hp ?? 1) <= 0;
    const outOfVitality = vitalityUses(vitalityItem).value <= 0;
    return (configSettings.optionalRules.vitalityDeathRequires || "vitalityOnly") === "vitalityOnly" ? outOfVitality : outOfVitality && (hp ?? 1) <= 0;
  },

  /**
   * Vitality: its dead status. Otherwise (unless Add Dead is off) Dead, and Mark NPCs defeated; a character, a creature
   * with a player owner or an important one is Unconscious, and Mark players defeated. A creature immune to its marker
   * (a Specter can't be Unconscious) is marked Dead.
   */
  downMarker(actor) {
    if (getVitalityItem(actor)) {
      const status = getVitalityDeadStatus();
      return status ? { status, defeated: configSettings.markNonPlayerDefeated } : undefined;
    }
    if (configSettings.addDead === "none") return undefined;
    let status = getDeadStatus();
    let defeated = configSettings.markNonPlayerDefeated;
    // @ts-expect-error no dnd5e-types
    if (actor.type === "character" || actor.hasPlayerOwner || actor.system.traits?.important) {
      status = getUnconsciousStatus();
      defeated = configSettings.markPlayerDefeated;
    }
    // @ts-expect-error no dnd5e-types
    if (status?.id && actor.system.traits?.ci?.value?.has?.(status.id)) status = CONFIG.statusEffects.find(se => se.id === "dead") ?? status;
    return status ? { status, defeated } : undefined;
  }
};

export function registerMidiLifeState() {
  lifeStateService.register("midi-qol", midiLifeState, { label: "midi-qol.Services.Member.downRules", priority: 0 });
}
