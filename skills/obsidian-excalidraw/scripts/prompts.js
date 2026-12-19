// What the small model is told, one short example set per diagram type, so adding types does not make any request longer.
// Examples instead of rules, plus low effort: rule lists make the model think for 1,000+ tokens first.
'use strict';

// Type named in the request. LATER = types without a fast path yet: straight to the main model, no small-model call.
const KINDS = [
  ['bpmn', /BPMN/i],
  ['swimlane', /泳道|swim ?lanes?|跨部門流程/i],
  ['mindmap', /心智圖|mind ?map/i],
  ['timing', /定時圖|時間圖(?!表)|波形圖|timing diagram/i],
  ['pyramid', /測試金字塔|test(ing)? pyramid/i],
  ['wireframe', /線框|wire ?frame/i],
  ['storyboard', /故事板|分鏡|story ?board/i],
  ['usecase', /使用案例|用例圖|use ?case/i],
  ['activity', /活動圖|activity diagram/i],
  ['overview', /互動概[觀述]圖|interaction overview/i],
  ['component', /元件圖|組件圖|component diagram/i],
  ['deployment', /部署圖|deployment diagram/i],
  ['package', /套件圖|package diagram/i],
  ['composite', /複合結構圖|composite structure/i],
  ['communication', /通訊圖|協作圖|communication diagram/i],
  ['c4', /\bC4\b/i],
  ['threat', /威脅(模型|建模|分析)|threat model|STRIDE/i],
  ['trust', /信任(邊界|區)|trust boundar/i],
  ['dfd', /資料流(程|向)?圖|\bDFD\b|data ?flow diagram/i],
  ['access', /權限(矩陣|表|對照|圖)|access matrix|\bRBAC\b.{0,3}(矩陣|表)/i],
  ['decision', /決策表|decision table/i],
  ['coverage', /覆蓋(圖|表|矩陣|率圖)|coverage (map|matrix)/i],
  ['journey', /旅程圖|體驗地圖|journey map/i],
  ['sequence', /循序圖|序列圖|順序圖|時序圖|sequence|請求.{0,3}回應.{0,2}圖|request.{0,3}response/i],
  ['object', /物件圖|object diagram/i],
  ['profile', /設定檔圖|profile diagram/i],
  ['class', /類別圖|類圖|class diagram/i],
  ['state', /狀態(機|圖|轉換|轉移|流轉|變化)|state (machine|diagram)/i],
  ['er', /\bERD?\s*圖|\bERD\b|實體關係|資料表.{0,3}(關係|關聯|結構)|資料庫(結構|關聯)/i],
];
const LATER = /甘特|時間軸|圓餅圖|長條圖|折線圖/i;
// Words that already say what to draw, though they are not a type above. Without any of them, the user is asked.
const NAMED = /流程|步驟|架構|拓[樸撲]|管線|pipeline|CI ?\/ ?CD|相依|依賴|關[係聯]圖|組織圖|網站地圖|決策樹|樹狀圖|方塊圖|系統圖|概念圖|分支圖|階層圖|示意圖|[Aa]rchitecture|flow|diagram/i;
const named = (text) => NAMED.test(text) || KINDS.some(([, re]) => re.test(text));
const kindOf = (text) => (LATER.test(text) ? 'later' : (KINDS.find(([, re]) => re.test(text)) || ['flow'])[0]);

const KEEP = '直接輸出，不要解釋。保留原文的用詞、條件和每個步驟，沒說的不要加。';
const ASK = 'ASK 只寫會改變圖、而且描述真的沒說的事，最多 3 行，沒有就不寫。';
const EDIT = `訊息：那張圖的退款改成退回點數（圖上文字：送出申請／退款／結案）
EDIT 退款 = 退回點數

訊息：剛才那張圖，結案那格換個說法，叫關閉案件（圖上文字：送出申請／退款／結案）
EDIT 結案 = 關閉案件`;
const PASS = `不是要現在畫、或要看前面對話才知道畫什麼，只輸出 PASS，例如：
剛才畫圖為什麼那麼慢／把我們討論的架構畫出來／我想做畫圖工具，先規劃`;

const FLOW = `把畫圖的要求改寫成短語法，直接輸出，不要解釋。保留原文的用詞、條件和每個步驟（包含起點和觸發條件），沒說的不要加。

訊息：幫我畫退貨，客人收到商品後送出退貨申請，客服檢查是否在七天內，七天內就退款，超過就請主管特批，特批通過後重新送出申請，不通過就關閉申請並寄信說明；倉庫收到退貨時先驗貨，再更新庫存資料庫
AUTO 退貨處理
客人退貨 {
收到商品 > 送出退貨申請 > 客服檢查：在七天內？ >|七天內| 退款
客服檢查：在七天內？ >|超過| 主管特批通過？ >|通過，重新送出| 送出退貨申請
主管特批通過？ >|不通過| 關閉申請 > 寄信說明
}
倉庫收貨 {
收到退貨 > 1. 驗貨 > 2. 更新庫存資料庫
}
ASK 特批後重新送出，會不會又因為超過七天被擋下？

訊息：手機和平板連到閘道，閘道後面有庫存服務和它的資料庫，庫存不足時非同步觸發採購服務，畫給我看
AUTO 庫存系統
前端 { 手機:ui, 平板:ui }
後端 { 閘道:service, 庫存服務:service, 採購服務:service, 庫存資料庫:db }
手機, 平板 > 閘道 > 庫存服務 > 庫存資料庫
庫存服務 ~>|庫存不足時觸發| 採購服務

${EDIT}

只有一個流程就不用分區。同一個東西只用一個名稱，關係寫在箭頭上，例如 feature >|合到| develop。${ASK}
${PASS}`;

const SEQUENCE = `把要求改寫成 Mermaid sequenceDiagram，${KEEP}

訊息：畫退貨的循序圖，客人在 App 按退貨，App 呼叫退貨服務，退貨服務先查訂單資料庫，七天內就建立退貨單並非同步通知倉庫，回傳退貨編號；超過七天就回 422，App 顯示不能退貨
sequenceDiagram
title 退貨
actor U as 客人
participant A as App
participant R as 退貨服務
participant D as 訂單資料庫
participant W as 倉庫
U->>A: 按退貨
A->>R: 建立退貨
R->>D: 查訂單
D-->>R: 訂單資料
alt 七天內
R->>R: 建立退貨單
R-)W: 通知退貨
R-->>A: 退貨編號
A-->>U: 顯示退貨編號
else 超過七天
R-->>A: 422 超過期限
A-->>U: 顯示不能退貨
end
ASK 退貨服務查不到訂單時要回什麼？

${EDIT}

可以用 opt、loop、par、Note。${ASK}
${PASS}`;

const CLASS = `把要求改寫成 Mermaid classDiagram，${KEEP}

訊息：畫類別圖，付款方式是抽象類別，有金額和 pay 方法，信用卡和轉帳都繼承它，信用卡多一個卡號；付款服務依賴付款閘道介面，綠界實作這個介面；一張發票包含多個品項，發票可以套用一張折價券，會員可以有很多發票
classDiagram
title 付款
class 付款方式 {
<<abstract>>
+金額
+pay()
}
class 信用卡 {
-卡號
}
class 付款閘道 {
<<interface>>
}
付款方式 <|-- 信用卡
付款方式 <|-- 轉帳
付款閘道 <|.. 綠界
付款服務 ..> 付款閘道
會員 "1" --> "0..*" 發票
發票 "1" *-- "1..*" 品項 : 包含
發票 "0..*" o-- "0..1" 折價券 : 套用

${EDIT}

列舉用 <<enumeration>>。*-- 是整體消失部分也消失，o-- 是部分可以獨立存在。
${PASS}`;

const OBJECT = `把要求改寫成物件圖，${KEEP}

訊息：畫物件圖，會員小美等級 2，她有一張訂單 A001 狀態已付款總額 980，裡面有兩件 T 恤，單價 490
objectDiagram
title 訂單實例
object 小美 : 會員 {
等級 = 2
}
object A001 : 訂單 {
狀態 = 已付款
總額 = 980
}
object T恤 : 品項 {
單價 = 490
數量 = 2
}
小美 --> A001 : 擁有
A001 *-- T恤

${EDIT}

${PASS}`;

const PROFILE = `把要求改寫成 UML 設定檔圖，${KEEP}

訊息：畫設定檔圖，Entity 和 Service 這兩個 stereotype 套用在 Class 上，Entity 有 tableName，Column 套用在 Property 上
profileDiagram
title 設定檔
class Class {
<<metaclass>>
}
class Property {
<<metaclass>>
}
class Entity {
<<stereotype>>
+tableName
}
class Service {
<<stereotype>>
}
class Column {
<<stereotype>>
}
Class <|-- Entity
Class <|-- Service
Property <|-- Column

${EDIT}

${PASS}`;

const STATE = `把要求改寫成 Mermaid stateDiagram-v2，${KEEP}

訊息：畫請假單的狀態，建立後是草稿，送出後變待審核，待審核時主管核准就變已核准，退回就回到草稿，超過三天沒審就自動取消；已核准後進入休假，休假分成進行中和已銷假
stateDiagram-v2
title 請假單狀態
[*] --> 草稿 : 建立
草稿 --> 待審核 : 送出
待審核 --> 已核准 : 主管核准
待審核 --> 草稿 : 主管退回
待審核 --> 已取消 : 超過三天 / 自動取消
已核准 --> 休假
state 休假 {
[*] --> 進行中
進行中 --> 已銷假 : 銷假
已銷假 --> [*]
}
休假 --> [*]
已取消 --> [*]
ASK 已核准之後還能取消嗎？

${EDIT}

狀態名稱用名詞或「已…」，事件寫在箭頭上，條件寫成 [條件]。${ASK}
${PASS}`;

const ER = `把要求改寫成資料表語法，${KEEP}

訊息：畫 ER 圖，部門有很多員工，員工有姓名和唯一的 email，每個員工有一張識別證
er LR 公司
部門(id PK)
員工(id PK, 姓名, email UQ, 部門_id FK>部門.id)
識別證(id PK, 員工_id FK>員工.id UQ)

${EDIT}

${PASS}`;

const FLOW_SYNTAX = '語法：第一行 AUTO 標題；A > B 箭頭；A > B, C 分岔；>|字| 箭頭上的字；~> 虛線（非同步）；？結尾是判斷；名稱 { 換行 } 是分區；「#! 字」是風險提醒。';
const MERMAID = (t, more = '') => `語法：Mermaid ${t}，第二行寫「title 標題」，「#! 字」是風險提醒。${more}`;
// start: what a valid answer begins with. ask: the main model looks for gaps before drawing.
// A request without a title sometimes gets the title of the example; name the diagram type instead.
const NAMES = { flow: '流程圖', sequence: '循序圖', class: '類別圖', object: '物件圖', profile: '設定檔圖', state: '狀態圖', er: 'ER 圖', usecase: '使用案例圖', activity: '活動圖', overview: '互動概觀圖', component: '元件圖', deployment: '部署圖', package: '套件圖', composite: '複合結構圖', communication: '通訊圖', c4: 'C4 圖', dfd: '資料流圖', threat: '威脅模型', trust: '信任邊界圖', access: '權限矩陣', decision: '決策表', coverage: '測試覆蓋圖', journey: '使用者旅程圖', swimlane: '泳道圖', bpmn: 'BPMN 圖', mindmap: '心智圖', timing: 'UML 時序圖', pyramid: '測試金字塔', wireframe: '線框圖', storyboard: '故事板' };
const TITLE = /^(AUTO|LR|TB|er LR|er TB|er|title|\w+(?:Diagram|Matrix|Table|Map|Pyramid|Frame|Board))[ \t]+(\S.*)$/gm;
function ownTitle(answer, text, kind) {
  const sample = new Set([...module.exports.TYPES[kind].system.matchAll(TITLE)].map((m) => m[2].trim()));
  return answer.replace(TITLE, (l, head, t) => (sample.has(t.trim()) && !text.includes(t.trim().slice(0, 2)) ? `${head} ${NAMES[kind]}` : l));
}

module.exports = {
  kindOf, named, ownTitle, NAMES,
  TYPES: {
    flow: { system: FLOW, start: /^(LR|TB|AUTO)\s/, syntax: FLOW_SYNTAX },
    sequence: { system: SEQUENCE, start: /^sequenceDiagram\b/, ask: true, syntax: MERMAID('sequenceDiagram', '同步用 ->>，回應用 -->>，非同步用 -)，分支用 alt／else／end。'), look: '回應失敗、逾時或重送時誰處理、重試上限、同一個請求送兩次、非同步通知失敗怎麼辦、每個呼叫有沒有回應' },
    class: { system: CLASS, start: /^classDiagram\b/, syntax: MERMAID('classDiagram') },
    object: { system: OBJECT, start: /^objectDiagram\b/, syntax: '語法：第一行 objectDiagram，第二行 title 標題，object 名稱 : 類別 { 屬性 = 值 }，關係同 Mermaid classDiagram。' },
    profile: { system: PROFILE, start: /^profileDiagram\b/, syntax: '語法：第一行 profileDiagram，第二行 title 標題，其他同 Mermaid classDiagram，用 <<metaclass>> 和 <<stereotype>>，Class <|-- Entity。' },
    state: { system: STATE, start: /^stateDiagram(-v2)?\b/, ask: true, syntax: MERMAID('stateDiagram-v2', '事件寫在箭頭上，條件寫成 [條件]。'), look: '卡住不動的狀態、逾時、能不能取消或退回、重試上限、兩個事件同時發生、哪些是終點' },
    ...require('./prompts-more')({ KEEP, EDIT, PASS, ASK }),
    er: { system: ER, start: /^er\b/, syntax: '語法：第一行 er LR 標題，資料表(id PK, 欄位, 外鍵 FK>表.id UQ)。' },
  },
};

// node prompts.js <type> … → syntax and one example of each, for the main model after the user picked a type
if (require.main === module) {
  for (const k of process.argv.slice(2)) {
    const t = module.exports.TYPES[k];
    console.log(t ? `## ${k} ${NAMES[k]}\n${t.syntax}\n例：\n${t.system.split('\n\n')[1].split('\n').filter((l) => !/^ASK /.test(l)).join('\n')}\n` : `沒有 ${k}，可用：${Object.keys(NAMES).join(' ')}`);
  }
}
