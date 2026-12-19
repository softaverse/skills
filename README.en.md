# Softaverse Skills

[繁體中文](README.md) | **English**

[![Install via skills.sh](https://img.shields.io/badge/skills.sh-install-green)](https://skills.sh/softaverse/skills)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

This repository contains [Agent Skills](https://agentskills.io/home) for everyday
development work — code review, documentation, design extraction, and skill authoring.
They are plain Markdown, so they work with Claude Code, Cursor, Codex, and every other
agent that reads `SKILL.md`.

> [!NOTE]
> This repository is under active development.

## Installation

You need **Node.js 18+** for the installer. Install with the open
[`skills` CLI](https://github.com/vercel-labs/skills), which copies the skills into your
agent's skills folder:

```bash
# Pick skills and agents interactively
npx skills add softaverse/skills

# See what's in here without installing
npx skills add softaverse/skills --list
```

### Install one skill

Every skill can be installed on its own. Use the folder name from the list below:

```bash
# For all your projects (user level), into Claude Code
npx skills add softaverse/skills --skill yt-download -g -a claude-code

# Several skills, into Claude Code and Cursor
npx skills add softaverse/skills --skill optimize-images --skill disk-audit -g -a claude-code -a cursor
```

Each skill's folder has its own README with its install command, requirements, and
example prompts.

### Install everything

```bash
# Every skill, into Claude Code only
npx skills add softaverse/skills --skill '*' -g -a claude-code

# Every skill, into every supported agent
npx skills add softaverse/skills --all
```

### Where skills go

- With `-g`, skills are installed at user level (`~/.claude/skills/` for Claude Code) and
  work in every project.
- Without `-g`, they go into the current project (`.claude/skills/`), which you can commit
  so your team gets them too.

### Manual install (without npx)

Skills are plain folders, so you can also copy them yourself:

```bash
git clone --depth 1 https://github.com/softaverse/skills.git /tmp/softaverse-skills
cp -R /tmp/softaverse-skills/skills/yt-download ~/.claude/skills/
```

### Requirements

Most skills are plain instructions and need nothing else. A few call local tools you
install once — they are marked **needs:** in the list below, and each skill's README has
the install commands.

## Using the skills

You don't need to call a skill by name: describe what you want ("my disk is full",
"download this YouTube video") and the agent loads the matching skill. In Claude Code you
can also call one directly, e.g. `/disk-audit`.

## Updating and removing

```bash
# Update everything installed from this repo (offers to remove obsolete skills)
npx skills update

# Update or remove one skill
npx skills update yt-download
npx skills remove yt-download
```

## Available Skills

<!-- BEGIN SKILLS -->
- **Code and review**
  - [**Code Reviewer**](./skills/code-reviewer) — review recently changed code for bugs, security, and performance issues.
  - [**Explain Code**](./skills/explain-code) — explain code with visual diagrams and everyday analogies, for teaching and onboarding.
  - [**Explain Concept**](./skills/explain-concept) — explain a technology as an evolution story: the problem it solves, what changed, a minimal example, and whether you need it.
  - [**Git Commit Optimizer**](./skills/git-commit-optimizer) — write conventional commits, split large diffs, and clean up commit history.
- **Design and assets**
  - [**Extract Design System**](./skills/extract-design-system) — pull design tokens and reusable components out of a website URL or local HTML file.
  - [**Web Design Vocabulary**](./skills/web-design-vocabulary) — discuss how a website should look in shared terms: turn vague feelings into 300 named styles, compare directions with a visual board, and keep a record of agreed decisions. **needs:** Python 3.
  - [**Web Motion Vocabulary**](./skills/web-motion-vocabulary) — guide a web-animation beginner to the effects their site should have: 20 named effects (entrance, cursor, text, scroll storytelling, visual extras) with live demos on a scrollable comparison page, the tool behind each (Motion, GSAP, Lenis, Magic UI, React Bits, Three.js, Lottie), an animation budget, and an animation plan to hand off — plus a Chinese catalog of every official React Bits and Magic UI component. **needs:** Python 3.
  - [**Web Media Vocabulary**](./skills/web-media-vocabulary) — choose a website's photos, hero background video, illustrations, and icon set from free, commercially usable stock (Pexels, Unsplash, Pixabay, Openverse, Iconify): 59 named media styles, a Chinese catalog of all 199 commercially usable Iconify icon sets, slot-by-slot search with license filtering, a comparison page cropped to each slot with a headline overlay, and downloads with a `CREDITS.md` license record. **needs:** Python 3; optional Pexels / Unsplash / Pixabay API keys.
  - [**Optimize Images**](./skills/optimize-images) — convert and compress PNG/JPG to WebP and update source references. **needs:** `cwebp`.
- **Documentation and notes**
  - [**Write README**](./skills/write-readme) — restructure a README into the 8-section entry-point layout and move deep docs into `docs/`.
  - [**Obsidian Formatter**](./skills/obsidian-formatter) — format Markdown so tables, code blocks, and headings render correctly in Obsidian.
  - [**Draw Mermaid Diagrams for Obsidian**](./skills/draw-mermaid-diagrams-for-obsidian) — draw Mermaid diagrams that render directly in Obsidian notes: flowchart, sequence, ER, Gantt and six more types.
  - [**Obsidian Excalidraw**](./skills/obsidian-excalidraw) — turn requirements, processes, and architectures into hand-drawn Excalidraw diagrams in Obsidian (`.excalidraw.md`): flowcharts, swimlanes, BPMN, layered architecture, UML, C4, data flow, threat models, ER, authorization matrices, decision tables, mind maps, wireframes, storyboards, timelines, and tables with automatic layout, a real Excalidraw render to check the result, and safe edits that keep what the user drew by hand. You can also mark changes on the drawing in Obsidian and have the agent apply them. Imports SQL, Prisma, docker-compose, GitHub Actions workflows, and TypeScript classes directly. **needs:** Node.js, Chrome, Obsidian + Excalidraw plugin.
- **Writing and copy**
  - [**Plain Business Language**](./skills/plain-business-language) — rewrite engineering jargon into plain 繁體中文 that non-technical business owners understand: a ~200-term glossary (AI, integrations, dev process, systems, marketing, data, security, services, spoken engineer slang) plus a buzzword blacklist, an owner pain-point library mapped to services, rewrite patterns and headline formulas, metric-to-time/money conversion, before/after examples for engineer slang in client messages, and a before/after table before any file is changed.
- **Planning and skill authoring**
  - [**Idea to Product**](./skills/idea-to-product) — turn product ideas into concise, actionable plans and implementation roadmaps.
  - [**Route Skill References**](./skills/route-skill-references) — refactor a bloated skill into a lean `SKILL.md` plus on-demand reference files.
- **Security**
  - [**Agent Permission Audit**](./skills/agent-permission-audit) — audit an AI agent's permissions for prompt-injection and over-permission risks, and report a risk level with the top fixes; read-only.
- **System maintenance**
  - [**Disk Audit**](./skills/disk-audit) — scan a macOS disk for reclaimable space and report a tiered cleanup list with commands. **needs:** macOS.
- **Audio and video**
  - [**Voice Polish**](./skills/voice-polish) — polish a voiceover or podcast recording with an ffmpeg vocal chain: even out tone and level differences between clips, audition presets at matched loudness, tweak, and master to a platform loudness target. **needs:** `ffmpeg`, Python 3, `uv`.
  - [**YouTube Download**](./skills/yt-download) — download YouTube videos, Shorts, or playlists with yt-dlp (best-quality mp4, optional subtitles or audio only), retry automatically after login or outdated-yt-dlp failures, and extract settled keyframes plus a contact sheet for style analysis. **needs:** `yt-dlp`, `ffmpeg`, Python 3.
<!-- END SKILLS -->

## Support

If you need help or encounter issues with these skills, search for existing issues or open
a new one in the [GitHub Issue Tracker](https://github.com/softaverse/skills/issues).

## Contributing

Each skill is one directory under `skills/`:

```
skills/my-skill/
  SKILL.md          # frontmatter (name + description) and the instructions, in English
  README.md         # for humans: install command, requirements, example prompts;
                    #   Chinese first, English version collapsed at the end
  references/       # optional, loaded only when SKILL.md routes to it
  scripts/          # optional
```

The `name` in the frontmatter must match the directory name, and `description` should say
both *what* the skill does and *when* to use it — that sentence is the only thing an agent
sees before deciding to load the skill.

Before opening a pull request, confirm the skill is discoverable and add it to the list
above (in both `README.md` and `README.en.md`):

```bash
npx skills add . --list
```

A skill missing required frontmatter is reported as skipped rather than listed.

To try your changes, install from your clone. This repository ignores `.claude/skills/`, so install into it like any other consumer:

```bash
npx skills add . -a claude-code
```

You can also help by [reporting bugs or inaccuracies](https://github.com/softaverse/skills/issues)
in the skill Markdown files, or by filing a feature request for a new skill.

## Previous CLI

Versions up to `softaverse@1.0.1` shipped a dedicated `npx softaverse` CLI. It has been
retired in favour of `npx skills`, which does the same job across many more agents and is
maintained by a wider community. Existing installs keep working; there is nothing to
migrate beyond switching the install command.

## License

You are free to copy, modify, and distribute these skills under the terms of the MIT
license. See the [LICENSE](LICENSE) file for details.
