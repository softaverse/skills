# Agent Permission Audit Skill

檢查你的 AI Agent 權限設定，找出提示詞注入與過度授權風險，輸出風險等級和優先修法。只讀檢查，不會自行修改你的設定。

## 安裝（選一種）

**方式一：一行指令（Claude Code）**

```bash
mkdir -p ~/.claude/skills/agent-permission-audit && curl -o ~/.claude/skills/agent-permission-audit/SKILL.md https://raw.githubusercontent.com/softaverse/skills/main/skills/agent-permission-audit/SKILL.md
```

**方式二：放進專案**

把 [SKILL.md](SKILL.md) 下載後放到專案的 `.claude/skills/agent-permission-audit/SKILL.md`。

**方式三：直接貼給 AI**

把 [SKILL.md](SKILL.md) 的內容整段貼給你的 AI 助理，它就能照清單檢查。

## 使用

裝好後對 agent 說一句：

> 幫我檢查這個 agent 的權限設定。

它會逐項檢查：工具範圍、對外傳送確認、破壞性操作確認、資料隔離、外部指令防護、操作紀錄、帳號授權盤點，最後給你風險等級（低／中／高）和優先修的前三項。
