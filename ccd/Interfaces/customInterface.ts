import { IBlamedLines, ITokenLocation } from "@jscpd/core";

export interface ICustomMapFrame {
    id: string;
    sourceId: string;
    start: number;
    end: number;
}

export interface IcustomTokensMap {
    getFormat(): string;
    getLinesCount(): number;
    getTokensCount(): number;
    getId(): string;
    next(): IteratorResult<ICustomMapFrame | boolean>;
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
