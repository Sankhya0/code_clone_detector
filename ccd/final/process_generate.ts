import { encodeFilePathToBase64 } from "../utils/common_utils/json_utils/fileHash";
import { findClones } from "../utils/find_clones/findClones";
import { writeCloneReportDetails } from "../utils/common_utils/json_utils/writeCloneReportDetails";
import { ProcessInfo } from "./process_handling";
import fs from "fs";
import path from "path";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

const fsp = fs.promises; // Using the promises property from the fs module

export async function processGenerate(processInfo: ProcessInfo): Promise<void> {
    const hasheddiectoryToSearchInDb = encodeFilePathToBase64(
        processInfo.diectoryToSearchInDb
    );
    const hasheddiectoryToStoreInDb = encodeFilePathToBase64(
        processInfo.diectoryToStoreInDb
    );
    const currentDbStore = path.join(
        processInfo.dbStorePath,
        hasheddiectoryToStoreInDb
    );

    try {
        await fsp.mkdir(processInfo.storeClonePath, { recursive: true });
        const currentTime = new Date().toISOString().replace(/:/g, "-"); // Replace ':' to ensure filename compatibility on Windows
        const folderPath = path.join(processInfo.storeClonePath, currentTime);
        await fsp.mkdir(folderPath, { recursive: true });

        await writeCloneReportDetails(
            {
                diectoryToStoreInDb: processInfo.diectoryToStoreInDb,
                diectoryToSearchInDb: processInfo.diectoryToSearchInDb,
                options: processInfo.options,
                time: currentTime,
                dbStorePath: currentDbStore,
            },
            path.join(folderPath, "details.json")
        );

        await findClones({
            diectoryToStoreInDb: processInfo.diectoryToStoreInDb,
            diectoryToSearchInDb: processInfo.diectoryToSearchInDb,
            options: processInfo.options,
            storePath: currentDbStore,
            workerCount: processInfo.workerCount,
            ignoreFilePath: processInfo.ignoreFilePath,
            storeClonePath: folderPath,
        });
    } catch (error) {
        console.error("An error occurred during the generate process:", error);
    }
}
