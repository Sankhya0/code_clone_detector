import fs from "fs";
import readline from "readline";
import path from "path";
import { Logger } from "../customLogger";

const logger = Logger.getInstance();

/**
 * Merges multiple JSON files into a single JSON file.
 * @param {string} directoryPath Path to the directory containing JSON files.
 * @param {string} outputFile Path to the output JSON file.
 */
export async function mergeJsonFiles(
    directoryPath: string,
    outputFile: string
): Promise<void> {
    return new Promise((resolve, reject) => {
        const files = fs
            .readdirSync(directoryPath)
            .filter((file) => file.endsWith(".json"));
        const outputStream = fs.createWriteStream(outputFile, { flags: "w" });
        outputStream.write("["); // Start of the JSON array
        let firstFileProcessed = false;

        const processFile = async (index: number) => {
            if (index >= files.length) {
                outputStream.write("]"); // End of the JSON array
                outputStream.end();
                outputStream.on("finish", resolve);
                outputStream.on("error", reject);
                return;
            }

            const filePath = path.join(directoryPath, files[index]);
            const inputStream = fs.createReadStream(filePath);
            const rl = readline.createInterface({
                input: inputStream,
                crlfDelay: Infinity,
            });
            let isFirstLine = true;
            let fileIsEmpty = true; // Flag to track if the file contains more than just "[]"

            for await (const line of rl) {
                if (isFirstLine) {
                    isFirstLine = false;
                    // Check if the file is empty
                    if (line.trim() === "[]") {
                        continue; // Skip this file as it's empty
                    } else {
                        fileIsEmpty = false;
                        if (firstFileProcessed) {
                            outputStream.write(",");
                        }
                        outputStream.write(line.replace(/^\[|\]$/gm, ""));
                    }
                } else {
                    fileIsEmpty = false;
                    outputStream.write(line.replace(/^\]$/gm, ""));
                }
            }
            inputStream.close();
            rl.close();
            if (!fileIsEmpty) {
                firstFileProcessed = true;
            }
            processFile(index + 1);
        };

        processFile(0);
    });
}

export const writeClonesToFile = async (
    clones,
    name?: string,
    storeClonePath?: string
) => {
    const filename = (name ? name : "clones") + ".json";
    const filePath = path.resolve(storeClonePath!, filename);
    try {
        await fs.promises.writeFile(filePath, JSON.stringify(clones, null, 2));
        logger.info(`Clones have been written to ${filePath}`, 1);
    } catch (err) {
        logger.essential(`Error writing clones to file: ${err}`, 1);
    }
};
