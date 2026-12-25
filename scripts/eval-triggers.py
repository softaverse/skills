#!/usr/bin/env python3
"""Ask Claude every question in evals/trigger.json and check which skill it picks.

Usage: python3 scripts/eval-triggers.py [--skill NAME ...] [--runs N]

All skills in this repo are loaded together in a temporary project, without your
own settings, skills or MCP servers. Each question is one real `claude -p` call
and uses your Claude quota. Exit 1 if any answer is wrong or did not finish.

Every call gets its own new folder, because the same question can get a different
answer in another folder with identical files.

In evals/trigger.json, "expect" is a skill name, or "none" when no skill from this
repo should load. "files" are written to the temporary project for questions
that mention them.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def ask(query, project, names, model, timeout):
    """Return the first skill Claude loads, "none", "TIMEOUT" or "ERROR ..."."""
    command = ["claude", "-p", query, "--output-format", "stream-json", "--verbose",
               "--setting-sources", "project", "--strict-mcp-config",
               "--no-session-persistence", "--tools", "Skill,Read,Glob,Grep"]
    if model:
        command += ["--model", model]
    env = {k: v for k, v in os.environ.items() if k != "CLAUDECODE"}
    process = subprocess.Popen(command, cwd=project, env=env, text=True, encoding="utf-8",
                               stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                               stderr=subprocess.DEVNULL)
    timed_out = threading.Event()
    timer = threading.Timer(timeout, lambda: (timed_out.set(), process.kill()))
    timer.start()
    try:
        for line in process.stdout:
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if event.get("type") == "system" and event.get("subtype") == "init":
                missing = names - set(event.get("skills", []))
                if missing:
                    return f"ERROR skills not loaded: {', '.join(sorted(missing))}"
            elif event.get("type") == "assistant":
                for block in event["message"]["content"]:
                    if block.get("type") == "tool_use" and block.get("name") == "Skill":
                        skill = block["input"].get("skill", "")
                        return skill if skill in names else "none"
            elif event.get("type") == "result":
                return f"ERROR {event.get('result')}" if event.get("is_error") else "none"
        return "TIMEOUT" if timed_out.is_set() else "ERROR claude stopped without a result"
    finally:
        timer.cancel()
        process.kill()
        process.wait()


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--skill", action="append", help='only cases expecting this skill (or "none"); repeatable')
    parser.add_argument("--runs", type=int, default=1, help="times to ask each question (default: 1)")
    parser.add_argument("--model", help="model to test (default: Claude Code's default)")
    parser.add_argument("--workers", type=int, default=10, help="questions asked at once (default: 10)")
    parser.add_argument("--timeout", type=int, default=30, help="seconds per question (default: 30)")
    args = parser.parse_args()
    if not shutil.which("claude"):
        parser.error("the `claude` command was not found")

    data = json.loads((ROOT / "evals" / "trigger.json").read_text(encoding="utf-8"))
    names = {p.parent.name for p in (ROOT / "skills").glob("*/SKILL.md")}
    unknown = ({c["expect"] for c in data["cases"]} | set(args.skill or [])) - names - {"none"}
    if unknown:
        parser.error(f"no such skill: {', '.join(sorted(unknown))}")
    cases = [c for c in data["cases"] if not args.skill or c["expect"] in args.skill]
    if not cases or args.runs < 1:
        parser.error("nothing to run")

    def run(case):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as project:
            shutil.copytree(ROOT / "skills", Path(project, ".claude", "skills"),
                            ignore=shutil.ignore_patterns("node_modules"))
            for name, content in data["files"].items():
                path = Path(project, name)
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content, encoding="utf-8")
            return case, ask(case["query"], project, names, args.model, args.timeout)

    with ThreadPoolExecutor(args.workers) as pool:
        answers = list(pool.map(run, cases * args.runs))

    score = defaultdict(lambda: [0, 0])
    for case, got in answers:
        score[case["expect"]][0] += got == case["expect"]
        score[case["expect"]][1] += 1
        if got != case["expect"]:
            print(f"FAIL  expected {case['expect']}, got {got}: {case['query']}")
    for skill, (passed, total) in sorted(score.items()):
        print(f"{passed}/{total}  {skill}")
    untested = names - {c["expect"] for c in data["cases"]}
    if untested:
        print(f"No cases for: {', '.join(sorted(untested))}")
    passed = sum(p for p, _ in score.values())
    print(f"{passed}/{len(answers)} correct")
    return 0 if passed == len(answers) else 1


if __name__ == "__main__":
    sys.exit(main())
