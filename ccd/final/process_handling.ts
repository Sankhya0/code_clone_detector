//Functions
import { processStore } from "./process_store";
import { processGenerate } from "./process_generate";
import { processUpdate } from "./process_update";
import { processCompare } from "./process_compare";
import { processDelete } from "./process_delete";
import { processRegenerate } from "./process_regenerate";
import { Logger } from "../utils/common_utils/customLogger";

//Interfaces
import { IOptions } from "../Interfaces/defaultInterfaces";

//Libraries
import fs from "fs";
import path from "path";


export interface ProcessInfoFromCli {
    mode: string;
    diectoryToStoreInDb: string;
    diectoryToSearchInDb: string;
    storePath: string;
    options: IOptions;
    batchSize: number;
    workerCount: number;
    ignoreFilePath: string[];
    logLevel: number;
}

export interface ProcessInfo extends ProcessInfoFromCli {
    dbStorePath: string;
    storeClonePath: string;
}

export function main(processInfo: ProcessInfoFromCli) {
    
    const logger = Logger.getInstance();
    logger.essential("Setting log level to:", processInfo.logLevel);
    logger.setLogLevel(processInfo.logLevel);
    
    try {
        if (!fs.existsSync(processInfo.storePath)) {
            fs.mkdirSync(processInfo.storePath, { recursive: true });
        }
        
        const dbStorePath = path.join(processInfo.storePath, "dbStore");
        const storeClonePath = path.join(processInfo.storePath, "cloneStore");
        
        fs.mkdirSync(dbStorePath, { recursive: true });
        fs.mkdirSync(storeClonePath, { recursive: true });
        
        const processInfoWithPaths: ProcessInfo = {
            ...processInfo,
            dbStorePath,
            storeClonePath,
        };

        switch (processInfo.mode) {
            case "compare":
                // Compare directories
                processCompare(processInfoWithPaths);
                break;

            case "store":
                // Store clones
                logger.essential("Storing the directory...");
                processStore(processInfoWithPaths);
                break;

            case "generate":
                // Generate clones
                logger.essential("Generating the clones...");
                processGenerate(processInfoWithPaths);
                break;

            case "update":
                // Update database
                logger.essential("Updating the database...");
                processUpdate(processInfoWithPaths);
                break;

            case "delete":
                // Delete database
                logger.essential("Deleting the database...");
                processDelete(processInfoWithPaths);
                break;

            case "regenerate":
                // Regenerate database
                logger.essential("Regenerating the database...");
                processRegenerate(processInfoWithPaths);
                break;

            default:
                logger.essential("Invalid mode");
                break;
        }
    } catch (error) {
        console.error("An error occurred:", error);
    }
}

// main({
//   mode: "compare",
//   diectoryToStoreInDb: "C:\\Users\\dixit\\Desktop\\twilio\\twilio new",
//   diectoryToSearchInDb: "C:\\Users\\dixit\\Desktop\\twilio\\twilio old",
//   storePath: "C:\\Users\\dixit\\Desktop\\stores",
//   options: {
//     minTokens: 50,
//     ignorePattern: ["import\\s+.*\\s+from\\s+['\"].*['\"];"],
//     minLines: 5,
//   },
//   batchSize: 100,
//   workerCount: 10,
//   ignoreFilePath: [],
//   logLevel: 1,
// });
