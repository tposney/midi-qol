export interface TemplatePiece {
    text?: string;
    field?: string;
    fallback?: string;
    flag?: boolean;
    /** {field!}: says and draws nothing; its part shows when the field is blank */
    blank?: boolean;
    /** A part in brackets */
    optional?: TemplatePiece[];
}
export interface TemplateLang {
    has(key: string): boolean;
    say(key: string): string;
}
export declare const blank: (value: unknown) => boolean;
export declare function parseTemplate(template: string): TemplatePiece[];
/** Every field a template names (the fields it draws: not a {field!}) */
export declare function templateFields(pieces: TemplatePiece[]): string[];
/** The template of an action: its type's, or the one its variants (the language's own `by`, else the action's) pick */
export declare function actionTemplate(action: Record<string, unknown>, lang: TemplateLang, valueOf: (field: string) => unknown, variants?: string, keys?: string): TemplatePiece[] | undefined;
/** Whether a part in brackets shows: a field of it has a value, and every {field!} of it is blank */
export declare function shows(pieces: TemplatePiece[], valueOf: (field: string) => unknown): boolean;
/** A template in words: `words` says a field's value (or, blank, its fallback) */
export declare function readTemplate(pieces: TemplatePiece[], valueOf: (field: string) => unknown, words: (field: string, value: unknown, fallback?: string) => string): string;
