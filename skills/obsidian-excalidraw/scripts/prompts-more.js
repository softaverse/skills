// Example sets for the node graphs of graphs.js and the tables of matrix.js (see prompts.js for the approach).
'use strict';
module.exports = ({ KEEP, EDIT, PASS, ASK }) => {
  const make = (what, example, tail = '') => `把要求改寫成${what}，${KEEP}\n\n${example}\n\n${EDIT}\n\n${tail ? tail + '\n' : ''}${PASS}`;
  const t = (head, what, syntax, example, tail, more = {}) => [make(what, example, tail), { start: new RegExp(`^${head}\\b`), syntax: `語法：第一行 ${head} 標題；${syntax}`, ...more }];
  const ARROWS = 'A > B 箭頭，A > B, C 分岔，>|字| 箭頭上的字，~> 虛線，名稱 { 換行 } 是分區；「#! 字」是風險提醒。';
  const all = {
    usecase: t('usecaseDiagram', '使用案例圖', `角色寫「名稱:actor」，案例寫在「系統名稱 { }」裡，「A ^> B」是 A 繼承 B，「A ~>|include| B」，「擴充案例 ~>|extend| 被擴充的案例」。${ARROWS}`, `訊息：畫健身房系統的使用案例圖，會員可以預約課程和取消預約，預約課程一定要先檢查會籍，候補是課程額滿時才會做的；教練也是會員，另外可以開課；簡訊平台負責發通知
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
候補 ~>|extend| 預約課程`),
    activity: t('activityDiagram', 'UML 活動圖', `「開始:start」「結束:end」，同時進行用「名稱:fork」分開、「名稱:join」會合，？結尾是判斷，分支寫在箭頭上。${ARROWS}`, `訊息：畫請款的活動圖，員工送出請款單，主管審核，不同意就退回給員工修改再送，同意後財務付款和會計記帳同時進行，兩個都好了就通知員工
activityDiagram 請款
開始:start > 員工送出請款單 > 主管同意？
主管同意？ >|不同意| 退回給員工修改 > 員工送出請款單
主管同意？ >|同意| 分開:fork > 財務付款, 會計記帳 > 會合:join > 通知員工 > 結束:end
ASK 一直退回的話有沒有次數上限？`, ASK, { look: '分支有沒有漏、失敗或逾時怎麼辦、重試上限、同時進行的工作其中一個失敗怎麼辦、在哪裡結束' }),
    overview: t('overviewDiagram', 'UML 互動概觀圖', `每一段互動是一個節點，單純的動作加「:process」，其他同活動圖（:start :end :fork :join、？判斷）。${ARROWS}`, `訊息：畫掛號的互動概觀圖，先登入，再選醫師，有號就同時確認掛號和寄提醒，沒號就顯示額滿
overviewDiagram 掛號
登入 > 選醫師 > 有號？
有號？ >|有| 分開:fork > 確認掛號, 寄提醒 > 會合:join > 結束:end
有號？ >|沒有| 顯示額滿:process > 結束`, ASK, { look: '每段互動失敗時怎麼辦、分支有沒有漏、同時進行的部分其中一個失敗怎麼辦' }),
    component: t('componentDiagram', 'UML 元件圖', `「A o> 介面名:interface」是 A 提供介面，「B ~> 介面名」是 B 需要介面，「A ~> B」是依賴。${ARROWS}`, `訊息：畫元件圖，報表模組用到查詢介面，查詢介面是資料服務提供的，資料服務依賴快取套件；後台裡有報表模組和設定模組
componentDiagram 報表
後台 { 報表模組, 設定模組 }
資料服務 o> 查詢介面:interface
報表模組 ~> 查詢介面
資料服務 ~> 快取套件`),
    deployment: t('deploymentDiagram', 'UML 部署圖', `機器或執行環境寫「名稱:device { 裡面的程式 }」，可以巢狀，資料庫加「:datastore」，箭頭上寫協定和埠。${ARROWS}`, `訊息：畫部署圖，手機上的 App 用 HTTPS 連到 AWS 的 EC2，EC2 裡用 Docker 跑 gateway 和 billing，billing 用 5432 連 RDS 的 PostgreSQL
deploymentDiagram 記帳服務
手機:device { App }
AWS:device {
EC2:device {
Docker:device { gateway, billing }
}
RDS:device { PostgreSQL:datastore }
}
App >|HTTPS| gateway
billing >|TCP 5432| PostgreSQL`),
    package: t('packageDiagram', 'UML 套件圖', `「A > B」是 A 依賴 B，裡面還有套件就用「名稱 { }」。${ARROWS}`, `訊息：畫套件圖，ui 依賴 domain，infra 底下有 db 和 mail，db 依賴 domain，ui 用到 mail
packageDiagram 專案
ui
domain
infra { db, mail }
ui > domain, mail
db > domain`),
    composite: t('compositeDiagram', 'UML 複合結構圖', `「類別 { 零件, 埠名:port }」，外面的東西連到埠，埠再連到裡面的零件。${ARROWS}`, `訊息：畫印表機的複合結構圖，裡面有控制器、列印頭和送紙匣，外面的電腦從 USB 埠連進來交給控制器，控制器控制列印頭和送紙匣
compositeDiagram 印表機
印表機 {
USB 埠:port
控制器, 列印頭, 送紙匣
}
電腦 > USB 埠 > 控制器
控制器 > 列印頭, 送紙匣`),
    communication: t('communicationDiagram', 'UML 通訊圖', `每個訊息一行「A >|編號 訊息| B」，處理 1 時發出的訊息編 1.1，人加「:actor」。${ARROWS}`, `訊息：畫通訊圖，司機在 App 按接單，App 通知派車服務，派車服務先查地圖算時間，再回覆 App 預計時間
communicationDiagram 接單
司機:actor >|1 按接單| App
App >|2 通知接單| 派車服務
派車服務 >|2.1 算時間| 地圖
派車服務 >|3 回覆預計時間| App`),
    c4: t('c4Diagram', 'C4 圖', `方塊先宣告「名稱:種類 | 技術 | 說明」，種類是 person、system、container、component、external、db，邊界是「名稱:system { }」，箭頭上寫用途（協定）。person、system、external 只寫「名稱:種類 | 說明」。沒說技術就寫「名稱:種類 | | 說明」。${ARROWS}`, `訊息：畫點餐系統的 C4 容器圖，店員用平板 App（Flutter）點餐，App 用 REST 呼叫後端 API（Go），API 把訂單存到 MySQL，並用 webhook 通知外部的外送平台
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
後端 API >|通知訂單（webhook）| 外送平台`),
    dfd: t('dfdDiagram', '資料流圖', `外部的人或系統「名稱:external」，資料庫或檔案「名稱:store」，其他是處理，不用編號，每個箭頭都寫傳的資料。${ARROWS}`, `訊息：畫資料流圖，病人給掛號資料，系統建立掛號後存到掛號紀錄，看診時從掛號紀錄讀病人資料，把藥單給藥局
dfdDiagram 看診
病人:external
藥局:external
掛號紀錄:store
病人 >|掛號資料| 建立掛號
建立掛號 >|掛號資料| 掛號紀錄
掛號紀錄 >|病人資料| 看診
看診 >|藥單| 藥局`),
    threat: t('threatDiagram', '威脅模型', `同資料流圖（:external、:store、箭頭寫資料），信任邊界是「名稱 { }」；威脅一行一個「威脅 A > B | STRIDE 字母 | 威脅 | 對策」或「威脅 名稱 | …」，沒有對策就留空。${ARROWS}`, `訊息：畫威脅模型，家長從網際網路把照片上傳到內網的照片服務，照片存在檔案庫；怕有人假冒家長，用登入加簡訊驗證擋；怕檔案庫外洩，還沒想到怎麼處理
threatDiagram 照片服務
家長:external
內網 {
照片服務
檔案庫:store
}
家長 >|照片| 照片服務
照片服務 >|照片| 檔案庫
威脅 家長 > 照片服務 | S | 假冒家長 | 登入加簡訊驗證
威脅 檔案庫 | I | 照片外洩 |`, '使用者沒提到任何威脅時，替跨過邊界的資料流各列一個最常見的威脅，對策留空。'),
    trust: t('trustDiagram', '信任邊界圖', `每個信任區是「名稱 { }」，跨區的箭頭上寫怎麼驗證，資料庫加「:db」，人加「:actor」，外部系統加「:external」。${ARROWS}`, `訊息：畫信任邊界，外網有家長和簡訊商，內網有校務系統和成績資料庫，家長用帳號密碼登入校務系統，校務系統用 API key 叫簡訊商
trustDiagram 校務系統
外網 { 家長:actor, 簡訊商:external }
內網 { 校務系統, 成績資料庫:db }
家長 >|帳號密碼| 校務系統
校務系統 >|API key| 簡訊商
校務系統 > 成績資料庫`),
    access: t('accessMatrix', '權限矩陣', '第二行「功能 | 角色 | 角色」，之後一行一個功能，格子寫 ✓、✗，有條件就直接寫條件，沒說的留空。', `訊息：畫權限矩陣，老師可以看和改成績，但只能改自己班的，學生只能看自己的成績，校長都可以看不能改
accessMatrix 成績權限
功能 | 校長 | 老師 | 學生
看成績 | ✓ | ✓ | 只限自己的
改成績 | ✗ | 只限自己班 | ✗`),
    decision: t('decisionTable', '決策表', '「條件」一行，接著「條件名 | 規則1的值 | 規則2的值」；「動作」一行，接著「動作名 | ✓ | ✗」。不影響結果的條件寫 -。', `訊息：畫決策表，信用卡申請，有工作而且沒欠款就核准，有工作但有欠款就人工審查，沒工作就拒絕
decisionTable 信用卡申請
條件
有工作 | 是 | 是 | 否
有欠款 | 否 | 是 | -
動作
核准 | ✓ | ✗ | ✗
人工審查 | ✗ | ✓ | ✗
拒絕 | ✗ | ✗ | ✓`, '一欄是一條規則。只寫使用者說到的規則，不要自己補。'),
    coverage: t('coverageMap', '測試覆蓋圖', '第二行「功能 | 測試類型 | 測試類型」，之後一行一個功能，格子寫 ✓、✗、部分，或直接寫測了什麼，沒說的寫 ✗。', `訊息：畫測試覆蓋圖，登入有單元測試跟 E2E，上傳只有單元測試而且只測了小檔案，匯出完全沒測
coverageMap 測試覆蓋
功能 | 單元測試 | E2E
登入 | ✓ | ✓
上傳 | 只測小檔案 | ✗
匯出 | ✗ | ✗`),
    journey: t('journeyMap', '使用者旅程圖', '第二行「階段 | 階段一 | 階段二」，之後的列是行動、接觸點、情緒、痛點、機會；情緒每格寫 1 到 5 分加一個短詞，沒說的格子留空。', `訊息：畫使用者旅程圖，租車的人先在網站找車，覺得選項很多很開心，取車時排隊排很久很不耐煩，可以改成手機開鎖，還車很順利
journeyMap 租車
階段 | 找車 | 取車 | 還車
行動 | 在網站找車 | 排隊取車 | 還車
接觸點 | 網站 | 櫃台 |
情緒 | 4 開心 | 2 不耐煩 | 4 順利
痛點 | | 排隊很久 |
機會 | | 手機開鎖 |`),
  };
  return Object.fromEntries(Object.entries(all).map(([k, [system, o]]) => [k, { system, ...o }]));
};
