export declare const RULE_SOURCES_SETTING = "RuleSources";
export interface SourceChoice {
    priority?: number;
    off?: boolean;
}
export declare function declareSourcePriority(source: string, priority: number): void;
export declare function defaultSourcePriority(source: string): number;
export declare function storedSources(): Record<string, SourceChoice>;
export declare function sourcePriority(source: string): number;
export declare function sourceOn(source: string): boolean;
/** Lowest priority first, so the last stands; of equal sources the one whose id sorts first, then the later registered */
export declare function byPriority<T extends {
    source: string;
}>(list: readonly T[], priorityOf?: (source: string) => number): T[];
