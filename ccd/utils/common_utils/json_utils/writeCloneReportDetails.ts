import fs from "fs";
import path from "path";
import { IOptions } from "../../../Interfaces/defaultInterfaces";
import { Logger } from "../customLogger";

const logger = Logger.getInstance();

interface DirectoryDetails {
    diectoryToStoreInDb: string;
    diectoryToSearchInDb: string;
    options: IOptions;
    time: string;
    dbStorePath: string;
}

export function writeCloneReportDetails(
    details: DirectoryDetails,
    outputFilePath: string
): void {
    try {
        details.time = new Date().toISOString();

        const jsonData = JSON.stringify(details, null, 2);

        // Ensure the directory for the output file exists
        const dir = path.dirname(outputFilePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        // Write the JSON data to the file
        fs.writeFileSync(outputFilePath, jsonData, "utf8");
        logger.essential(`Details written to ${outputFilePath}`);
    } catch (error) {
        console.error(
            `An error occurred while writing details to ${outputFilePath}`
        );
        console.error(error.stack);
    }
}
