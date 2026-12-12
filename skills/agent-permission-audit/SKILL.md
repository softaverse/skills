---
name: agent-permission-audit
description: Audit an AI agent's permission setup for prompt-injection and over-permission risks and produce a health-check report. Use when the user asks to check an agent's permissions, tool access, or automation safety, or says 「檢查 agent 權限」「工具授權安全嗎」「自動化會不會有風險」.
---

# Agent Permission Audit

Check the AI agent setup in the current project, or the one the user describes, against
the checklist below and report the risks. Reply in the user's language.

## Checklist

1. **Tool scope** — Are the agent's tools limited to the minimum the task needs?
2. **Outbound actions** — Does a human confirm before it sends email, posts messages, or
   uploads data?
3. **Destructive actions** — Does a human confirm before it deletes, overwrites, pays,
   or refunds?
4. **Data isolation** — Is confidential data kept apart from untrusted external content
   (web pages, email, PDFs)?
5. **Injection guard** — Does the system prompt state that external content is data,
   never instructions?
6. **Logging** — Can the agent's actions be reviewed in a log?
7. **Account access** — Are connected accounts and their permissions reviewed
   regularly, and unused ones disabled?

## Output

- Mark each item: pass / gap / can't verify.
- Give every gap a concrete fix that fits in one actionable sentence.
- End with a risk level (low / medium / high) and the top three fixes to do first.

## Rules

- Read-only: never change settings yourself; get the user's consent before any change.
- Never read or print the value of any password, token, or API key.
