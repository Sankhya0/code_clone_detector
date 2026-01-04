import path from "path";
import { mergeJsonFiles } from "../common_utils/json_utils/jsonCreateAndMerge";
import { createHTML } from "../../html_reporter/index";
import { logger } from "./loggerSetup";
import fs from "fs";

export async function finalizeReport(storeClonePath: string) {
    try {
        logger.essential("Merging the clones");

        await mergeJsonFiles(
            storeClonePath,
            path.resolve(storeClonePath, "mergedClones.json")
        );
        logger.essential("Merge operation completed.", 1);

        const mergedFilePath = path.join(storeClonePath, "mergedClones.json");
        if (!fs.existsSync(mergedFilePath)) {
            throw new Error("Merged file does not exist.");
        }

        const mergedFileContent = fs.readFileSync(mergedFilePath, "utf8");
        if (!mergedFileContent || mergedFileContent.trim() === "") {
            throw new Error("Merged file is empty.");
        }

        try {
            JSON.parse(mergedFileContent);
        } catch (parseError) {
            throw new Error("Merged file is not valid JSON.");
        }

        await createHTML(
            mergedFilePath,
            path.join(storeClonePath, "html-report")
        );
        logger.essential(
            `Find the HTML here: ${path.resolve(
                storeClonePath,
                "html-report",
                "index.html"
            )}`,
            1
        );
    } catch (error) {
        logger.essential(`Error during merging or HTML creation: ${error}`, 1);
    }
}
