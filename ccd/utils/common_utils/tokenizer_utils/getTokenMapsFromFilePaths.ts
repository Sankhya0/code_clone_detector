import { getAllFilePaths, getFileContent } from "../getFilePaths";
import {
    Tokenizer,
    getFormatByFile as getTokenizerFormat,
} from "@jscpd/tokenizer";
import { IOptions, ITokensMap, IMapFrame } from "@jscpd/core";
import { getFileFormat } from "./tokenizerUtils";
import ignore from "ignore";
import { Logger } from "../customLogger";

const logger = Logger.getInstance();

export const generateTokenMaps = (
    directoryPath: string,
    options: IOptions,
    ignorePatterns?: RegExp[]
): ITokensMap[] => {
    const maps: ITokensMap[] = [];
    const allFilePaths: string[] = getAllFilePaths(
        directoryPath,
        directoryPath
    );
    logger.debugInfo(allFilePaths.join(" "));

    allFilePaths.forEach((filePath) => {
        const fileContent = getFileContent(filePath, ignorePatterns);
        const fileFormat = getFileFormat(filePath);

        if (fileFormat) {
            // Only process files with known formats
            const fileMaps = new Tokenizer().generateMaps(
                filePath,
                fileContent,
                fileFormat,
                options
            );
            maps.push(...fileMaps);
        }
    });

    return maps;
};

/*
 * TODO
 * Used when a single file path is given instead of a directory. Both can be merged into one function.
 */

export const generateTokenMapsFromFilePaths = (
    filePath: string,
    options: IOptions,
    ignorePatterns?: RegExp[]
): ITokensMap[] => {
    const maps: ITokensMap[] = [];
    const fileContent = getFileContent(filePath, ignorePatterns);
    const fileFormat = getFileFormat(filePath);

    if (fileFormat) {
        // Only process files with known formats
        const fileMaps = new Tokenizer().generateMaps(
            filePath,
            fileContent,
            fileFormat,
            options
        );
        maps.push(...fileMaps);
    }

    return maps;
};
