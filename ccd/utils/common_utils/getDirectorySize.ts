import fs from "fs";
import path from "path";

export const getDirectorySize = async (
    directoryPath: string
): Promise<number> => {
    try {
        const entries = await fs.promises.readdir(directoryPath, {
            withFileTypes: true,
        });
        const sizePromises = entries.map(async (dirent) => {
            const fullPath = path.join(directoryPath, dirent.name);
            try {
                const stats = await fs.promises.stat(fullPath);
                if (stats.isDirectory()) {
                    return getDirectorySize(fullPath); // Recursive call for subdirectories
                } else {
                    return stats.size; // Return size of the file
                }
            } catch (err) {
                console.error(
                    `Error getting stats for file '${fullPath}': ${err.stack}`
                );
                throw err;
            }
        });

        const sizes = await Promise.all(sizePromises);
        return sizes.reduce((total, size) => total + size, 0); // Sum up all sizes
    } catch (err) {
        console.error(
            `Error reading directory '${directoryPath}': ${err.stack}`
        );
        throw err; // Rethrow errors to be caught by the caller
    }
};
