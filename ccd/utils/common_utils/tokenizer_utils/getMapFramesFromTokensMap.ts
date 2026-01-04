import { ITokensMap, IMapFrame } from "@jscpd/core";
import { ICustomMapFrame } from "../../../Interfaces/customInterface";
import { convertMapFrameToCustomMapFrame } from "./convertMapFrameToCustomMapFrame";

export const getMapFramesFromTokensMap = (
  tokensMaps: ITokensMap[]
): ICustomMapFrame[] => {
  const mapFrames: ICustomMapFrame[] = [];

  for (const tokensMap of tokensMaps) {
    for (
      let mapFrame = tokensMap.next();
      !mapFrame.done;
      mapFrame = tokensMap.next()
    ) {
      if (typeof mapFrame.value === "boolean") continue;
      if (mapFrame.value) {
        const customMapFrame: ICustomMapFrame = convertMapFrameToCustomMapFrame(
          mapFrame.value
        );
        mapFrames.push(customMapFrame);
      }
    }
  }

  return mapFrames;
};
