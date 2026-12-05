import { defineService, isProvider, register, serviceSetting, setServiceSetting } from "../../api/services.js";
import { safeGetGameSetting, safeSetGameSetting } from "../../settings.js";

/*
 * weaponMastery: which set of weapon masteries the table uses. Nothing asks it for an answer: its chosen provider is
 * the choice (the Services tab), and the masteries themselves are data or another module's code.
 * - midi's: the Weapon Mastery overlay (midi-qol-content), its masteries as activities used by one rule on the actor's
 *   attacks, which runs only while midi's provider is chosen (isProvider("weaponMastery", "midi-qol")).
 * - CAT's: Coven's Automation Toolkit's own handler, switched by its weaponMastery setting (none / pc / npc / both).
 * Choosing midi's turns CAT's setting off (its value kept); choosing CAT's turns it back on as it was, so both never
 * apply. A module that applies masteries itself stands down unless it is the provider.
 */

export const WEAPON_MASTERY = "weaponMastery";
export const MIDI_MASTERY = "midi-qol";
export const CAT_MASTERY = "cat";

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface WeaponMasteryProvider {}

declare module "../../api/services.js" {
  interface MidiServices { weaponMastery: WeaponMasteryProvider }
}

const catActive = () => !!game.modules.get("cat")?.active;
const catSetting = () => safeGetGameSetting("cat", "weaponMastery") as string | undefined;

/** CAT's setting as the choice says: off for midi's masteries (its value kept), back as it was for CAT's */
async function matchCatSetting() {
  if (!game.user?.isGM || game.users?.activeGM !== game.user || !catActive()) return;
  const current = catSetting();
  if (current === undefined) return;
  if (isProvider(WEAPON_MASTERY, MIDI_MASTERY)) {
    if (current === "none") return;
    await setServiceSetting(WEAPON_MASTERY, "", "catSetting", current);
    await safeSetGameSetting("cat", "weaponMastery", "none");
  } else if (isProvider(WEAPON_MASTERY, CAT_MASTERY) && current === "none") {
    const kept = serviceSetting(WEAPON_MASTERY, "", "catSetting");
    await safeSetGameSetting("cat", "weaponMastery", typeof kept === "string" && kept !== "none" ? kept : "pc");
  }
}

export function defineWeaponMasteryService() {
  defineService<WeaponMasteryProvider>("weaponMastery", { kind: "single", step: "hit",
    label: "midi-qol.Services.Name.weaponMastery", description: "midi-qol.Services.About.weaponMastery" });
  register(WEAPON_MASTERY, MIDI_MASTERY, {}, { label: "midi-qol.Services.Member.masteryMidi" });
  // CAT's while it is active, unless the table chooses midi's
  register(WEAPON_MASTERY, CAT_MASTERY, {}, { label: "Coven's Automation Toolkit", priority: 1, available: catActive });
  Hooks.on("midi-qol.servicesChanged", (serviceId: string) => { if (serviceId === WEAPON_MASTERY) void matchCatSetting(); });
  Hooks.once("ready", () => { void matchCatSetting(); });
}

/** midi's masteries are chosen while CAT's still apply (its setting turned back on by hand) */
export const masteriesOverlap = () => catActive() && isProvider(WEAPON_MASTERY, MIDI_MASTERY) && (catSetting() ?? "none") !== "none";
