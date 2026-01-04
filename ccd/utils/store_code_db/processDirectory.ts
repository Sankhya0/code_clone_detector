import { getAllFilePaths } from "../common_utils/getFilePaths";
import { processFile } from "../common_utils/tokenizer_utils/tokenizerUtils";
import { IOptions } from "@jscpd/core";
import { promisify } from "util";
import { setTimeout } from "timers";
import { RocksDbStore } from "../../rocksDb/customRocksDb";
import { Logger } from "../common_utils/customLogger";
import { storeCommitHash } from "../common_utils/json_utils/storeCommitHash";

const logger = Logger.getInstance();
const timeout = promisify(setTimeout);

interface ProcessDirectoryParams {
    directoryPath: string;
    options: IOptions;
    storePath: string;
    batchSize: number;
    ignoreFilePath?: string[];
}

export const processDirectory = async ({
    directoryPath,
    options,
    storePath,
    batchSize,
    ignoreFilePath,
}: ProcessDirectoryParams): Promise<void> => {
    const allFilePaths = getAllFilePaths(
        directoryPath,
        directoryPath,
        ignoreFilePath
    );
    const dbStore = new RocksDbStore();
    dbStore.pathDirectorySet(storePath);

    let fileCount = 0;
    const totalFiles = allFilePaths.length;
    const totalStartTime = Date.now(); // Start time for total processing

    try {
        for (const filePath of allFilePaths) {
            fileCount++;
            logger.essential(
                `Processing file ${fileCount} of ${totalFiles}: ${filePath}`,
                1
            );
            const startTime = Date.now();

            const fileProcessingPromise = processFile(
                filePath,
                dbStore,
                options,
                batchSize
            );
            const timeoutPromise = timeout(5000).then(() => {
                throw new Error("Timeout");
            });

            try {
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

// // Usage example
// const params: ProcessDirectoryParams = {
//   directoryPath: 'C:\\Users\\dixit\\Desktop\\twilio\\twilio new',
//   options: { minTokens: 50, ignoreCase: false, minLines: 10, maxLines: 100000 },
//   storePath: "C:\\Users\\dixit\\Desktop\\storePath",
//   batchSize: 100,
//   ignoreFilePath: ['node_modules', '.git']
// };

// processDirectory(params);
