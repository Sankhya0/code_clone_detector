import { ICustomMapFrame, ICustomClone } from "./customInterface";

export function createClone(
  format: string,
  mapFrameA: ICustomMapFrame,
  mapFrameB: ICustomMapFrame
): ICustomClone {
  return {
    format,
    foundDate: new Date().getTime(),
    duplicationA: {
      sourceId: mapFrameA.sourceId,
      start: mapFrameA.start,
      end: mapFrameA.end,
      range: [mapFrameA.start, mapFrameA.end],
    },
    duplicationB: {
      sourceId: mapFrameB.sourceId,
      start: mapFrameB.start,
      end: mapFrameB.end,
      range: [mapFrameB.start, mapFrameB.end],
    },
  };
}

export function enlargeClone(
  clone: ICustomClone,
  mapFrameA: ICustomMapFrame,
  mapFrameB: ICustomMapFrame
): ICustomClone {
  clone.duplicationA.range[1] = mapFrameA.end;
  clone.duplicationA.end = mapFrameA.end;
  clone.duplicationB.range[1] = mapFrameB.end;
  clone.duplicationB.end = mapFrameB.end;
  return clone;
}
