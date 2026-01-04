import { execSync } from "child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { IOptions } from "../../../Interfaces/defaultInterfaces";
import { Logger } from "../customLogger";

const logger = Logger.getInstance();

interface CommitEntry {
    directoryPath: string;
    dateAndTime: string;
    options: IOptions;
    commitHash: string;
}

export const storeCommitHash = (
    directoryPath: string,
    storePath: string,
    options: IOptions
): void => {
    const filePath = path.join(storePath, "commitHash.json");
    if (!existsSync(storePath)) {
        mkdirSync(storePath, { recursive: true });
    }

    try {
        const commitHash = getCurrentCommitHash(directoryPath);
        if (commitHash === null) {
            logger.essential(`Directory ${directoryPath} is not a git repository.`);
            return;
        }

        const dateAndTime = new Date().toISOString();
        const commitEntry: CommitEntry = {
            directoryPath,
            dateAndTime,
            options,
            commitHash,
        };

        let commits: CommitEntry[] = [];
        if (existsSync(filePath)) {
            const existingData = readFileSync(filePath, { encoding: "utf8" });
            commits = JSON.parse(existingData);
        }

        commits.push(commitEntry);

        try {
            writeFileSync(filePath, JSON.stringify(commits, null, 2));
            logger.essential(`Appended commit hash and details to ${filePath}`);
        } catch (error) {
            console.error(
                `Error appending commit details to file at ${filePath}:`,
                error
            );
        }
    } catch (error) {
        console.error(`Error storing commit hash:`, error);
    }
};

export const getCurrentCommitHash = (directoryPath: string): string | null => {
    try {
        const commitHash = execSync("git rev-parse HEAD", {
            cwd: directoryPath,
        })
            .toString()
            .trim();
        return commitHash;
    } catch (error) {
        console.error(`Error getting current commit hash:`, error);
        return null;
    }
};

export const readLatestCommitFromFile = (storePath: string): string | null => {
    const filePath = path.join(storePath, "commitHash.json");

    try {
        const fileContent = readFileSync(filePath, { encoding: "utf8" });
        const commits: CommitEntry[] = JSON.parse(fileContent);
        const latestCommit = commits[commits.length - 1];

        if (latestCommit) {
            return latestCommit.commitHash;
        }
        return null; // Return null if no commits found
    } catch (error) {
        console.error(`Error reading from file at ${filePath}:`, error);
        return null;
    }
};

export const readLatestOptionsFromFile = (
    storePath: string
): IOptions | null => {
    const filePath = path.join(storePath, "commitHash.json");

    try {
        const fileContent = readFileSync(filePath, { encoding: "utf8" });
        const commits: CommitEntry[] = JSON.parse(fileContent);
        const latestCommit = commits[commits.length - 1];

        if (latestCommit) {
            return latestCommit.options;
        }
        return null; // Return null if no commits found
    } catch (error) {
        console.error(`Error reading from file at ${filePath}:`, error);
        return null;
    }
};
