import { hashPassword } from './auth.js';

export const CATEGORIES = [
  'AI 與智慧',
  '生產力',
  '設計與創意',
  '開發與 IT',
  '行銷與成長',
  '影音與音訊',
  '協作與溝通',
  '資料與分析',
  '自動化',
  '安全與隱私',
  '學習與教育',
  '商業與財務',
  '客戶服務',
  '其他',
];

export const TAGS = [
  { slug: 'ai-writing', name: 'AI 寫作', icon: '✍️', color: '#f97316', description: '草稿、改寫、摘要與研究協作' },
  { slug: 'ai-image', name: 'AI 圖像', icon: '🎨', color: '#ec4899', description: '生成圖片、視覺素材與概念圖' },
  { slug: 'ai-video', name: 'AI 影片', icon: '🎬', color: '#8b5cf6', description: '生成影片、數位人與動態內容' },
  { slug: 'ai-code', name: 'AI 編程', icon: '🤖', color: '#06b6d4', description: '程式補全、除錯與 AI 輔助開發' },
  { slug: 'productivity', name: '生產力', icon: '⚡', color: '#eab308', description: '任務、時間與個人工作效率' },
  { slug: 'note-taking', name: '筆記知識', icon: '🗒️', color: '#84cc16', description: '筆記、第二大腦與知識庫' },
  { slug: 'project-management', name: '專案管理', icon: '📋', color: '#3b82f6', description: '排程、看板與團隊專案協作' },
  { slug: 'design', name: '設計創作', icon: '🖌️', color: '#f43f5e', description: '平面、簡報與視覺設計' },
  { slug: 'ui-ux', name: 'UI/UX', icon: '🧩', color: '#a855f7', description: '介面設計、原型與使用者體驗' },
  { slug: 'no-code', name: '無代碼', icon: '🧱', color: '#14b8a6', description: '不用寫程式也能打造產品' },
  { slug: 'automation', name: '自動化', icon: '🔁', color: '#f59e0b', description: '串接服務、流程與例行工作' },
  { slug: 'developer', name: '開發工具', icon: '💻', color: '#0ea5e9', description: '編輯器、版本控制與部署' },
  { slug: 'data-analytics', name: '資料分析', icon: '📊', color: '#6366f1', description: '數據追蹤、視覺化與洞察' },
  { slug: 'marketing', name: '行銷成長', icon: '📣', color: '#ef4444', description: '獲客、電子報與成長實驗' },
  { slug: 'seo', name: 'SEO 優化', icon: '🔍', color: '#22c55e', description: '搜尋排名、關鍵字與網站健檢' },
  { slug: 'social-media', name: '社群經營', icon: '💬', color: '#d946ef', description: '排程、內容與社群互動' },
  { slug: 'video-editing', name: '影音剪輯', icon: '🎞️', color: '#7c3aed', description: '剪片、字幕與影片後製' },
  { slug: 'audio', name: '音訊製作', icon: '🎧', color: '#0891b2', description: '錄音、配音、音樂與降噪' },
  { slug: 'collaboration', name: '團隊協作', icon: '🤝', color: '#10b981', description: '即時溝通、白板與檔案共享' },
  { slug: 'cloud-storage', name: '雲端儲存', icon: '☁️', color: '#38bdf8', description: '檔案同步、備份與共享' },
  { slug: 'security', name: '資安隱私', icon: '🔐', color: '#64748b', description: '密碼、加密與隱私保護' },
  { slug: 'education', name: '學習教育', icon: '🎓', color: '#fbbf24', description: '線上課程、語言與自主學習' },
  { slug: 'finance', name: '財務金融', icon: '💰', color: '#16a34a', description: '記帳、發票與跨境金流' },
  { slug: 'customer-support', name: '客戶服務', icon: '🛟', color: '#fb7185', description: '客服、工單與客戶關係' },
];

const T = (n, s, t, d, c, tg, p, pl, u, uc, pro, con, alt, df, r, pop, f = false) => ({
  n, s, t, d, c, tg, p, pl, u, uc, pro, con, alt, df, r, pop, f,
});

export const TOOLS = [
  T('Notion', 'notion', '文件、資料庫與專案，全部放在同一個工作空間。',
    'Notion 把筆記、知識庫、任務看板與輕量資料庫整合成可自由組裝的積木式工作空間，適合個人第二大腦與新創團隊營運。',
    '生產力', ['note-taking', 'productivity', 'project-management', 'collaboration'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://www.notion.so',
    ['建立團隊知識庫與 SOP', '規劃內容行事曆與專案看板', '打造個人第二大腦與閱讀筆記'],
    ['區塊編輯自由度高，結構可隨時調整', '資料庫檢視（表格、看板、日曆）切換方便', '模板生態與社群資源豐富'],
    ['資料量大時載入速度偏慢', '離線能力與權限粒度仍有進步空間'],
    ['Obsidian', 'Coda', 'Airtable'], 'beginner', 4.8, 98, true),

  T('Obsidian', 'obsidian', '以本機 Markdown 打造永遠屬於你的知識網路。',
    'Obsidian 以純文字 Markdown 儲存筆記，透過雙向連結與圖譜把零散想法串成知識網路；外掛生態讓它幾乎無所不能。',
    '生產力', ['note-taking', 'productivity', 'security'], 'free',
    ['Windows', 'macOS', 'Linux', 'iOS', 'Android'], 'https://obsidian.md',
    ['建立研究筆記與雙向連結', '串接 Zettelkasten 卡片盒筆記法', '離線管理敏感知識與日誌'],
    ['檔案在本機、格式開放，不怕被平台綁定', '外掛與主題生態極度豐富', '雙向連結與圖譜適合長期累積知識'],
    ['需要自行規劃結構，學習曲線較陡', '官方同步與協作服務需額外付費'],
    ['Notion', 'Logseq', 'Roam Research'], 'intermediate', 4.7, 92),

  T('Todoist', 'todoist', '用自然語言快速捕捉任務，讓待辦清單真的會被完成。',
    'Todoist 是跨平台的任務管理工具，支援自然語言輸入、標籤、篩選器與多層專案，適合GTD 實踐者與忙碌的知識工作者。',
    '生產力', ['productivity', 'project-management'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://todoist.com',
    ['每日任務與習慣追蹤', '用 GTD 流程管理收件匣', '跨裝置同步個人待辦'],
    ['自然語言輸入辨識準確', '鍵盤操作與快速新增體驗流暢', '跨平台同步穩定'],
    ['協作與自訂欄位需升級付費方案', '專案視圖種類不如大型專案工具豐富'],
    ['Things', 'TickTick', 'Microsoft To Do'], 'beginner', 4.6, 90),

  T('ClickUp', 'clickup', '一個平台取代十個工作工具，從任務到文件全包。',
    'ClickUp 主打「all-in-one」工作管理，整合任務、文件、目標、白板與聊天，並提供高度可自訂的視圖與自動化。',
    '生產力', ['project-management', 'productivity', 'collaboration', 'automation'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://clickup.com',
    ['跨部門專案與衝刺規劃', '建立可自訂的工作流程與自動化', '集中管理文件、任務與目標'],
    ['功能極多，能覆蓋多數團隊需求', '視圖與自訂欄位彈性高', '免費方案就包含相當完整的協作功能'],
    ['功能密度高，新手容易迷路', '大型工作區偶有效能與通知噪音問題'],
    ['Asana', 'Monday.com', 'Notion'], 'intermediate', 4.4, 86),

  T('Asana', 'asana', '讓團隊對齊目標、責任與下一步的專案管理平台。',
    'Asana 以清晰的任務指派、時間軸與目標串連團隊工作，適合中大型團隊管理跨部門專案與例行流程。',
    '生產力', ['project-management', 'collaboration'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://asana.com',
    ['管理跨部門專案與里程碑', '用時間軸規劃產品發布', '追蹤團隊目標與工作負載'],
    ['介面乾淨、任務關係清楚', '時間軸與目標功能適合管理層查看', '自動化規則能減少重複操作'],
    ['進階檢視與報表需付費方案', '個人使用時功能略顯厚重'],
    ['ClickUp', 'Monday.com', 'Trello'], 'beginner', 4.5, 88),

  T('Trello', 'trello', '最直覺的看板工具，把工作變成一張張可拖曳的卡片。',
    'Trello 以看板、列表與卡片組成極簡專案管理體驗，透過 Power-Ups 擴充功能，適合小型團隊與個人流程視覺化。',
    '生產力', ['project-management', 'no-code', 'collaboration'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://trello.com',
    ['內容排程與簡易看板', '個人待辦與習慣養成', '小型團隊任務分流'],
    ['五分鐘就能上手，視覺化程度高', '卡片可附檔案、清單與截止日', 'Power-Ups 可串接外部服務'],
    ['複雜專案的依賴關係支援不足', '免費版每板 Power-Ups 數量有限'],
    ['Asana', 'ClickUp', 'Notion'], 'beginner', 4.3, 82),

  T('Linear', 'linear', '為軟體團隊打造的極速議題追蹤與產品規劃工具。',
    'Linear 以鍵盤優先、速度極快的介面管理 issue、cycle 與 roadmap，深受現代軟體團隊與新創喜愛。',
    '開發與 IT', ['project-management', 'developer', 'productivity'], 'freemium',
    ['Web', 'Windows', 'macOS'], 'https://linear.app',
    ['管理產品 backlog 與衝刺', '串接 GitHub 追蹤開發進度', '規劃產品路線圖與版本'],
    ['操作速度與快捷鍵設計一流', 'issue 狀態與 cycle 流程貼近軟體團隊', '與 GitHub、Slack 整合順暢'],
    ['非工程團隊的學習成本較高', '免費版人數與功能有限'],
    ['Jira', 'Asana', 'GitHub Issues'], 'intermediate', 4.8, 86),

  T('Figma', 'figma', '瀏覽器裡的介面設計與即時協作標準。',
    'Figma 是雲端 UI/UX 設計工具，支援多人即時共編、元件系統、原型與開發交付，已成為產品設計團隊的共同語言。',
    '設計與創意', ['design', 'ui-ux', 'collaboration', 'no-code'], 'freemium',
    ['Web', 'Windows', 'macOS'], 'https://www.figma.com',
    ['設計網站與 App 介面', '建立設計系統與元件庫', '製作可點擊原型進行使用者測試'],
    ['多人即時協作體驗成熟', '元件、Auto Layout 與變數系統強大', '社群檔案與外掛資源豐富'],
    ['大型檔案對效能要求較高', '離線使用與進階功能需付費'],
    ['Sketch', 'Adobe XD', 'Penpot'], 'intermediate', 4.9, 97, true),

  T('Canva', 'canva', '不會設計也能做出好看素材的萬用視覺工具。',
    'Canva 提供大量模板、素材與拖曳式編輯器，從社群貼文、簡報到印刷品都能快速完成，並內建 AI 圖像與文案輔助。',
    '設計與創意', ['design', 'social-media', 'ai-image', 'marketing'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://www.canva.com',
    ['製作社群貼文與廣告素材', '快速完成提案簡報', '設計活動海報與簡單印刷品'],
    ['模板數量龐大、上手門檻極低', '團隊品牌工具組可維持視覺一致', 'Magic Studio AI 功能實用'],
    ['高度客製與精細排版仍不如專業軟體', '免費素材與功能有使用限制'],
    ['Figma', 'Adobe Express', 'Gamma'], 'beginner', 4.7, 97),

  T('Framer', 'framer', '把設計直接變成可上線網站，兼顧自由度與速度。',
    'Framer 讓設計師用視覺化畫布建立響應式網站，支援動畫、CMS 與 SEO 設定，適合行銷網站與產品 landing page。',
    '設計與創意', ['design', 'no-code', 'seo'], 'freemium',
    ['Web'], 'https://www.framer.com',
    ['製作產品 landing page', '建立作品集與品牌官網', '快速實驗行銷頁面 A/B 版本'],
    ['設計與發布流程一體，速度快', '動畫與互動效果表現細膩', '內建 CMS 與 SEO 基本設定'],
    ['複雜後端邏輯仍需外部服務', '方案以流量與頁面數計價，成本需評估'],
    ['Webflow', 'Wix', 'WordPress'], 'intermediate', 4.6, 81),

  T('Spline', 'spline', '用瀏覽器做 3D 互動設計，替網站加上立體質感。',
    'Spline 是協作式 3D 設計工具，能以視覺化方式建模、打光與製作互動，並輸出到網頁或產品原型中。',
    '設計與創意', ['design', 'ui-ux', 'no-code'], 'freemium',
    ['Web', 'macOS'], 'https://spline.design',
    ['製作網站 3D 主視覺', '設計互動產品展示', '快速建立 3D 圖示與插畫'],
    ['不需 3D 基礎也能快速上手', '可直接嵌入網頁並支援互動', '社群範例與材質資源豐富'],
    ['精細建模能力不及 Blender', '複雜場景的網頁效能需取捨'],
    ['Blender', 'Three.js', 'Vectary'], 'intermediate', 4.5, 72),

  T('Webflow', 'webflow', '兼具設計自由與程式碼品質的視覺化網站開發平台。',
    'Webflow 透過視覺化介面產出乾淨的 HTML/CSS/JS，支援 CMS、電子商務與精細響應式控制，適合專業設計師與行銷團隊。',
    '開發與 IT', ['no-code', 'design', 'seo', 'developer'], 'freemium',
    ['Web'], 'https://webflow.com',
    ['建立品牌官網與內容網站', '交付客戶高品質響應式網站', '用 CMS 管理大量文章與案例'],
    ['輸出的前端品質與 SEO 結構良好', '斷點與樣式控制細緻', 'CMS 與互動設計功能完整'],
    ['學習曲線比一般架站工具陡', '流量與協作者方案成本較高'],
    ['Framer', 'WordPress', 'Figma'], 'advanced', 4.4, 84),

  T('Bubble', 'bubble', '不用寫程式也能打造完整 Web App 的無代碼平台。',
    'Bubble 提供視覺化資料庫、工作流與前端編輯器，能建立 SaaS、市集與內部工具，並支援 API 串接與外掛。',
    '開發與 IT', ['no-code', 'automation', 'developer'], 'freemium',
    ['Web'], 'https://bubble.io',
    ['快速驗證 SaaS 產品想法', '建立內部管理系統', '打造含會員與金流的 Web App'],
    ['功能完整，能做出真正的動態應用', '學習資源與模板生態豐富', '可串接外部 API 擴充能力'],
    ['複雜邏輯的維護性不如程式碼專案', '效能與行動版體驗需額外優化'],
    ['Webflow', 'Retool', 'FlutterFlow'], 'intermediate', 4.3, 78),

  T('Zapier', 'zapier', '把 7,000 多種服務串起來，讓重複工作自動發生。',
    'Zapier 以觸發器與動作組成自動化流程，支援數千種 SaaS 整合，從表單通知到跨系統資料同步都能免程式完成。',
    '自動化', ['automation', 'productivity', 'no-code'], 'freemium',
    ['Web'], 'https://zapier.com',
    ['表單送出後自動建立任務與通知', '同步 CRM、試算表與電子報名單', '串接 AI 服務處理例行內容'],
    ['整合數量業界最多，幾乎什麼都能接', '介面直覺，非工程人員可維護', '錯誤通知與執行紀錄清楚'],
    ['任務量大時費用上升明顯', '多步驟流程的除錯仍需要邏輯思維'],
    ['Make', 'n8n', 'Power Automate'], 'beginner', 4.6, 91),

  T('Make', 'make', '用視覺化流程圖打造更精細、更具成本效益的自動化。',
    'Make（原 Integromat）以視覺化節點與資料映射建立複雜自動化流程，支援迭代、分支與錯誤處理，價格相對親民。',
    '自動化', ['automation', 'no-code', 'productivity'], 'freemium',
    ['Web'], 'https://www.make.com',
    ['建立多步驟跨系統流程', '處理名單清洗與資料轉換', '串接 API 與 webhook 自動化'],
    ['視覺化流程圖能處理複雜分支', '每次操作計價，成本可控', '資料映射與轉換能力強'],
    ['學習曲線比 Zapier 陡', '錯誤訊息對新手不夠直觀'],
    ['Zapier', 'n8n', 'Pabbly Connect'], 'intermediate', 4.5, 83),

  T('n8n', 'n8n', '開源、可自架的 AI 工作流自動化引擎。',
    'n8n 是可自架的節點式自動化平台，支援程式碼節點、AI agent、向量資料庫與數百種整合，適合重視資料主權的團隊。',
    '自動化', ['automation', 'developer', 'ai-code', 'no-code'], 'freemium',
    ['Web', 'Docker'], 'https://n8n.io',
    ['自架 AI 內容與客服工作流', '串接內部系統與資料庫', '建立需要客製程式碼的自動化'],
    ['可自架，資料不外流', '支援 JavaScript 與 AI agent 節點', '社群節點與模板快速成長'],
    ['需自行維運伺服器與備份', '非技術人員學習門檻較高'],
    ['Make', 'Zapier', 'Dify'], 'advanced', 4.7, 86),

  T('Visual Studio Code', 'vscode', '免費、外掛無極限的現代程式碼編輯器。',
    'VS Code 是微軟的開源程式碼編輯器，內建 Git、終端機與偵錯，透過擴充套件支援幾乎所有語言與開發框架。',
    '開發與 IT', ['developer', 'ai-code', 'productivity'], 'free',
    ['Windows', 'macOS', 'Linux'], 'https://code.visualstudio.com',
    ['日常前後端開發', '遠端連線編輯伺服器程式', '以 Jupyter 進行資料分析'],
    ['免費且跨平台，生態成熟', '擴充套件與主題選擇極多', 'Git 與終端機整合順暢'],
    ['大型專案需調整設定才有好效能', 'Microsoft 遙測與部分 AI 功能需留意隱私'],
    ['Cursor', 'JetBrains IDEs', 'Neovim'], 'beginner', 4.9, 99),

  T('GitHub', 'github', '全球最大的程式碼協作與版本控制平台。',
    'GitHub 以 Git 為核心，提供儲存庫、Pull Request、Actions、Issues 與套件管理，是開源與商業軟體團隊的協作中心。',
    '開發與 IT', ['developer', 'collaboration', 'security', 'automation'], 'freemium',
    ['Web', 'Windows', 'macOS', 'Linux'], 'https://github.com',
    ['管理程式碼版本與程式碼審查', '用 Actions 建立 CI/CD 流程', '參與開源專案與作品集展示'],
    ['生態完整，幾乎所有工具都支援', 'Actions 免費額度對小型專案友善', '程式碼審查與 issue 流程成熟'],
    ['私有儲存庫進階安全功能需付費', '大型組織權限管理較複雜'],
    ['GitLab', 'Bitbucket', 'Gitea'], 'intermediate', 4.8, 98),

  T('Cursor', 'cursor', '以 AI 為核心重新設計的程式碼編輯器。',
    'Cursor 基於 VS Code 打造，內建可理解整個專案的 AI 對話、代理式修改與自動補全，能大幅加速開發與重構。',
    '開發與 IT', ['developer', 'ai-code', 'productivity'], 'freemium',
    ['Windows', 'macOS', 'Linux'], 'https://cursor.com',
    ['用 AI 快速建立專案雛形', '跨檔案重構與除錯', '以自然語言產生測試與文件'],
    ['專案脈絡理解能力強', '代理模式可自動修改多個檔案', '沿用 VS Code 外掛與快捷鍵'],
    ['AI 方案有每月用量限制', '生成程式碼仍需人工審查與測試'],
    ['VS Code', 'Windsurf', 'GitHub Copilot'], 'intermediate', 4.7, 94, true),

  T('Vercel', 'vercel', '前端團隊最快的部署與邊緣運算平台。',
    'Vercel 提供 Git 整合的自動部署、Preview 環境、Serverless Functions 與邊緣網路，是 Next.js 生態的核心平台。',
    '開發與 IT', ['developer', 'automation'], 'freemium',
    ['Web'], 'https://vercel.com',
    ['部署 Next.js 與靜態網站', '為每個 PR 建立預覽環境', '快速上線 landing page 與 API'],
    ['部署流程極簡，Git push 即上線', '預覽環境適合團隊協作審查', '邊緣網路與前端效能優化完整'],
    ['用量成長後費用可能快速上升', '部分後端需求仍需搭配外部服務'],
    ['Netlify', 'Cloudflare Pages', 'Render'], 'intermediate', 4.6, 88),

  T('Supabase', 'supabase', '開源 Firebase 替代方案，資料庫、驗證與儲存一次到位。',
    'Supabase 以 PostgreSQL 為核心，提供資料庫、Auth、Storage、Realtime 與 Edge Functions，適合快速打造完整後端。',
    '開發與 IT', ['developer', 'data-analytics', 'security'], 'freemium',
    ['Web', 'Docker'], 'https://supabase.com',
    ['快速建立含登入的 Web App', '以 PostgreSQL 管理產品資料', '提供即時同步與檔案儲存'],
    ['開源且可自架，避免平台綁定', 'PostgreSQL 生態與 SQL 能力完整', '免費方案適合 MVP 驗證'],
    ['專案閒置時免費資源可能暫停', '複雜權限與效能調校仍需資料庫知識'],
    ['Firebase', 'Appwrite', 'Neon'], 'intermediate', 4.7, 89),

  T('Google Analytics 4', 'google-analytics-4', '掌握網站與 App 使用者行為的免費分析基準。',
    'Google Analytics 4 以事件模型追蹤跨平台使用者行為，提供流量來源、轉換、留存與廣告整合分析，是行銷與產品團隊的數據基礎。',
    '資料與分析', ['data-analytics', 'marketing', 'seo'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://analytics.google.com',
    ['追蹤網站流量與轉換', '分析行銷活動成效', '建立受眾並串接 Google Ads'],
    ['免費且與 Google 生態深度整合', '跨裝置與事件式追蹤彈性高', '報表與探索功能完整'],
    ['介面與設定對新手較複雜', '資料取樣與隱私合規需特別處理'],
    ['Mixpanel', 'Plausible', 'Matomo'], 'intermediate', 4.3, 93),

  T('Mixpanel', 'mixpanel', '以產品事件與漏斗分析驅動成長決策。',
    'Mixpanel 專注於產品分析，提供事件追蹤、漏斗、留存、群組與實驗分析，幫助產品團隊理解使用者行為並提升活化。',
    '資料與分析', ['data-analytics', 'marketing'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://mixpanel.com',
    ['分析註冊與付費漏斗', '追蹤功能採用與留存', '建立行為分群進行再行銷'],
    ['事件分析與漏斗報表直覺', '使用者層級資料查詢彈性高', 'SDK 與整合文件完整'],
    ['免費額度以事件量計算', '資料治理與追蹤規劃需事先設計'],
    ['Amplitude', 'Google Analytics 4', 'PostHog'], 'intermediate', 4.4, 76),

  T('Looker Studio', 'looker-studio', '把試算表與廣告資料變成免費視覺化報表。',
    'Looker Studio（原 Data Studio）是 Google 的免費報表工具，可串接 GA4、Google Ads、BigQuery 與試算表，快速製作分享儀表板。',
    '資料與分析', ['data-analytics', 'productivity', 'marketing'], 'free',
    ['Web'], 'https://lookerstudio.google.com',
    ['製作行銷成效儀表板', '整合多來源數據給主管查看', '為客戶建立定期月報'],
    ['完全免費且可直接分享', 'Google 生態系連接器完整', '拖拉式報表上手快速'],
    ['資料量大時效能與整理能力有限', '版本控制與權限管理較陽春'],
    ['Tableau', 'Power BI', 'Metabase'], 'beginner', 4.5, 81),

  T('Ahrefs', 'ahrefs', '用龐大反向連結與關鍵字資料庫做 SEO 決策。',
    'Ahrefs 提供關鍵字研究、排名追蹤、網站健檢與競品反向連結分析，以資料準確度與爬蟲規模聞名。',
    '行銷與成長', ['seo', 'marketing', 'data-analytics'], 'paid',
    ['Web'], 'https://ahrefs.com',
    ['研究關鍵字與內容缺口', '分析競品反向連結', '監控網站排名與技術 SEO'],
    ['反向連結資料庫品質高', 'Site Explorer 與 Site Audit 功能強大', '教學資源與 SEO 社群完整'],
    ['訂閱價格偏高', '關鍵字資料以英語市場最完整'],
    ['Semrush', 'Moz Pro', 'SE Ranking'], 'intermediate', 4.6, 84),

  T('Semrush', 'semrush', '從 SEO 到廣告與社群的一站式競爭情報平台。',
    'Semrush 整合 SEO、付費廣告、內容行銷與社群分析，提供關鍵字、競品與網站健康度等多元情報，適合代理商與成長團隊。',
    '行銷與成長', ['seo', 'marketing', 'social-media'], 'paid',
    ['Web'], 'https://www.semrush.com',
    ['規劃 SEO 與內容策略', '監控競品廣告與關鍵字', '為客戶產出月度成效報告'],
    ['功能廣度高，一個平台涵蓋多種渠道', '關鍵字與競品資料更新快速', '代理商報表與專案管理方便'],
    ['全套功能價格不低', '資料量龐大，新手需要時間聚焦指標'],
    ['Ahrefs', 'Moz Pro', 'Similarweb'], 'intermediate', 4.4, 82),

  T('Mailchimp', 'mailchimp', '電子報、自動化與名單管理的老牌行銷平台。',
    'Mailchimp 提供電子報編輯器、自動化旅程、受眾分眾與簡易網站功能，適合中小企業建立穩定的電子郵件行銷管道。',
    '行銷與成長', ['marketing', 'automation', 'customer-support'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://mailchimp.com',
    ['發送定期電子報', '建立歡迎與購物車挽回自動化', '管理客戶名單與分眾'],
    ['模板與編輯器易用', '自動化旅程視覺化清楚', '與電商平台整合成熟'],
    ['名單變大後費用上升明顯', '進階分眾與報表需較高方案'],
    ['ConvertKit', 'Brevo', 'HubSpot'], 'beginner', 4.2, 87),

  T('HubSpot', 'hubspot', '把行銷、業務與客服資料串在一起的 CRM 平台。',
    'HubSpot 以免費 CRM 為核心，延伸出行銷自動化、銷售漏斗、客服工單與內容管理，適合 B2B 團隊建立完整客戶旅程。',
    '行銷與成長', ['marketing', 'customer-support', 'automation', 'collaboration'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://www.hubspot.com',
    ['管理潛在客戶與銷售管道', '建立行銷自動化與名單評分', '整合客服工單與知識庫'],
    ['免費 CRM 入門門檻低', '模組之間資料整合完整', '報表與自動化功能成熟'],
    ['進階模組費用高昂', '客製化與系統整合需要顧問協助'],
    ['Salesforce', 'Pipedrive', 'Zoho CRM'], 'intermediate', 4.5, 90),

  T('Buffer', 'buffer', '用最簡單的方式排程社群貼文與分析成效。',
    'Buffer 支援 Facebook、Instagram、X、LinkedIn 等平台排程與內容規劃，提供簡單分析與團隊協作功能。',
    '行銷與成長', ['social-media', 'marketing', 'automation'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://buffer.com',
    ['排程每日社群貼文', '管理多品牌社群帳號', '與團隊協作審核內容'],
    ['介面簡潔、排程流程快速', '免費方案就能管理多個頻道', 'AI 文案輔助實用'],
    ['深入互動與客服功能較弱', '部分平台限制需注意 API 規則'],
    ['Hootsuite', 'Later', 'Metricool'], 'beginner', 4.3, 74),

  T('CapCut', 'capcut', '手機與桌面都能用的免費短影音剪輯神器。',
    'CapCut 提供直覺的時間軸剪輯、自動字幕、模板與 AI 特效，特別適合短影音與社群內容快速產出。',
    '影音與音訊', ['video-editing', 'social-media', 'ai-video'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://www.capcut.com',
    ['剪輯 TikTok 與 Reels 短影音', '自動生成字幕與配音', '套用模板快速產出活動影片'],
    ['免費功能完整、上手極快', '自動字幕與模板節省大量時間', '跨手機與桌面工作流順暢'],
    ['隱私與素材授權需留意', '進階特效與雲端空間需付費'],
    ['DaVinci Resolve', 'Premiere Pro', 'Descript'], 'beginner', 4.6, 95),

  T('DaVinci Resolve', 'davinci-resolve', '免費版就具備專業剪輯、調色與音訊後製能力。',
    'DaVinci Resolve 整合剪輯、調色、視覺特效與 Fairlight 音訊，免費版功能已足以支撐專業 YouTube 與獨立製片流程。',
    '影音與音訊', ['video-editing', 'audio', 'design'], 'freemium',
    ['Windows', 'macOS', 'Linux'], 'https://www.blackmagicdesign.com/products/davinciresolve',
    ['YouTube 長片剪輯與調色', '獨立短片與商業影片後製', ' podcast 與多軌音訊處理'],
    ['免費版功能極強，無浮水印', '調色與音訊工具達到專業級', '同專案整合剪輯與特效'],
    ['硬體需求較高', '介面資訊密度大，新手需學習'],
    ['Premiere Pro', 'Final Cut Pro', 'CapCut'], 'advanced', 4.7, 84),

  T('Descript', 'descript', '像編輯文件一樣剪影片，還能自動轉錄與配音。',
    'Descript 以文字逐字稿為核心進行影片與 Podcast 剪輯，支援自動轉錄、刪除冗詞、AI 聲音與螢幕錄影。',
    '影音與音訊', ['video-editing', 'audio', 'ai-video', 'ai-writing'], 'freemium',
    ['Windows', 'macOS'], 'https://www.descript.com',
    ['剪輯訪談與 Podcast', '自動去除冗詞與靜音', '用文字稿快速產出社群短片'],
    ['文字式剪輯大幅降低學習門檻', '轉錄準確度與協作功能佳', 'AI 語音與降噪功能實用'],
    ['中文轉錄品質不如英文', '大量影音上傳與處理需較高方案'],
    ['CapCut', 'Riverside', 'Adobe Premiere Pro'], 'beginner', 4.4, 73),

  T('ElevenLabs', 'elevenlabs', '擬真度極高的 AI 語音生成與配音平台。',
    'ElevenLabs 提供文字轉語音、聲音複製、多語言配音與語音代理 API，廣泛用於影片旁白、有聲書與互動語音。',
    '影音與音訊', ['audio', 'ai-video', 'ai-writing'], 'freemium',
    ['Web', 'API'], 'https://elevenlabs.io',
    ['製作 YouTube 影片旁白', '將內容翻譯並配音成多語言', '建立語音助理與客服語音'],
    ['語音自然度與情緒表現領先', '多語言與聲音複製能力強', 'API 容易整合到產品'],
    ['高用量與商用授權成本較高', '聲音複製需取得當事人授權，合規重要'],
    ['Murf', 'Play.ht', 'Azure AI Speech'], 'beginner', 4.7, 88, true),

  T('Slack', 'slack', '把團隊溝通、工具通知與工作流程集中在頻道裡。',
    'Slack 以頻道為核心組織團隊對話，支援訊息串、Huddle 語音、Canvas 與上千種整合，是現代遠距團隊的神經中樞。',
    '協作與溝通', ['collaboration', 'productivity', 'automation'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://slack.com',
    ['建立專案與部門頻道', '串接 GitHub、監控與警報通知', '用工作流程自動化例行回報'],
    ['整合生態與機器人最完整', '頻道與訊息串讓討論可追蹤', '搜尋與外部協作方便'],
    ['訊息歷史免費版有上限', '頻道太多時容易資訊過載'],
    ['Microsoft Teams', 'Discord', 'Google Chat'], 'beginner', 4.7, 94),

  T('Discord', 'discord', '從遊戲語音到社群經營，打造高黏著度的線上聚落。',
    'Discord 提供語音、視訊、文字頻道與角色權限，透過機器人與活動功能經營社群，也常被開發團隊用作即時協作空間。',
    '協作與溝通', ['collaboration', 'social-media'], 'freemium',
    ['Web', 'Windows', 'macOS', 'Linux', 'iOS', 'Android'], 'https://discord.com',
    ['經營產品使用者社群', '團隊語音討論與螢幕分享', '舉辦線上活動與 AMA'],
    ['語音品質穩定、免費功能大方', '角色與頻道權限設計彈性', '機器人生態可高度客製'],
    ['訊息整理與搜尋不如工作通訊工具', '大型社群需要專人管理秩序'],
    ['Slack', 'Telegram', 'Circle'], 'beginner', 4.6, 90),

  T('Zoom', 'zoom', '穩定、普及的視訊會議與線上活動平台。',
    'Zoom 提供視訊會議、網路研討會、電話與白板功能，以穩定連線與簡單加入流程成為遠距會議的通用工具。',
    '協作與溝通', ['collaboration', 'productivity'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://zoom.us',
    ['團隊例行視訊會議', '舉辦線上課程與研討會', '與客戶進行遠端諮詢'],
    ['連線穩定、與會者熟悉度高', '分組討論與錄影功能完整', '與行事曆和會議室硬體整合好'],
    ['免費會議時間有限制', '大型研討會與電話功能需加購'],
    ['Google Meet', 'Microsoft Teams', 'Webex'], 'beginner', 4.4, 92),

  T('Miro', 'miro', '讓分散的團隊在同一個無限白板上一起思考。',
    'Miro 是協作式線上白板，提供便利貼、流程圖、腦力激盪模板與工作坊工具，常用於產品探索、設計思考與遠距會議。',
    '協作與溝通', ['collaboration', 'design', 'ui-ux', 'productivity'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://miro.com',
    ['主持遠距設計思考工作坊', '繪製使用者旅程與流程圖', '進行產品腦力激盪與投票'],
    ['無限畫布與範本庫豐富', '多人即時游標與互動感佳', '與 Slack、Jira 等工具整合'],
    ['大型白板載入與操作可能卡頓', '免費版白板數量有限'],
    ['FigJam', 'Mural', 'Whimsical'], 'beginner', 4.6, 85),

  T('Google Drive', 'google-drive', '與 Google 生態緊密整合的雲端檔案中心。',
    'Google Drive 提供雲端儲存、共用權限與 Docs、Sheets、Slides 的即時協作，是絕大多數團隊的檔案與文件基礎。',
    '協作與溝通', ['cloud-storage', 'collaboration', 'productivity'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://drive.google.com',
    ['共享團隊文件與簡報', '備份照片與重要檔案', '以共用雲端硬碟管理部門資料'],
    ['與 Google Workspace 深度整合', '即時協作與版本紀錄完整', '免費 15GB 入門容量'],
    ['容量與進階權限需付費', '檔案搜尋與大型資料夾管理較弱'],
    ['Dropbox', 'OneDrive', 'iCloud Drive'], 'beginner', 4.6, 96),

  T('Dropbox', 'dropbox', '跨裝置同步穩定、適合團隊共享的雲端硬碟。',
    'Dropbox 提供檔案同步、共享連結、簽名與協作工具，以穩定同步與跨平台支援著稱，適合設計與創意團隊交換大型檔案。',
    '協作與溝通', ['cloud-storage', 'collaboration', 'security'], 'freemium',
    ['Web', 'Windows', 'macOS', 'Linux', 'iOS', 'Android'], 'https://www.dropbox.com',
    ['同步設計稿與大型素材', '與客戶共享交付檔案', '跨裝置備份工作文件'],
    ['同步穩定、版本回溯方便', '共享連結與權限設定清楚', '與 Office 與創意工具整合良好'],
    ['免費容量較小', '團隊方案價格相對較高'],
    ['Google Drive', 'OneDrive', 'Box'], 'beginner', 4.3, 85),

  T('1Password', '1password', '替個人與團隊安全管理密碼、金鑰與機密資料。',
    '1Password 提供密碼管理、Passkey、共享保險庫、機密文件與旅行模式，以易用性與安全架構著稱。',
    '安全與隱私', ['security', 'productivity', 'collaboration'], 'paid',
    ['Web', 'Windows', 'macOS', 'Linux', 'iOS', 'Android'], 'https://1password.com',
    ['集中管理個人與團隊密碼', '安全共享 API 金鑰與憑證', '用 Passkey 取代傳統密碼'],
    ['介面與自動填寫體驗一流', '團隊權限與稽核功能完整', '安全架構與透明度高'],
    ['需訂閱付費，無永久免費版', '企業規模的權限規劃需要管理成本'],
    ['Bitwarden', 'Dashlane', 'Keeper'], 'beginner', 4.7, 86),

  T('Bitwarden', 'bitwarden', '開源且可自架的密碼管理器，安全不必花大錢。',
    'Bitwarden 提供開源密碼管理、跨平台同步、Passkey 與企業功能，免費用戶也能使用大部分核心能力。',
    '安全與隱私', ['security', 'productivity', 'developer'], 'freemium',
    ['Web', 'Windows', 'macOS', 'Linux', 'iOS', 'Android'], 'https://bitwarden.com',
    ['個人密碼與通行金鑰管理', '小型團隊共享登入資訊', '自架以掌握資料主權'],
    ['開源可稽核、免費方案大方', '自架選項適合高隱私需求', '跨平台與瀏覽器整合完整'],
    ['介面精緻度略遜商業產品', '自架需自行維護與備份'],
    ['1Password', 'KeePassXC', 'Proton Pass'], 'beginner', 4.6, 83),

  T('Proton Mail', 'proton-mail', '端對端加密的電子郵件與隱私工具組。',
    'Proton Mail 以瑞士隱私法規與端對端加密為基礎，提供加密郵件、行事曆、雲端硬碟與 VPN，適合重視資料隱私的個人與組織。',
    '安全與隱私', ['security', 'collaboration'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://proton.me/mail',
    ['處理敏感商務通訊', '建立不依賴廣告的個人信箱', '搭配 VPN 與加密行事曆'],
    ['預設加密與隱私政策清楚', '總部位於瑞士，法規環境友善', '生態系整合逐步完整'],
    ['自訂網域與進階功能需付費', '與 Google、Microsoft 行事曆整合較繁瑣'],
    ['Gmail', 'Tutanota', 'Fastmail'], 'beginner', 4.5, 77),

  T('Coursera', 'coursera', '向世界頂尖大學與企業學習的線上課程平台。',
    'Coursera 與大學及企業合作提供課程、專業證書與學位，涵蓋程式、商業、資料科學與設計等領域。',
    '學習與教育', ['education', 'developer', 'data-analytics'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://www.coursera.org',
    ['取得 Google 與 IBM 專業證書', '補強資料科學與程式基礎', '以彈性進度完成在職進修'],
    ['課程品質與學術機構背書強', '證書對履歷有辨識度', '可依進度安排學習'],
    ['付費課程與證書成本較高', '部分課程作業與社群互動較制式'],
    ['Udemy', 'edX', 'DataCamp'], 'beginner', 4.4, 80),

  T('Duolingo', 'duolingo', '用遊戲化每日練習把外語變成習慣。',
    'Duolingo 以短單元、連續打卡與遊戲化獎勵設計語言學習，支援多種語言與初階會話練習。',
    '學習與教育', ['education'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://www.duolingo.com',
    ['建立每日外語學習習慣', '旅遊前補強基礎會話', '以遊戲化方式維持學習動機'],
    ['免費版就能完整學習基礎', '遊戲化設計讓持續練習變容易', '短時間碎片學習友善'],
    ['進階口說與文法深度有限', '過度依賴可能產生練習疲乏'],
    ['Babbel', 'Busuu', 'Anki'], 'beginner', 4.6, 89),

  T('Khan Academy', 'khan-academy', '免費、系統化的數學與科學自學資源。',
    'Khan Academy 提供從基礎數學到程式與經濟的免費課程、練習題與學習進度追蹤，適合學生與自主學習者。',
    '學習與教育', ['education'], 'free',
    ['Web', 'iOS', 'Android'], 'https://www.khanacademy.org',
    ['補強數學與科學基礎', '準備標準化考試', '家長陪伴孩子自主學習'],
    ['完全免費且教材系統化', '練習題即時回饋與進度追蹤', '多語言與無障礙資源投入'],
    ['進階專業內容不如大學課程', '介面設計較傳統'],
    ['Coursera', 'Brilliant', 'edX'], 'beginner', 4.7, 78),

  T('QuickBooks', 'quickbooks', '中小企業記帳、發票與現金流管理標準工具。',
    'QuickBooks 提供會計記帳、發票、費用追蹤、薪資與報表功能，並可串接銀行與會計師協作。',
    '商業與財務', ['finance', 'automation', 'collaboration'], 'paid',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://quickbooks.intuit.com',
    ['管理公司收支與發票', '產出損益表與稅務報表', '與會計師共享帳務資料'],
    ['中小企業功能完整、生態成熟', '銀行與發票自動化節省時間', '報表符合會計實務需求'],
    ['訂閱與附加功能成本較高', '台灣本地稅務與發票格式支援有限'],
    ['Xero', 'FreshBooks', 'Wave'], 'intermediate', 4.3, 79),

  T('Wise', 'wise', '透明費率的跨境匯款與多幣別帳戶。',
    'Wise 提供跨境匯款、多幣別帳戶與商業付款，以接近市場匯率與清楚費用結構降低國際交易成本。',
    '商業與財務', ['finance', 'productivity'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://wise.com',
    ['支付海外自由工作者', '收取外幣並轉換成本地貨幣', '管理多國營運資金'],
    ['匯率透明、手續費相對低', '多幣別帳戶與卡片實用', '跨境收款流程清楚'],
    ['部分國家與幣別支援有限', '非投資或存款保障產品，需理解風險'],
    ['PayPal', 'Revolut', 'Payoneer'], 'beginner', 4.6, 82),

  T('Intercom', 'intercom', '結合 AI 客服、即時聊天與客戶資料的支援平台。',
    'Intercom 提供即時聊天、AI 客服機器人 Fin、工單與產品導覽，協助團隊在單一平台處理售前與售後溝通。',
    '客戶服務', ['customer-support', 'automation', 'marketing'], 'paid',
    ['Web', 'iOS', 'Android'], 'https://www.intercom.com',
    ['官網即時客服與銷售諮詢', '用 AI 機器人處理常見問題', '依使用者行為觸發產品導覽'],
    ['對話式支援體驗完整', 'AI 與客戶資料整合能力強', '可串接 CRM 與工作流程'],
    ['價格偏高，對小團隊門檻較高', '設定與維護需要專人負責'],
    ['Zendesk', 'Crisp', 'Freshdesk'], 'intermediate', 4.5, 81),

  T('Zendesk', 'zendesk', '規模化客服團隊的信箱、工單與知識庫系統。',
    'Zendesk 提供多渠道客服工單、幫助中心、語音與客服分析，適合需要標準化流程與 SLA 管理的成長型企業。',
    '客戶服務', ['customer-support', 'collaboration', 'automation'], 'paid',
    ['Web', 'iOS', 'Android'], 'https://www.zendesk.com',
    ['集中處理 email 與社群客服', '建立自助幫助中心', '管理客服 SLA 與團隊績效'],
    ['工單流程與自動化規則成熟', '多渠道整合與報表完整', '生態系與整合夥伴眾多'],
    ['總成本隨人數與功能快速增加', '複雜設定需要管理員與導入時間'],
    ['Intercom', 'Freshdesk', 'Help Scout'], 'intermediate', 4.4, 80),

  T('ChatGPT', 'chatgpt', '最普及的通用 AI 助手，從寫作、分析到寫程式。',
    'ChatGPT 以對話方式協助寫作、摘要、翻譯、資料分析、程式開發與圖像生成，並支援自訂 GPT、檔案上傳與語音互動。',
    'AI 與智慧', ['ai-writing', 'ai-code', 'productivity', 'data-analytics'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://chatgpt.com',
    ['草擬與改寫工作文件', '除錯程式與解釋技術概念', '分析 CSV 與整理會議紀錄'],
    ['通用能力強、使用門檻低', '檔案、語音與圖像多模態整合', '生態與外掛應用豐富'],
    ['免費版模型與用量有限制', '回應仍需查證，敏感資料需謹慎'],
    ['Claude', 'Gemini', 'Perplexity'], 'beginner', 4.8, 99, true),

  T('Claude', 'claude', '擅長長文閱讀、寫作與程式協作的 AI 助手。',
    'Claude 由 Anthropic 開發，以長上下文、細膩寫作與程式能力著稱，支援 Artifacts、專案知識庫與 API 整合。',
    'AI 與智慧', ['ai-writing', 'ai-code', 'data-analytics', 'productivity'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://claude.ai',
    ['閱讀長篇報告並萃取重點', '與程式碼庫協作重構', '撰寫語氣細膩的文案與信件'],
    ['長文本理解與寫作品質優秀', 'Artifacts 可即時預覽程式與文件', '回應風格相對謹慎'],
    ['免費版訊息量限制明顯', '部分地區與整合功能尚未全面開放'],
    ['ChatGPT', 'Gemini', 'Perplexity'], 'beginner', 4.8, 95),

  T('Midjourney', 'midjourney', '以藝術性與風格控制聞名的 AI 圖像生成工具。',
    'Midjourney 透過文字提示生成高質感圖像，提供風格參數、角色一致性與編輯功能，廣泛應用於概念設計與視覺探索。',
    'AI 與智慧', ['ai-image', 'design', 'marketing'], 'paid',
    ['Web', 'Discord'], 'https://www.midjourney.com',
    ['生成品牌與海報概念圖', '製作遊戲與產品概念視覺', '探索社群內容素材風格'],
    ['圖像美感與風格表現突出', '參數與風格控制成熟', '社群作品與提示詞資源豐富'],
    ['無永久免費方案', '中文提示與文字生成仍需優化'],
    ['DALL·E', 'Stable Diffusion', 'Adobe Firefly'], 'intermediate', 4.7, 90),

  T('Runway', 'runway', '用生成式 AI 製作影片、特效與視覺素材。',
    'Runway 提供文字轉影片、圖像轉影片、影片編輯與 AI 特效工具，適合導演、行銷與內容創作者快速實驗影像。',
    'AI 與智慧', ['ai-video', 'video-editing', 'design'], 'freemium',
    ['Web'], 'https://runwayml.com',
    ['生成產品廣告短片', '製作音樂錄影帶視覺', '為社群內容加入 AI 特效'],
    ['生成式影片能力持續領先', '工具整合在單一雲端工作區', '適合快速概念驗證'],
    ['生成片段長度與一致性仍有限', '高解析度與大量生成需付費點數'],
    ['Pika', 'Sora', 'HeyGen'], 'intermediate', 4.5, 83),

  T('Suno', 'suno', '輸入一句描述，就能生成完整歌曲的 AI 音樂工具。',
    'Suno 可依提示生成含人聲、編曲與歌詞的音樂，支援風格指定與延長編輯，適合短片配樂與創意實驗。',
    '影音與音訊', ['audio', 'ai-video', 'social-media'], 'freemium',
    ['Web'], 'https://suno.com',
    ['為短片生成原創配樂', '製作活動與 Podcast 片頭', '快速探索音樂風格靈感'],
    ['生成速度與完整度令人驚豔', '不需樂理也能產出成品', '風格與歌詞控制逐步增強'],
    ['商用授權依方案而異', '長篇結構與細膩編曲仍有限制'],
    ['Udio', 'AIVA', 'ElevenLabs'], 'beginner', 4.5, 79),

  T('Grammarly', 'grammarly', '在瀏覽器與文件中即時修正英文寫作的 AI 助手。',
    'Grammarly 提供英文文法、拼字、語氣與清晰度建議，並可改寫段落、檢查抄襲與生成草稿，適合英文書信與學術寫作。',
    'AI 與智慧', ['ai-writing', 'productivity', 'education'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android', 'Browser Extension'], 'https://www.grammarly.com',
    ['修正英文 email 與報告', '調整學術寫作語氣', '在瀏覽器中檢查社群貼文'],
    ['即時修正準確、整合範圍廣', '語氣與改寫建議實用', '團隊風格指南功能完整'],
    ['中文寫作支援有限', '進階 AI 與抄襲檢查需付費'],
    ['LanguageTool', 'ProWritingAid', 'ChatGPT'], 'beginner', 4.5, 88),

  T('Perplexity', 'perplexity', '會附上來源的 AI 搜尋與研究助手。',
    'Perplexity 結合即時網路搜尋與大型語言模型，針對問題提供附引用來源的摘要，適合快速研究與事實查核。',
    'AI 與智慧', ['ai-writing', 'data-analytics', 'productivity'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://www.perplexity.ai',
    ['快速蒐集市場與競品資料', '查找附來源的技術答案', '整理新聞與研究主題'],
    ['回答附上來源，便於查證', '搜尋與追問流程順暢', '免費版已能處理多數研究需求'],
    ['來源品質仍需自行判讀', '進階模型與檔案分析需付費'],
    ['ChatGPT', 'Gemini', 'You.com'], 'beginner', 4.6, 87),

  T('NotebookLM', 'notebooklm', '把你的文件變成可對話、可摘要的 AI 研究助理。',
    'NotebookLM 可上傳 PDF、網頁與影片，透過來源導向的 AI 對話整理重點，並生成語音摘要與學習指南。',
    'AI 與智慧', ['education', 'note-taking', 'ai-writing'], 'free',
    ['Web', 'iOS', 'Android'], 'https://notebooklm.google.com',
    ['整理論文與研究資料', '將課程內容轉成學習指南', '把報告生成語音摘要'],
    ['回答緊扣上傳來源，降低幻覺', '語音摘要與學習工具創新', '免費且支援多種檔案格式'],
    ['來源數量與長度有上限', '中文語音與部分格式支援仍可加強'],
    ['ChatGPT', 'Claude', 'Obsidian'], 'beginner', 4.6, 84),

  T('Otter.ai', 'otter-ai', '自動轉錄會議、標註發言並產出摘要。',
    'Otter.ai 可即時轉錄線上會議、生成摘要與待辦事項，並與 Zoom、Google Meet、Teams 整合，適合英文會議紀錄。',
    'AI 與智慧', ['audio', 'productivity', 'ai-writing', 'collaboration'], 'freemium',
    ['Web', 'iOS', 'Android', 'Browser Extension'], 'https://otter.ai',
    ['自動記錄英文會議逐字稿', '擷取決策與行動項目', '整理訪談與課程內容'],
    ['會議整合與即時轉錄順暢', '摘要與發言人標註實用', '搜尋歷史會議方便'],
    ['中文轉錄準確度有限', '免費版每月分鐘數較少'],
    ['Fireflies.ai', 'Descript', 'Zoom AI Companion'], 'beginner', 4.5, 80),

  T('Airtable', 'airtable', '介於試算表與資料庫之間，打造團隊的營運系統。',
    'Airtable 以關聯式資料庫為底，提供表格、看板、日曆、介面設計與自動化，適合管理內容、CRM 與專案資料。',
    '資料與分析', ['data-analytics', 'no-code', 'project-management', 'automation'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS', 'Android'], 'https://www.airtable.com',
    ['建立內容行事曆與素材庫', '管理輕量 CRM 與招募流程', '設計團隊內部營運 App'],
    ['關聯式資料與多視圖直覺', '介面設計器可打造內部工具', '自動化與整合能力成熟'],
    ['記錄數與自動化次數有方案限制', '複雜報表與效能不如專業資料庫'],
    ['Notion', 'Google Sheets', 'Baserow'], 'beginner', 4.6, 88),

  T('Retool', 'retool', '用拖拉方式快速組裝內部管理後台與工具。',
    'Retool 讓開發者以視覺化元件串接 SQL、API 與資料庫，快速建立內部儀表板、CRUD 後台與營運工具。',
    '開發與 IT', ['developer', 'no-code', 'data-analytics', 'automation'], 'freemium',
    ['Web'], 'https://retool.com',
    ['建立內部客服與訂單管理後台', '串接多個資料庫製作儀表板', '快速交付營運工具給非技術團隊'],
    ['開發速度遠快於從零寫前端', '可插入自訂 JavaScript 保持彈性', '權限與稽核適合企業內部工具'],
    ['授權以使用者計價，成本需評估', '高度客製的 UI 仍受限於元件框架'],
    ['Bubble', 'Appsmith', 'ToolJet'], 'intermediate', 4.5, 75),

  T('Cal.com', 'cal-com', '開源、可自架的預約排程與行事曆連結工具。',
    'Cal.com 提供個人與團隊預約頁面、可用時段同步、付款與工作流程，是 Calendly 的開源替代方案。',
    '生產力', ['productivity', 'automation', 'collaboration'], 'freemium',
    ['Web', 'Docker'], 'https://cal.com',
    ['提供客戶一鍵預約時段', '協調團隊多人會議', '自動寄送提醒與會前問卷'],
    ['開源可自架，資料可自行掌控', '預約流程與時區處理完整', '可串接 Stripe 與 CRM'],
    ['自架需維護伺服器與郵件設定', '部分進階功能需付費或外掛'],
    ['Calendly', 'SavvyCal', 'Google Calendar'], 'intermediate', 4.4, 72),

  T('Loom', 'loom', '用螢幕錄影加旁白，非同步說清楚一件事。',
    'Loom 讓使用者快速錄製螢幕、攝影機與麥克風，自動生成分享連結、逐字稿與摘要，適合遠距溝通與產品教學。',
    '協作與溝通', ['collaboration', 'video-editing', 'productivity', 'ai-writing'], 'freemium',
    ['Web', 'Windows', 'macOS', 'iOS'], 'https://www.loom.com',
    ['錄製產品操作教學', '非同步回報進度與問題', '給客戶錄製個人化說明'],
    ['錄影與分享流程極快', '自動逐字稿與摘要節省整理時間', '觀看數據可追蹤參與度'],
    ['免費版影片長度與數量有限', '精細剪輯能力不如專業剪輯軟體'],
    ['Screen Studio', 'Descript', 'Zoom'], 'beginner', 4.6, 84),

  T('Gamma', 'gamma', '用 AI 從大綱生成有質感的簡報與網頁。',
    'Gamma 以卡片式編輯器與 AI 生成為核心，能從主題或文件快速產出簡報、文件與 landing page，並支援品牌樣式。',
    '設計與創意', ['design', 'ai-writing', 'productivity'], 'freemium',
    ['Web'], 'https://gamma.app',
    ['快速生成提案與教學簡報', '將長文轉成視覺化摘要', '製作產品發布頁面'],
    ['從大綱到成品速度極快', '版型質感佳、調整彈性高', '可直接分享連結並追蹤瀏覽'],
    ['細節排版仍不及專業簡報軟體', '免費版 AI 點數與品牌功能有限'],
    ['Canva', 'Tome', 'Google Slides'], 'beginner', 4.6, 82),

  T('HeyGen', 'heygen', '用 AI 數位人製作多語言行銷與教學影片。',
    'HeyGen 提供 AI 數位人、聲音複製、影片翻譯與個人化影片生成，適合企業製作規模化的訓練與行銷內容。',
    'AI 與智慧', ['ai-video', 'marketing', 'education'], 'freemium',
    ['Web'], 'https://www.heygen.com',
    ['製作多語言產品介紹', '生成企業訓練影片', '為銷售製作個人化影片'],
    ['數位人與唇形同步自然', '翻譯與配音流程大幅節省成本', 'API 可整合規模化生產'],
    ['數位人與真人仍有細微差異', '高階功能與分鐘數需付費'],
    ['Synthesia', 'Descript', 'Runway'], 'beginner', 4.4, 78),

  T('Google Gemini', 'google-gemini', '深度整合 Google 生態的多模態 AI 助手。',
    'Gemini 提供文字、圖像、音訊與影片理解能力，並整合 Gmail、Docs、Drive 與搜尋，適合已在 Google 生態工作的團隊。',
    'AI 與智慧', ['ai-writing', 'ai-code', 'productivity', 'data-analytics'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://gemini.google.com',
    ['整理 Gmail 與 Docs 內容', '生成與分析試算表資料', '多模態圖片與影片理解'],
    ['與 Google Workspace 整合緊密', '長上下文與多模態能力完整', 'API 價格具競爭力'],
    ['部分整合功能依地區與方案而異', '回應品質仍需依任務查證'],
    ['ChatGPT', 'Claude', 'Perplexity'], 'beginner', 4.5, 93),

  T('Unity', 'unity', '跨平台遊戲引擎，從 2D 小遊戲到 3D 商業作品都能涵蓋。',
    'Unity 是市佔率極高的遊戲引擎，提供視覺化編輯器、C# 腳本、物理系統、動畫與多平台輸出，適合獨立團隊與商業專案。',
    '開發與 IT', ['developer', 'design', 'education'], 'freemium',
    ['Windows', 'macOS', 'Linux'], 'https://unity.com',
    ['製作 2D 與 3D 獨立遊戲', '輸出 PC、手機與主機版本', '快速製作遊戲原型與互動體驗'],
    ['教學資源與 Asset Store 生態龐大', '跨平台輸出成熟、社群支援充足', '免費方案適合個人與小型團隊起步'],
    ['大型專案對效能與架構要求較高', '部分主機與企業功能需付費授權'],
    ['Godot', 'Unreal Engine', 'GameMaker'], 'intermediate', 4.6, 91, true),

  T('Unreal Engine', 'unreal-engine', '以高擬真畫質與虛擬製作為強項的專業遊戲引擎。',
    'Unreal Engine 提供 Nanite、Lumen 等即時渲染技術與 Blueprint 視覺化腳本，廣泛用於 3A 遊戲、影視與建築視覺化。',
    '開發與 IT', ['developer', 'design', 'ai-video'], 'freemium',
    ['Windows', 'macOS', 'Linux'], 'https://www.unrealengine.com',
    ['製作高畫質 3D 遊戲', '拍攝虛擬製作與即時場景', '建立建築與產品視覺化體驗'],
    ['即時渲染與光影品質領先', 'Blueprint 讓非程式背景也能做邏輯', 'Quixel 與市集素材資源豐富'],
    ['硬體需求與專案體積較高', '完整學習曲線比 2D 引擎陡峭'],
    ['Unity', 'Godot', 'CryEngine'], 'advanced', 4.6, 88),

  T('Godot', 'godot', '開源、輕量的遊戲引擎，適合獨立開發與 2D 專案。',
    'Godot 是 MIT 授權的開源遊戲引擎，內建 2D/3D 渲染、動畫、物理與腳本系統，專案可完全掌握且無授權費。',
    '開發與 IT', ['developer', 'design', 'education'], 'free',
    ['Windows', 'macOS', 'Linux'], 'https://godotengine.org',
    ['開發 2D 獨立遊戲', '製作教學用遊戲原型', '需要完全開源與自訂引擎的專案'],
    ['開源免費、無營收抽成', '輕量啟動快、2D 工作流順暢', '社群與文件成長快速'],
    ['3D 高階渲染仍不如 Unreal', '主機輸出與大型商業生態較弱'],
    ['Unity', 'GameMaker', 'Unreal Engine'], 'intermediate', 4.7, 82),

  T('GameMaker', 'gamemaker', '專為 2D 遊戲設計，快速把點子做成可玩的成品。',
    'GameMaker 以拖曳式事件與 GML 腳本降低遊戲開發門檻，內建關卡編輯、動畫與多平台輸出，特別適合 2D 獨立遊戲。',
    '開發與 IT', ['developer', 'design', 'education'], 'freemium',
    ['Windows', 'macOS'], 'https://gamemaker.io',
    ['製作 2D 平台遊戲與射擊遊戲', '遊戲開發教學與社團專案', '快速驗證遊戲玩法原型'],
    ['2D 工作流直覺、上手速度快', '教學資源與範例專案豐富', '輸出桌面與行動平台方便'],
    ['3D 與大型專案能力有限', '進階功能與商業授權需付費'],
    ['Godot', 'Unity', 'Construct'], 'beginner', 4.4, 74),

  T('Blender', 'blender', '開源 3D 創作全集，建模、動畫、算圖與影片後製一次完成。',
    'Blender 提供建模、雕刻、材質、骨架、動畫、模擬與影片剪輯，搭配龐大外掛生態，是遊戲美術與動畫製作的自由選擇。',
    '設計與創意', ['design', 'video-editing', 'education', 'developer'], 'free',
    ['Windows', 'macOS', 'Linux'], 'https://www.blender.org',
    ['製作遊戲角色與場景模型', '渲染產品與概念視覺', '剪輯 3D 動畫與短片'],
    ['完全免費且功能完整', '建模、動畫與算圖流程一體', '外掛與教學社群龐大'],
    ['介面與快捷鍵學習曲線較陡', '大型場景需較好的硬體支援'],
    ['Maya', 'Cinema 4D', 'Spline'], 'advanced', 4.8, 89, true),

  T('Aseprite', 'aseprite', '專為像素藝術與 2D 動畫設計的輕量編輯器。',
    'Aseprite 提供像素繪圖、洋蔥皮、動畫時間軸、圖層與 sprite sheet 輸出，是獨立遊戲像素美術的常用工具。',
    '設計與創意', ['design', 'developer', 'video-editing'], 'paid',
    ['Windows', 'macOS', 'Linux'], 'https://www.aseprite.org',
    ['繪製像素角色與場景', '製作遊戲 sprite 動畫', '輸出 tilemap 與 sprite sheet'],
    ['像素工具與動畫流程專注好用', '檔案輕巧、操作反應快速', '可匯出遊戲引擎常用格式'],
    ['需要一次性付費或自行編譯', '非像素風格的精細繪圖不適合'],
    ['Photoshop', 'Krita', 'Libresprite'], 'beginner', 4.7, 71),

  T('Kenney', 'kenney', '大量免費、可商用的遊戲素材與原型資源庫。',
    'Kenney 提供 2D/3D 模型、UI、音效與完整遊戲模板，多數素材採 CC0 授權，適合快速填充遊戲原型與教學專案。',
    '設計與創意', ['design', 'education', 'no-code'], 'free',
    ['Web'], 'https://kenney.nl',
    ['尋找免費遊戲美術與音效', '快速製作遊戲 jam 原型', '教學課程的範例素材'],
    ['素材風格統一、授權清楚', '下載即可用、節省前期美術時間', '持續更新且多數可商用'],
    ['風格辨識度高，正式作品仍需客製', '題材與數量仍有限'],
    ['OpenGameArt', 'itch.io', 'Freesound'], 'beginner', 4.7, 68),

  T('OpenGameArt', 'opengameart', '社群維護的開源遊戲素材庫，涵蓋美術、音效與音樂。',
    'OpenGameArt 收錄大量 CC0、CC-BY 與 GPL 授權的遊戲素材，依類型與授權分類，適合獨立開發者尋找可再利用資源。',
    '設計與創意', ['design', 'audio', 'education'], 'free',
    ['Web'], 'https://opengameart.org',
    ['尋找角色、場景與 UI 素材', '下載可商用的遊戲音效', '為開源專案補充美術資源'],
    ['素材量大、分類與授權標示清楚', '免費且適合小型與開源專案', '社群持續貢獻新資源'],
    ['品質與風格落差較大', '使用前仍需逐一確認授權條件'],
    ['Kenney', 'itch.io', 'Freesound'], 'beginner', 4.3, 62),

  T('itch.io', 'itch-io', '獨立遊戲的發布、販售與社群平台。',
    'itch.io 讓開發者上架遊戲、設定價格與下載頁，並透過 devlog、遊戲 jam 與社群標籤接觸玩家，是獨立遊戲發布的重要據點。',
    '開發與 IT', ['developer', 'social-media', 'marketing'], 'freemium',
    ['Web', 'Windows', 'macOS', 'Linux'], 'https://itch.io',
    ['發布遊戲 jam 作品與原型', '販售獨立遊戲與素材包', '建立開發日誌與玩家社群'],
    ['上架門檻低、抽成與定價彈性高', '遊戲 jam 與社群曝光機會多', '可直接販售遊戲與素材'],
    ['平台流量仍需自行導流', '商店與探索功能不如大型平台完整'],
    ['Steam', 'Game Jolt', 'ArtStation'], 'beginner', 4.5, 73),

  T('Udemy', 'udemy', '涵蓋遊戲開發、設計與商業技能的線上課程市集。',
    'Udemy 集結全球講師的實作型課程，從 Unity、Blender 到行銷與創業皆有，常搭配專案與範例檔案，適合自主學習。',
    '學習與教育', ['education', 'developer', 'design'], 'freemium',
    ['Web', 'iOS', 'Android'], 'https://www.udemy.com',
    ['學習遊戲引擎與程式基礎', '補強設計、行銷與商業技能', '跟著專案實作建立作品集'],
    ['課程主題廣、價格常有折扣', '可依評價與預覽挑選講師', '終身存取與行動學習方便'],
    ['課程品質落差大，需先看評價', '完課率與內容更新頻率不一'],
    ['Coursera', 'Khan Academy', 'YouTube'], 'beginner', 4.3, 84),

  T('Freesound', 'freesound', '可搜尋、可下載的創用 CC 音效與環境錄音庫。',
    'Freesound 由社群上傳數十萬筆音效、環境音與音樂片段，支援關鍵字、長度與授權篩選，適合遊戲、影片與 Podcast 使用。',
    '影音與音訊', ['audio', 'education', 'video-editing'], 'free',
    ['Web'], 'https://freesound.org',
    ['尋找遊戲打擊與環境音效', '為影片與 Podcast 補充聲音', '下載可再利用的現場錄音'],
    ['音效種類與數量龐大', '可依授權與長度精準篩選', '免費註冊即可下載多數素材'],
    ['授權條件依檔案而異，需逐筆確認', '熱門音效可能已被大量使用'],
    ['Kenney', 'OpenGameArt', 'Suno'], 'beginner', 4.4, 64),

  T('ArtStation', 'artstation', '遊戲與影視美術的作品集、學習與人才平台。',
    'ArtStation 聚集概念設計、3D、動畫與遊戲美術作品，提供作品集、教學市集與求職曝光，是觀察產業風格與建立專業形象的據點。',
    '設計與創意', ['design', 'social-media', 'education'], 'freemium',
    ['Web'], 'https://www.artstation.com',
    ['建立遊戲美術作品集', '觀摩產業概念設計與 3D 作品', '尋找美術課程與接案機會'],
    ['產業導向作品集中、曝光精準', '教學與靈感資源豐富', '適合求職與接案建立可信度'],
    ['免費版作品集功能有限', '競爭激烈，需長期經營才有流量'],
    ['Behance', 'Dribbble', 'itch.io'], 'beginner', 4.4, 70),
];

const now = Date.now();

export function seedContent(db, { force = false } = {}) {
  const tagCount = db.prepare('SELECT COUNT(*) AS c FROM tags').get().c;
  const toolCount = db.prepare('SELECT COUNT(*) AS c FROM tools').get().c;
  if (force) {
    db.exec('DELETE FROM tool_tags; DELETE FROM tools; DELETE FROM tags;');
  } else if (tagCount > 0 && toolCount > 0) {
    return { seeded: false, tags: tagCount, tools: toolCount };
  }

  const insertTag = db.prepare(
    `INSERT INTO tags (slug, name, description, icon, color, sort_order, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
  );
  const tagIds = new Map();
  TAGS.forEach((tag, i) => {
    const ts = new Date(now - (TAGS.length - i) * 86400000).toISOString();
    const info = insertTag.run(tag.slug, tag.name, tag.description, tag.icon, tag.color, i + 1, ts, ts);
    tagIds.set(tag.slug, Number(info.lastInsertRowid));
  });

  const insertTool = db.prepare(
    `INSERT INTO tools
      (slug, name, tagline, description, category, pricing, platforms, url, use_cases, pros, cons, alternatives,
       difficulty, rating, popularity, featured, status, source, views, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', 'seed', ?, ?, ?)`
  );
  const linkTag = db.prepare('INSERT OR IGNORE INTO tool_tags (tool_id, tag_id) VALUES (?, ?)');

  const tx = () => {
    db.exec('BEGIN');
    try {
      TOOLS.forEach((tool, i) => {
        const created = new Date(now - (i % 28) * 86400000 - (i % 7) * 3600000).toISOString();
        const views = Math.max(80, Math.round(tool.pop * 23 + (i * 37) % 400));
        const info = insertTool.run(
          tool.s, tool.n, tool.t, tool.d, tool.c, tool.p,
          JSON.stringify(tool.pl), tool.u,
          JSON.stringify(tool.uc), JSON.stringify(tool.pro), JSON.stringify(tool.con), JSON.stringify(tool.alt),
          tool.df, tool.r, tool.pop, tool.f ? 1 : 0, views, created, created
        );
        const id = Number(info.lastInsertRowid);
        for (const slug of tool.tg) {
          const tagId = tagIds.get(slug);
          if (tagId) linkTag.run(id, tagId);
        }
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
  tx();

  return { seeded: true, tags: TAGS.length, tools: TOOLS.length };
}

export function seedAdminDefaults(db) {
  const put = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  put.run('admin_password_hash', hashPassword(process.env.ADMIN_PASSWORD || 'admin1234'));
  put.run('site_title', '工具座標 ToolAtlas');
  put.run('site_tagline', '面向實作的數位工具百科');
  put.run('gemini_model', process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
  put.run('gemini_api_key', process.env.GEMINI_API_KEY || '');
  put.run('allow_new_tags', 'false');
  put.run('default_count', '12');
  put.run('default_concurrency', '4');
}

// 允許 `npm run seed` 直接重建資料
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/src/seed.js')) {
  const { DatabaseSync } = await import('node:sqlite');
  const fs = await import('node:fs');
  const path = await import('node:path');
  fs.mkdirSync('data', { recursive: true });
  const db = new DatabaseSync(path.join('data', 'toolatlas.db'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS tags (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      description TEXT DEFAULT '', icon TEXT DEFAULT '🏷️', color TEXT DEFAULT '#6366f1', sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1, created_at TEXT, updated_at TEXT);
    CREATE TABLE IF NOT EXISTS tools (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      tagline TEXT DEFAULT '', description TEXT DEFAULT '', category TEXT DEFAULT '其他', pricing TEXT DEFAULT 'freemium',
      platforms TEXT DEFAULT '[]', url TEXT DEFAULT '', use_cases TEXT DEFAULT '[]', pros TEXT DEFAULT '[]', cons TEXT DEFAULT '[]',
      alternatives TEXT DEFAULT '[]', difficulty TEXT DEFAULT 'beginner', rating REAL DEFAULT 4.5, popularity INTEGER DEFAULT 50,
      featured INTEGER DEFAULT 0, status TEXT DEFAULT 'published', source TEXT DEFAULT 'manual', views INTEGER DEFAULT 0,
      created_at TEXT, updated_at TEXT);
    CREATE TABLE IF NOT EXISTS tool_tags (tool_id INTEGER NOT NULL, tag_id INTEGER NOT NULL, PRIMARY KEY (tool_id, tag_id));
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
  `);
  seedAdminDefaults(db);
  const result = seedContent(db, { force: process.argv.includes('--force') });
  console.log('Seed complete:', result);
  db.close();
}
