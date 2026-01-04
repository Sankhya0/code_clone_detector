export interface IBlamedLines {
    [line: string]: {
        rev: string;
        author: string;
        date: string;
        line: string;
    };
}

export interface ITokenLocation {
    line: number;
    column?: number;
    position?: number;
}

export interface ICustomClone {
    format: string;
    isNew?: boolean;
    foundDate?: number;
    duplicationA: {
        sourceId: string;
        start: number;
        end: number;
        range: [number, number];
        fragment?: string;
        blame?: IBlamedLines;
    };
    duplicationB: {
        sourceId: string;
        start: number;
        end: number;
        range: [number, number];
        fragment?: string;
        blame?: IBlamedLines;
    };
}

export interface IToken {
    type: string;
    value: string;
    length: number;
    format: string;
    range: [number, number];
    loc?: {
        start: ITokenLocation;
        end: ITokenLocation;
    };
}

export interface IMapFrame {
    id: string;
    sourceId: string;
    start: IToken;
    end: IToken;
    isClone?: boolean;
    localDuplicate?: boolean;
}

export interface IOptions {
    executionId?: string;
    minLines?: number;
    maxLines?: number;
    maxSize?: string;
    minTokens?: number;
    threshold?: number;
    formatsExts?: Record<string, string[]>;
    output?: string;
    path?: string[];
    pattern?: string;
    ignorePattern?: string[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mode?: any;
    config?: string;
    ignore?: string[];
    format?: string[];
    store?: string;
    reporters?: string[];
    listeners?: string[];
    blame?: boolean;
    cache?: boolean;
    silent?: boolean;
    debug?: boolean;
    verbose?: boolean;
    list?: boolean;
    absolute?: boolean;
    noSymlinks?: boolean;
    skipLocal?: boolean;
    ignoreCase?: boolean;
    gitignore?: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    reportersOptions?: Record<string, any>;
    tokensToSkip?: string[];
    hashFunction?: (value: string) => string;
    exitCode?: number;
}

export type TOption = keyof IOptions;
