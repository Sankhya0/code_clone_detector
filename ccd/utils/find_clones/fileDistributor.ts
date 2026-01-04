import * as fs from "fs";
import { getAllFilePaths } from "../common_utils/getFilePaths";
import { getDirectorySize } from "../common_utils/getDirectorySize";
import { Logger } from "../common_utils/customLogger";

const logger = Logger.getInstance();

export const distributeFilesToWorkers = async (
    directoryPath: string,
    workerCount: number,
    ignore?: string[]
): Promise<string[][]> => {
    try {
        const directorySize = await getDirectorySize(directoryPath);
        const approxSizePerWorker = directorySize / workerCount;

        const allFilePaths = await getAllFilePaths(
            directoryPath,
            directoryPath,
            ignore ? ignore : undefined
        );

        if (!allFilePaths) {
            throw new Error("Failed to get file paths, or no files found.");
        }

        // custom sort function to sort files by size in descending order
        allFilePaths.sort((a, b) => {
            try {
                const statsA = fs.statSync(a);
                const statsB = fs.statSync(b);
                return statsB.size - statsA.size;
            } catch (error) {
                console.error(
                    `Error occurred while getting file stats: ${error.stack}`
                );
                return 0;
            }
        });

        const filesPerWorker: string[][] = Array.from(
            { length: workerCount },
            () => []
        );
        const currentWorkerSizes: number[] = new Array(workerCount).fill(0);

        allFilePaths.forEach((filePath) => {
            try {
                const minWorkerIndex = currentWorkerSizes.indexOf(
                    Math.min(...currentWorkerSizes)
                );
                const fileStats = fs.statSync(filePath);
                filesPerWorker[minWorkerIndex].push(filePath);
                currentWorkerSizes[minWorkerIndex] += fileStats.size;
            } catch (error) {
                console.error(
                    `Error occurred while processing file: ${filePath}\n${error.stack}`
                );
            }
        });

        return filesPerWorker;
    } catch (error) {
        console.error(
            `Error occurred in distributeFilesToWorkers: ${error.stack}`
        );
        throw error;
    }
};
