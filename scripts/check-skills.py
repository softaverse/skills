#!/usr/bin/env python3
"""Check every skill against the mechanical rules in CLAUDE.md.

Usage: python3 scripts/check-skills.py     (standard library only; exit 1 on any problem)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_DESCRIPTION = 1024
ZH_SECTIONS = ["安裝", "需要的工具", "使用方式", "更新或移除"]
EN_SECTIONS = ["Install", "Requirements", "Usage", "Update or remove"]
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")
FENCE = re.compile(r"^(`{3,}|~{3,}).*?^\1[`~]*\s*$", re.S | re.M)


def frontmatter(text):
    """Return the top-level frontmatter keys, joining folded and block values."""
    match = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not match:
        return None
    fields, key = {}, None
    for line in match[1].splitlines():
        top = re.match(r"([\w-]+):\s*(.*)", line)
        if top:
            key = top[1]
            fields[key] = "" if re.fullmatch(r"[|>][+-]?", top[2]) else top[2]
        elif key:
            fields[key] = f"{fields[key]} {line.strip()}".strip()
    return {k: v.strip().strip("\"'") for k, v in fields.items()}


def prose(text):
    """Drop code, where headings and links are only examples."""
    return re.sub(r"`[^`\n]*`", "", FENCE.sub("", text))


def broken_links(path):
    for target in LINK.findall(prose(path.read_text(encoding="utf-8"))):
        target = target.split("#")[0]
        if not target or re.match(r"[a-z][a-z0-9+.-]*:", target) or re.search(r"[<>{}]", target):
            continue
        if not (path.parent / target).exists():
            yield target


def check_skill(folder):
    skill, readme, name = folder / "SKILL.md", folder / "README.md", folder.name
    if not skill.exists():
        yield "SKILL.md is missing"
        return
    fields = frontmatter(skill.read_text(encoding="utf-8"))
    if fields is None:
        yield "SKILL.md has no frontmatter"
    else:
        if fields.get("name") != name:
            yield f"frontmatter name is {fields.get('name')!r}, not the folder name"
        length = len(fields.get("description", ""))
        if not 0 < length < MAX_DESCRIPTION:
            yield f"description is {length} characters (must be 1-{MAX_DESCRIPTION - 1})"
        if not re.search(r"[\u4e00-\u9fff]", fields.get("description", "")):
            yield "description has no Chinese trigger phrase"
    for target in broken_links(skill):
        yield f"SKILL.md links to a missing file: {target}"

    if not readme.exists():
        yield "README.md is missing"
        return
    text = readme.read_text(encoding="utf-8")
    chinese, marker, english = text.partition("<summary><strong>English</strong></summary>")
    if not marker:
        yield "README.md has no collapsed English version"
    for body, level, sections in ((chinese, "##", ZH_SECTIONS), (english, "###", EN_SECTIONS)):
        if body is english and not marker:
            continue
        headings = re.findall(rf"^{level} (.+?)\s*$", prose(body), re.M)
        found = [h for h in headings if h in sections]
        if found != sections:
            missing = [s for s in sections if s not in found]
            yield f"README.md sections missing or out of order: {missing or found}"
    for command in ("skills add softaverse/skills --skill", "skills update", "skills remove"):
        for language, body in (("Chinese", chinese), ("English", english)):
            if body and not re.search(rf"npx {command} {re.escape(name)}(?![\w-])", body):
                yield f"README.md ({language}) does not show `npx {command} {name}`"
    for target in broken_links(readme):
        yield f"README.md links to a missing file: {target}"


def listed_skills(path):
    """Map each skill in the generated list to its category's position."""
    text = path.read_text(encoding="utf-8")
    block = re.search(r"<!-- BEGIN SKILLS -->(.*?)<!-- END SKILLS -->", text, re.S)
    found, category = {}, 0
    for line in (block[1] if block else "").splitlines():
        if re.match(r"- \*\*", line):
            category += 1
        link = re.search(r"\]\(\./skills/([^)/]+)/?\)", line)
        if link:
            found[link[1]] = category
    return found


def main():
    folders = sorted(p for p in (ROOT / "skills").iterdir() if p.is_dir() and not p.name.startswith("."))
    names = {p.name for p in folders}
    problems = [(f"skills/{f.name}", p) for f in folders for p in check_skill(f)]
    lists = {n: listed_skills(ROOT / n) for n in ("README.md", "README.en.md")}
    for readme, listed in lists.items():
        problems += [(readme, f"does not list {n}") for n in sorted(names - listed.keys())]
        problems += [(readme, f"lists {n}, which does not exist") for n in sorted(listed.keys() - names)]
        problems += [(readme, f"links to a missing file: {t}") for t in broken_links(ROOT / readme)]
    zh, en = lists.values()
    problems += [("README.en.md", f"puts {n} in a different category from README.md")
                 for n in sorted(zh.keys() & en.keys()) if zh[n] != en[n]]
    for where, problem in problems:
        print(f"{where}: {problem}")
    print(f"{len(folders)} skills checked, {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
