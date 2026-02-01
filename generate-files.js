// @ts-check

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'node:util';

/**
 * Generates a file of specified size from random strings
 * @param {string} outputPath - Path to save the file
 * @param {number} targetSize - Target size in bytes
 * @param {Function} [stringGenerator] - Callback for generating strings
 * @returns {Promise<{filePath: string, targetSize: number, actualSize: number, linesCount: number, generationTime: number, efficiency: string}>} - File creation statistics
 */
export async function generateFile(
    outputPath,
    targetSize,
    stringGenerator = defaultStringGenerator
) {
    let currentSize = 0;
    let linesCount = 0;
    const startTime = Date.now();

    try {
        await fs.access(path.dirname(outputPath));
    } catch {
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
    }

    const fileHandle = await fs.open(outputPath, 'w');
    const stream = fileHandle.createWriteStream({ encoding: 'utf8' });

    return new Promise((resolve, reject) => {
        stream.on('error', reject);

        async function writeChunk() {
            while (currentSize < targetSize) {
                const line = await Promise.resolve(stringGenerator());
                const lineWithNewline = line + '\n';
                const lineSize = Buffer.byteLength(lineWithNewline, 'utf8');

                // If adding the line would exceed target size - exit
                if (currentSize + lineSize > targetSize) {
                    break;
                }

                const canWrite = stream.write(lineWithNewline);
                currentSize += lineSize;
                linesCount++;

                if (!canWrite) {
                    stream.once('drain', writeChunk);
                    return;
                }
            }

            stream.end();
        }

        stream.on('finish', () => {
            const stats = {
                filePath: outputPath,
                targetSize,
                actualSize: currentSize,
                linesCount,
                generationTime: Date.now() - startTime,
                efficiency: ((currentSize / targetSize) * 100).toFixed(2) + '%',
            };
            resolve(stats);
        });

        writeChunk();
    }).finally(() => {
        fileHandle.close();
    });
}

/**
 * Generates multiple files
 * @param {{path: string, size: number, stringGenerator?: () => string}[]} filesConfig - File configuration
 * @param {Function} [stringGenerator] - Callback for generating strings
 * @returns {Promise<{filePath: string, targetSize: number, actualSize: number, linesCount: number, generationTime: number, efficiency: string}[]>} - Statistics for all files
 */
export async function generateMultipleFiles(filesConfig, stringGenerator) {
    const results = [];

    for (const config of filesConfig) {
        console.log(`Generating: ${config.path} (${formatSize(config.size)})`);

        const result = await generateFile(
            config.path,
            config.size,
            stringGenerator || config.stringGenerator
        );

        results.push(result);
        console.log(
            `✓ Created: ${result.filePath} - ${result.actualSize} bytes, ${result.linesCount} lines`
        );
    }

    return results;
}

/**
 * Default random string generator
 * @returns {string} - Random string
 */
export function defaultStringGenerator() {
    const length = Math.floor(Math.random() * 100) + 50; // 50-150 characters
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ';
    let result = '';

    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return result;
}

/**
 * String generator with dates
 * @returns {string} - String with date
 */
export function dateStringGenerator() {
    const timestamp = new Date().toISOString();
    const randomId = Math.random().toString(36).substr(2, 9);
    const logLevel = ['INFO', 'WARN', 'ERROR', 'DEBUG'][Math.floor(Math.random() * 4)];

    return `${timestamp} [${logLevel}] ${randomId} - Sample log message`;
}

/**
 * Format size in a human-readable way
 * @param {number} bytes - Size in bytes
 * @returns {string} - Size in human-readable format
 */
function formatSize(bytes) {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
    }

    return `${size.toFixed(2)} ${units[unitIndex]}`;
}

/**
 * Parse size string to bytes
 * @param {string} sizeStr - Size string (e.g., "10 MB", "1024", "1.5 GB")
 * @returns {number} - Size in bytes
 */
function parseSizeString(sizeStr) {
    const sizeMatch = sizeStr.match(/^([\d.]+)\s*(B|KB|MB|GB)?$/i);

    if (!sizeMatch) {
        throw new Error(
            `Invalid size format: ${sizeStr}. Use formats like "10 MB", "1024", "1.5 GB"`
        );
    }

    const [, value, unit] = sizeMatch;
    const numValue = parseFloat(value);

    switch ((unit || 'B').toUpperCase()) {
        case 'KB':
            return numValue * 1024;
        case 'MB':
            return numValue * 1024 * 1024;
        case 'GB':
            return numValue * 1024 * 1024 * 1024;
        default:
            return numValue;
    }
}

/**
 * CLI interface
 */
async function main() {
    const options = {
        output: {
            type: 'string',
            short: 'o',
            default: './output',
        },
        size: {
            type: 'string',
            short: 's',
            default: '1MB',
        },
        count: {
            type: 'string',
            short: 'c',
            default: '1',
        },
        'date-generator': {
            type: 'boolean',
            short: 'd',
        },
        custom: {
            type: 'string',
            short: 'g',
        },
        prefix: {
            type: 'string',
            short: 'p',
            default: 'generated-file',
        },
        suffix: {
            type: 'string',
            short: 'x',
            default: '.txt',
        },
        verbose: {
            type: 'boolean',
            short: 'v',
        },
        help: {
            type: 'boolean',
            short: 'h',
        },
    };

    try {
        const { values, positionals } = parseArgs({
            // @ts-expect-error
            options,
            allowPositionals: true,
            strict: false,
        });

        // Show help if requested
        if (values.help) {
            showHelp();
            process.exit(0);
        }

        if (!values.size || typeof values.size !== 'string') {
            throw new Error('Size parameter is required. Use -s or --size to specify the size.');
        }

        if (!values.output || typeof values.output !== 'string') {
            throw new Error('Output directory is required. Use -o or --output to specify it.');
        }

        if (!values.prefix || typeof values.prefix !== 'string') {
            throw new Error('Prefix must be a string.');
        }

        if (!values.suffix || typeof values.suffix !== 'string') {
            throw new Error('Suffix must be a string.');
        }

        if (!values.count || typeof values.count !== 'string') {
            throw new Error('File count must be a positive integer.');
        }

        // Parse size
        const targetSize = parseSizeString(values.size);
        const fileCount = parseInt(values.count, 10);

        if (isNaN(fileCount) || fileCount <= 0) {
            throw new Error(`Invalid file count: ${values.count}. Must be a positive integer.`);
        }

        // Select string generator
        let stringGenerator = defaultStringGenerator;
        let generatorName = 'default';

        if (values['date-generator']) {
            stringGenerator = dateStringGenerator;
            generatorName = 'date';
        } else if (values.custom) {
            if (!values.custom || typeof values.custom !== 'string') {
                throw new Error('Custom generator path must be a valid string.');
            }

            const customModulePath = values.custom;
            const __dirname = path.dirname(fileURLToPath(import.meta.url));
            const fullPath = path.resolve(__dirname, customModulePath);

            try {
                console.log(`Loading custom generator from: ${fullPath}`);
                const customModule = await import('file://' + fullPath);
                stringGenerator = customModule.default || customModule.stringGenerator;
                generatorName = `custom (${path.basename(fullPath)})`;
                console.log(`✓ Loaded custom generator from: ${fullPath}`);
            } catch (error) {
                let err = error instanceof Error ? error : new Error(String(error));
                console.error(`Failed to load custom generator: ${err.message}`);
                process.exit(1);
            }
        }

        // Generate files
        const filesConfig = Array.from({ length: fileCount }, (_, i) => {
            if (!values.output || typeof values.output !== 'string') {
                throw new Error('Output directory must be a valid string.');
            }

            return {
                path: path.join(values.output, `${values.prefix}-${i + 1}${values.suffix}`),
                size: targetSize,
            };
        });

        if (values.verbose) {
            console.log(`\nConfiguration:`);
            console.log(`  Output directory: ${values.output}`);
            console.log(`  Target size: ${formatSize(targetSize)} per file`);
            console.log(`  File count: ${fileCount}`);
            console.log(`  File prefix: ${values.prefix}`);
            console.log(`  File suffix: ${values.suffix}`);
            console.log(`  String generator: ${generatorName}\n`);
        } else {
            console.log(`\nGenerating ${fileCount} file(s) in "${values.output}"`);
            console.log(`Target size: ${formatSize(targetSize)} per file`);
        }

        try {
            const results = await generateMultipleFiles(filesConfig, stringGenerator);

            console.log('\n=== Summary ===');
            results.forEach((stats, i) => {
                console.log(`${i + 1}. ${path.basename(stats.filePath)}:`);
                console.log(
                    `   Size: ${formatSize(stats.actualSize)} (target: ${formatSize(stats.targetSize)})`
                );
                console.log(`   Lines: ${stats.linesCount}`);
                console.log(`   Time: ${stats.generationTime}ms`);
                console.log(`   Efficiency: ${stats.efficiency}\n`);
            });

            const totalSize = results.reduce((sum, r) => sum + r.actualSize, 0);
            const totalTime = results.reduce((sum, r) => sum + r.generationTime, 0);
            console.log(`Total generated: ${formatSize(totalSize)} in ${totalTime}ms`);
        } catch (error) {
            let err = error instanceof Error ? error : new Error(String(error));
            console.error('Error generating files:', err.message);
            process.exit(1);
        }
    } catch (error) {
        let err = error instanceof Error ? error : new Error(String(error));
        console.error('Error parsing arguments:', err.message);
        showHelp();
        process.exit(1);
    }
}

/**
 * Display help message
 */
function showHelp() {
    console.log(`
File Generator - Creates files of specified size with random content

Usage:
  node generate-files.js [options]

Options:
  -o, --output <dir>     Output directory (default: ./output)
  -s, --size <size>      Target file size (default: 1MB)
                         Examples: "10 MB", "1024", "1.5 GB", "500 KB"
  -c, --count <number>   Number of files to generate (default: 1)
  -p, --prefix <text>    File name prefix (default: generated-file)
  -x, --suffix <ext>     File name suffix/extension (default: .txt)
  -d, --date-generator   Use date-based string generator
  -g, --custom <module>  Path to custom string generator module
  -v, --verbose         Show detailed configuration
  -h, --help            Show this help message

Examples:
  # Generate a single 10MB file
  node generate-files.js -o ./data -s "10 MB"

  # Generate 5 files of 500KB each with date generator
  node generate-files.js -o ./logs -s "500 KB" -c 5 -d

  # Generate files with custom prefix and suffix
  node generate-files.js -o ./output -s "2 MB" -p "data" -x ".log" -c 3

  # Use custom string generator
  node generate-files.js -o ./output -s "1 MB" -g ./my-generator.js
  # e.g., with a domain list generator:
  node generate-files.js -o ./output -s "1 mb" -g ./custom-gens/domain-list-gen.js

  # Verbose output
  node generate-files.js -o ./test -s "100 KB" -c 2 -v
  `);
}

// Example of custom generator (can be saved in a separate file)
/*
// custom-generator.js
export default function customStringGenerator() {
  const adjectives = ['Quick', 'Lazy', 'Happy', 'Brave', 'Calm'];
  const nouns = ['Fox', 'Dog', 'Cat', 'Lion', 'Bear'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return `The ${adj} ${noun} jumps over the fence`;
}
*/

// CLI launch
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    main().catch(console.error);
}
