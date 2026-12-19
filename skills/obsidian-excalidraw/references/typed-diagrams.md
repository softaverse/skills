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
