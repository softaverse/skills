# Important Rules and Requirements

## Core Rules

- **Always ask approval** before running conversions
- **Always ask approval** before modifying source code
- **Do NOT delete** the original PNG/JPG files — keep them as backup
- **Skip files** that already have a `.webp` counterpart unless user passes `--force`

- **Change references only with `scripts/update-image-references.sh`**, never with a blanket search and replace of the extension
- **Do not guess** a reference the script leaves unchanged: open the listed line and work out the path first

## Configuration

### Default Quality

Default quality is 80 (good balance between size and visual fidelity).

User can override with parameter: `/optimize-images quality=90`

### Quality Guidelines

- `quality=80` (default): Good balance, recommended for most use cases
- `quality=90`: Higher fidelity, larger file size
- `quality=70`: More aggressive compression, acceptable for most web images

## Setup Requirements

### Check for cwebp

If `cwebp` is not installed, tell the user to install it:

```bash
# macOS
brew install webp

# Linux (Ubuntu/Debian)
sudo apt-get install webp

# Linux (Fedora/RHEL)
sudo dnf install webp
```

### Check for perl

`update-image-references.sh` needs `perl` 5.10 or later (no extra modules). macOS and most Linux systems already have it; minimal ones may not (`apk add perl`, `sudo dnf install perl-interpreter`).

## Target Directory

**Default target:** Current project's `public/images/` directory

User can specify a custom target directory: `/optimize-images dir=assets/images`

## Supported Formats

Convert from:
- `.png` — PNG images
- `.jpg`, `.jpeg` — JPEG images

Convert to:
- `.webp` — WebP format

## Source Code Extensions

Search for references in these file types:
- `.tsx` — React TypeScript components
- `.ts` — TypeScript files
- `.jsx`, `.js` — JavaScript files
- `.css` — CSS stylesheets
