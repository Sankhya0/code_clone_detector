import { processStore } from "./process_store";
import { processDelete } from "./process_delete";
import { ProcessInfo } from "./process_handling";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

export async function processRegenerate(
    processInfo: ProcessInfo
): Promise<void> {
    await processDelete(processInfo);
    await processStore(processInfo);
    logger.essential("Database regenerated successfully");
    return;
}
