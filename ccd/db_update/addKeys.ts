import { processFile } from "../utils/common_utils/tokenizer_utils/tokenizerUtils";
import { IOptions } from "@jscpd/core";
import { promisify } from "util";
import { setTimeout } from "timers";
import { RocksDbStore } from "../rocksDb/customRocksDb";
import { Logger } from "../utils/common_utils/customLogger";
import { storeCommitHash } from "../utils/common_utils/json_utils/storeCommitHash";
import fs from "fs";

const logger = Logger.getInstance();
const timeout = promisify(setTimeout);

interface addKeysParams {
    directoryPath: string;
    allFilePaths: string[];
    options: IOptions;
    storePath: string;
    batchSize: number;
    ignoreFilePath?: string[];
}

export const processDirectoryForGitDiff = async ({
    directoryPath,
    allFilePaths,
    options,
    storePath,
    batchSize,
    ignoreFilePath,
}: addKeysParams): Promise<void> => {
    const totalFiles = allFilePaths.length;

    const dbStore = new RocksDbStore();
    dbStore.pathDirectorySet(storePath);

    let fileCount = 0;
    const totalStartTime = Date.now(); // Start time for total processing

    try {
        for (const filePath of allFilePaths) {
            if (!fs.existsSync(filePath)) continue;

            fileCount++;
            logger.essential(
                `Processing file ${fileCount} of ${totalFiles}: ${filePath}`,
                1
            );
            const startTime = Date.now();

            try {
                const fileProcessingPromise = processFile(
                    filePath,
                    dbStore,
                    options,
                    batchSize
                );
                const timeoutPromise = timeout(5000).then(() => {
                    throw new Error("Timeout");
                });

                await Promise.race([fileProcessingPromise, timeoutPromise]); // whichever promise resolves first will be awaited
            } catch (error) {
                if (error.message === "Timeout") {
                    logger.essential(
                        `Skipping file due to timeout: ${filePath}`,
                        1
                    );
                } else {
                    logger.essential(
                        `Error processing file ${filePath}: ${error}`,
                        1
                    );
                }
            }

            const endTime = Date.now();
            const duration = (endTime - startTime) / 1000;
            logger.essential(`Processed in ${duration} seconds.`, 1);
        }
        logger.essential(
            "All files have been processed and stored successfully.",
            1
        );
    } catch (error) {
        logger.essential(`An error occurred: ${error}`, 1);
    } finally {
        const totalEndTime = Date.now(); // End time for total processing
        const totalDuration = (totalEndTime - totalStartTime) / 1000;
        logger.essential(`Total processing time: ${totalDuration} seconds.`, 1);
        dbStore.close(); // Ensure all DB instances are closed after operations
    }

    storeCommitHash(directoryPath, storePath, options);
};
