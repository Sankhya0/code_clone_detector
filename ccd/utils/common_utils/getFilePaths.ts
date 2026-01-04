import * as fs from "fs";
import * as path from "path";
import { FORMATS } from "./tokenizer_utils/formats";
import ignore from "ignore";
import { Logger } from "./customLogger";

const logger = Logger.getInstance();

export const getFileContent = (
    filePath: string,
    ignorePatterns?: RegExp[]
): string => {
    try {
        // Read the file content
        let content = fs.readFileSync(filePath, "utf-8");

        // Apply all ignore patterns to the content
        if (ignorePatterns) {
            ignorePatterns.forEach((pattern) => {
                // Ensure the pattern has the 'g' flag for global replacement
                const globalPattern = new RegExp(
                    pattern.source,
                    "g" + (pattern.flags.includes("g") ? "" : pattern.flags)
                );
                content = content.replace(globalPattern, "");
            });
        }

        return content;
    } catch (error) {
        console.error(`Error reading file: ${filePath}`);
        console.error(error.stack);
        throw error;
    }
};

interface IgnoreManager {
    add: (patterns: string | string[]) => IgnoreManager;
    ignores: (testPath: string) => boolean;
}

export const getAllFilePaths = (
    dir: string,
    rootDir: string,
    patterns: string[] = [],
    arrayOfFiles: string[] = []
): string[] => {
    try {
        const ig = ignore();
        ig.add(patterns); // Add glob ignore patterns

        const walkDirectory = (currentDir: string) => {
            const files = fs.readdirSync(currentDir);

            files.forEach((file) => {
                const fullPath = path.join(currentDir, file);
                if (fs.statSync(fullPath).isDirectory()) {
                    walkDirectory(fullPath);
                } else {
                    const relativePath = path.relative(rootDir, fullPath);
                    if (!ig.ignores(relativePath)) {
                        arrayOfFiles.push(fullPath);
                    }
                }
            });
        };

        walkDirectory(dir);
        return arrayOfFiles;
    } catch (error) {
        console.error(`Error getting file paths from directory: ${dir}`);
        console.error(error.stack);
        throw error;
    }
};
