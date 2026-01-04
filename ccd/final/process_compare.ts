import { ProcessInfo } from "./process_handling";
import { processStore } from "./process_store";
import { processGenerate } from "./process_generate";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

export async function processCompare(processInfo: ProcessInfo) {
    logger.essential("Storing the directory...");
    await processStore(processInfo);

    logger.essential("Generating the clones...");
    await processGenerate(processInfo);

    logger.essential("Comparison completed successfully");
    return;
}
