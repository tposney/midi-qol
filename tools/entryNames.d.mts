/** tools/entryNames.mjs: stored rules rewritten to the names midi-next uses now */
export function condition(text: string, roles: { creature?: string, target?: string, source?: string, near?: boolean, events?: string[] }, note?: (text: string) => void): string;
export function migrateEntry(entry: Record<string, unknown>, note?: (text: string) => void): void;
export function migrateDocument(node: unknown, note?: (text: string) => void): void;
export function names(text: string, events?: string[]): string;
export function migrateNames(node: unknown, note?: (text: string) => void): void;
