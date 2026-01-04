//Functions

import {
    encodeFilePathToBase64,
    decodeFilePathFromBase64,
} from "../utils/common_utils/json_utils/fileHash";
import { updateDb } from "../db_update/main";

//Types
import { ProcessInfo } from "./process_handling";

//Libraries
import path from "path";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

export async function processUpdate(processInfo: ProcessInfo) {
    try {
        const hasheddiectoryToStoreInDb = encodeFilePathToBase64(
            processInfo.diectoryToStoreInDb
        );
        const currentDbStore = path.join(
            processInfo.dbStorePath,
            hasheddiectoryToStoreInDb
        );

        await updateDb(
            processInfo.diectoryToStoreInDb,
            currentDbStore,
            processInfo.options
        );

        logger.essential("Database updated successfully");
    } catch (error) {
        console.error("An error occurred while processing the update:", error);
    }
}
