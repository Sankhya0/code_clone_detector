import rocksdb from "rocksdb";
import { ensureDirSync } from "fs-extra";
import { IStore, IMapFrame } from "@jscpd/core";
import { ICustomMapFrame } from "../Interfaces/customInterface";
import { convertMapFrameToCustomMapFrame } from "../utils/common_utils/tokenizer_utils/convertMapFrameToCustomMapFrame";
import path from "path";
import { Logger } from "../utils/common_utils/customLogger";
import { promises as fs } from 'fs';

const logger = Logger.getInstance();

export interface ICustomStore<TValue, RValue> {
  namespace(name: string): Promise<void>;
  get(key: string): Promise<RValue>;
  set(key: string, value: TValue): Promise<RValue>;
  batchSet(format: string, frames: RValue[]): Promise<void>;
  close(): Promise<void>;
}

export class RocksDbStore {
  private name: string;
  private pathDirectory: string;
  private dbs: Record<string, rocksdb> = {};

  pathDirectorySet(pathDirectory: string): void {
    this.pathDirectory = pathDirectory;
  }

  async namespace(name: string): Promise<void> {
    this.name = name;
    if (!(name in this.dbs)) {
      const dbPath = path.join(this.pathDirectory, name);
      ensureDirSync(dbPath);
      const options = {
        createIfMissing: true,
        errorIfExists: false,
        compactionStyle: "level",
        levelCompactionDynamicLevelBytes: true,
        writeBufferSize: 4 * 1024 * 1024,
        maxWriteBufferNumber: 3,
        minWriteBufferNumberToMerge: 1,
        allowConcurrentMemtableWrite: true,
        enableWriteThreadAdaptiveYield: true,
        readOnly: false,
        mergeOperator: "stringAppendOperator", // built-in RocksDB merge operator
      };
      this.dbs[name] = rocksdb(dbPath);
      return new Promise((resolve, reject) => {
        this.dbs[name].open(options, (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });
    }
  }

  //This will be used only when using multithreaded reads to avoid creating lock files. Same as namespace, just readOnly = True.
  async openReadOnlyDb(name: string): Promise<void> {

    const directories = await fs.readdir(this.pathDirectory, { withFileTypes: true });
    const found = directories.some(dir => dir.isDirectory() && dir.name === name);

    if (!found) {
        return Promise.reject(new Error(`The format '${name}' is not in the db`));
    }


    this.name = name;
    if (!(name in this.dbs)) {
      const dbPath = path.join(this.pathDirectory, name);
      ensureDirSync(dbPath);
      const options = {
        createIfMissing: true,
        errorIfExists: false,
        compactionStyle: "level",
        levelCompactionDynamicLevelBytes: true,
        writeBufferSize: 4 * 1024 * 1024,
        maxWriteBufferNumber: 3,
        minWriteBufferNumberToMerge: 1,
        allowConcurrentMemtableWrite: true,
        enableWriteThreadAdaptiveYield: true,
        readOnly: true,
      };
      this.dbs[name] = rocksdb(dbPath);
      return new Promise((resolve, reject) => {
        this.dbs[name].open(options, (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });
    }
  }

  async get(key: string): Promise<ICustomMapFrame[]> {
    return new Promise((resolve, reject) => {
      this.dbs[this.name].get(key, (err, value) => {
        if (err) {
          reject(new Error(`Failed to get key ${key}: ${err.message}`));
        } else {
          resolve(JSON.parse(value.toString()));
        }
      });
    });
  }

  async set(key: string, value: IMapFrame): Promise<ICustomMapFrame> {
    await this.namespace(this.name); // Ensure namespace is initialized
    const newFrame = convertMapFrameToCustomMapFrame(value);
    return new Promise((resolve, reject) => {
      this.dbs[this.name].merge(key, JSON.stringify(newFrame), (err) => {
        if (err) {
          reject(new Error(`Failed to merge key ${key}: ${err.message}`));
        } else {
          resolve(newFrame);
        }
      });
    });
  }

  async batchSet(format: string, frames: ICustomMapFrame[]): Promise<void> {
    await this.namespace(format);
    const db = this.dbs[format];

    // Prepare the batch operation
    const batch = db.batch();
    const mergePromises = frames.map(async (frame) => {
      return new Promise<void>((resolve, reject) => {
        db.get(frame.id, (err, existingValue) => {
          // Check if the error was due to the key not being found
          if (err && !err.message.includes("NotFound")) {
            reject(err);
          } else {
            // If existingValue is undefined due to key not found, start with an empty array
            let existingFrames = existingValue
              ? JSON.parse(existingValue.toString())
              : [];

            // Ensure existingFrames is an array (in case the data was not an array)
            if (!Array.isArray(existingFrames)) {
              existingFrames = [existingFrames]; // Convert to array if not already
            }

            // Push new frame to the array
            existingFrames.push(frame);

            // Serialize and add to batch
            batch.put(frame.id, JSON.stringify(existingFrames));
            resolve(); // Indicate promise completion with no value
          }
        });
      });
    });

    await Promise.all(mergePromises);

    // Write the batch
    return new Promise<void>((resolve, reject) => {
      batch.write({ sync: false }, (err) => {
        if (err) {
          reject(new Error(`Batch write failed: ${err.message}`));
        } else {
          resolve();
        }
      });
    });
  }

  async close(): Promise<void> {
    const closingPromises = Object.values(this.dbs).map((db) => {
      return new Promise<void>((resolve, reject) => {
        db.close((err) => {
          if (err) {
            reject(new Error(`Error closing DB: ${err}`));
          } else {
            resolve();
          }
        });
      });
    });
    await Promise.all(closingPromises);
  }
}
