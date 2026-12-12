# Skills repo

Public repo of Agent Skills, installed by others with `npx skills add softaverse/skills`.
Each skill lives in `skills/<name>/`; the frontmatter `name` must match the folder name.

## Adding or changing a skill

Write `SKILL.md` and its references in English (they are for the agent). Tell the agent
to reply in the user's language, and keep Chinese trigger phrases in the `description`
next to English ones. Chinese that is the skill's output or data (glossaries, Chinese
style names, board UI text) stays Chinese. Keep `description` under 1,024 characters.

Every skill needs a `skills/<name>/README.md` for humans (GitHub shows it when someone
opens the folder). It is Chinese first, English second: the full 繁體中文 version on top,
then `---` and the full English version inside `<details><summary><strong>English</strong></summary>`
with its headings one level down. Copy an existing one as the template —
`skills/code-reviewer/README.md` for a skill with no requirements,
`skills/yt-download/README.md` for one that calls local tools — and keep the same
sections in both languages:

1. `# Title` + one paragraph on what it does, then
   `[softaverse/skills](../../README.md) 收錄的 skill 之一。English version below.`
   (English: `Part of [softaverse/skills](../../README.md).`)
2. **安裝 / Install** — `npx skills add softaverse/skills --skill <name> -g -a claude-code`
   (all projects) and without `-g` (current project), plus the collapsed manual install
   (`git clone` + `cp -R`).
3. **需要的工具 / Requirements** — every local tool, runtime, API key, or one-time setup
   step (e.g. `npm install` in the skill folder) with its install command; or 「不需要——這個
   skill 只有指示文字，agent 能跑的地方就能用。」 / "None — this skill is plain
   instructions; it runs anywhere your agent does."
4. **使用方式 / Usage** — 2–3 example prompts, plus the `/<name>` direct call.
5. **更新或移除 / Update or remove** — `npx skills update <name>` / `npx skills remove <name>`.

Then, in the same change:

- Add the skill to the list between `<!-- BEGIN SKILLS -->` and `<!-- END SKILLS -->` in
  both root READMEs, in the same category: `README.md` (繁體中文, the main one) and
  `README.en.md` (English). If it needs local tools, end the line with
  `**需要：** <tools>。` in `README.md` and `**needs:** <tools>.` in `README.en.md`.
- Any other change to the root README goes into both language versions.
- Run `npx skills add . --list` and confirm the skill shows up.

When a skill is removed, delete its folder, remove it from both root README lists, and drop
references to it from other skills' descriptions.

Don't publish skills that depend on private servers, private projects, or a personal
setup (e.g. a local `hf-studio` checkout): outside users can't run them.
