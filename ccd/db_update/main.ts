import { getChangedFilesByFormat } from "./getGitDiff";
import { removeKeys } from "./removeKeys";
import { getFormatByExtension } from "../utils/common_utils/tokenizer_utils/formats";
import { processDirectoryForGitDiff } from "./addKeys";
import { IOptions } from "../Interfaces/defaultInterfaces";
import {
    getCurrentCommitHash,
    readLatestCommitFromFile,
} from "../utils/common_utils/json_utils/storeCommitHash";
import path from "path";
import fs from "fs";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();


interface gitDiffParams {
    directory: string;
    originalHash: string;
    newHash: string;
    storePath: string;
    options: IOptions;
}

export async function getChangedFilesByFormatAndRemoveKeys(
    gitDiffParams: gitDiffParams
) {
    try {
        const allFilePath = await getChangedFilesByFormat(gitDiffParams);
        for (const extension in allFilePath) {
            const format = getFormatByExtension(extension);
            if (format) {
                const filePathByFormat = allFilePath[extension];
                const storePathWithFormat = path.join(
                    gitDiffParams.storePath,
                    format
                );
                await removeKeys(storePathWithFormat, filePathByFormat);
            }
        }

        const allFiles: string[] = [];

        for (const extension in allFilePath) {
            allFiles.push(...allFilePath[extension]);
        }

        await processDirectoryForGitDiff({
            directoryPath: gitDiffParams.directory,
            allFilePaths: allFiles,
            options: gitDiffParams.options,
            storePath: gitDiffParams.storePath,
            batchSize: 100,
        });
    } catch (error) {
        console.error("Error occurred:", error);
    }
}

export async function updateDb(
    directory: string,
    storePath: string,
    options: IOptions
) {
    try {
        const originalHash = readLatestCommitFromFile(storePath);
        const newHash = getCurrentCommitHash(directory);

        if (!fs.existsSync(storePath)) {
            logger.essential(
                "Store path does not exist. Make sure that the path is correct."
            );
            return;
        }

        if (!fs.existsSync(directory)) {
            logger.essential(
                "Directory does not exist. Make sure that the path is correct."
            );
            return;
        }

        if (!originalHash) {
            logger.essential(
                "No previous commit found. Make sure that the directory is a git repository."
            );
            return;
        }

        if (!newHash) {
            logger.essential(
                "No new commit found. Make sure that the directory is a git repository."
            );
            return;
        }

        await getChangedFilesByFormatAndRemoveKeys({
            directory,
            originalHash,
            newHash,
            storePath,
            options,
        });
    } catch (error) {
        console.error("Error occurred:", error);
    }
}
