import {
    Tokenizer,
    getFormatByFile as getTokenizerFormat,
} from "@jscpd/tokenizer";
import { IOptions, ITokensMap, IMapFrame } from "@jscpd/core";
import { RocksDbStore } from "../../../rocksDb/customRocksDb";
import { getFileContent } from "../getFilePaths";
import { ICustomMapFrame } from "../../../Interfaces/customInterface";
import { convertMapFrameToCustomMapFrame } from "./convertMapFrameToCustomMapFrame";
import ignore from "ignore";
import { Logger } from "../customLogger";

const logger = Logger.getInstance();
const tokenizer = new Tokenizer();

export const getFileFormat = (filePath: string): string => {
    const format = getTokenizerFormat(filePath);
    return format !== undefined ? format : "unknown";
};

export const processFile = async (
    filePath: string,
    dbStore: RocksDbStore,
    options: IOptions,
    batchSize: number,
    ignorePatterns?: RegExp[]
): Promise<void> => {
    try {
        const fileContent = getFileContent(filePath, ignorePatterns);
        const fileFormat = getFileFormat(filePath);

        let tokensMaps: ITokensMap[];

        try {
            tokensMaps = tokenizer.generateMaps(
                filePath,
                fileContent,
                fileFormat,
                options
            );
        } catch (error) {
            console.error(
                "An error occurred while generating token maps:",
                error
            );
            console.error("Stack trace:", error.stack);
            return;
        }

        const batches: { [key: string]: ICustomMapFrame[] } = {};

        for (const tokensMap of tokensMaps) {
            let mapFrame = tokensMap.next();
            while (!mapFrame.done) {
                try {
                    if (mapFrame.value && typeof mapFrame.value === "object") {
                        const format = tokensMap.getFormat();
                        if (!batches[format]) {
                            batches[format] = [];
                        }

                        const customMapFrame = convertMapFrameToCustomMapFrame(
                            mapFrame.value
                        );
                        batches[format].push(customMapFrame);

                        if (batches[format].length >= batchSize) {
                            await dbStore.batchSet(format, batches[format]);
                            batches[format] = [];
                        }
                    }
                } catch (error) {
                    console.error(
                        "An error occurred while processing map frames:",
                        error
                    );
                    console.error("Stack trace:", error.stack);
                }
                mapFrame = tokensMap.next();
            }
        }

        for (const format in batches) {
            if (batches[format].length > 0) {
                try {
                    await dbStore.batchSet(format, batches[format]);
                } catch (error) {
                    console.error(
                        "An error occurred while writing batches to the database:",
                        error
                    );
                    console.error("Stack trace:", error.stack);
                }
            }
        }
    } catch (error) {
        console.error("An error occurred in the processFile function:", error);
        console.error("Stack trace:", error.stack);
    }
};
