import { workerData, parentPort } from "worker_threads";
import { getMapFramesFromTokensMap } from "../common_utils/tokenizer_utils/getMapFramesFromTokensMap";
import { generateTokenMapsFromFilePaths } from "../common_utils/tokenizer_utils/getTokenMapsFromFilePaths";
import { ICustomClone } from "../../Interfaces/defaultInterfaces";
import { ICustomMapFrame } from "../../Interfaces/customInterface";
import { createClone, enlargeClone } from "../../Interfaces/cloneInterfaces";
import { RocksDbStore } from "../../rocksDb/customRocksDb";
import { Logger } from "../common_utils/customLogger";
import { writeClonesToFile } from "../common_utils/json_utils/jsonCreateAndMerge";
import { IOptions } from "@jscpd/core";

const logger = Logger.getInstance();

logger.essential(`Worker data received:, ${workerData}`, 1); 

const { files, dbPath, options, storeClonePath, workerThreadIndex } = workerData;
async function temp() {
  logger.essential("Processing files in worker", workerThreadIndex);
  await processFiles(files, dbPath, options);
}

temp();

// Improved error handling
process.on("uncaughtException", (error) => {
  logger.essential(`Uncaught exception in worker:", ${error}`, 1);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.essential(`Unhandled rejection in worker:", ${reason}`, 1);
});

async function checkForDuplicates(
  format: string,
  mapFrames: ICustomMapFrame[],
  dbStore: RocksDbStore,
  options: IOptions
): Promise<ICustomClone[]> {

  
  try {
    await dbStore.openReadOnlyDb(format);
  } catch (error) {
    logger.essential(`Error opening db: ${error}`, 1);
  }

  const clones: ICustomClone[] = [];
  let currentClones: ICustomClone[] = [];

  for (const mapFrame of mapFrames) {
    let existingFrames: ICustomMapFrame[] = [];
    logger.debugInfo(`${mapFrame.id},${format}`, 3);
    
    try {
      existingFrames = await dbStore.get(mapFrame.id);
    } catch (error) {
      continue;
    }

    if (existingFrames.length > 0) {
      logger.debugInfo(`Found existing frames: ${existingFrames.length}`, 3);
      
      for (const existingFrame of existingFrames) {
        if (existingFrame.sourceId !== mapFrame.sourceId) {
          let matchingClone = currentClones.find(clone => 
            clone.duplicationA.sourceId === mapFrame.sourceId &&
            clone.duplicationB.sourceId === existingFrame.sourceId
          );

          if (matchingClone) {
            enlargeClone(matchingClone, mapFrame, existingFrame);
          } else {
            const newClone = createClone(format, mapFrame, existingFrame);
            currentClones.push(newClone);
          }
        }
      }
    } else {
      // Check if any current clones have ended
      const endedClones = currentClones.filter(clone => 
        clone.duplicationA.end < mapFrame.start
      );

      clones.push(...endedClones);
      currentClones = currentClones.filter(clone => 
        clone.duplicationA.end >= mapFrame.start
      );
    }
  }

  // Add any remaining current clones to the final list
  clones.push(...currentClones);

  return clones;
}


async function processFiles(files: string[], dbPath: string, options: IOptions): Promise<void> {
  logger.essential("Processing files in worker", workerThreadIndex);

  const dbStore = new RocksDbStore();
  dbStore.pathDirectorySet(dbPath);

  let allClones: ICustomClone[] = []; // Ensure allClones is explicitly typed

  for (const filePath of files) {
    logger.essential("Processing file:", filePath);
    const tokenMaps = await generateTokenMapsFromFilePaths(filePath, options);
    const mapFrames = getMapFramesFromTokensMap(tokenMaps);
    if (mapFrames.length === 0) {
      continue;
    }
    const format = tokenMaps[0].getFormat();
    logger.info(`Processing format: ${format}`, 2);

    try {
      await dbStore.openReadOnlyDb(format);
    } catch (error) {
      console.error(`Error opening db: ${error}`);
      continue; // Continue with the next file if database opening fails
    }

    const clones = await checkForDuplicates(format, mapFrames, dbStore, options);
    allClones = [...allClones, ...clones]; // Using spread operator for array merging
  }

  await dbStore.close();
  await writeClonesToFile(allClones, `clonesworker${workerThreadIndex}`, storeClonePath);
  parentPort?.postMessage(allClones);
}

// // Simplified message handling for testing
// parentPort.on('message', async (task) => {
//     // logger.essential('Worker received task:', task);
//     const { files, dbPath } = task;
//     await processFiles(files, dbPath);
// });
