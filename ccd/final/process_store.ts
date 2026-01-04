import { encodeFilePathToBase64 } from "../utils/common_utils/json_utils/fileHash";
import { processDirectory } from "../utils/store_code_db/processDirectory";
import {
    readLatestCommitFromFile,
    readLatestOptionsFromFile,
    getCurrentCommitHash,
} from "../utils/common_utils/json_utils/storeCommitHash";
import { updateDb } from "../db_update/main";
import { ProcessInfo } from "./process_handling";
import fs from "fs";
import path from "path";
import { exec } from "child_process";
import { Logger } from "../utils/common_utils/customLogger";
const logger = Logger.getInstance();

const fsp = fs.promises;

export async function processStore(processInfo: ProcessInfo): Promise<void> {
    try {
        const hasheddiectoryToStoreInDb = encodeFilePathToBase64(
            processInfo.diectoryToStoreInDb
        );

        await fsp.mkdir(processInfo.dbStorePath, { recursive: true });
        const currentDbStores = await fsp.readdir(processInfo.dbStorePath);
        const currentDbLocation = path.join(
            processInfo.dbStorePath,
            hasheddiectoryToStoreInDb
        );

        let isRepo = false;

        try {
            isRepo = await isGitRepo(processInfo.diectoryToStoreInDb);
        } catch (error) {
            console.error(
                "An error occurred while checking if directory is a Git repository: ",
                error
            );
        }

        if (!currentDbStores.includes(hasheddiectoryToStoreInDb)) {
            await fsp.mkdir(currentDbLocation, { recursive: true });
            await processDirectory({
                directoryPath: processInfo.diectoryToStoreInDb,
                options: processInfo.options,
                storePath: currentDbLocation,
                batchSize: processInfo.batchSize,
                ignoreFilePath: processInfo.ignoreFilePath,
            });

            logger.essential("Directory stored successfully");
        } else if (!isRepo) {
            logger.essential("Directory is not a Git repository. Re-processing...");
            await fsp.rmdir(currentDbLocation, { recursive: true });
            await processDirectory({
                directoryPath: processInfo.diectoryToStoreInDb,
                options: processInfo.options,
                storePath: currentDbLocation,
                batchSize: processInfo.batchSize,
                ignoreFilePath: processInfo.ignoreFilePath,
            });
            logger.essential("Directory re-processed successfully.");
        } else {
            try {
                const currentCommitHash = getCurrentCommitHash(
                    processInfo.diectoryToStoreInDb
                );
                const latestCommitHash =
                    readLatestCommitFromFile(currentDbLocation);

                if (currentCommitHash !== latestCommitHash) {
                    logger.essential(
                        "Updating database due to commit hash change..."
                    );
                    await updateDb(
                        processInfo.diectoryToStoreInDb,
                        currentDbLocation,
                        processInfo.options
                    );
                    logger.essential("Database updated successfully");
                } else {
                    const optionsInDb = await readLatestOptionsFromFile(
                        currentDbLocation
                    );
                    if (
                        JSON.stringify(processInfo.options) !==
                        JSON.stringify(optionsInDb)
                    ) {
                        logger.essential(
                            "Updating database due to options change..."
                        );
                        await fsp.rmdir(currentDbLocation, { recursive: true });
                        await processDirectory({
                            directoryPath: processInfo.diectoryToStoreInDb,
                            options: processInfo.options,
                            storePath: currentDbLocation,
                            batchSize: processInfo.batchSize,
                            ignoreFilePath: processInfo.ignoreFilePath,
                        });

                        logger.essential(
                            "Directory re-stored successfully after options update."
                        );
                    } else {
                        logger.essential("Directory stored is already up to date");
                    }
                }
            } catch (error) {
                console.error(
                    "An error occurred during the commit or options check: ",
                    error
                );
            }
        }
    } catch (error) {
        console.error("An error occurred during the storage process: ", error);
    }
}

async function isGitRepo(directoryPath: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
        exec(
            `cd ${directoryPath} && git rev-parse --is-inside-work-tree`,
            (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve(stdout.trim() === "true");
            }
        );
    });
}
