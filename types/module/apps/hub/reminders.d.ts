import type { TurnModel } from "../../services/turnModel/model.js";
export declare const REMINDERS_SETTING = "hubReminders";
export declare function registerRemindersSetting(): void;
export declare const remindersOn: () => boolean;
/** This turn's reminders for the creature */
export declare function reminders(actor: Actor.Implementation, token: TokenDocument.Implementation | undefined, model: TurnModel): string[];
