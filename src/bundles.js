import { getAllTools, getSetting } from './db.js';
import { searchTools } from './search.js';
import { rankRolesWithDecisions, DECISION_MODEL } from './decision.js';

const ROLE_DEFAULTS = { tags: [], categories: [], keywords: [], preferred: [], minScore: 7 };

const role = (id, label, icon, description, options = {}) => ({
  id,
  label,
  icon,
  description,
  ...ROLE_DEFAULTS,
  ...options,
});

const GOAL_SYNONYMS = [
  { match: ['英文', '日文', '韓文', '外語', '語言'], expand: ['語言', '學習'] },
  { match: ['遊戲', 'game'], expand: ['遊戲'] },
  { match: ['影片', '影音', '剪片', 'youtube', '短影音'], expand: ['影片', '剪輯'] },
  { match: ['音樂', '吉他', '鋼琴', '樂器', 'podcast', '播客'], expand: ['音樂', '音訊'] },
  { match: ['設計', '繪圖', '畫畫', '美術'], expand: ['設計', '創作'] },
  { match: ['網站', '電商', '商店', '開店'], expand: ['網站', '商店'] },
  { match: ['行銷', '品牌', '曝光', '粉絲'], expand: ['行銷', '社群'] },
  { match: ['投資', '理財', '記帳', '財務'], expand: ['財務', '記帳'] },
  { match: ['寫作', '文案', '部落格', '文章'], expand: ['寫作', '文案'] },
  { match: ['學習', '課程', '教學', '考試'], expand: ['學習', '課程'] },
];

const GENERIC_ROLES = [
  role('plan', '規劃與知識', '🗂️', '整理需求、建立工作空間並追蹤進度', {
    tags: ['note-taking', 'project-management', 'productivity'],
    categories: ['生產力'],
    keywords: ['規劃', '筆記', '知識', '專案', '管理', 'notion', 'obsidian', 'trello', 'linear'],
    preferred: ['notion', 'obsidian', 'linear', 'trello'],
  }),
  role('create', '創作與設計', '🎨', '把想法變成視覺、文案或可測試的內容', {
    tags: ['design', 'ai-image', 'ai-writing', 'ui-ux'],
    categories: ['設計與創意', 'AI 與智慧'],
    keywords: ['設計', '創作', '視覺', '文案', '圖片', 'figma', 'canva', 'midjourney', 'chatgpt'],
    preferred: ['figma', 'canva', 'midjourney', 'chatgpt'],
  }),
  role('build', '開發與自動化', '⚙️', '建立產品、網站或把重複流程自動化', {
    tags: ['developer', 'no-code', 'automation', 'ai-code'],
    categories: ['開發與 IT', '自動化'],
    keywords: ['開發', '程式', '網站', '自動化', 'no code', 'cursor', 'vscode', 'vercel', 'zapier', 'n8n'],
    preferred: ['cursor', 'vscode', 'vercel', 'bubble', 'n8n'],
  }),
  role('media', '影音與音訊', '🎬', '製作影片、錄音、配音或配樂', {
    tags: ['video-editing', 'audio', 'ai-video'],
    categories: ['影音與音訊'],
    keywords: ['影片', '剪輯', '影音', '錄音', '配音', '音樂', 'capcut', 'davinci', 'descript', 'elevenlabs'],
    preferred: ['capcut', 'davinci-resolve', 'descript', 'elevenlabs'],
  }),
  role('growth', '行銷與發布', '📣', '把成果推到目標受眾面前並持續優化', {
    tags: ['marketing', 'social-media', 'seo'],
    categories: ['行銷與成長'],
    keywords: ['行銷', '發布', '社群', '電子報', 'seo', 'buffer', 'mailchimp', 'hubspot', 'ahrefs'],
    preferred: ['buffer', 'mailchimp', 'hubspot', 'ahrefs'],
  }),
  role('analyze', '分析與優化', '📊', '追蹤成效、整理數據並找出下一步', {
    tags: ['data-analytics', 'productivity'],
    categories: ['資料與分析'],
    keywords: ['分析', '數據', '報表', '追蹤', 'analytics', 'mixpanel', 'looker', 'airtable'],
    preferred: ['google-analytics-4', 'mixpanel', 'looker-studio', 'airtable'],
  }),
];

export const BUNDLE_PRESETS = [
  {
    slug: 'game',
    title: '做一款遊戲',
    icon: '🎮',
    goal: '我想從零開始做一款 2D 獨立遊戲，需要引擎、美術素材、音效、教學資源與發布管道。',
    keywords: ['遊戲', 'game', 'unity', 'unreal', 'godot', 'gamemaker', '獨立遊戲'],
    roles: [
      role('engine', '遊戲引擎', '🕹️', '負責遊戲邏輯、場景、物理與多平台輸出', {
        tags: ['developer'], categories: ['開發與 IT'],
        keywords: ['遊戲引擎', '引擎', 'game engine', 'unity', 'unreal', 'godot', 'gamemaker'],
        preferred: ['unity', 'unreal-engine', 'godot', 'gamemaker'], minScore: 12,
      }),
      role('art', '美術與素材', '🖌️', '製作角色、場景、UI 與可快速套用的素材', {
        tags: ['design', 'ai-image'], categories: ['設計與創意'],
        keywords: ['美術', '素材', 'asset', 'texture', '3d', 'pixel', '像素', 'blender', 'kenney', 'opengameart', 'aseprite', 'artstation', 'midjourney'],
        preferred: ['blender', 'aseprite', 'kenney', 'opengameart', 'artstation', 'midjourney'],
      }),
      role('audio', '音效與配樂', '🎧', '處理打擊音效、環境音、配音與背景音樂', {
        tags: ['audio'], categories: ['影音與音訊'],
        keywords: ['音效', '配樂', '音樂', 'audio', 'sound', 'freesound', 'suno', 'elevenlabs', 'davinci'],
        preferred: ['freesound', 'suno', 'elevenlabs', 'davinci-resolve'],
      }),
      role('learn', '教學與學習', '🎓', '補齊引擎操作、程式與美術的實作知識', {
        tags: ['education'], categories: ['學習與教育'],
        keywords: ['教學', '課程', '學習', 'tutorial', 'course', 'learn', 'udemy', 'coursera', 'notebooklm'],
        preferred: ['udemy', 'coursera', 'notebooklm', 'khan-academy'],
      }),
      role('code', '程式與版本控管', '💻', '撰寫腳本、除錯並保存每個開發版本', {
        tags: ['developer', 'ai-code'], categories: ['開發與 IT'],
        keywords: ['程式', '版本', 'git', 'code', 'github', 'cursor', 'vscode'],
        preferred: ['github', 'cursor', 'vscode', 'linear'],
      }),
      role('publish', '發布與社群', '🚀', '上架作品、經營 devlog 並接觸玩家', {
        tags: ['social-media', 'marketing'], categories: ['行銷與成長'],
        keywords: ['發布', '上架', '社群', '玩家', 'itch', 'steam', 'discord', 'buffer'],
        preferred: ['itch-io', 'discord', 'buffer', 'canva'],
      }),
    ],
  },
  {
    slug: 'shop',
    title: '開網路商店',
    icon: '🛍️',
    goal: '我想開一家小型網路商店，需要架站、品牌視覺、行銷、金流記帳與客服工具。',
    keywords: ['商店', '電商', '開店', '網店', 'shop', 'store', 'ecommerce', '購物'],
    roles: [
      role('storefront', '商店網站', '🏪', '建立商品頁、結帳流程與品牌官網', {
        tags: ['no-code', 'design'], categories: ['開發與 IT', '設計與創意'],
        keywords: ['商店', '電商', '網站', '開店', 'shop', 'store', 'webflow', 'framer', 'bubble'],
        preferred: ['webflow', 'framer', 'bubble'],
      }),
      role('brand', '品牌與素材', '🎨', '製作商品圖、社群素材與品牌識別', {
        tags: ['design', 'ai-image'], categories: ['設計與創意'],
        keywords: ['品牌', '素材', '視覺', '設計', 'canva', 'figma', 'midjourney'],
        preferred: ['canva', 'figma', 'midjourney'],
      }),
      role('marketing', '獲客與電子報', '📣', '投放內容、累積名單並經營回購', {
        tags: ['marketing', 'automation'], categories: ['行銷與成長'],
        keywords: ['行銷', '獲客', '電子報', 'mailchimp', 'hubspot', 'buffer', 'semrush'],
        preferred: ['mailchimp', 'hubspot', 'buffer', 'semrush'],
      }),
      role('analytics', '數據追蹤', '📊', '看懂流量、轉換與商品表現', {
        tags: ['data-analytics'], categories: ['資料與分析'],
        keywords: ['數據', '分析', '轉換', 'analytics', 'mixpanel', 'looker'],
        preferred: ['google-analytics-4', 'mixpanel', 'looker-studio'],
      }),
      role('ops', '財務與營運', '🧾', '記帳、收款、跨境匯款與日常營運', {
        tags: ['finance', 'project-management'], categories: ['商業與財務', '生產力'],
        keywords: ['財務', '記帳', '收款', '營運', 'quickbooks', 'wise', 'notion', 'airtable'],
        preferred: ['quickbooks', 'wise', 'notion', 'airtable'],
      }),
      role('support', '客戶服務', '🛟', '回覆問題、管理工單並留住客戶', {
        tags: ['customer-support'], categories: ['客戶服務'],
        keywords: ['客服', '客戶', '工單', 'intercom', 'zendesk', 'hubspot'],
        preferred: ['intercom', 'zendesk', 'hubspot'],
      }),
    ],
  },
  {
    slug: 'creator',
    title: '經營自媒體',
    icon: '🎥',
    goal: '我想經營一個影音自媒體頻道，需要選題、拍攝剪輯、封面設計、發布排程與社群經營。',
    keywords: ['自媒體', '創作者', 'youtube', '頻道', '短影音', '內容創作', 'creator'],
    roles: [
      role('ideation', '選題與腳本', '💡', '研究主題、整理資料並寫出可拍的腳本', {
        tags: ['ai-writing', 'education'], categories: ['AI 與智慧'],
        keywords: ['選題', '腳本', '寫作', '研究', 'chatgpt', 'claude', 'perplexity', 'notebooklm'],
        preferred: ['chatgpt', 'claude', 'perplexity', 'notebooklm'],
      }),
      role('production', '拍攝與剪輯', '🎞️', '把素材剪成節奏順暢的影片', {
        tags: ['video-editing', 'ai-video'], categories: ['影音與音訊'],
        keywords: ['剪輯', '影片', '拍攝', 'capcut', 'davinci', 'descript', 'runway'],
        preferred: ['capcut', 'davinci-resolve', 'descript', 'runway'],
      }),
      role('audio', '配音與音樂', '🎙️', '處理旁白、降噪與背景音樂', {
        tags: ['audio'], categories: ['影音與音訊'],
        keywords: ['配音', '音樂', '音訊', 'elevenlabs', 'suno', 'descript', 'freesound'],
        preferred: ['elevenlabs', 'suno', 'descript', 'freesound'],
      }),
      role('visual', '封面與視覺', '🖼️', '製作縮圖、字卡與一致的頻道視覺', {
        tags: ['design', 'ai-image'], categories: ['設計與創意'],
        keywords: ['封面', '縮圖', '視覺', 'canva', 'midjourney', 'figma'],
        preferred: ['canva', 'midjourney', 'figma'],
      }),
      role('distribute', '發布與排程', '📅', '安排上片節奏、跨平台發布與電子報', {
        tags: ['social-media', 'marketing'], categories: ['行銷與成長'],
        keywords: ['發布', '排程', '社群', 'buffer', 'mailchimp', 'semrush'],
        preferred: ['buffer', 'mailchimp', 'semrush'],
      }),
      role('community', '社群經營', '💬', '和觀眾互動、經營社群與協作空間', {
        tags: ['collaboration', 'social-media'], categories: ['協作與溝通'],
        keywords: ['社群', '觀眾', '互動', 'discord', 'slack', 'buffer'],
        preferred: ['discord', 'slack', 'buffer'],
      }),
    ],
  },
  {
    slug: 'saas',
    title: '打造 SaaS 產品',
    icon: '🧱',
    goal: '我想打造一個小型 SaaS 產品，需要開發、部署、設計、專案管理、數據分析與獲客工具。',
    keywords: ['saas', '產品', '新創', 'startup', '軟體產品', '訂閱制'],
    roles: [
      role('code', '開發與編輯器', '💻', '撰寫程式、除錯並管理版本', {
        tags: ['developer', 'ai-code'], categories: ['開發與 IT'],
        keywords: ['開發', '程式', '編輯器', 'cursor', 'vscode', 'github'],
        preferred: ['cursor', 'vscode', 'github'],
      }),
      role('backend', '部署與後端', '☁️', '部署網站、管理資料庫與背景流程', {
        tags: ['developer', 'automation'], categories: ['開發與 IT'],
        keywords: ['部署', '後端', '資料庫', 'vercel', 'supabase', 'n8n'],
        preferred: ['vercel', 'supabase', 'n8n'],
      }),
      role('design', '產品設計', '🧩', '設計介面、原型與設計系統', {
        tags: ['ui-ux', 'design'], categories: ['設計與創意'],
        keywords: ['介面', '設計', '原型', 'figma', 'framer', 'miro'],
        preferred: ['figma', 'framer', 'miro'],
      }),
      role('plan', '專案規劃', '📋', '管理 backlog、衝刺與產品路線圖', {
        tags: ['project-management'], categories: ['生產力'],
        keywords: ['專案', '規劃', '路線圖', 'linear', 'notion', 'clickup'],
        preferred: ['linear', 'notion', 'clickup'],
      }),
      role('analytics', '產品分析', '📈', '追蹤啟用、留存與關鍵行為', {
        tags: ['data-analytics'], categories: ['資料與分析'],
        keywords: ['分析', '留存', '行為', 'mixpanel', 'google analytics', 'looker'],
        preferred: ['mixpanel', 'google-analytics-4', 'looker-studio'],
      }),
      role('growth', '行銷與客服', '📣', '取得早期用戶並支援他們', {
        tags: ['marketing', 'customer-support'], categories: ['行銷與成長', '客戶服務'],
        keywords: ['行銷', '獲客', '客服', 'hubspot', 'mailchimp', 'intercom'],
        preferred: ['hubspot', 'mailchimp', 'intercom'],
      }),
      role('finance', '金流與財務', '💳', '處理收款、記帳與跨境費用', {
        tags: ['finance'], categories: ['商業與財務'],
        keywords: ['金流', '收款', '財務', 'wise', 'quickbooks'],
        preferred: ['wise', 'quickbooks'],
      }),
    ],
  },
  {
    slug: 'freelance',
    title: '接案與顧問',
    icon: '💼',
    goal: '我想開始接案或做顧問，需要作品集、提案、客戶溝通、排程、報價與資安工具。',
    keywords: ['接案', '自由工作者', '顧問', 'freelance', 'consultant', '工作室'],
    roles: [
      role('workspace', '知識與交付', '🗂️', '整理客戶資料、SOP 與交付文件', {
        tags: ['note-taking', 'project-management'], categories: ['生產力'],
        keywords: ['知識', '文件', '交付', 'notion', 'google drive', 'obsidian'],
        preferred: ['notion', 'google-drive', 'obsidian'],
      }),
      role('design', '設計與提案', '🎨', '製作提案、簡報與客戶視覺', {
        tags: ['design', 'ui-ux'], categories: ['設計與創意'],
        keywords: ['提案', '簡報', '設計', 'figma', 'canva', 'gamma'],
        preferred: ['figma', 'gamma', 'canva'],
      }),
      role('async', '溝通與錄影', '🎥', '用非同步影片與會議說清楚進度', {
        tags: ['collaboration', 'video-editing'], categories: ['協作與溝通'],
        keywords: ['溝通', '會議', '錄影', 'loom', 'zoom', 'slack'],
        preferred: ['loom', 'zoom', 'slack'],
      }),
      role('schedule', '預約排程', '📅', '讓客戶自己預約時段並自動提醒', {
        tags: ['productivity', 'automation'], categories: ['生產力'],
        keywords: ['預約', '排程', '行事曆', 'cal.com', 'cal-com'],
        preferred: ['cal-com', 'notion'],
      }),
      role('finance', '報價與記帳', '🧾', '開立報價、追蹤收入與年度記帳', {
        tags: ['finance'], categories: ['商業與財務'],
        keywords: ['報價', '記帳', '收入', 'quickbooks', 'wise'],
        preferred: ['quickbooks', 'wise'],
      }),
      role('security', '帳密與隱私', '🔐', '保護客戶資料、密碼與敏感通訊', {
        tags: ['security'], categories: ['安全與隱私'],
        keywords: ['密碼', '隱私', '安全', '1password', 'bitwarden', 'proton'],
        preferred: ['1password', 'bitwarden', 'proton-mail'],
      }),
      role('crm', '客戶關係', '🤝', '管理潛在客戶、提案進度與售後關係', {
        tags: ['customer-support', 'marketing'], categories: ['客戶服務', '行銷與成長'],
        keywords: ['客戶', 'crm', '關係', 'hubspot', 'intercom'],
        preferred: ['hubspot', 'intercom'],
      }),
    ],
  },
  {
    slug: 'course',
    title: '開線上課程',
    icon: '🎓',
    goal: '我想把專業做成線上課程，需要課程規劃、教材設計、錄影剪輯、社群經營與銷售頁。',
    keywords: ['線上課程', '課程', '教學', 'course', '講師', '知識產品'],
    roles: [
      role('plan', '課程規劃', '🗺️', '拆解學習目標、單元與作業', {
        tags: ['note-taking', 'education'], categories: ['生產力', '學習與教育'],
        keywords: ['課程', '規劃', '學習', 'notion', 'notebooklm'],
        preferred: ['notion', 'notebooklm'],
      }),
      role('visual', '教材與簡報', '🖼️', '製作講義、投影片與課程視覺', {
        tags: ['design'], categories: ['設計與創意'],
        keywords: ['教材', '簡報', '講義', 'canva', 'gamma', 'figma'],
        preferred: ['canva', 'gamma', 'figma'],
      }),
      role('record', '錄影與直播', '🎥', '錄製課程、訪談與直播教學', {
        tags: ['video-editing', 'collaboration'], categories: ['協作與溝通', '影音與音訊'],
        keywords: ['錄影', '直播', '課程', 'loom', 'zoom', 'capcut'],
        preferred: ['loom', 'zoom', 'capcut'],
      }),
      role('edit', '後製與字幕', '✂️', '剪輯課程、上字幕與產出精華片段', {
        tags: ['video-editing'], categories: ['影音與音訊'],
        keywords: ['剪輯', '字幕', '後製', 'capcut', 'descript', 'davinci'],
        preferred: ['capcut', 'descript', 'davinci-resolve'],
      }),
      role('audio', '配音與音訊', '🎙️', '改善課程音質、旁白與背景音樂', {
        tags: ['audio'], categories: ['影音與音訊'],
        keywords: ['配音', '音訊', '旁白', 'elevenlabs', 'descript', 'freesound'],
        preferred: ['elevenlabs', 'descript', 'freesound'],
      }),
      role('community', '社群與通知', '💬', '經營學員社群、寄送通知與招生信', {
        tags: ['collaboration', 'marketing'], categories: ['協作與溝通', '行銷與成長'],
        keywords: ['社群', '學員', '通知', 'discord', 'mailchimp', 'slack'],
        preferred: ['discord', 'mailchimp', 'slack'],
      }),
    ],
  },
  {
    slug: 'podcast',
    title: '做一個 Podcast',
    icon: '🎙️',
    goal: '我想做一個 Podcast，需要錄音、剪輯降噪、配音配樂、封面設計、發布與社群經營。',
    keywords: ['podcast', '播客', '廣播', '訪談節目', '聲音節目'],
    roles: [
      role('record', '錄音與訪談', '🎤', '錄製訪談、轉錄並整理節目內容', {
        tags: ['audio', 'collaboration'], categories: ['影音與音訊', '協作與溝通'],
        keywords: ['錄音', '訪談', '轉錄', 'zoom', 'otter', 'descript'],
        preferred: ['zoom', 'otter-ai', 'descript'],
      }),
      role('edit', '剪輯與降噪', '✂️', '剪掉停頓、降低噪音並調整音量', {
        tags: ['audio', 'video-editing'], categories: ['影音與音訊'],
        keywords: ['剪輯', '降噪', '音量', 'descript', 'davinci', 'capcut'],
        preferred: ['descript', 'davinci-resolve', 'capcut'],
      }),
      role('voice', '配音與音樂', '🎵', '製作片頭、配音與背景音樂', {
        tags: ['audio'], categories: ['影音與音訊'],
        keywords: ['配音', '音樂', '片頭', 'elevenlabs', 'suno', 'freesound'],
        preferred: ['elevenlabs', 'suno', 'freesound'],
      }),
      role('cover', '封面設計', '🖼️', '製作節目封面與每集視覺', {
        tags: ['design', 'ai-image'], categories: ['設計與創意'],
        keywords: ['封面', '設計', '視覺', 'canva', 'midjourney', 'figma'],
        preferred: ['canva', 'midjourney', 'figma'],
      }),
      role('publish', '發布與行銷', '📣', '上架節目、排程宣傳與累積聽眾', {
        tags: ['social-media', 'marketing'], categories: ['行銷與成長'],
        keywords: ['發布', '上架', '行銷', 'buffer', 'mailchimp', 'semrush'],
        preferred: ['buffer', 'mailchimp', 'semrush'],
      }),
      role('community', '社群經營', '💬', '和聽眾互動並建立社群', {
        tags: ['collaboration'], categories: ['協作與溝通'],
        keywords: ['社群', '聽眾', '互動', 'discord', 'slack'],
        preferred: ['discord', 'slack'],
      }),
    ],
  },
  {
    slug: 'data',
    title: '建立數據工作流',
    icon: '📊',
    goal: '我想建立團隊的數據工作流，需要收集資料、整理、視覺化、自動化與內部工具。',
    keywords: ['數據', '資料', '分析', 'dashboard', '報表', 'analytics', 'bi'],
    roles: [
      role('collect', '資料收集', '📥', '追蹤網站、產品與行銷事件', {
        tags: ['data-analytics'], categories: ['資料與分析'],
        keywords: ['收集', '追蹤', '事件', 'google analytics', 'mixpanel'],
        preferred: ['google-analytics-4', 'mixpanel'],
      }),
      role('store', '整理與儲存', '🗃️', '整理原始資料、欄位與團隊協作紀錄', {
        tags: ['data-analytics', 'note-taking'], categories: ['資料與分析'],
        keywords: ['整理', '儲存', '資料', 'airtable', 'supabase', 'notion'],
        preferred: ['airtable', 'supabase', 'notion'],
      }),
      role('build', '內部工具', '🧰', '把資料變成團隊可操作的後台與表單', {
        tags: ['developer', 'no-code'], categories: ['開發與 IT'],
        keywords: ['內部工具', '後台', 'retool', 'bubble', 'n8n'],
        preferred: ['retool', 'bubble', 'n8n'],
      }),
      role('visualize', '視覺化報表', '📈', '製作儀表板與可分享的洞察', {
        tags: ['data-analytics'], categories: ['資料與分析'],
        keywords: ['視覺化', '儀表板', '報表', 'looker', 'airtable'],
        preferred: ['looker-studio', 'airtable'],
      }),
      role('automate', '自動化流程', '🔁', '串接服務、同步資料與觸發通知', {
        tags: ['automation'], categories: ['自動化'],
        keywords: ['自動化', '串接', '同步', 'n8n', 'zapier', 'make'],
        preferred: ['n8n', 'zapier', 'make'],
      }),
      role('learn', '分析與學習', '🧠', '解讀數據、建立假設並持續優化', {
        tags: ['ai-writing', 'education'], categories: ['AI 與智慧', '學習與教育'],
        keywords: ['分析', '學習', '洞察', 'chatgpt', 'notebooklm', 'coursera'],
        preferred: ['chatgpt', 'notebooklm', 'coursera'],
      }),
    ],
  },
];

function norm(value) {
  return String(value || '').toLowerCase();
}

function normalizeGoal(goal) {
  return String(goal || '').replace(/\s+/g, ' ').trim().slice(0, 300);
}

function goalTerms(goal) {
  return normalizeGoal(goal)
    .split(/[\s,，、。;；:：!?！？()（）\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 20)
    .slice(0, 10);
}

function scoreTool(tool, roleDef, terms) {
  const name = norm(tool.name);
  const tagline = norm(tool.tagline);
  const description = norm(tool.description);
  const useCases = norm((tool.useCases || []).join(' '));
  const tagSlugs = new Set((tool.tags || []).map((t) => t.slug));
  const category = norm(tool.category);
  let score = 0;
  const signals = [];

  const bump = (amount, label) => {
    score += amount;
    if (label && !signals.includes(label)) signals.push(label);
  };

  for (const keyword of roleDef.keywords) {
    const kw = norm(keyword);
    if (!kw) continue;
    if (name.includes(kw)) bump(16, keyword);
    else if (tagline.includes(kw)) bump(7, keyword);
    else if (description.includes(kw) || useCases.includes(kw)) bump(3, keyword);
  }
  for (const tagSlug of roleDef.tags) {
    if (tagSlugs.has(tagSlug)) {
      const tagName = (tool.tags || []).find((t) => t.slug === tagSlug)?.name || tagSlug;
      bump(9, tagName);
    }
  }
  for (const cat of roleDef.categories) {
    if (category === norm(cat)) bump(5, cat);
  }
  if (roleDef.preferred.includes(tool.slug)) bump(26, '此角色的常見選擇');
  for (const term of terms) {
    if (name.includes(term)) bump(9, term);
    else if (tagline.includes(term)) bump(3, term);
  }
  score += Number(tool.popularity || 0) * 0.015 + Number(tool.rating || 0) * 0.25;
  return { score, signals };
}

function reasonFor(tool, roleDef, signals) {
  const tags = [...new Set(signals.filter((s) => s !== '此角色的常見選擇'))].slice(0, 3);
  const tagText = tags.length ? `（${tags.join('、')}）` : '';
  return `${tool.tagline}${tagText} 適合作為「${roleDef.label}」的起點。`;
}

function publicTool(tool) {
  return {
    id: tool.id,
    slug: tool.slug,
    name: tool.name,
    tagline: tool.tagline,
    description: tool.description,
    category: tool.category,
    pricing: tool.pricing,
    platforms: tool.platforms,
    url: tool.url,
    difficulty: tool.difficulty,
    rating: tool.rating,
    featured: tool.featured,
    tags: tool.tags,
  };
}

const CUSTOM_CATEGORY_META = {
  'AI 與智慧': { label: 'AI 助手', icon: '🧠', description: '用 AI 協助理解、產出與練習' },
  '生產力': { label: '規劃與習慣', icon: '🗂️', description: '安排時間、追蹤進度與建立習慣' },
  '設計與創意': { label: '設計與素材', icon: '🎨', description: '把想法做成視覺與可交付內容' },
  '開發與 IT': { label: '開發與實作', icon: '💻', description: '實作、部署與版本控管' },
  '行銷與成長': { label: '行銷與曝光', icon: '📣', description: '曝光、獲客與轉換' },
  '影音與音訊': { label: '影音與聲音', icon: '🎬', description: '錄製、剪輯與聲音處理' },
  '協作與溝通': { label: '協作與溝通', icon: '🤝', description: '團隊溝通、共享與非同步協作' },
  '資料與分析': { label: '資料與分析', icon: '📊', description: '整理數據與追蹤成效' },
  '自動化': { label: '自動化', icon: '🔁', description: '串接流程與減少重複工作' },
  '安全與隱私': { label: '安全與隱私', icon: '🔐', description: '保護帳密與敏感資料' },
  '學習與教育': { label: '學習與練習', icon: '🎓', description: '系統化學習、練習與取得回饋' },
  '商業與財務': { label: '商業與財務', icon: '🧾', description: '記帳、收款與營運' },
  '客戶服務': { label: '客戶服務', icon: '🛟', description: '回覆客戶與管理關係' },
  '其他': { label: '其他支援', icon: '🧩', description: '補足特殊需求' },
};

const CUSTOM_CATEGORY_TAGS = {
  'AI 與智慧': ['ai-writing', 'ai-code', 'ai-image', 'data-analytics'],
  '生產力': ['productivity', 'note-taking', 'project-management'],
  '設計與創意': ['design', 'ui-ux', 'ai-image'],
  '開發與 IT': ['developer', 'no-code', 'ai-code'],
  '行銷與成長': ['marketing', 'social-media', 'seo'],
  '影音與音訊': ['video-editing', 'audio', 'ai-video'],
  '協作與溝通': ['collaboration', 'cloud-storage'],
  '資料與分析': ['data-analytics'],
  '自動化': ['automation'],
  '安全與隱私': ['security'],
  '學習與教育': ['education'],
  '商業與財務': ['finance'],
  '客戶服務': ['customer-support'],
  '其他': [],
};

function matchPreset(goal, presetSlug) {
  if (presetSlug) {
    const explicit = BUNDLE_PRESETS.find((p) => p.slug === presetSlug);
    if (explicit) return explicit;
  }
  const text = norm(goal);
  let best = null;
  let bestHits = 0;
  for (const preset of BUNDLE_PRESETS) {
    const hits = preset.keywords.filter((k) => text.includes(norm(k))).length;
    if (hits > bestHits) {
      best = preset;
      bestHits = hits;
    }
  }
  return bestHitOrNull(best, bestHits);
}

function bestHitOrNull(preset, hits) {
  return hits > 0 ? preset : null;
}

function customSearchTerms(goal) {
  const original = normalizeGoal(goal);
  const base = goalTerms(original);
  const cleaned = original
    .replace(/我想|我要|想要|需要|幫我|如何|怎麼|開始|建立|打造|經營|學習|製作|做|學|用|一個|一款|一家|我的|我|的/gi, ' ')
    .split(/[\s,，、。;；:：!?！？()（）\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 20);
  const expansions = GOAL_SYNONYMS
    .filter((rule) => rule.match.some((m) => norm(original).includes(norm(m))))
    .flatMap((rule) => rule.expand);
  return [...new Set([...cleaned, ...base, ...expansions])].slice(0, 8);
}

function searchCustomTools(goal, tools) {
  const terms = customSearchTerms(goal);
  if (!terms.length) return [];
  const merged = new Map();
  terms.forEach((term, index) => {
    const weight = index === 0 ? 1 : 0.85;
    const results = searchTools(tools, { q: term, limit: 16, sort: 'relevance' }).items || [];
    results.forEach((tool, rank) => {
      const entry = merged.get(tool.slug) || { tool, score: 0 };
      entry.score += weight * (Math.max(1, 18 - rank) / 18) + weight;
      merged.set(tool.slug, entry);
    });
  });
  return [...merged.values()]
    .sort((a, b) => b.score - a.score || b.tool.popularity - a.tool.popularity)
    .slice(0, 24)
    .map((entry) => entry.tool);
}

function buildCustomRoles(goal, tools, terms) {
  const found = searchCustomTools(goal, tools);
  if (!found.length) {
    return [
      role('custom', '整體需求', '⌖', '目前工具庫沒有直接符合這個目標的候選', {
        tags: [], categories: [], keywords: [], preferred: [], minScore: 0,
        hint: '目前收錄的工具沒有直接對應這個目標。可以換個說法，或到後台新增缺少的工具後再試。',
      }),
    ];
  }

  const groups = [];
  for (const tool of found) {
    const category = tool.category || '其他';
    let group = groups.find((g) => g.category === category);
    if (!group) {
      group = { category, tools: [] };
      groups.push(group);
    }
    group.tools.push(tool);
  }

  const eligible = groups.filter((group) => group.tools.length >= 2);
  return (eligible.length ? eligible : groups).slice(0, 5).map((group, index) => {
    const meta = CUSTOM_CATEGORY_META[group.category] || CUSTOM_CATEGORY_META['其他'];
    return role(`cat-${index + 1}`, meta.label, meta.icon, meta.description, {
      tags: CUSTOM_CATEGORY_TAGS[group.category] || [],
      categories: [group.category],
      keywords: terms,
      preferred: group.tools.map((t) => t.slug),
      minScore: 0,
    });
  });
}

export function buildBundlePlan(goal, presetSlug = '') {
  const text = normalizeGoal(goal);
  const matched = matchPreset(text, presetSlug);
  const terms = goalTerms(text);
  const tools = getAllTools();
  const scenario = matched || {
    slug: 'custom',
    title: '自訂目標',
    icon: '⌖',
    goal: text,
    roles: buildCustomRoles(text, tools, terms),
  };
  const roles = scenario.roles.map((roleDef) => {
    if (!roleDef.keywords.length && !roleDef.tags.length && !roleDef.categories.length && !roleDef.preferred.length) {
      return { ...roleDef, candidates: [] };
    }
    const ranked = tools
      .map((tool) => {
        const { score, signals } = scoreTool(tool, roleDef, terms);
        return { tool, score, signals };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || b.tool.rating - a.tool.rating || b.tool.popularity - a.tool.popularity)
      .slice(0, 10);
    return { ...roleDef, candidates: ranked };
  });
  return { goal: text, scenario, roles, catalogSize: tools.length };
}

function assemble(plan, rankings = null) {
  const used = new Set();
  const items = [];
  const gaps = [];

  for (const roleDef of plan.roles) {
    let ordered = roleDef.candidates;
    if (rankings?.[roleDef.id]) {
      const bySlug = new Map(roleDef.candidates.map((c) => [c.tool.slug, c]));
      ordered = rankings[roleDef.id]
        .map((r) => {
          const candidate = bySlug.get(r.slug);
          return candidate ? { ...candidate, probability: r.probability } : null;
        })
        .filter(Boolean);
    }

    const primary = ordered.find((c) => !used.has(c.tool.slug));
    if (!primary) {
      gaps.push({
        roleId: roleDef.id,
        label: roleDef.label,
        icon: roleDef.icon,
        description: roleDef.description,
        reason: roleDef.hint || `目前工具庫沒有足夠符合「${roleDef.label}」的候選，建議先補充這個角色的工具。`,
      });
      continue;
    }
    used.add(primary.tool.slug);
    const alternatives = ordered
      .filter((c) => c.tool.slug !== primary.tool.slug && !used.has(c.tool.slug))
      .slice(0, 3)
      .map((c) => ({
        slug: c.tool.slug,
        name: c.tool.name,
        pricing: c.tool.pricing,
        match: c.probability != null
          ? Math.round(c.probability * 100)
          : Math.min(94, Math.round(52 + Math.sqrt(Math.max(0, c.score)) * 4)),
      }));

    items.push({
      roleId: roleDef.id,
      role: roleDef.label,
      icon: roleDef.icon,
      roleDescription: roleDef.description,
      tool: publicTool(primary.tool),
      confidence: primary.probability != null
        ? Math.round(primary.probability * 100)
        : Math.min(94, Math.round(52 + Math.sqrt(Math.max(0, primary.score)) * 4)),
      source: rankings?.[roleDef.id] ? 'decision' : 'local',
      reason: reasonFor(primary.tool, roleDef, primary.signals),
      alternatives,
    });
  }

  const pricing = {};
  for (const item of items) pricing[item.tool.pricing] = (pricing[item.tool.pricing] || 0) + 1;
  return { items, gaps, pricing, filledRoles: items.length, totalRoles: plan.roles.length };
}

function localResult(plan, fallbackReason = '') {
  const assembled = assemble(plan);
  return {
    goal: plan.goal,
    scenario: { slug: plan.scenario.slug, title: plan.scenario.title, icon: plan.scenario.icon },
    engine: 'local',
    engineLabel: '本地規則排序',
    model: null,
    fallbackReason,
    catalogSize: plan.catalogSize,
    ...assembled,
    generatedAt: new Date().toISOString(),
  };
}

export async function recommendBundle({ goal, preset = '', allowGemini = true } = {}) {
  const plan = buildBundlePlan(goal, preset);
  if (!allowGemini) return localResult(plan, '已停用 Gemini 排序，使用本地規則。');

  const apiKey = process.env.GEMINI_API_KEY || getSetting('gemini_api_key', '');
  if (!apiKey) return localResult(plan, '尚未設定 Gemini API Key，已使用本地規則排序；設定後會改用 Gemini Decision 1 挑選。');

  try {
    const rankings = await rankRolesWithDecisions({ goal: plan.goal, roles: plan.roles, apiKey });
    const assembled = assemble(plan, rankings);
    return {
      goal: plan.goal,
      scenario: { slug: plan.scenario.slug, title: plan.scenario.title, icon: plan.scenario.icon },
      engine: 'gemini-decision-1',
      engineLabel: 'Gemini Decision 1',
      model: DECISION_MODEL,
      fallbackReason: '',
      catalogSize: plan.catalogSize,
      ...assembled,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    return localResult(plan, `Gemini Decision 排序暫時不可用：${String(err.message || err).slice(0, 160)}`);
  }
}

export function publicBundlePresets() {
  return BUNDLE_PRESETS.map((preset) => ({
    slug: preset.slug,
    title: preset.title,
    icon: preset.icon,
    goal: preset.goal,
    roleCount: preset.roles.length,
    roles: preset.roles.map((r) => ({ id: r.id, label: r.label, icon: r.icon })),
  }));
}
