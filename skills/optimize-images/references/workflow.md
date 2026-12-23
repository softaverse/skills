# Optimize-Images Workflow

## Step 1: Scan for images

Find all PNG and JPG files in the target directory (default: current project's `public/images/`):

```bash
./scripts/scan-images.sh <target_dir>
```

List each file with its size so the user can see what will be processed.

## Step 2: Show the plan

Before doing anything, show the user:
- A table of all images found with current sizes
- The output path for each `.webp` file (same location, same name, `.webp` extension)
- The `cwebp` command that will be used: `cwebp -q 80 <input> -o <output>`
- Ask for explicit approval before proceeding

## Step 3: Convert images

After approval, for each image:
1. Run `cwebp -q 80 "<input>" -o "${input%.*}.webp"`
2. Show before/after size comparison
3. Calculate savings percentage

Use a loop like:
```bash
for f in <list_of_files>; do
  cwebp -q 80 "$f" -o "${f%.*}.webp"
  original=$(wc -c < "$f")
  compressed=$(wc -c < "${f%.*}.webp")
  echo "$f: $(numfmt --to=iec $original) → $(numfmt --to=iec $compressed)"
done
```

## Step 4: Update source code references

After conversion, preview the changes once per original extension that was converted (`png`, `jpg`, `jpeg`):

```bash
DRY_RUN=true ./scripts/update-image-references.sh <src_dir> png webp
```

The preview lists each reference that would change (`file:line`), and each one left unchanged with the reason. Show both lists to the user and ask for approval, then run the same command without `DRY_RUN=true`.

For the references left unchanged (import aliases such as `@/assets/hero.png`, paths built from variables, images that were not converted), open the listed line and edit it by hand only when you can tell which file it points to. See [scripts.md](./scripts.md) for the exact rules.

## Step 5: Summary

Show a final summary table:
- Total original size
- Total compressed size  
- Total savings (MB and %)
- List of updated source files
