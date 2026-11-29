import type { SelectOptionValue } from "../../globals.js";
/** Register midi's Handlebars helpers (in init). */
export declare function registerHandlebarsHelpers(): void;
/** The option with a new label, keeping its hint and other properties. */
export declare function withOptionLabel(option: SelectOptionValue, label: string): SelectOptionValue;
