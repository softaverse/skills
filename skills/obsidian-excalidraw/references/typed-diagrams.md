# Typed diagrams for the fast path

Same command as in SKILL.md (`draw.js "<file>" <<'D'`). The first line names the type and the title; the arrow syntax is the
native one: `A > B`, `A > B, C`, `>|label|`, `~>` dashed, `name { … }` group, `#! text` risk note. Numbers, legends,
colours and the list of gaps are added for you, so do not write them.

## Use case

`name:actor` outside, cases inside `System { }`. `A ^> B`: A inherits from B. `A ~>|include| B`; `extension ~>|extend| base`.

```
usecaseDiagram 健身房系統
會員:actor
教練:actor
簡訊平台:actor
健身房系統 {
預約課程, 取消預約, 檢查會籍, 候補, 開課, 發通知
}
教練 ^> 會員
會員 > 預約課程, 取消預約
教練 > 開課
簡訊平台 > 發通知
預約課程 ~>|include| 檢查會籍
候補 ~>|extend| 預約課程
```

## Activity

`:start`, `:end`, `name:fork` … `name:join` for parallel work, names ending in ？ are decisions. Missing start / end are added.

```
activityDiagram 請款
開始:start > 員工送出請款單 > 主管同意？
主管同意？ >|不同意| 退回給員工修改 > 員工送出請款單
主管同意？ >|同意| 分開:fork > 財務付款, 會計記帳 > 會合:join > 通知員工 > 結束:end
```

## Interaction overview

Like activity; every node is an interaction (`ref` box) unless marked `:process`.

```
overviewDiagram 掛號
登入 > 選醫師 > 有號？
有號？ >|有| 分開:fork > 確認掛號, 寄提醒 > 會合:join > 結束:end
有號？ >|沒有| 顯示額滿:process > 結束
```

## Component

`A o> Name:interface` provides, `B ~> Name` requires, `A ~> B` depends.

```
componentDiagram 報表
後台 { 報表模組, 設定模組 }
資料服務 o> 查詢介面:interface
報表模組 ~> 查詢介面
資料服務 ~> 快取套件
```

## Deployment

`Name:device { programs }`, nested freely; `:datastore` for databases. Put protocol and port on every arrow.

```
deploymentDiagram 記帳服務
手機:device { App }
AWS:device {
EC2:device {
Docker:device { gateway, billing }
}
RDS:device { PostgreSQL:datastore }
}
App >|HTTPS| gateway
billing >|TCP 5432| PostgreSQL
```

## Package

`A > B`: A depends on B (drawn dashed, «import»). Cycles are reported.

```
packageDiagram 專案
ui
domain
infra { db, mail }
ui > domain, mail
db > domain
```

## Composite structure

`Class { parts, name:port }`; outside things connect to the port, the port to a part.

```
compositeDiagram 印表機
印表機 {
USB 埠:port
控制器, 列印頭, 送紙匣
}
電腦 > USB 埠 > 控制器
控制器 > 列印頭, 送紙匣
```

## Communication

One line per message, numbered; messages sent while handling 1 are 1.1, 1.2.

```
communicationDiagram 接單
司機:actor >|1 按接單| App
App >|2 通知接單| 派車服務
派車服務 >|2.1 算時間| 地圖
派車服務 >|3 回覆預計時間| App
```

## C4

Declare `name:kind | technology | description` (kinds: person, system, container, component, external, db; person, system and external take only a description). Put purpose (protocol) on every arrow.

```
c4Diagram 點餐系統：容器圖
店員:person | 在店裡點餐
點餐系統:system {
平板 App:container | Flutter | 點餐
後端 API:container | Go | 處理訂單
訂單資料庫:db | MySQL | 存訂單
}
外送平台:external | 接收訂單通知
店員 >|點餐| 平板 App
平板 App >|建立訂單（REST）| 後端 API
後端 API >|存訂單（SQL）| 訂單資料庫
後端 API >|通知訂單（webhook）| 外送平台
```

## Data flow

`:external`, `:store`; everything else is a process and gets a number. Name the data on every arrow.

```
dfdDiagram 看診
病人:external
藥局:external
掛號紀錄:store
病人 >|掛號資料| 建立掛號
建立掛號 >|掛號資料| 掛號紀錄
掛號紀錄 >|病人資料| 看診
看診 >|藥單| 藥局
```

## Threat model

Data flow syntax plus `boundary { }` and lines `威脅 A > B | STRIDE letters | threat | mitigation` (or `威脅 Name | …`). Leave the mitigation empty when there is none: it is reported.

```
threatDiagram 照片服務
家長:external
內網 {
照片服務
檔案庫:store
}
家長 >|照片| 照片服務
照片服務 >|照片| 檔案庫
威脅 家長 > 照片服務 | S | 假冒家長 | 登入加簡訊驗證
威脅 檔案庫 | I | 照片外洩 |
```

## Trust boundary

Each zone is `name { }`. Say on every crossing arrow how the caller is authenticated.

```
trustDiagram 校務系統
外網 { 家長:actor, 簡訊商:external }
內網 { 校務系統, 成績資料庫:db }
家長 >|帳號密碼| 校務系統
校務系統 >|API key| 簡訊商
校務系統 > 成績資料庫
```

## Authorization matrix

Cells: ✓, ✗, or the condition itself. Empty cells count as denied and are reported.

```
accessMatrix 成績權限
功能 | 校長 | 老師 | 學生
看成績 | ✓ | ✓ | 只限自己的
改成績 | ✗ | 只限自己班 | ✗
```

## Decision table

Section 條件, then section 動作; one column per rule, `-` = does not matter. Uncovered combinations and conflicting rules are reported.

```
decisionTable 信用卡申請
條件
有工作 | 是 | 是 | 否
有欠款 | 否 | 是 | -
動作
核准 | ✓ | ✗ | ✗
人工審查 | ✗ | ✓ | ✗
拒絕 | ✗ | ✗ | ✓
```

## Test coverage map

Cells: ✓, ✗, 部分, or what is covered.

```
coverageMap 測試覆蓋
功能 | 單元測試 | E2E
登入 | ✓ | ✓
上傳 | 只測小檔案 | ✗
匯出 | ✗ | ✗
```

## User journey

Rows 行動, 接觸點, 情緒, 痛點, 機會; each mood is 1–5 plus a short phrase.

```
journeyMap 租車
階段 | 找車 | 取車 | 還車
行動 | 在網站找車 | 排隊取車 | 還車
接觸點 | 網站 | 櫃台 |
情緒 | 4 開心 | 2 不耐煩 | 4 順利
痛點 | | 排隊很久 |
機會 | | 手機開鎖 |
```

## Swimlane

Every role is `Role { step, step }`; list all roles first, then the arrows. Start, end and hand-off colours are added. Steps without an owner and decisions with one exit are reported.

```
swimlaneDiagram 報修
住戶 { 報修, 自己找人修, 收到通知 }
管理員 { 檢查, 是公設？, 通知住戶 }
水電師傅 { 到場維修 }
報修 > 檢查 > 是公設？
是公設？ >|是| 到場維修 > 通知住戶 > 收到通知
是公設？ >|不是| 自己找人修
```

## BPMN

One `Organisation { }` per pool, `Role { }` inside it per lane. Events `:start :startmessage :starttimer :timer :message :error :end :endmessage :enderror`; tasks `:user :manual :service :send :receive :sub`; gateways: ？ (one way), `:and`, `:or`. Between organisations only `~>|message|`; an outside party whose steps do not matter is just its name.

```
bpmnDiagram 掛號
診所 {
系統 {
收到掛號:startmessage > 確認號碼:service > 有號？
有號？ >|沒有| 回覆額滿:send > 沒掛到:end
有號？ >|有| 分開:and > 寄簡訊:send > 會合:and
}
護理師 {
分開 > 準備病歷:user > 會合
}
醫師 {
會合 > 等到看診日:timer > 看診:manual > 看完:end
}
}
病人 ~>|掛號資料| 收到掛號
回覆額滿 ~>|額滿通知| 病人
寄簡訊 ~>|簡訊| 病人
```

## Mind map

Topic on the first line, then an outline indented by two spaces. Mermaid `mindmap` works too.

```
mindMap 搬家
打包
  衣服
  廚房
    鍋具
    碗盤
找搬家公司
  比價
  看評價
退租
```

## Timing diagram (UML)

`單位 ms` (or `單位 無` with 0, 1, 2 when only the order is known). One line per object: `name | time state | time state`, absolute times. `觸發 A > B | time | text`; `限制 start-end | <= n | text` with the real start and end: exceeded limits turn red.

```
timingDiagram 門鈴
單位 秒
門鈴 | 0 按下 | 1 放開
相機 | 0 啟動中 | 3 錄影 | 13 關閉
手機 | 0 沒有通知 | 3 顯示通知 | 8 沒有通知
結束 15
觸發 門鈴 > 相機 | 0 | 啟動
觸發 相機 > 手機 | 3 | 推播
限制 0-3 | <= 2 | 相機啟動
```

## Test pyramid

Top layer first: `name | count | tool | what`. Shares, an upside-down shape and missing layers are worked out.

```
testPyramid 測試
E2E 測試 | | Cypress | 付款
整合測試 | 60 | | 真的資料庫
單元測試 | 500 | Vitest |
```

## Wireframe

One `Screen:phone|tablet|web { }` each, one part per line, top to bottom: 標題列 導覽 側邊選單 底部導覽 標題 副標題 文字 輸入 多行輸入 搜尋 下拉 按鈕 按鈕* (primary) 連結 圖片 影片 頭像 清單 卡片 分頁 表格 勾選 單選 開關 圖表 提示 分隔 頁尾. `清單 x4` repeats; `並排 { 欄:1 { } 欄:3 { } }` puts things side by side; `> Screen` after a part draws the jump.

```
wireFrame 訂位 App
餐廳列表:phone {
搜尋 搜尋餐廳
清單 餐廳 x4 > 餐廳詳細
}
餐廳詳細:phone {
圖片 餐廳照片
並排 { 欄 { 文字 地址 } 欄 { 文字 電話 } }
按鈕* 訂位
}
```

## Storyboard

One `格 caption { }` per panel with 場景, 人 name mood, 手機, 電腦, 物, 台詞 name：words, 旁白, 秒數, 鏡頭. Stick figures and simple icons only.

```
storyBoard 買鹽
格 媽媽找不到鹽 {
場景 廚房
人 媽媽 緊張
}
格 用手機叫外送 {
人 媽媽
手機 外送 App
台詞 媽媽：十分鐘內要到
}
格 外送員按門鈴 {
場景 門口
人 外送員
物 鹽
秒數 3
}
```
