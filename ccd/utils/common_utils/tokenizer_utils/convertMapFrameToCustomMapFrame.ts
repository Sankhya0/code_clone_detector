import { IMapFrame } from "@jscpd/core";
import { ICustomMapFrame } from "../../../Interfaces/customInterface";

export const convertMapFrameToCustomMapFrame = (
    mapFrame: IMapFrame
): ICustomMapFrame => {
    return {
        id: mapFrame.id,
        sourceId: mapFrame.sourceId,
        start: mapFrame.start.loc!.start.line!,
        end: mapFrame.end.loc!.end.line!,
    };
};
