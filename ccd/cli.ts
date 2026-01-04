#!/usr/bin/env ts-node

const figlet = require('figlet');
const chalk = require('chalk');
const prompts = require('prompts');
import { ProcessInfoFromCli, main } from './final/process_handling';
import { readFileSync } from 'fs';
import { parse } from 'jsonc-parser';
import { Logger } from './utils/common_utils/customLogger';

const logger = Logger.getInstance();

function loadConfigDefaults() {
  try {
    const fileContent = readFileSync('./cloneConfig.jsonc', 'utf-8');
    return parse(fileContent);
  } catch (err) {
    console.error("Error reading the config file:", err);
    process.exit(1);
  }
}

function displayHeader() {
  logger.essential(chalk.blue(
    figlet.textSync('Code Clone Detector', {
      font: 'Swamp Land',
      horizontalLayout: 'fitted',
      verticalLayout: 'fitted'
    })
  ));
}

async function runCli() {
  displayHeader();
  const configDefaults = loadConfigDefaults();

  const initialAnswers = await prompts([
    {
      type: 'select',
      name: 'mode',
      message: 'Select the operation mode:',
      choices: [
        { title: 'compare', value: 'compare' },
        { title: 'store', value: 'store' },
        { title: 'generate', value: 'generate' },
        { title: 'update', value: 'update' }
      ],
    },
    {
      type: (prev) => (prev ? 'text' : null),
      name: 'directoryToStoreInDb',
      message: 'Enter the path of the directory from which files will be stored in the database:',
    },
    {
      type: (prev, values) => (values.mode === 'compare' || values.mode === 'generate' ? 'text' : null),
      name: 'directoryToSearchInDb',
      message: 'Enter the path of the directory to search in the database:',
    },
    {
      type: 'confirm',
      name: 'editStorePath',
      message: 'Do you want to edit the store path?',
      initial: false,
    },
    {
      type: (prev) => prev ? 'text' : null,
      name: 'storePath',
      message: 'Enter the store path:',
      initial: configDefaults.storePath
    },
    {
      type: 'confirm',
      name: 'customizeOptions',
      message: 'Do you want to customize the options?',
      initial: false,
    }
  ]);

  const storePath = initialAnswers.editStorePath ? initialAnswers.storePath : configDefaults.storePath;

  if (initialAnswers.customizeOptions) {
    const options = configDefaults.options;
    const additionalConfig = {
      ignoreFilePath: configDefaults.ignoreFilePath.join(', '),
      logLevel: configDefaults.logLevel,
      workerCount: configDefaults.workerCount,
      storePath: configDefaults.storePath,
      batchSize: configDefaults.batchSize,
    };

    const optionsQuestions = [
      {
        type: 'number',
        name: 'minTokens',
        message: 'Minimum number of tokens',
        initial: options.minTokens,
      },
      {
        type: 'toggle',
        name: 'ignoreCase',
        message: 'Whether to ignore case in comparison',
        initial: options.ignoreCase,
        active: 'true',
        inactive: 'false',
      },
      {
        type: 'number',
        name: 'minLines',
        message: 'Minimum number of lines',
        initial: options.minLines,
      },
      {
        type: 'number',
        name: 'maxLines',
        message: 'Maximum number of lines',
        initial: options.maxLines,
      },
      {
        type: 'list',
        name: 'ignorePattern',
        message: 'Patterns to ignore (comma-separated regex)',
        initial: options.ignorePattern.join(', '),
        separator: ',',
      },
      {
        type: 'text',
        name: 'maxSize',
        message: 'Maximum file size',
        initial: options.maxSize,
      },
      {
        type: 'text',
        name: 'threshold',
        message: 'Threshold for comparisons',
        initial: options.threshold,
      },
      {
        type: 'list',
        name: 'ignoreFilePath',
        message: 'File paths to ignore (comma-separated)',
        initial: additionalConfig.ignoreFilePath,
        separator: ',',
      },
      {
        type: 'number',
        name: 'logLevel',
        message: 'Logging level',
        initial: additionalConfig.logLevel,
      },
      {
        type: 'number',
        name: 'workerCount',
        message: 'Number of worker threads',
        initial: additionalConfig.workerCount,
      },
      {
        type: 'text',
        name: 'storePath',
        message: 'Path to the store',
        initial: additionalConfig.storePath,
      },
      {
        type: 'number',
        name: 'batchSize',
        message: 'Batch size for processing',
        initial: additionalConfig.batchSize,
      }
    ];

    const optionsAnswers = await prompts(optionsQuestions);

    const finalConfig: ProcessInfoFromCli = {
      mode: initialAnswers.mode,
      diectoryToStoreInDb: initialAnswers.directoryToStoreInDb || "",
      diectoryToSearchInDb: initialAnswers.directoryToSearchInDb || "",
      storePath: optionsAnswers.storePath,
      options: {
        minTokens: optionsAnswers.minTokens,
        ignoreCase: optionsAnswers.ignoreCase,
        minLines: optionsAnswers.minLines,
        maxLines: optionsAnswers.maxLines,
        ignorePattern: optionsAnswers.ignorePattern,
        maxSize: optionsAnswers.maxSize,
        threshold: optionsAnswers.threshold,
      },
      batchSize: optionsAnswers.batchSize,
      workerCount: optionsAnswers.workerCount,
      ignoreFilePath: optionsAnswers.ignoreFilePath,
      logLevel: optionsAnswers.logLevel,
    };

    logger.essential("Final configuration:", finalConfig);
    main(finalConfig);
  } else {
    const finalConfig: ProcessInfoFromCli = {
      mode: initialAnswers.mode,
      diectoryToStoreInDb: initialAnswers.directoryToStoreInDb || "",
      diectoryToSearchInDb: initialAnswers.directoryToSearchInDb || "",
      storePath: storePath,
      options: configDefaults.options,
      batchSize: configDefaults.batchSize,
      workerCount: configDefaults.workerCount,
      ignoreFilePath: configDefaults.ignoreFilePath,
      logLevel: configDefaults.logLevel,
    };

    logger.essential("Final configuration:", finalConfig);
    main(finalConfig);
  }
}

runCli();
