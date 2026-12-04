import type { SelectOptionValue } from "../../globals.js";

/** Register midi's Handlebars helpers (in init). */
export function registerHandlebarsHelpers(): void {
	Handlebars.registerHelper("midiSelectOptions", midiSelectOptions);
}

/**
 * Foundry's {{selectOptions}} plus an option `hint` (or the property named by `hintAttr`), rendered as the option's
 * title. With localize=true a hint without a translation is omitted.
 * `{{midiSelectOptions choices valueAttr="key" labelAttr="name" hintAttr="description"}}`
 */
function midiSelectOptions(choices: any, options: any): Handlebars.SafeString {
	const {
		localize = false,
		blank,
		sort,
		valueAttr,
		labelAttr,
		hintAttr,
		inverted,
	} = options.hash;

	let selected: string[] = normalizeSelected(options.hash.selected);

	const optionList: SelectOptionEntry[] = [];

	if (choices instanceof Array) {
		for (const [i, choice] of choices.entries()) {
			if (typeof choice === "object") {
				optionList.push(extractOption(choice, i, { valueAttr, labelAttr, hintAttr }));
			} else {
				optionList.push({ value: String(i), label: String(choice) });
			}
		}
	} else if (choices && typeof choices === "object") {
		for (const entry of Object.entries(choices)) {
			const [k, v] = inverted ? ([entry[1], entry[0]] as [any, any]) : entry;
			const value = valueAttr ? (v as any)[valueAttr] : k;
			if (typeof v === "object") {
				optionList.push(extractOption(v as any, value, { valueAttr, labelAttr, hintAttr }));
			} else {
				optionList.push({ value: String(value), label: String(v) });
			}
		}
	}

	if (localize) {
		for (const opt of optionList) {
			if (opt.label) opt.label = game.i18n!.localize(opt.label);
			if (opt.hint) {
				const localized = game.i18n!.localize(opt.hint);
				opt.hint = (localized !== opt.hint) ? localized : undefined;
			}
		}
	}

	if (sort) {
		optionList.sort((a, b) => (a.label ?? "").localeCompare(b.label ?? "", game.i18n!.lang));
	}

	const parts: string[] = [];

	if (typeof blank === "string") {
		const blankLabel = localize ? game.i18n!.localize(blank) : blank;
		const sel = selected.includes("") ? " selected" : "";
		parts.push(`<option value=""${sel}>${escapeHTML(blankLabel)}</option>`);
	}

	for (const opt of optionList) {
		if (opt.value === undefined || opt.label === undefined) continue;
		const sel = selected.includes(String(opt.value)) ? " selected" : "";
		const hintStr = opt.hint ? ` title="${escapeHTML(opt.hint)}"` : "";
		const disabled = opt.disabled ? " disabled" : "";
		parts.push(`<option value="${escapeHTML(String(opt.value))}"${sel}${disabled}${hintStr}>${escapeHTML(opt.label)}</option>`);
	}

	return new Handlebars.SafeString(parts.join("\n"));
}

interface SelectOptionEntry {
	value: string;
	label: string;
	hint?: string;
	disabled?: boolean;
}

interface ExtractAttrs {
	valueAttr?: string;
	labelAttr?: string;
	hintAttr?: string;
}

function normalizeSelected(selected: any): string[] {
	if (selected === undefined || selected === null) return [];
	if (selected instanceof Set) return Array.from(selected).map(String);
	if (selected instanceof Array) return selected.map(String);
	return [String(selected)];
}

function extractOption(obj: Record<string, any>, fallbackValue: any, attrs: ExtractAttrs): SelectOptionEntry {
	const value = String(attrs.valueAttr ? obj[attrs.valueAttr] : (obj.value ?? fallbackValue));
	const label = String(attrs.labelAttr ? obj[attrs.labelAttr] : (obj.label ?? value));
	const hint = attrs.hintAttr ? obj[attrs.hintAttr] : obj.hint;
	const entry: SelectOptionEntry = { value, label };
	if (hint !== undefined && hint !== null) entry.hint = String(hint);
	if (obj.disabled) entry.disabled = true;
	return entry;
}

function escapeHTML(str: string): string {
	return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** The option with a new label, keeping its hint and other properties. */
export function withOptionLabel(option: SelectOptionValue, label: string): SelectOptionValue {
	if (typeof option === "object") {
		return { ...option, label };
	}
	return label;
}

