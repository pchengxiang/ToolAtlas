# 工具座標 ToolAtlas

面向實作的數位工具百科。用 **24 個實戰標籤**、情境搜尋與優缺點分析，幫使用者在 60 秒內找到真正能完成工作的工具；後台則提供完整的內容治理與 Gemini 批次生成流程。

內建 **77 筆工具資料**、**24 個標籤**、**14 個分類**（前台顯示 13 個應用分類，另含「其他」），開箱即可使用。

## 專案狀態

| 區塊 | 狀態 | 說明 |
| --- | --- | --- |
| 前台搜尋、篩選、詳情、收藏、指令面板 | ✅ 完成 | 已在瀏覽器驗證，Console 無錯誤 |
| 後台登入、工具／標籤 CRUD、批次操作、設定 | ✅ 完成 | 已驗證 API 與實際表單流程 |
| 手機版前台／後台版面 | ✅ 完成 | 390px 寬度無水平溢出，側欄可正常開關 |
| 組合包推薦（本地規則排序） | ✅ 完成 | 無金鑰時自動退回本地加權排序，已驗證主要情境 |
| 組合包推薦（Gemini Decision 1） | ✅ 完成 | 已用真實 API Key 驗證 8 種情境，回應為 `gemini-decision-1` |
| Gemini 高速／高量生成 | ✅ 完成 | 已用 `gemini-3.5-flash-lite` 在獨立資料庫完成端到端生成，成功寫入 2 筆工具 |
| Gemini 整合測試 | ✅ 完成 | 金鑰測試、模型 `generateContent`、JSON schema、任務佇列與寫入流程皆已實測 |

> Gemini 相關功能已不再標示 WIP。大量生成前仍建議先以小量測試，並注意免費額度與速率限制。

## 功能總覽

### 前台

- 24 個標籤的分類地圖、標籤搜尋與快速篩選。
- **組合包推薦**：輸入一個目標，系統拆成 5–7 個角色（引擎、美術、音效、教學…），為每個角色挑一個工具、附上理由與 3 個替代方案；缺少的角色會標成「資料缺口」，不會虛構工具。
- 8 種預設情境：做遊戲、開網路商店、經營自媒體、SaaS、接案顧問、線上課程、Podcast、數據工作流；也可輸入任意目標走自訂分組。
- 加權中文搜尋：名稱、slug、標語、描述、分類、標籤、使用情境、替代方案與平台皆有不同權重。
- 多條件交叉篩選：標籤（AND）、定價、難度、平台、精選。
- 排序：熱門度、相關度、評分、最新、名稱。
- 工具詳情彈窗：使用情境、優點／限制、替代方案、同類工具、收藏與複製連結。
- `Ctrl/Cmd + K` 指令面板，可搜尋工具與標籤。
- 深色／淺色主題、URL 狀態同步（可直接分享 `?tag=...&tool=...`）、響應式版面。

### 後台 `/admin`

- 儀表板：工具總數、標籤數、平均評分、Gemini 生成數、分類分佈、最近新增、熱門標籤。
- 工具管理：分頁、搜尋、狀態／分類篩選、新增／編輯／刪除、批次發布／草稿／精選／刪除。
- 標籤治理：標籤 CRUD、啟用狀態、排序、顏色、圖示，以及 20–25 個標籤的健康度提示。
- Gemini 生成：高速／高量模式、模型選擇、數量與併發設定、主題方向、偏好分類／難度、優先標籤、即時進度與日誌、任務歷史、取消任務。
- 設定：站點名稱／標語、預設模型與生成參數、API Key 管理、密碼變更、JSON 匯出／匯入。
- 登入保護：scrypt 密碼雜湊、HMAC 簽章 HttpOnly Cookie（12 小時）、登入限流。

## 技術架構

- **Node.js 內建 HTTP server**，沒有 Express 等框架。
- **`node:sqlite`（`DatabaseSync`）** 作為資料庫，WAL 模式。
- **零第三方依賴**：`package.json` 沒有 runtime dependencies，不需要 `npm install`。
- 原生 ES Modules + 原生前端 JavaScript / CSS。
- Gemini 透過 REST `generateContent` 呼叫，使用 JSON response schema。

需求：**Node.js 22.5 以上**（建議 Node 24）。`node:sqlite` 在部分 Node 22 版本會顯示 ExperimentalWarning，可忽略或升級 Node。

## 快速開始

```powershell
# 1. 確認 Node 版本
node -v

# 2. 啟動（不需 npm install）
npm start
```

開啟：

- 前台：<http://localhost:3000>
- 後台：<http://localhost:3000/admin>

預設管理密碼：`admin1234`

> 第一次登入後請立刻到「設定 → 管理員安全」更改密碼。預設密碼只適合本機開發。

### 環境變數（選用）

複製 `.env.example` 為 `.env` 後調整：

```powershell
Copy-Item .env.example .env
```

| 變數 | 說明 |
| --- | --- |
| `PORT` | 伺服器埠號，預設 `3000` |
| `ADMIN_PASSWORD` | 首次建立資料庫時的管理員密碼，之後請從後台修改 |
| `GEMINI_API_KEY` | Gemini API Key；環境變數優先於後台設定 |
| `GEMINI_MODEL` | 首次建立資料庫時的預設模型 |

伺服器會自動讀取專案根目錄的 `.env`，不需要額外安裝 dotenv。

## Gemini 生成設定

> 生成流程已用真實 API Key 與 `gemini-3.5-flash-lite` 完成端到端驗證。大量生成前仍建議先以小量（1–3 筆）測試，並確認速率限制與內容品質。

1. 到 [Google AI Studio](https://aistudio.google.com/apikey) 取得 API Key。
2. 進入後台「Gemini 生成」，貼上 Key 後按「儲存」，再用「測試」確認連線。
3. 也可以設定 `GEMINI_API_KEY` 環境變數；環境變數優先。

### 兩種模式

| 模式 | 每批數量 | 特性 | 適合情境 |
| --- | --- | --- | --- |
| ⚡ 高速生成 `speed` | 2 個／批 | 批次小、併發較高，延遲較低 | 快速補齊少量條目、反覆微調 |
| ▦ 高量生成 `volume` | 10 個／批 | 批次大、併發較低，吞吐量大 | 一次擴充大量內容 |

- 單次生成數量上限 **100**，併發上限 **8**。
- 生成結果會直接寫入資料庫並發布，來源標記為 `gemini`。
- 名稱或 slug 重複時預設會略過；可勾選「覆蓋同名／同 slug 的既有工具」改成更新。
- 任務進度、日誌與統計會保存在 SQLite；但工作執行器在記憶體中，**重啟伺服器會中止進行中的任務**。
- 未設定 API Key 時，生成與測試 API 會回傳明確的錯誤訊息，不會建立任務。

可用模型（皆可用免費額度，實際額度依 Google 帳號方案而定）：

| 模型 ID | 說明 |
| --- | --- |
| `gemini-4-hydrogen` | 最高品質，適合正式內容；免費額度較少 |
| `gemini-3.8-flash` | 品質優先，尖峰時段可能遇到 503 |
| `gemini-3.6-flash` | 穩定版 Flash |
| `gemini-3.5-flash-lite` | 預設推薦，免費額度實用、回應快 |
| `gemini-3.1-flash-lite` | 最低成本，適合草稿與測試 |
| `gemini-3-flash-preview` | 前一代 Flash Preview |

若遇到 `429` 或速率限制，請降低併發數或改用 Flash Lite。組合包推薦固定使用 `gemini-decision-1`，與上表的生成模型分開。

## 組合包推薦與 Gemini Decision 1

「組合包推薦」不是單點搜尋，而是把目標拆成角色，再為每個角色選一個工具：

```text
使用者目標
  → 情境比對（8 個 preset 或自訂分組）
  → 產生角色（例如：引擎／美術／音效／教學／版本控管／發布）
  → 從現有工具庫為每個角色取前 10 名候選
  → Gemini Decision 1 對每個角色做封閉式排序
  → 組裝：每個角色取最高分且不重複的工具，附替代方案與資料缺口
```

- **模型**：`gemini-decision-1`，端點 `POST https://generativelanguage.googleapis.com/v1beta/decisions`。
- **輸入**：使用者的目標文字 + 候選工具清單（名稱、分類、標語、價格、難度、標籤）。
- **輸出**：每個角色一題 `choice`，回傳 `choice`、`probabilities` 與 `confidence`；前台顯示為「信心 %」。
- **限制**：Decisions API **只做選項排序**，不會上網搜尋、不會生成新工具，也不能自由生成文字。
- **退回機制**：沒有 API Key、API 失敗或 `useGemini: false` 時，改用本地加權規則排序，並在結果上方標示 `LOCAL FALLBACK` 與原因。
- **資料缺口**：若某個角色在工具庫中沒有足夠候選，會顯示虛線卡片與「資料缺口」，引導到後台補資料，而不是捏造產品。

### 需要網站爬蟲嗎？

**第一版不需要。** 目前流程只從已收錄的 77 筆工具中挑選，Decision API 負責排序；這樣可以保證推薦的都是真實存在、已整理過優缺點與價格的條目。

若之後要「自動發現新工具」或保持資料新鮮，才有三條路可選：

| 方案 | 用途 | 成本 |
| --- | --- | --- |
| Gemini Search grounding | 讓模型搭配搜尋找近期工具與官方頁面 | 低，但需人工校對與入庫 |
| 策展式匯入 | 人工或半自動整理清單後匯入 JSON | 中，品質最高 |
| 自建爬蟲 + 人工審核 | 定期抓取產品頁、價格與功能變動 | 高，需處理反爬、授權與欄位變動 |

換句話說，**Gemini 可以幫你「找」**（透過搜尋 grounding），但 Decision 1 本身只會「選」。要把找到的工具變成可推薦的條目，仍需要寫入資料庫並經過人工或規則校對；爬蟲是未來擴充資料來源的選項，不是這個功能的前置條件。

## 常用指令

```powershell
npm start       # 啟動伺服器
npm run dev     # Node watch mode
npm run seed    # 以種子資料重建工具與標籤（保留設定與密碼）
npm test        # 執行 smoke tests
```

`npm run seed` 會清空並重建工具、標籤與關聯，適合回復示範資料。若想連設定一起重置，請停止伺服器後刪除 `data/toolatlas.db*`，再重新啟動。

## API 概覽

公開端點：

| Method | Path | 說明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康檢查 |
| `GET` | `/api/meta` | 站點資訊、分類、統計 |
| `GET` | `/api/tags` | 啟用中的標籤 |
| `GET` | `/api/tools` | 搜尋工具；支援 `q`、`tag`、`tags`、`pricing`、`difficulty`、`category`、`platform`、`featured`、`sort`、`page`、`limit` |
| `GET` | `/api/tools/:slug` | 工具詳情與相關工具（會累計瀏覽數） |
| `GET` | `/api/bundles/presets` | 組合包預設情境與角色 |
| `POST` | `/api/bundles/recommend` | 依目標產生組合包；body：`goal`、`preset`（選用）、`useGemini`（選用） |

`POST /api/bundles/recommend` 的回應包含 `items`（每個角色的工具、理由、信心、替代方案）、`gaps`（資料缺口）、`engine`（`gemini-decision-1` 或 `local`）、`fallbackReason` 與 `catalogSize`。公開端點限流為每個 IP 20 次／分鐘。

後台端點（除 `login`／`me` 外都需要登入 Cookie）：

| Method | Path | 說明 |
| --- | --- | --- |
| `POST` | `/api/admin/login` | 登入 |
| `POST` | `/api/admin/logout` | 登出 |
| `GET` | `/api/admin/me` | 登入狀態 |
| `GET` | `/api/admin/stats` | 儀表板統計 |
| `GET` | `/api/admin/tools` | 後台工具列表（含草稿） |
| `POST` | `/api/admin/tools` | 新增工具 |
| `GET/PUT/DELETE` | `/api/admin/tools/:id` | 讀取／更新／刪除工具 |
| `POST` | `/api/admin/tools/bulk` | 批次操作：`publish`、`draft`、`feature`、`unfeature`、`delete` |
| `GET/POST` | `/api/admin/tags` | 標籤列表／新增 |
| `PUT/DELETE` | `/api/admin/tags/:id` | 更新／刪除標籤 |
| `GET/PUT` | `/api/admin/settings` | 讀取／更新設定、API Key、密碼 |
| `POST` | `/api/admin/gemini/test` | 測試 Gemini Key |
| `POST` | `/api/admin/generate` | 建立生成任務（回傳 `202`） |
| `GET` | `/api/admin/jobs` | 任務歷史 |
| `GET` | `/api/admin/jobs/:id?after=<logId>` | 任務進度與增量日誌 |
| `POST` | `/api/admin/jobs/:id/cancel` | 取消任務 |
| `GET` | `/api/admin/export` | 匯出完整 JSON |
| `POST` | `/api/admin/import` | 匯入 JSON（`merge` 或 `replace`） |

## 專案結構

```text
.
├─ server.js              # HTTP server、路由、認證與靜態檔案
├─ src/
│  ├─ db.js               # schema、CRUD、搜尋資料、任務、匯入匯出
│  ├─ seed.js             # 24 個標籤與 77 筆工具種子資料
│  ├─ search.js           # 加權搜尋與篩選排序
│  ├─ bundles.js          # 組合包情境、角色評分、本地排序與缺口
│  ├─ decision.js         # Gemini Decision 1 REST 客戶端
│  ├─ auth.js             # scrypt、HMAC session、限流
│  ├─ gemini.js           # Gemini 呼叫、批次工作器與任務日誌
│  └─ env.js              # 極簡 .env 載入器
├─ public/
│  ├─ index.html          # 前台
│  ├─ admin.html          # 後台
│  ├─ css/                # styles.css、admin.css
│  └─ js/                 # app.js、admin.js
├─ test/smoke.test.js
└─ data/toolatlas.db      # 執行後自動建立（不納入版控）
```

## 設計取捨

- **不用 FTS5，改用加權 LIKE／子字串搜尋**：中文分詞在 SQLite FTS5 的表現不穩定；對 77 筆規模的百科，加權掃描反而更可控、結果更符合中文使用習慣。
- **多標籤採 AND**：同時勾選「AI 寫作」與「生產力」代表要找同時符合兩者的工具，而不是聯集。
- **組合包只從既有工具庫挑選**：Decision 1 只能排序候選，不能上網找新工具。這個限制換來可解釋、可稽核的推薦；需要新工具時先補進資料庫，再重新推薦。
- **本地排序是正式退回路徑，不是裝飾**：沒有金鑰或 API 故障時仍能產生完整組合包，並明確標示來源與原因。
- **手動交易**：`node:sqlite` 沒有 `db.transaction()`，種子與匯入流程使用 `BEGIN`／`COMMIT`／`ROLLBACK`。
- **設定存在 SQLite**：API Key、站點設定與密碼雜湊都放在本機資料庫；這是本機工具，不建議直接暴露到公網。

## 安全性提醒

- 預設密碼 `admin1234` 僅供本機使用，請立即更改。
- 登入限流為每個 IP 10 次／10 分鐘。
- Session Cookie 為 HttpOnly、SameSite=Lax、12 小時有效，使用 HMAC-SHA256 簽章。
- 密碼使用 scrypt + 隨機 salt，比對採 timing-safe。
- Gemini API Key 在 API 回應中會遮罩，但會以明文存在本機 SQLite；請妥善保護 `data/toolatlas.db`。
- 若部署到公網，請加上 HTTPS 反向代理、防火牆與備份策略。

## 疑難排解

**`node:sqlite` 出現 ExperimentalWarning**  
升級到 Node 24，或忽略警告；功能不受影響。

**連接埠被占用**  
在 `.env` 設定 `PORT=3001`，或關閉占用 `3000` 的程式。

**想完全重置資料**  
停止伺服器，刪除 `data/toolatlas.db`、`data/toolatlas.db-shm`、`data/toolatlas.db-wal`，再啟動。資料庫會自動重新建立並寫入種子資料。

**PowerShell 顯示中文亂碼**  
這是主控台編碼問題，API 與資料庫內容仍是正確 UTF-8；瀏覽器與匯出的 JSON 不受影響。

**Gemini 回傳 400／429**  
確認 Key 有效、模型可用且額度足夠；降低併發數，或改用 `gemini-2.5-flash-lite`。

## 測試

```powershell
npm test
```

目前涵蓋種子資料、中文搜尋、多標籤 AND、價格／分頁篩選、詳情查詢、組合包推薦、自訂目標缺口、密碼雜湊、Session 簽章與 Cookie 解析。

Gemini 生成與 Decision 排序需要真實 API Key，不在自動化測試中呼叫；已完成手動端到端驗證。瀏覽器版面同為手動驗證。

---

工具座標 ToolAtlas · 為實作而選，不為清單而收。
