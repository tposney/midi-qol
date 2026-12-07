import { Workflow } from "../../module/Workflow.js";
export declare class ActiveDefenceWorkflow extends Workflow {
    static flowId: string;
    get useActiveDefence(): boolean;
    processAttackRoll(): Promise<void>;
    checkHits(): Promise<void>;
    checkActiveAttacks(whisper: boolean | undefined, roll: CONFIG.Dice.D20Roll, _coverBonus?: number): Promise<void>;
    displayAttackRoll(): Promise<void>;
}
