import { Workflow, attackIgnoresCover, gmSeesOnlyHitOrMiss, grantedAttackBonus, reactionOptionsOf } from "../../module/Workflow.js";
import { MODULE_ID, debug, debugEnabled, error, i18n, log, warn } from "../../midi-qol.js";
import { configSettings } from "../../module/settings.js";
import { computeTargetAC, getTokenName, playerFor, requestPCActiveDefence, speakerFor, tokenPortrait, toMessageMode, TOTAL_COVER } from "../../module/utils.js";
import { tokenFor } from "../../module/lib/tokenResolver.js";
import { hookTarget } from "../../module/lib/tokenDocumentSet.js";
import { entryCoverFor } from "../../module/lib/entries/serviceEvents.js";
import { targetEvent } from "../../module/lib/entries/responseEvents.js";
import { TroubleShooter } from "../../module/apps/TroubleShooter.js";
import { defenceMessageMode } from "./display.js";

/*
 * The active defence flow's workflow: the attack is rolled unseen and each target rolls a defence against its DC
 * (rules/activeDefence/index.ts sets the DC and claims the use).
 */

export class ActiveDefenceWorkflow extends Workflow {
  static flowId = "midi-qol.activeDefence";
  get useActiveDefence() { return true; }
  async processAttackRoll() {
    return super.processAttackRoll();
  }

  async checkHits() {
    if (!this.attackRoll || !this.item) return;
    if (!this.attackRoll?.total) {
      this.abort = true;
      return this.performState("midi-qol.Abort");
    }

    await this.displayHitTargets(false);
    // Roll is d20 + AC - 10
    try {
      this.hitTargets = new Set();
      this.hitTargetsEC = new Set();
      this.activeDefenceRolls = {};
      this.resetAttackOutcomes();

      await this.displayAttackRoll();
      await this.checkActiveAttacks(false, this.attackRoll);
      // Active defence: the targets with a canvas token (cover, the player asked to roll)
      for (let targetToken of this.targets.tokens) {
        let adRoll: Roll | undefined;
        const targetTokenDocument = tokenFor(targetToken);
        if (!targetTokenDocument) continue;
        const rollKey = targetTokenDocument.uuid ?? "";
        if (this.activeDefenceRolls[rollKey]) {
          adRoll = this.activeDefenceRolls[rollKey];
          const isHit = this.hitTargets.has(targetToken);
          // Each row shows its own defence roll's natural 1 (the attack's critical) or 20 (its fumble). The icons are the
          // inverse of an attack's, so the result reads as a saving throw's does: a hit is a failed defence
          const outcome = { critical: this.criticalAgainst(rollKey), fumble: this.fumbleAgainst(rollKey) };
          const [isHitResult, hitSymbol] = gmSeesOnlyHitOrMiss() && (outcome.critical || isHit) ? ["miss", "fa-xmark"]
            : outcome.critical ? ["fumble", "fa-xmarks-lines"]
            : outcome.fumble ? (gmSeesOnlyHitOrMiss() ? ["hit", "fa-check"] : ["critical", "fa-check-double"])
            : isHit ? ["miss", "fa-xmark"] : ["hit", "fa-check"];
          const img = await tokenPortrait(targetTokenDocument);
          const attackBonus = (this.activeDefenceDC ?? 0) - configSettings.optionalRules.activeDefenceModifier;
          const targetUuid = targetTokenDocument.uuid;
          this.hitDisplayData ??= {};
          if (targetUuid) this.hitDisplayData[targetUuid] = {
            targetClass: !!targetTokenDocument.actor?.hasPlayerOwner ? "midi-qol-player-target" : "midi-qol-npc-target",
            target: hookTarget(targetToken),
            actorUuid: targetTokenDocument.actor?.uuid,
            uuid: targetUuid,
            hitStyle: "",
            attackBonus,
            ac: -attackBonus,
            acDisplay: `${adRoll.total}`,
            baseAc: 0,
            hitClass: ["hit", "critical", "hitEC"].includes(isHitResult) ? "success" : "failure",
            acClass: targetTokenDocument.actor?.hasPlayerOwner ? "" : "midi-qol-npc-ac",
            hitSymbol,
            attackType: "",
            showAC: true,
            img: img as string ?? "",
            isHit,
            gmName: getTokenName(targetTokenDocument),
            hitResultNumeric: String(adRoll.total),
            attackTotal: adRoll.total
          };
        }
      }
    } catch (err) {
      TroubleShooter.recordError(err, "activeDefence");
    }
  }

  //@ts-expect-error no dnd5e types
  async checkActiveAttacks(whisper = false, roll: CONFIG.Dice.D20Roll, _coverBonus = 0) {
    //@ts-expect-error
    const BasicRoll = CONFIG.Dice.BasicRoll;
    if (debugEnabled > 1) debug(`active defence : whisper ${whisper}  hit targets ${this.targets}`)
    if (this.targets.count <= 0) {
      return;
    }
    //@ts-expect-error no dnd5e types
    const D20Roll = CONFIG.Dice.D20Roll;

    const criticalTarget = 20 - (roll.options.criticalFailure ?? 1) + 1;
    const fumbleTarget = 20 - (roll.options.criticalSuccess ?? 20) + 1;
    // The defence roll's mode is the attack's turned round, the same for every target
    const attackMode = roll?.options?.advantageMode ?? D20Roll.ADV_MODE.NORMAL;
    const advantageMode = attackMode === D20Roll.ADV_MODE.ADVANTAGE ? D20Roll.ADV_MODE.DISADVANTAGE
      : attackMode === D20Roll.ADV_MODE.DISADVANTAGE ? D20Roll.ADV_MODE.ADVANTAGE : attackMode;
    let promises: Promise<any>[] = [];
    // Active defence rolls are for the targets with a canvas token; results are read back in the same order below
    for (let target of this.targets.tokens) {
      if (!target.actor) continue;
      const targetActor = target.actor;
      const targetActorSystem = target.actor.system;
      // TODO: Add in AC Bonus for cover
      // @ts-expect-error no dnd5e-types
      const actorAC = targetActorSystem.attributes.ac.value + (this.targetACModifiers.get(target.actor.uuid) ?? 0);
      let dcMod = actorAC - (22 - configSettings.optionalRules.activeDefenceModifier);
      let modString = `+ ${dcMod}`;
      if (dcMod < 0) modString = `- ${Math.abs(dcMod)}`;
      // What the target grants the attack counts against its defence roll
      const attackBonus = await grantedAttackBonus(this, targetActor, -1);
      if (attackBonus < 0)
        modString = `${modString} - ${Math.abs(attackBonus)}`;
      else if (attackBonus > 0)
        modString = `${modString} + ${attackBonus}`;
      dcMod += attackBonus;
      let coverBonus = 0;
      const ignoreCover = await attackIgnoresCover(this, target);
      if (this.token) {
        // Cover as an attack roll's hit check reads it (entries' cover, ignoreFullCover, cover ignored): what it adds to the AC
        const ac = computeTargetAC(this.token, target, this.activity,
          { ignoreCover, targetACMod: this.targetACModifiers.get(target.actor.uuid ?? "") ?? 0, entryCover: entryCoverFor(this, tokenFor(target)), workflow: this });
        coverBonus = isFinite(ac.effectiveAC) ? ac.effectiveAC - actorAC : TOTAL_COVER;
      }
      if (coverBonus) modString += coverBonus < 0 ? ` - ${Math.abs(coverBonus)}` : ` + ${coverBonus}`;
      let formula = `1d20${modString}`;

      const options = {
        criticalSuccess: criticalTarget,
        criticalFailure: fumbleTarget,
        advantageMode,
        target: this.activeDefenceDC
      };

      let player = playerFor(target);
      if (debugEnabled > 0) warn(`checkSaves | Player ${player?.name} controls actor ${target.actor.name} - requesting DC ${this.activeDefenceDC} save`);
      if (player && player.active && !player.isGM && target.actor) {
        // As the player's own defence roll would have been shown (Active Defence roll display, whispered to them unless blind)
        const rollForThem = async () => {
          const result = await (new D20Roll(formula, {}, options)).evaluate();
          result.toMessage({ flavor: `${this.item.name} ${i18n("midi-qol.ActiveDefenceString")}`, speaker: speakerFor({ actor: target.actor }),
            flags: { [MODULE_ID]: { rollFor: player.id } } }, { messageMode: defenceMessageMode() });
          return result;
        };
        // Asked through the request core: its deadline, the GM's "roll for them" from the player list, and on time-out
        // or disconnect the roll made for them
        promises.push(requestPCActiveDefence(player, target.actor, this.item.name, tokenFor(target)?.uuid ?? undefined,
          { formula, rollOptions: options, bonus: dcMod, coverBonus, rollForThem, owner: this }));
      } else {  // a GM's: rolled here
        promises.push(
          new Promise(async (resolve) => {
            const result = await (new D20Roll(formula, {}, options)).evaluate();
            result.toMessage({ flavor: `${this.item.name} ${i18n("midi-qol.ActiveDefenceString")} ${options.criticalSuccess}/${options.criticalFailure}` }, { messageMode: toMessageMode(configSettings.optionalRules.activeDefenceShow) });
            resolve(result);
          })
        );
      }
    }
    if (debugEnabled > 1) debug("check saves: waiting for ", this.pendingSaves.keys())
    var results = await Promise.all(promises);
    let i = 0;
    for (let target of this.targets.tokens) {
      if (!target.actor) continue; // skipped when rolling too
      if (!results[i]) {
        const message = `Token ${target?.name} ${tokenFor(target)?.uuid}, "could not roll active defence assuming 1`;
        error(message, target);
        TroubleShooter.recordError(new Error(message), message);
        results[i] = await new BasicRoll("1").evaluate();
      }
      const result = results[i];
      let rollTotal = results[i]?.total || 0;
      // This target's own: a defence's natural 20 is the attack's fumble, a natural 1 its critical
      const targetUuid = tokenFor(target)?.uuid ?? "";
      this.setCheckingTarget(targetUuid);
      this.decideForTarget(targetUuid, { critical: result.dice[0].total <= fumbleTarget, fumble: result.dice[0].total >= criticalTarget },
        "activeDefence", i18n("midi-qol.ActiveDefenceString"));
      this.activeDefenceRolls ??= {};
      let isHit = this.isCritical || rollTotal < (this.activeDefenceDC ?? 0);
      // The hit or missed event and its reactions ("reaction" is reactionhit): an AC they add goes on the defence roll
      if (this.activity.attack && this.attackRoll && !this.item.flags?.[MODULE_ID]?.noProvokeReaction && !this.workflowOptions.noProvokeReaction) {
        //@ts-expect-error no dnd5e-types
        const savedAC = target.actor.system.attributes.ac.value;
        const reaction = await targetEvent(this, tokenFor(target), isHit ? "hit" : "missed",
          { roll: this.attackRoll, defence: results[i], ...(isHit ? { critical: this.isCritical } : {}) },
          () => this.askReactionsStep(target, this.tokenUuid, this.attackRoll, isHit ? "reaction" : "reactionmissed", reactionOptionsOf(this))) ?? {};
        //@ts-expect-error no dnd5e-types
        const acChange = target.actor.system.attributes.ac.value - savedAC;
        rollTotal += (reaction.ac ?? 0) + acChange;
        results[i] = await new BasicRoll(`${rollTotal}`, {}, { type: "activeDefence" }).evaluate();
      }
      isHit = this.isCritical || rollTotal < (this.activeDefenceDC ?? 0);
      // isCrit / isFumble: of a target with a reaction that names them, as on an attack roll's path
      if (this.activity.attack && this.attackRoll) {
        if (isHit && this.isCritical) await this.askNamedReaction(target, "reactioncritical", this.attackRoll);
        else if (!isHit && this.isFumble) await this.askNamedReaction(target, "reactionfumble", this.attackRoll);
      }
      this.activeDefenceRolls[tokenFor(target)?.uuid ?? ""] = results[i];
      this.setCheckingTarget(undefined);
      if (isHit)
        this.hitTargets = this.hitTargets.add(target);
      else {
        this.hitTargets.delete(target);
      }
      if (game.user?.isGM) log(`Active defence: ${target.name} rolled ${rollTotal} vs attack DC ${this.activeDefenceDC}`, results[i]);
      i++;
    }
  }

  async displayAttackRoll() {
    const DCString = i18n("DND5E.AbbreviationDC") ?? "DC";
    const attackString = `<label class="midi-qol-active-defence-dc">${DCString} ${this.activeDefenceDC}</label> ${i18n("midi-qol.ActiveDefenceString")}`;
    const section = { label: attackString, html: "" };
    await this.setCardSection("attack", section);
  }
}
