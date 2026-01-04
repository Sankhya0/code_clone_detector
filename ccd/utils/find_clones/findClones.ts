import { runWorkers, RunWorkersParams } from "./runWorkers";
import { logger } from "./loggerSetup";
import { finalizeReport } from "./mergeAndCreateHtml";
import path from "path";
import fs from "fs";

export async function findClones(params: RunWorkersParams): Promise<void> {
    let reportPath = path.join(
        params.storeClonePath ?? params.storePath,
        "clonesReport"
    );
    fs.mkdirSync(reportPath, { recursive: true });

    params.storeClonePath = reportPath;

    function deleteFileIfItExists(filePath: string): void {
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        } catch (error) {
            console.error("Error:", error);
        }
    }

    deleteFileIfItExists(path.join(reportPath, "mergedClones.json"));

    try {
        await runWorkers(params);
        logger.essential("All worker tasks have been completed successfully.");
    } catch (error) {
        logger.essential(`An error occurred during worker execution: ${error}`);
        return;
    }

    try {
        await finalizeReport(params.storeClonePath);
        logger.essential("Report generation has been completed.");
    } catch (error) {
        logger.essential(`An error occurred during report generation: ${error}`);
    }
}
