import RocksDB from "rocksdb";
import { ICustomMapFrame } from "../Interfaces/customInterface";
import { Logger } from "../utils/common_utils/customLogger";

const logger = Logger.getInstance();

export async function openDatabase(db: RocksDB): Promise<void> {
    return new Promise((resolve, reject) => {
        db.open((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

export async function closeDatabase(db: RocksDB): Promise<void> {
    return new Promise((resolve, reject) => {
        db.close((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

export async function removeKeys(pathDb: string, del: string[]): Promise<void> {
    logger.debugInfo(`Removing keys from database at ${pathDb}`);
    logger.debugInfo(del.join(", "));
    const db = new RocksDB(pathDb);
    await openDatabase(db);
    await processEntries(db, del);
    await closeDatabase(db);
}

export async function processEntries(
    db: RocksDB,
    del: string[]
): Promise<void> {
    const iterator = db.iterator();
    await new Promise<void>((resolve, reject) => {
        function processNext() {
            iterator.next(async (err, key, value) => {
                if (err) {
                    reject(err);
                    return;
                }
                if (!key || !value) {
                    resolve(); // End of database
                    return;
                }
                await handleEntry(db, key as Buffer, value as Buffer, del);
                processNext();
            });
        }
        processNext();
    });
    await new Promise<void>((resolve, reject) => {
        iterator.end((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

async function handleEntry(
    db: RocksDB,
    key: Buffer,
    value: Buffer,
    del: string[]
): Promise<void> {
    const keyString = key.toString();
    const valueString = value.toString();

    logger.debugInfo(`Processing key ${keyString}`);

    let entries: ICustomMapFrame[];
    try {
        entries = JSON.parse(valueString);
    } catch (parseErr) {
        console.error(`Failed to parse JSON for key ${keyString}: ${parseErr}`);
        return;
    }

    // Filter out entries whose sourceId is in the `del` array
    const filteredEntries = entries.filter(
        (entry) => !del.includes(entry.sourceId)
    );

    if (filteredEntries.length === 0) {
        // If the filtered array is empty, delete the key
        return new Promise<void>((resolve, reject) => {
            db.del(key, (delErr) => {
                if (delErr) {
                    console.error(
                        `Failed to delete key ${keyString}: ${delErr}`
                    );
                    reject(delErr);
                } else {
                    logger.debugInfo(`Key ${keyString} deleted because it's empty after filtering.`);
                    resolve();
                }
            });
        });
    } else if (filteredEntries.length !== entries.length) {
        // If there are fewer entries than before, update the database
        return new Promise<void>((resolve, reject) => {
            db.put(
                key,
                Buffer.from(JSON.stringify(filteredEntries)),
                (putErr) => {
                    if (putErr) {
                        console.error(
                            `Failed to update key ${keyString}: ${putErr}`
                        );
                        reject(putErr);
                    } else {
                        logger.debugInfo(
                            `Key ${keyString} updated with filtered entries.`
                        );
                        resolve();
                    }
                }
            );
        });
    }
}
