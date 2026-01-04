# Code Clone Detection Tool

This is a lightweight CLI code clone detection tool which works on over 150 different formats.

## Installation

1. Clone the Repository
2. Navigate to the cloned folder
3. Ensure you are using node version 20.0 and have yarn
4. Install Dependencies
```bash
yarn install
```
5. Run the CLI tool
```bash
yarn ccd
```

## Usage
1. After running the CLI the following should come
![alt text](img/image.png)
2. **Choose mode of operation**
    a. **Compare** - In this mode 2 directories will have to be provided. 1 will be stored in the database and the other would be searched in the database. Will check before run if the database to store in db has been stored already and if it has been, then if it is up-to-date or not.
    b. **Store** - In this mode only 1 directory has to be provided and it will be stored in the database
    c. **Generate** - In this mode 2 directories will have to be provided and the directory to be stored has to be stored in the db before hand.
    d. **Update** - This will be used to update a database
![alt text](img/image-1.png)
3. **Enter StorePath** - Here you can either specify a custom storepath for the database and clone storage or you can go with the default storage
4. **Edit options** - You can either go with the defaults or enter your own values in this. 
    a. If you want to change the defaults then navigate to the cloneConfig.jsonc file and change them to your liking
5. **Finding reports** - Navigate to the storePath and go to clone Store. Find the file name which matches with your run time and confirm it by checking the details.json inside it. You will find the mergedClones.json and the html report here.

## Code Flow
### Store
![alt text](img/image-2.png)
1. **Entry File** - ccd/utils/store_code_db/processDirectory/ts
2. **Get All File Paths** - ccd/utils/common_utils/getFilePaths.ts
3. **Token Maps** - ccd/utils/common_utils/tokenizer_utils/tokenizerUtils.ts
4. **Is Element in DB?** - ccd/rocksDb/customRocksDb.ts
### Finding Clones
![alt text](img/image-3.png)
1. All files related to this are in ccd/utils/find_clones/
2. Main file responsible for everything is ccd/utils/find_clones/findClones.ts
3. Worker threads are managed from runWorkers.ts
4. Actual clones are found by workers.ts
5. Json writing done by ccd/utils/common_utils/json_utils
   
### Updating Database
![alt text](img/image-4.png)
1. Everything related to this is in dbUpdate.ts
2. **getGitDiff.ts** - Finds the files which have changes
3. **removeKeys.ts** - Removes keys from the db which have changed
4. **addKeys.ts** - Adds the keys to the db from the changed files 

## Storage Structure
### Overall
![alt text](img/image-5.png)
### Clone Storage and Details
#### Part 1
![alt text](img/image-6.png)
#### Part 2
![alt text](img/image-7.png)
### Database Storage And Details
![alt text](img/image-8.png)


## Options
1. **MinTokens** - The minimum number of similar tokens in 2 pieces of code before they are flagged. Higher values mean lesser granularity in searc
2. **ignoreCase** - Set to false by default
3. **minLines** - Minimum number of lines in a file to be tokenized
4. **maxLines** - Maximum number of lines in a file to be tokenized
5. **maxSize** - Maximum size of the file to be tokenized
6. **ignorePattern** - Regex will be be ignored when tokenizing a file. Example, import statement
7. **ignoreFilePath** - File path or the parts mentioned in this array will be ignored from tokenization
8. **workerCount** - Defined the number of threads utilized while multithreading
9. **storePath** - Gives the default storing path for the database and the clones
10. **batchSize** - Decides the batch size used when storing to rocksDb. High batch size will give better speed in storing.