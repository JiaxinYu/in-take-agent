# 候診智慧助手 · Waiting Room Intake Copilot

> 病患端互動式問診 Prototype — Pure HTML / CSS / JS，無需後端

---

## 概覽

候診智慧助手是一套以手機為優先設計的病患端問診 UI Prototype，讓病患在候診期間透過 AI 對話完成主訴問診，協助醫師快速掌握病情。

**線上 Demo**
`https://www.perplexity.ai/computer/a/hou-zhen-zhi-hui-zhu-shou-inta-y.SaIv8.ReuEVB.Wre4AaA`

---

## 畫面流程

```
首頁 (Splash)
  │
  ├─ 開始使用 ──→ 身分確認 ──→ AI 問診 ──→ 問診摘要 ──→ 完成
  │
  └─ 管理者登入 ──→ 管理者登入頁
```

| # | 畫面 ID | 說明 |
|---|---------|------|
| 1 | `screen-splash` | 首頁：Logo、開始使用、管理者登入（底部小字） |
| 2 | `screen-verify` | 身分確認：姓名、身分證後四碼、出生年月日、同意條款 |
| 3 | `screen-chat` | AI 問診：MiniMax 驅動對話 / 本地 chip 流程降級 |
| 4 | `screen-summary` | 問診摘要：病患資訊卡 + AI 生成摘要 |
| 5 | `screen-done` | 完成：預計等待時間 |
| 6 | `screen-login` | 管理者登入：帳號 / 密碼 / 手機認證碼 |

---

## 技術規格

| 項目 | 規格 |
|------|------|
| 語言 | HTML5 / CSS3 / Vanilla JS（無框架） |
| 字型 | General Sans（Google Fonts） |
| 色系 | Medical Teal `#0A7E82` |
| 介面語言 | 繁體中文（全程禁止簡體中文） |
| 主題 | Light / Dark Mode（`data-theme` 切換） |
| 響應式 | 手機優先，桌面顯示手機外框 |
| 後端 | 無（Pure frontend prototype） |

---

## AI 問診引擎

### MiniMax API 設定

```js
// app.js 第 6–11 行
const MINIMAX_API_KEY  = 'YOUR_KEY';          // 填入後自動啟用 AI 模式
const MINIMAX_GROUP_ID = 'YOUR_GROUP_ID';
const MINIMAX_MODEL    = 'MiniMax-M2';
const MINIMAX_ENDPOINT = 'https://api.minimax.io/v1/chat/completions';
```

> **注意：** API Key 前綴為 `sk-cp--`（Coding Plan）僅支援 `MiniMax-M2` 模型，不支援 `abab6.5s-chat`。

### AI 模式 vs 本地模式

| 條件 | 模式 | 行為 |
|------|------|------|
| API Key 已填入 | **AI 模式** (`usingAI = true`) | MiniMax-M2 自由對話驅動，自動偵測 `[INTAKE_COMPLETE]` 結束 |
| API Key 為佔位符 | **本地模式** (`usingAI = false`) | Chip 步驟流程：症狀 → 細節 → 伴隨症狀 → 藥物過敏史 |

### 系統提示詞規則

- 每次只問一個問題
- 全程繁體中文，禁止簡體字
- 不做診斷、不提供用藥建議
- 收集順序：(1) 主訴症狀 → (2) 症狀細節 / 持續時間 → (3) 伴隨症狀 → (4) 藥物及過敏史
- 收集完畢後在回覆末尾加上 `[INTAKE_COMPLETE]` 標記

### AI 生成摘要

進入問診摘要頁時，系統自動：
1. 顯示「摘要生成中…」
2. 將完整對話記錄傳送給 MiniMax-M2
3. 生成格式化摘要：`病患主訴：…，症狀持續：…，伴隨症狀：…，藥物及過敏：…`

---

## 語音輸入

問診頁輸入列左側有麥克風按鈕，行為依執行環境而異：

| 環境 | 行為 |
|------|------|
| 直接開啟（手機 / 桌機 Chrome / Safari） | Web Speech API，`zh-TW`，說完自動送出 |
| iframe 內（如 Perplexity 預覽） | `getUserMedia` 錄音流程；麥克風被拒時顯示「在新分頁開啟」 |
| 瀏覽器不支援 | 降級為鍵盤語音提示 |

> 語音輸入需 HTTPS 環境及瀏覽器麥克風授權。

---

## 身分確認欄位

| 欄位 | 說明 |
|------|------|
| 姓名 | 自由輸入，同步至問診摘要 |
| 身分證後四碼 | 數字輸入，最多 4 碼 |
| 出生年月日 | Date picker，同步至問診摘要 |
| 同意條款 | 勾選後方可進行下一步 |

---

## 管理者登入

- 帳號（文字輸入）
- 密碼（password 欄位）
- 手機認證碼（6 碼 OTP + 發送按鈕）
- 入口：首頁底部「管理者登入」小字按鈕

---

## 檔案結構

```
intake-app/
├── index.html   # 所有畫面 HTML（單頁應用）
├── style.css    # 完整樣式（含 dark mode、動畫、phone frame）
├── app.js       # 畫面導航、問診引擎、MiniMax API、語音輸入
└── README.md    # 本文件
```

---

## 本地執行

直接開啟 `index.html` 即可，無需任何建置工具或伺服器。

```bash
open intake-app/index.html
```

---

## 更新紀錄

| 版本 | 變更內容 |
|------|----------|
| v1.0 | 初始 7 畫面 prototype：Splash / 語言 / 身分確認 / 問診 / 摘要 / 完成 / 登入 |
| v1.1 | 修正科別同步（前端 → 摘要）；重寫問診 chip 流程為 JS 狀態機 |
| v1.2 | 移除候診資訊卡；移除日本語 / Bahasa；移除診間欄位 |
| v1.3 | 接入 MiniMax API（`MiniMax-M2`）；AI / 本地雙模式切換 |
| v1.4 | 移除掛號科別；管理者登入重設計；移除語言選擇頁 |
| v1.5 | AI 生成問診摘要；語音輸入（麥克風按鈕 + Modal）；全域繁體中文強制設定 |
