// Function to encode a file path into a string that can be used as a folder name
function encodePathForFolder(path: string): string {
    return path
        .replace(/\\/g, "_b_") // Encode backslashes
        .replace(/\//g, "_f_") // Encode forward slashes
        .replace(/:/g, "_c_") // Encode colons
        .replace(/\./g, "_d_") // Encode dots
        .replace(/ /g, "_s_"); // Encode spaces
}

// Function to decode the string back into the original file path
function decodeFolderPath(encodedPath: string): string {
    return encodedPath
        .replace(/_s_/g, " ") // Decode spaces
        .replace(/_f_/g, "/") // Decode forward slashes
        .replace(/_b_/g, "\\") // Decode backslashes
        .replace(/_c_/g, ":") // Decode colons
        .replace(/_d_/g, "."); // Decode dots
}

// Function to further encode a path into a hexadecimal string
function encodeToBase64(encodedPath: string): string {
    return Buffer.from(encodedPath, "utf8").toString("base64");
}

// Function to convert Base64 back to the encoded path string
function decodeFromBase64(base64String: string): string {
    return Buffer.from(base64String, "base64").toString("utf8");
}

export function encodeFilePathToBase64(filePath: string): string {
    return encodeToBase64(encodePathForFolder(filePath));
}

export function decodeFilePathFromBase64(base64String: string): string {
    return decodeFolderPath(decodeFromBase64(base64String));
}
