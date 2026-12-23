# Optimize-Images Reusable Scripts

This directory contains modular shell scripts designed to be executed via bash commands. Each script:

1. **Runs deterministically** without consuming context (only output is loaded)
2. **Takes input parameters** for flexibility across different use cases
3. **Returns structured output** that Claude processes independently

## Available Scripts

### scan-images.sh

Find all PNG/JPG images and their current sizes.

```bash
# Scan current directory
./scripts/scan-images.sh .

# Scan specific directory
./scripts/scan-images.sh ./public/images
```

**Output**: Tab-separated file paths and sizes in bytes (paths may contain spaces)
- Line 1: `/path/to/image.png` `1024000`
- Line 2: `/path/to/image.jpg` `2048000`

### convert-images.sh

Convert images to WebP format with specified quality level.

```bash
# Convert with default quality (80)
./scripts/convert-images.sh 80 file1.png file2.jpg

# Convert with higher quality (90)
./scripts/convert-images.sh 90 ./public/images/*.png

# Force overwrite existing WebP files
FORCE=true ./scripts/convert-images.sh 80 image.png
```

**Parameters**:
- `$1` — Quality level (1-100, default: 80)
- `$2...$n` — Image file paths

**Output**: Tab-separated results for each file
- Format: `<original_path>` `<original_bytes>` `<compressed_bytes>` `<savings_%>`

### find-image-references.sh

Search source code for references to image files.

```bash
# Find references to images in src/
./scripts/find-image-references.sh ./src ./public/images

# Find references in app directory
./scripts/find-image-references.sh ./app ./assets/images
```

**Parameters**:
- `$1` — Source code directory to search
- `$2` — Image directory (used to find image basenames)

**Output**: 
- Groups matching files by image name
- Shows file, line number and context for each match
- Skips `node_modules` and `.git`

### update-image-references.sh

Point image references in source code at their converted versions (macOS and Linux compatible, needs `perl`).

```bash
# Replace .png with .webp in src/
./scripts/update-image-references.sh ./src png webp

# Replace .jpg with .webp in app/
./scripts/update-image-references.sh ./app jpg webp

# List the changes without writing them
DRY_RUN=true ./scripts/update-image-references.sh ./src png webp

# /absolute paths start from static/ instead of public/
./scripts/update-image-references.sh ./src png webp ./static
```

**Parameters**:
- `$1` — Source code directory to update
- `$2` — Old extension (without dot)
- `$3` — New extension (without dot, default: `webp`)
- `$4` — Optional folder that `/absolute` paths start from (default: the nearest `public/` folder, going up from each source file to the repository root)

**What it changes** (`.tsx`, `.ts`, `.jsx`, `.js`, `.css`):
- Whole quoted strings (`"./hero.png"`), `url(...)`, `srcset` lists, and unquoted `src=`/`href=`/`poster=` in HTML tags, with or without `?query` and `#hash`
- Only when the converted file exists. Relative and bare paths are looked up from the source file's folder, `/absolute` paths from the asset root

**What it leaves unchanged and lists with the reason**:
- Images that were not converted, and paths where no file is found (import aliases such as `@/hero.png`, `${variables}`, globs)
- Strings joined to other text with `+` in front, because the full path is unknown
- `hero.png` when `hero.jpg` sits next to it: both would be `hero.webp`

**What it leaves unchanged without listing**: external URLs (`https://`, `//`, `data:`), unquoted text, comments, variables, and longer names such as `hero.png.bak`. A path in quotes counts as a reference even inside a comment or visible text.

**Skipped folders** inside `$1`: `node_modules`, `.git`, `dist`, `build`, `out`, `.next`, `.nuxt`, `.output`, `.svelte-kit`, `.turbo`, `.cache`, `.vercel`, `.netlify`, `coverage`, `storybook-static`

**Output** (on stderr): updated files with the line of each changed reference, the references left unchanged, and the total count. Running it again changes nothing. Exits with 1 if a file could not be read or written.

## Architecture Notes

### Why Scripts Over Inline Code

According to [Claude's Agent Skills architecture](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview):

- **No context penalty**: Script code never enters context window, only output is loaded
- **Deterministic execution**: Scripts run reliably without AI reasoning
- **Reusable across conversations**: Write once, use in every invocation
- **Easy to test**: Run scripts locally to verify behavior before deploying

### How Claude Uses These Scripts

1. **Step 1 (Scan)**: `bash ./scripts/scan-images.sh ./public/images` → loads file list
2. **Step 2 (Plan)**: Claude processes output to show user a summary table
3. **Step 3 (Convert)**: `bash ./scripts/convert-images.sh 80 file1.png file2.jpg` → receives conversion results
4. **Step 4 (Find)**: `bash ./scripts/find-image-references.sh ./src ./public/images` → finds code references
5. **Step 5 (Update)**: `DRY_RUN=true bash ./scripts/update-image-references.sh ./src png webp` → lists the changes; after approval, the same command without `DRY_RUN=true` updates files

The script outputs are what inform Claude's decisions, not the script code itself.

## Best Practices for Skill Scripts

1. **Use `set -e`**: Exit on first error for predictable behavior
2. **Validate inputs**: Check required parameters and directory existence
3. **Output to stderr for logging**: `echo "message" >&2`
4. **Output to stdout for data**: Results Claude processes go to stdout
5. **Return structured data**: Tab-separated, one result per line for easy parsing
6. **Handle platform differences**: BSD and GNU tools differ (e.g., `sed -i`, `stat`), so prefer options both accept
7. **Be explicit about environment variables**: Document when scripts use `$FORCE`, `$DRY_RUN`, etc.

## Testing Scripts Locally

```bash
# Make scripts executable
chmod +x ./scripts/*.sh

# Test scan script
./scripts/scan-images.sh ./public/images

# Test convert script
./scripts/convert-images.sh 80 ./public/images/test.png

# Test find references
./scripts/find-image-references.sh ./src ./public/images
```
