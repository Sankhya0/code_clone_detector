import { exec } from "child_process";
import { promisify } from "util";
import { chdir } from "process";
import os from "os";
import path from "path";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

// Promisify the exec function to use it with async/await
const execAsync = promisify(exec);

interface ChangedFilesOptions {
    directory: string;
    originalHash: string;
    newHash: string;
}

export async function getChangedFilesByFormat({
    directory,
    originalHash,
    newHash,
}: ChangedFilesOptions): Promise<Record<string, string[]>> {
    try {
        // Normalize the directory path to ensure it ends with a slash
        const normalizedDirectory = path.resolve(directory) + path.sep;

        let command: string;
        if (os.platform() === "win32") {
            command = `powershell -Command "cd '${directory}'; $root = git rev-parse --show-toplevel; git diff --name-only ${originalHash} ${newHash} | ForEach-Object { Join-Path $root \$_ }"`;
        } else {
            command = `cd ${directory} && git diff --name-only ${originalHash} ${newHash} | sed "s|^|$(git rev-parse --show-toplevel)/|"`;
        }

        const { stdout } = await execAsync(command, {
            maxBuffer: 1024 * 1024 * 10,
        });
        const filesByFormat: Record<string, string[]> = {};

        stdout.split("\n").forEach((line) => {
            line = line.trim().replace(/\r$/, ""); // Normalize the line
            if (line.startsWith(normalizedDirectory)) {
                // Check if the path starts with the normalized directory path
                const relativePath = line.substring(normalizedDirectory.length);
                const extension = path
                    .extname(relativePath)
                    .slice(1)
                    .toLowerCase(); // Use Node.js path module to handle file extensions
                if (extension) {
                    if (!filesByFormat[extension]) {
                        filesByFormat[extension] = [];
                    }
                    filesByFormat[extension].push(line);
                } else {
                    // Handle files without an extension
                    if (!filesByFormat["no_extension"]) {
                        filesByFormat["no_extension"] = [];
                    }
                    filesByFormat["no_extension"].push(line);
                }
            }
        });

        return filesByFormat;
    } catch (error) {
        console.error("Error occurred:", error);
        return {};
    }
}
