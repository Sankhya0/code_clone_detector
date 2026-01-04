// RunWorkers.ts
import { Worker } from "worker_threads";
import { performance } from "perf_hooks";
import fs from "fs";
import path from "path";
import { distributeFilesToWorkers } from "./fileDistributor";
import { logger } from "./loggerSetup";

export interface RunWorkersParams {
    diectoryToStoreInDb: string;
    diectoryToSearchInDb: string;
    workerCount: number;
    storePath: string;
    options: any;
    ignoreFilePath?: string[];
    storeClonePath?: string;
}

export async function runWorkers({
    diectoryToSearchInDb,
    workerCount,
    storePath,
    options,
    ignoreFilePath,
    storeClonePath,
}: RunWorkersParams): Promise<void> {
    return new Promise(async (resolve, reject) => {
        try {
            if (!fs.existsSync(storePath)) {
                throw new Error(
                    "The storePath does not exist. Please enter a valid storePath"
                );
            }

            if (storeClonePath && !fs.existsSync(storeClonePath)) {
                fs.mkdirSync(storeClonePath, { recursive: true });
            } else if (!storeClonePath) {
                storeClonePath = storePath;
            }

            const startTime = performance.now();
            const filesDistributed = await distributeFilesToWorkers(
                diectoryToSearchInDb,
                workerCount,
                ignoreFilePath
            );

            let activeWorkers = workerCount;
            filesDistributed.forEach((files, index) => {
                try {
                    const workerPath = path.resolve(__dirname, "worker.ts");
                    const worker = new Worker(workerPath, {
                        workerData: {
                            files,
                            dbPath: storePath,
                            options,
                            storeClonePath,
                            workerThreadIndex: index,
                        },
                        execArgv: /\.ts$/.test(workerPath)
                            ? ["--require", "ts-node/register"]
                            : [],
                    });

                    worker.on("exit", (code) => {
                        if (--activeWorkers === 0) {
                            resolve();
                        }
                    });

                    worker.on("error", (error) => {
                        logger.essential("Worker encountered an error: ", error);
                        reject(error);
                    });
                } catch (error) {
                    logger.essential("Error creating worker: ", error);
                    reject(error);
                }
            });
        } catch (error) {
            logger.essential("Error in runWorkers: ", error);
            reject(error);
        }
    });
}
