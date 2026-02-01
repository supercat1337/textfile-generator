# Text File Generator

A flexible and efficient Node.js (ESM) tool for generating text files of specified sizes with customizable content. Perfect for testing, benchmarking, or creating sample data.

## Features

- 🚀 Generate files of any size (bytes, KB, MB, GB)
- 🔢 Create multiple files with one command
- 📝 Customizable file names with prefix and suffix
- 🎲 Built-in content generators (random text, date-based)
- 🛠️ Support for custom content generators
- 📊 Verbose mode for detailed configuration display

## Installation

```bash
git clone https://github.com/supercat1337/textfile-generator.git
cd textfile-generator
npm install
```

## Quick Start

Generate a single 10MB file:
```bash
node generate-files.js -o ./data -s "10 MB"
```

Generate 5 files of 500KB each with date-based content:
```bash
node generate-files.js -o ./logs -s "500 KB" -c 5 -d
```

## Usage

```bash
node generate-files.js [options]
```

### Options

| Option | Description | Default |
|--------|-------------|---------|
| `-o, --output <dir>` | Output directory | `./output` |
| `-s, --size <size>` | Target file size | `1MB` |
| `-c, --count <number>` | Number of files to generate | `1` |
| `-p, --prefix <text>` | File name prefix | `generated-file` |
| `-x, --suffix <ext>` | File name suffix/extension | `.txt` |
| `-d, --date-generator` | Use date-based string generator | `false` |
| `-g, --custom <module>` | Path to custom string generator module | - |
| `-v, --verbose` | Show detailed configuration | `false` |
| `-h, --help` | Show help message | - |

### Size Format

The size parameter accepts various formats:
- `"10 MB"` - megabytes
- `"1.5 GB"` - gigabytes  
- `"500 KB"` - kilobytes
- `"1024"` - bytes (no unit specified)
- `"2.5mb"` - case-insensitive units

## Examples

### Basic Usage
```bash
# Generate a single 10MB file
node generate-files.js -o ./data -s "10 MB"

# Generate 3 files with custom names
node generate-files.js -o ./output -s "2 MB" -p "data" -x ".log" -c 3
```

### Content Generators

**Date-based generator:**
```bash
node generate-files.js -o ./logs -s "500 KB" -c 5 -d
```

**Custom generator:**
```bash
# Use a custom generator module
node generate-files.js -o ./output -s "1 MB" -g ./my-generator.js

# Example with domain list generator
node generate-files.js -o ./output -s "1 mb" -g ./custom-gen/domain-list-gen.js
```

### Verbose Mode
```bash
node generate-files.js -o ./test -s "100 KB" -c 2 -v
```

## Custom Generators

Create your own content generator by exporting a function that returns strings:

```javascript
// my-generator.js
export default function myGenerator() {
  // Return a string that will be written to the file
  return `Custom content at ${new Date().toISOString()}\n`;
}
```

The generator function is called repeatedly until the target file size is reached.

## Requirements

- Node.js 14+ (with ESM support)

## License

MIT