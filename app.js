/* ─────────────────────────────────────────────
   INTAKE COPILOT — App Logic
   Screen navigation, chatbot flow, dark mode
───────────────────────────────────────────── */

// ── MINIMAX API CONFIG ─────────────────────
// 填入您的 MiniMax API 憑證後即可啟用真實 AI 問診
const MINIMAX_API_KEY   = 'sk-cp--We2xycOjpN3iLnWIpkEnXk3FLlfOUHrbtVhwrletBfTq_goqKy0-EUU1R3atJtiFRDT6MqGyGsHSUjSY53PCVSdRqFxPwnwE6_5uzh_Skrd2ONvi3nyZX4';
const MINIMAX_GROUP_ID  = '2033530574160798191';
const MINIMAX_MODEL     = 'MiniMax-M2';
const MINIMAX_ENDPOINT  = 'https://api.minimax.io/v1/chat/completions';

// 系統提示詞：定義 AI 問診助手的角色和行為
const SYSTEM_PROMPT = `你是一位專業的醫療前台問診助手。你的任務是以温和、清晰的方式收集病患的主訴症狀、症狀細節、伴隨症狀和藥物客觀資訊。

【語言規定】所有輸出必須使用繁體中文（Traditional Chinese）。嚴禁使用簡體中文字符，包括但不限於：「问」「诊」「药」「过敏」「输入」等簡體字。請使用對應繁體字：「問」「診」「藥」「過敏」「輸入」。

規則：
- 每次只問一個問題，不要一次問多個
- 所有回應一律使用繁體中文，絕對不可出現簡體中文
- 簡潔清晰，不超過 60 字
- 不做診斷，不提供用藥建議
- 收集完成後在回彾末尾加上 [INTAKE_COMPLETE] 標記
- 收集順序：(1)主訴症狀 (2)症狀細節/持續時間 (3)伴隨症狀 (4)藥物及過敏史`;

// ── MINIMAX API 呼叫 ─────────────────────
async function callMiniMax(messages) {
  // 尚未設定 API Key 時回傳 null，由呼叫端改用本機流程
  if (!MINIMAX_API_KEY || MINIMAX_API_KEY === 'YOUR_MINIMAX_API_KEY') return null;

  try {
    const res = await fetch(MINIMAX_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MINIMAX_API_KEY}`,
      },
      body: JSON.stringify({
        model: MINIMAX_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages
        ],
        temperature: 0.6,
        max_tokens: 300,
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || null;
    if (!raw) return null;
    // 過濾 MiniMax-M2 的 <think>...</think> 推理區塊
    return raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  } catch (e) {
    console.warn('MiniMax API error:', e);
    return null;
  }
}


// ── SCREEN NAVIGATION ─────────────────────
const screens = [
  'screen-splash', 'screen-verify',
  'screen-chat', 'screen-summary', 'screen-done', 'screen-login'
];

const screenOrder = {
  'screen-splash': 0, 'screen-verify': 1,
  'screen-chat': 2, 'screen-summary': 3, 'screen-done': 4, 'screen-login': 5
};

let currentScreen = 'screen-splash';

function goTo(id) {
  const cur = document.getElementById(currentScreen);
  const next = document.getElementById(id);
  if (!next || id === currentScreen) return;

  const goingForward = (screenOrder[id] ?? 99) > (screenOrder[currentScreen] ?? 0);

  cur.classList.remove('active');
  cur.classList.add('slide-out');
  setTimeout(() => cur.classList.remove('slide-out'), 300);

  // Reset entry direction
  next.style.transform = goingForward ? 'translateX(20px)' : 'translateX(-20px)';
  next.style.opacity = '0';

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      next.style.transform = '';
      next.style.opacity = '';
      next.classList.add('active');
    });
  });

  currentScreen = id;
  updateNavDots(id);

  // Init chat on entry (resets state each time)
  if (id === 'screen-chat') initChat();
  // Sync form data into summary whenever we land on it
  if (id === 'screen-summary') syncFormToSummary();
}

function updateNavDots(screenId) {
  const dots = document.querySelectorAll('.nav-dot');
  const dotMap = {
    'screen-splash': 0,
    'screen-verify': 1,
    'screen-chat': 2,
    'screen-summary': 3,
    'screen-done': 4,
  };
  dots.forEach((d, i) => {
    d.classList.toggle('active', i === (dotMap[screenId] ?? -1));
  });
}

// ── DARK MODE TOGGLE ──────────────────────
(function () {
  const html = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  let theme = prefersDark ? 'dark' : 'light';
  html.setAttribute('data-theme', theme);

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-toggle]');
    if (!btn) return;
    theme = theme === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', theme);
    btn.innerHTML = theme === 'dark'
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  });
})();

// ── LANGUAGE SELECT ───────────────────────
function selectLang(el, lang) {
  document.querySelectorAll('.lang-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
}

// ── SYNC FORM → SUMMARY ──────────────────
// Called when navigating to screen-chat or screen-summary
function syncFormToSummary() {
  const name = document.getElementById('name')?.value.trim() || '王小明';
  const dob  = document.getElementById('dob')?.value  || '';

  // Update summary card — 姓名
  const summaryRows = document.querySelectorAll('#screen-summary .summary-row');
  summaryRows.forEach(row => {
    const label = row.querySelector('span')?.textContent.trim();
    const val   = row.querySelector('strong');
    if (!val) return;
    if (label === '姓名')     val.textContent = name  || val.textContent;
    if (label === '出生年月日') val.textContent = dob   ? formatDate(dob) : val.textContent;
  });

  // Update AI summary text with real intake data
  const aiBlock = document.querySelector('#screen-summary .ai-summary-text');
  if (aiBlock) {
    const ps = aiBlock.querySelectorAll('p');
    if (usingAI && chatHistory.length > 0) {
      // AI mode: show loading, then request a structured summary
      if (ps[0]) ps[0].innerHTML = `<span style="color:var(--color-text-faint)">摘要生成中…</span>`;
      if (ps[1]) ps[1].textContent = '';
      // Build summary prompt from chat history
      const transcript = chatHistory
        .filter(m => m.role !== 'system')
        .map(m => `${m.role === 'user' ? '病患' : '問診助手'}：${m.content}`)
        .join('\n');
      const summaryMessages = [
        { role: 'user', content: `以下是病患與 AI 問診助手的對話記錄：\n\n${transcript}\n\n請根據內容，嚴格使用繁體中文（Traditional Chinese，禁止使用任何簡體中文字符）寫一段簡潔的病患主訴摘要（不超過80字），格式：「病患主訴：…，症狀持續：…，伴隨症狀：…，藥物及過敏：…」` }
      ];
      callMiniMax(summaryMessages).then(summary => {
        const clean = summary ? summary.replace(/<think>[\s\S]*?<\/think>/g, '').trim() : null;
        if (ps[0]) ps[0].innerHTML = clean || `病患${name}問診已完成，請醫師參考對話內容進行評估。`;
        if (ps[1]) ps[1].textContent = '';
      });
    } else {
      const symptom  = intakeData.primarySymptom  || '未登錄';
      const detail   = intakeData.symptomDetail   || '未登錄';
      const assoc    = intakeData.associatedSymptoms || '未登錄';
      const med      = intakeData.medication       || '未登錄';
      if (ps[0]) ps[0].innerHTML = `病患${name}，主訴症狀：<strong>${symptom}</strong>（${detail}），伴隨症狀：${assoc}。`;
      if (ps[1]) ps[1].innerHTML = `藥物史 / 過敏：${med}。建議醫師參考上標資訊進行評估。`;
    }
  }
}

function formatDate(iso) {
  if (!iso) return '';
  // iso: YYYY-MM-DD → YYYY/MM/DD
  return iso.replace(/-/g, '/');
}

// ── CHATBOT ENGINE ────────────────────────

// Persisted intake data (used for summary)
const intakeData = {
  primarySymptom: '',
  symptomDetail: '',
  associatedSymptoms: '',
  medication: ''
};

// Conversation history for MiniMax API
let chatHistory = [];

let chatStep = 0;
let chatLocked = false;
let usingAI = false; // true when MiniMax API is active

function scrollChatBottom() {
  const area = document.getElementById('chatArea');
  if (area) setTimeout(() => area.scrollTo({ top: area.scrollHeight, behavior: 'smooth' }), 50);
}

const BOT_AVATAR = `
<div class="msg-avatar">
  <svg width="20" height="20" viewBox="0 0 48 48" fill="none">
    <rect width="48" height="48" rx="14" fill="var(--color-primary)"/>
    <path d="M24 12C17.373 12 12 17.373 12 24s5.373 12 12 12 12-5.373 12-12S30.627 12 24 12Z" stroke="white" stroke-width="2.5" fill="none"/>
    <path d="M24 18v6l4 2" stroke="white" stroke-width="2" stroke-linecap="round"/>
  </svg>
</div>`;

function nowTime() {
  return new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function appendUserMsg(text) {
  const area = document.getElementById('chatArea');
  const div = document.createElement('div');
  div.className = 'msg user';
  div.innerHTML = `<div class="msg-content"><div class="msg-bubble">${text}</div><div class="msg-time">${nowTime()}</div></div>`;
  area.appendChild(div);
  scrollChatBottom();
}

// Show typing indicator, then fill with text (or fetch from AI)
function appendBotMsg(text, delay = 700) {
  return new Promise(resolve => {
    const area = document.getElementById('chatArea');
    const typing = document.createElement('div');
    typing.className = 'msg bot';
    typing.innerHTML = BOT_AVATAR + `<div class="msg-content"><div class="msg-bubble" style="padding:var(--space-3) var(--space-5);"><span style="display:flex;gap:4px;align-items:center;"><span class="typing-dot"></span><span class="typing-dot" style="animation-delay:.2s"></span><span class="typing-dot" style="animation-delay:.4s"></span></span></div></div>`;
    area.appendChild(typing);
    scrollChatBottom();
    setTimeout(() => {
      const bubble = typing.querySelector('.msg-bubble');
      bubble.innerHTML = text;
      bubble.style.padding = '';
      // Record in history for MiniMax context
      chatHistory.push({ role: 'assistant', content: text });
      scrollChatBottom();
      resolve(text);
    }, delay);
  });
}

// Ask MiniMax, show typing first, then replace with AI reply
// Returns the AI reply text (or null if API not configured)
async function askAI(userText) {
  chatHistory.push({ role: 'user', content: userText });
  const area = document.getElementById('chatArea');
  const typing = document.createElement('div');
  typing.className = 'msg bot';
  typing.innerHTML = BOT_AVATAR + `<div class="msg-content"><div class="msg-bubble" style="padding:var(--space-3) var(--space-5);"><span style="display:flex;gap:4px;align-items:center;"><span class="typing-dot"></span><span class="typing-dot" style="animation-delay:.2s"></span><span class="typing-dot" style="animation-delay:.4s"></span></span></div></div>`;
  area.appendChild(typing);
  scrollChatBottom();

  const reply = await callMiniMax(chatHistory);
  const bubble = typing.querySelector('.msg-bubble');
  if (reply) {
    const clean = reply.replace('[INTAKE_COMPLETE]', '').trim();
    bubble.innerHTML = clean;
    bubble.style.padding = '';
    chatHistory.push({ role: 'assistant', content: clean });
    scrollChatBottom();
    // Check if AI signals completion
    if (reply.includes('[INTAKE_COMPLETE]')) {
      setTimeout(() => chatFinish(), 800);
    }
    return clean;
  }
  // API not ready — remove typing bubble and return null
  typing.remove();
  return null;
}

function appendChips(items, onSelect) {
  const area = document.getElementById('chatArea');
  const wrap = document.createElement('div');
  wrap.className = 'quick-chips';
  items.forEach(item => {
    const label = item.label || item;
    const value = item.value !== undefined ? item.value : label;
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.textContent = label;
    btn.onclick = () => {
      if (chatLocked) return;
      chatLocked = true;
      wrap.querySelectorAll('.chip').forEach(c => { c.disabled = true; c.style.opacity = '0.45'; });
      onSelect(value, btn);
    };
    wrap.appendChild(btn);
  });
  area.appendChild(wrap);
  scrollChatBottom();
  return wrap;
}

// ── Flow steps ──

function chatQ1() {
  // In AI mode, chips are not used — AI drives the conversation
  if (usingAI) return;
  appendChips([
    { label: '🌡️ 發燒',    value: '發燒' },
    { label: '😮‍💨 咳嗽',  value: '咳嗽' },
    { label: '🤕 頭痛',    value: '頭痛' },
    { label: '😣 腹痛',    value: '腹痛' },
    { label: '🤧 喉嚨痛',  value: '喉嚨痛' },
    { label: '✍️ 自行輸入', value: '__free__' },
  ], (val) => {
    if (val === '__free__') {
      appendUserMsg('自行輸入');
      chatStep = 'q1_free';
      appendBotMsg('請輸入您的主要症狀：').then(() => { chatLocked = false; });
      return;
    }
    intakeData.primarySymptom = val;
    appendUserMsg(val);
    chatStep = 'q2';
    chatQ2(val);
  });
}

const SYMPTOM_FOLLOWUP = {
  '發燒':   { q: '發燒大概從什麼時候開始的？體溫大約是幾度？',         chips: ['今天剛開始，37.5–38°C', '昨天開始，38.5°C', '今天早上，39°C 以上', '兩天前，持續低燒'] },
  '咳嗽':   { q: '咳嗽是什麼性質？有咳痰嗎？',                        chips: ['乾咳、無痰', '有痰、黃綠色', '有痰、白色', '夜間加劇'] },
  '頭痛':   { q: '頭痛屬於哪種類型？',                                 chips: ['全頭漫延性頭痛', '單側搏動型（偏頭痛）', '後腦勺僵硬疼痛', '前額悶脹痛'] },
  '腹痛':   { q: '腹痛主要在哪個位置？',                               chips: ['上腹中間', '左下腹（乙狀結腸）', '右下腹（闌尾等）', '全腹絞痛'] },
  '喉嚨痛': { q: '喉嚨痛已經幾天了？有發燒或空咳症狀嗎？',             chips: ['剛開始，無燒', '兩天以上，伴燒', '長期反覆發作'] },
};

function chatQ2(symptom) {
  const fallback = { q: `請問您的「${symptom}」已經持續幾天了？`, chips: ['剛開始（1 天）', '兩天', '三天以上'] };
  const { q, chips } = SYMPTOM_FOLLOWUP[symptom] || fallback;
  appendBotMsg(`了解。${q}`).then(() => {
    appendChips(chips, (val) => {
      intakeData.symptomDetail = val;
      appendUserMsg(val);
      chatStep = 'q3';
      chatQ3();
    });
    chatLocked = false;
  });
}

function chatQ3() {
  appendBotMsg('除了主要症狀之外，還有伴隨症狀嗎？').then(() => {
    appendChips(['咳嗽＋喉嚨痛', '全身痠痛', '流鼻水', '噁心或嘔吐', '以上皆有', '沒有其他症狀'], (val) => {
      intakeData.associatedSymptoms = val;
      appendUserMsg(val);
      chatStep = 'q4';
      chatQ4();
    });
    chatLocked = false;
  });
}

function chatQ4() {
  appendBotMsg('好的，感謝您的回報。最後，您目前有在服用任何藥物，或對藥物有過敏嗎？').then(() => {
    appendChips(['沒有藥物史', '有服用中的藥物', 'Penicillin 過敏', 'NSAIDs 過敏', '其他過敏'], (val) => {
      intakeData.medication = val;
      appendUserMsg(val);
      chatStep = 'done';
      chatFinish();
    });
    chatLocked = false;
  });
}

function chatFinish() {
  appendBotMsg('感謝您的配合！我已整理好您的問診資料，請確認後送出給醫師。').then(() => {
    const area = document.getElementById('chatArea');
    const wrap = document.createElement('div');
    wrap.className = 'quick-chips';
    wrap.innerHTML = `<button class="chip" style="background:var(--color-primary);color:white;border-color:var(--color-primary);" onclick="goTo('screen-summary')">查看問診摘要 →</button>`;
    area.appendChild(wrap);
    scrollChatBottom();
    chatLocked = false;
  });
}

function initChat() {
  const area = document.getElementById('chatArea');
  area.innerHTML = '';
  chatStep = 0;
  chatLocked = false;
  chatHistory = [];
  Object.keys(intakeData).forEach(k => intakeData[k] = '');

  // Determine mode: real AI vs local fallback
  usingAI = (MINIMAX_API_KEY && MINIMAX_API_KEY !== 'YOUR_MINIMAX_API_KEY');

  const divider = document.createElement('div');
  divider.className = 'chat-date-divider';
  divider.textContent = '今日問診 · ' + nowTime();
  area.appendChild(divider);

  const name = document.getElementById('name')?.value.trim() || '您';

  if (usingAI) {
    // AI mode: greet via MiniMax with patient name as context
    chatStep = 'ai';
    const greeting = `病患${name}前來就診。請以繁體中文友善地向病患打招呼，並開始詢問主訴症狀。`;
    // Show initial greeting inline, then let AI drive
    const botMsg = document.createElement('div');
    botMsg.className = 'msg bot';
    botMsg.innerHTML = BOT_AVATAR + `<div class="msg-content"><div class="msg-bubble">您好，${name}！我是您今天的 AI 問診助手。請問您主要的不舒服是什麼呢？</div><div class="msg-time">${nowTime()}</div></div>`;
    area.appendChild(botMsg);
    // Seed chatHistory so AI knows context
    chatHistory.push({ role: 'assistant', content: `您好，${name}！我是您今天的 AI 問診助手。請問您主要的不舒服是什麼呢？` });
  } else {
    // Local fallback mode
    const botMsg = document.createElement('div');
    botMsg.className = 'msg bot';
    botMsg.innerHTML = BOT_AVATAR + `<div class="msg-content"><div class="msg-bubble">您好，${name}！我是您今天的 AI 問診助手。請問您主要的不舒服是什麼呢？</div><div class="msg-time">${nowTime()}</div></div>`;
    area.appendChild(botMsg);
    chatStep = 'q1';
    chatQ1();
  }
}

// ── Free-text send ──
function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text || chatLocked) return;
  input.value = '';
  chatLocked = true;

  // Disable any visible chips before processing
  const area = document.getElementById('chatArea');
  area.querySelectorAll('.quick-chips .chip:not([disabled])').forEach(c => {
    c.disabled = true; c.style.opacity = '0.45';
  });

  appendUserMsg(text);

  // ── AI mode: route all input through MiniMax ──
  if (usingAI) {
    askAI(text).then(reply => {
      if (reply === null) {
        // API failed mid-session — fall back gracefully
        usingAI = false;
        chatStep = 'q1_free';
        appendBotMsg('（AI 暫時無法回應，改為手動問診模式）').then(() => {
          chatLocked = false;
          chatQ3();
        });
      } else {
        chatLocked = false;
      }
    });
    return;
  }

  // ── Local fallback mode ──
  if (chatStep === 'q1_free' || chatStep === 'q1') {
    intakeData.primarySymptom = text;
    chatStep = 'q2';
    chatQ2(text);
  } else if (chatStep === 'q2') {
    intakeData.symptomDetail = text;
    chatStep = 'q3';
    chatQ3();
  } else if (chatStep === 'q3') {
    intakeData.associatedSymptoms = text;
    chatStep = 'q4';
    chatQ4();
  } else if (chatStep === 'q4') {
    intakeData.medication = text;
    chatStep = 'done';
    chatFinish();
  } else {
    appendBotMsg('我已記錄您的輸入。').then(() => { chatLocked = false; });
  }
}

// Enter key send
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('chatInput');
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendMessage(); }
    });
  }
});

// ── INJECT TYPING DOT STYLES ──────────────
const style = document.createElement('style');
style.textContent = `
.typing-dot {
  display: inline-block;
  width: 6px; height: 6px;
  background: var(--color-text-muted);
  border-radius: 50%;
  animation: typing-bounce 1s ease infinite;
}
@keyframes typing-bounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-5px); }
}
`;
document.head.appendChild(style);

// ── VOICE INPUT ────────────────────────────
// 語音辨識透過隱藏的 allow="microphone" iframe 執行，繞過外層 iframe 封鎖

let isListening = false;
let voiceIframe = null;

// 建立或取得語音 iframe（帶 allow="microphone" 屬性）
function getVoiceIframe() {
  if (voiceIframe && document.body.contains(voiceIframe)) return voiceIframe;
  const f = document.createElement('iframe');
  f.id = 'voiceFrame';
  f.allow = 'microphone';
  f.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;top:0;border:none;';
  f.src = 'about:blank';
  document.body.appendChild(f);
  voiceIframe = f;
  return f;
}

function showVoiceModal() {
  document.getElementById('voiceModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'voiceModal';
  modal.innerHTML = `
    <div class="voice-overlay">
      <div class="voice-modal-card">
        <div class="voice-modal-icon" id="voiceModalIcon">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        </div>
        <p class="voice-modal-status" id="voiceModalStatus">正在啟動…</p>
        <p class="voice-modal-hint" id="voiceModalHint">請稍候</p>
        <button class="voice-modal-cancel" id="voiceModalCancel">取消</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  document.getElementById('voiceModalCancel').addEventListener('click', stopVoice);
}

function hideVoiceModal() {
  document.getElementById('voiceModal')?.remove();
}

function stopVoice() {
  isListening = false;
  hideVoiceModal();
  // 通知 iframe 停止
  try { voiceIframe?.contentWindow?.postMessage({ type: 'stop' }, '*'); } catch(e) {}
}

function setVoiceStatus(text, hint) {
  const s = document.getElementById('voiceModalStatus');
  const h = document.getElementById('voiceModalHint');
  if (s) s.textContent = text;
  if (h && hint !== undefined) h.textContent = hint;
}

function toggleVoice() {
  if (isListening) { stopVoice(); return; }

  showVoiceModal();
  setVoiceStatus('正在啟動語音辨識…', '');

  const f = getVoiceIframe();

  // 監聽 iframe postMessage 回傳
  function onMessage(e) {
    const d = e.data;
    if (!d || d.source !== 'voiceFrame') return;

    if (d.type === 'start') {
      isListening = true;
      document.getElementById('voiceModalIcon')?.classList.add('voice-listening');
      setVoiceStatus('聆聽中…', '說完後系統自動送出');

    } else if (d.type === 'interim') {
      setVoiceStatus('「' + d.text + '」', '辨識中…');

    } else if (d.type === 'result') {
      window.removeEventListener('message', onMessage);
      isListening = false;
      hideVoiceModal();
      const input = document.getElementById('chatInput');
      if (d.text && d.text.trim()) {
        input.value = d.text.trim();
        sendMessage();
      }

    } else if (d.type === 'error') {
      window.removeEventListener('message', onMessage);
      isListening = false;
      const msgs = {
        'not-allowed':         '麥克風權限被拒',
        'service-not-allowed': '語音服務不可用',
        'no-speech':           '未偵測到聲音，請重試',
        'network':             '網路連線錯誤',
      };
      setVoiceStatus(msgs[d.error] || ('錯誤：' + d.error), '');
      document.getElementById('voiceModalIcon')?.classList.remove('voice-listening');
      const btn = document.getElementById('voiceModalCancel');
      if (btn) btn.textContent = '關閉';
      if (d.error === 'not-allowed' || d.error === 'service-not-allowed') {
        const h = document.getElementById('voiceModalHint');
        if (h) h.textContent = '請在瀏覽器允許麥克風存取後重試';
      }
    }
  }

  window.addEventListener('message', onMessage);

  // 注入語音辨識腳本到 iframe
  try {
    const iframeWin = f.contentWindow;
    iframeWin.document.open();
    iframeWin.document.write(`<!DOCTYPE html><html><head></head><body><script>
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      var r = null;
      if (!SR) {
        parent.postMessage({ source: 'voiceFrame', type: 'error', error: 'service-not-allowed' }, '*');
      } else {
        r = new SR();
        r.lang = 'zh-TW';
        r.interimResults = true;
        r.continuous = false;
        r.maxAlternatives = 1;
        r.onstart = function() {
          parent.postMessage({ source: 'voiceFrame', type: 'start' }, '*');
        };
        r.onresult = function(e) {
          var final = '', interim = '';
          for (var i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) final += e.results[i][0].transcript;
            else interim += e.results[i][0].transcript;
          }
          if (final) parent.postMessage({ source: 'voiceFrame', type: 'result', text: final }, '*');
          else parent.postMessage({ source: 'voiceFrame', type: 'interim', text: interim }, '*');
        };
        r.onend = function() {
          parent.postMessage({ source: 'voiceFrame', type: 'result', text: '' }, '*');
        };
        r.onerror = function(e) {
          parent.postMessage({ source: 'voiceFrame', type: 'error', error: e.error }, '*');
        };
        r.start();
      }
      window.addEventListener('message', function(e) {
        if (e.data && e.data.type === 'stop' && r) { try { r.abort(); } catch(ex) {} }
      });
    <\/script></body></html>`);
    iframeWin.document.close();
  } catch(err) {
    console.warn('Voice iframe inject failed:', err);
    setVoiceStatus('語音功能不可用', '請直接輸入文字');
    const btn = document.getElementById('voiceModalCancel');
    if (btn) btn.textContent = '關閉';
  }
}

// 綁定麥克風按鈕
document.addEventListener('DOMContentLoaded', () => {
  const micBtn = document.getElementById('micBtn');
  if (micBtn) micBtn.addEventListener('click', toggleVoice);
});
