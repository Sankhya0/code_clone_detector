//Functions

import {
    encodeFilePathToBase64,
    decodeFilePathFromBase64,
} from "../utils/common_utils/json_utils/fileHash";
import { updateDb } from "../db_update/main";
import { Logger } from "../utils/common_utils/customLogger";

//Types
import { ProcessInfo } from "./process_handling";

//Libraries

import path from "path";
import fs from "fs";

const logger = Logger.getInstance();

export async function processDelete(processInfo: ProcessInfo) {
    const hasheddiectoryToStoreInDb = encodeFilePathToBase64(
        processInfo.diectoryToStoreInDb
    );
    const currentDbStore = path.join(
        processInfo.dbStorePath,
        hasheddiectoryToStoreInDb
    );

    fs.rmdirSync(currentDbStore, { recursive: true });

    logger.essential("Database deleted successfully");
    return;
}
