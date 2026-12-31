const DEFAULT_CURRICULUM = {
  '10-1': { unit: '10단원 학교생활', lesson: '10-1. 우리 같이 시험공부를 하자' },
  '10-2': { unit: '10단원 학교생활', lesson: '10-2. 기숙사를 신청하려면 어떻게 해야 하나요?' },
  '11-1': { unit: '11단원 음식', lesson: '11-1. 난 순두부찌개 먹을래' },
  '11-2': { unit: '11단원 음식', lesson: '11-2. 제가 먹어 본 냉면 중에서 제일 맛있었어요' },
  '12-1': { unit: '12단원 외모와 성격', lesson: '12-1. 까만 스웨터를 입고 있어요' },
  '12-2': { unit: '12단원 외모와 성격', lesson: '12-2. 제 친구는 바다처럼 마음이 넓습니다' },
  '13-1': { unit: '13단원 감정', lesson: '13-1. 너무 속상하겠어요' },
  '13-2': { unit: '13단원 감정', lesson: '13-2. 친구들과 친해지고 싶습니다' },
  '14-1': { unit: '14단원 인생', lesson: '14-1. 대학교에 입학하게 됐어요' },
  '14-2': { unit: '14단원 인생', lesson: '14-2. 고마운 사람을 만난 적이 있습니다' },
  '15-1': { unit: '15단원 집', lesson: '15-1. 방이 넓어서 살기 좋아요' },
  '15-2': { unit: '15단원 집', lesson: '15-2. 벽에 가족사진이 걸려 있습니다' },
  '16-1': { unit: '16단원 예절', lesson: '16-1. 반말을 해도 돼요?' },
  '16-2': { unit: '16단원 예절', lesson: '16-2. 공연 중에 사진을 찍으면 안 됩니다' },
  '17-1': { unit: '17단원 문화', lesson: '17-1. 콘서트를 보기 위해서 표를 사 놓았어요' },
  '17-2': { unit: '17단원 문화', lesson: '17-2. 추석은 한국의 큰 명절 중 하나다' },
  '18-1': { unit: '18단원 추억과 꿈', lesson: '18-1. 이번 학기가 끝나서 좋기는 하지만 아쉬워요' },
  '18-2': { unit: '18단원 추억과 꿈', lesson: '18-2. 한국에 온 지 벌써 6개월이나 됐다' },
};

const EMPTY_HUB = {
  grammarStatus: {},
  grammarNotes: {},
  lessonTexts: {},
  vocabFlags: {},       // "10-1::설명하다" -> "hard" | "ok"
  textLineFlags: {},    // "10-1::0::2" -> "hard" | "review" | "ok"
  textBlockFlags: {},   // "10-2::0" -> "hard" | ""
  wbFlags: {},          // "wb_10-1_1" -> "hard"
  speakingFlags: {},    // "sp_..." -> "hard"
  speakingOverrides: {},// "sp_..." -> { easyKr?, easyAr?, hideEasy?, advKr?, advAr?, hideAdv?, customAnswers?: [{kr, ar}] }
  customQuestions: [],
  phrases: [],
  quizHistory: [],
  wrongQuestionIds: [],
};

const state = {
  apiUrl: localStorage.getItem('kd_api_url') || '',
  pin: localStorage.getItem('kd_pin') || '',
  lessons: JSON.parse(localStorage.getItem('kd_lessons_cache') || '[]'),
  hub: Object.assign({}, EMPTY_HUB, JSON.parse(localStorage.getItem('kd_hub_cache') || '{}')),
  curriculum: DEFAULT_CURRICULUM,
  drive: {
    folder: 'https://drive.google.com/drive/folders/12hUPn1oS99OXeNawf4j_8tm-FeN7u3SS',
    notebookPdf: 'https://drive.google.com/file/d/1TxuxrYRa7fztY_nQUnjt2JaQp9LNjLQC/view',
    wrongPdf: 'https://drive.google.com/file/d/1cjFLls3xfzJKCdynhITf84r8WJoDEuIy/view',
  },
  activeTab: 'dictation',
  // Dictation
  selectedLesson: null,
  addMode: 'photo',
  pickedImageBase64: '',
  wrongChipSet: new Set(),
  draftLesson: null,
  // Student's Book Lessons
  selectedSbCode: null,
  activeSbSub: 'vocab',
  sbSkillFilter: 'all',
  activeScenarios: {},  // "10-1::0" -> -1 (Original) | 0 | 1 | 2
  lineByLineBlocks: {}, // "10-2::0" or "wb::rev4::0" -> true for line-by-line mode (default false = Full-Flow!)
  // Workbook
  activeWbSub: 'exercises',
  wbListenRev: 'rev4',
  wbRevealAll: false,
  activeReviewBlock: 'rev4',
  wbPickedBase64: '',
  activeQuiz: null,
  // Speaking
  speakingFilter: 'all',
  speakingLessonFilter: 'all',
  speakingHideAns: false,
  // Grammar
  grammarFilter: 'all',
  openGrammarIds: new Set(['g10-1-1']),
  // Review Bank
  bankFilter: 'all',
  deferredInstallPrompt: null,
};

const $ = (id) => document.getElementById(id);
const BOOKS = () => window.SNU2B_BOOKS || { studentBook: {}, workbookLessons: {}, reviewListening: {}, reviewQuestions: [], speakingBank: [] };

function showToast(msg, ms = 3200) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), ms);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function openLightbox(src) {
  if (!src) return;
  $('lightboxImg').src = src;
  $('imgLightbox').classList.remove('hidden');
}

function renderSlottedText(rawText, activeScenarioObj, lang) {
  const str = String(rawText ?? '');
  const parts = str.split(/(\[\[[1-3]\|[^\]]+\]\])/g);
  return parts.map((part) => {
    const m = part.match(/^\[\[([1-3])\|([^\]]+)\]\]$/);
    if (!m) return escapeHtml(part);
    const slotNum = m[1];
    const origVal = m[2];
    let display = origVal;
    if (activeScenarioObj && activeScenarioObj.slots && activeScenarioObj.slots[slotNum]) {
      const s = activeScenarioObj.slots[slotNum];
      if (s.alt && s.alt[origVal] !== undefined) {
        display = s.alt[origVal];
      } else {
        display = (lang === 'ar' ? (s.ar || origVal) : (s.kr || s.raw || origVal));
      }
    }
    return `<span class="slot-hl slot-${slotNum}">${escapeHtml(display)}</span>`;
  }).join('');
}

function stripSlots(rawText) {
  return String(rawText ?? '').replace(/\[\[[1-3]\|([^\]]+)\]\]/g, '$1');
}

function formatBidiAr(text) {
  const esc = escapeHtml(text);
  const re = /([\-~]*(?:\([\uAC00-\uD7A3]+\))?[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]+(?:[\s\-~\/]+[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]+)*\??)/g;
  return esc.replace(re, (m) => `<bdi dir="ltr" class="kr-inline">${m.trim()}</bdi>`);
}

function fmtDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]} / ${m[2]} / ${m[1]}` : String(iso || '');
}

function todayKstIso() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function compressImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({ dataUrl, base64: dataUrl.split(',')[1] });
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ==================== API & SYNC ====================

async function apiGetState() {
  const url = `${state.apiUrl}?action=app_state&secret=${encodeURIComponent(state.pin)}`;
  const res = await fetch(url, { redirect: 'follow' });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'فشل الاتصال');
  return data;
}

async function apiPost(payload) {
  const res = await fetch(state.apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify({ ...payload, secret: state.pin }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'حدث خطأ');
  return data;
}

let _hubSaveTimer = null;
function saveHubCloud(immediate = false) {
  localStorage.setItem('kd_hub_cache', JSON.stringify(state.hub));
  const doSave = async () => {
    try { await apiPost({ action: 'app_save_hub', hub: state.hub }); }
    catch (e) { showToast('⚠️ تعذّر المزامنة السحابية: ' + e.message); }
  };
  clearTimeout(_hubSaveTimer);
  if (immediate) doSave();
  else _hubSaveTimer = setTimeout(doSave, 450);
}

async function syncFromCloud(silent = false) {
  try {
    if (!silent) $('btnRefresh').textContent = '⏳';
    const data = await apiGetState();
    state.lessons = data.lessons || [];
    state.hub = Object.assign({}, EMPTY_HUB, data.hub || {});
    if (data.curriculum) state.curriculum = data.curriculum;
    if (data.drive) state.drive = data.drive;
    localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
    localStorage.setItem('kd_hub_cache', JSON.stringify(state.hub));
    updateDriveLinks();
    populateSelects();
    renderAll();
    if (!silent) showToast('✅ تم التحديث والمزامنة مع Google Drive');
    return true;
  } catch (err) {
    if (!silent) showToast('⚠️ ' + err.message);
    return false;
  } finally {
    $('btnRefresh').textContent = '🔄';
  }
}

function updateDriveLinks() {
  $('linkNotebookPdf').href = state.drive.notebookPdf;
  $('linkWrongPdf').href = state.drive.wrongPdf;
  $('setDriveFolder').href = state.drive.folder;
  $('setNotebookPdf').href = state.drive.notebookPdf;
  $('setWrongPdf').href = state.drive.wrongPdf;
}

function checkMagicHash() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#') && hash.includes('api=')) {
    const params = new URLSearchParams(hash.slice(1));
    const api = params.get('api');
    const pin = params.get('pin');
    if (api && pin) {
      state.apiUrl = api.trim();
      state.pin = pin.trim();
      localStorage.setItem('kd_api_url', state.apiUrl);
      localStorage.setItem('kd_pin', state.pin);
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }
}

function populateSelects() {
  const keys = Object.keys(state.curriculum);
  const opts = keys.map((k) => `<option value="${k}">${escapeHtml(state.curriculum[k].lesson)}</option>`).join('');
  $('addLessonCode').innerHTML = opts;
  $('wbLessonSelect').innerHTML = opts;
  $('speakingLessonFilter').innerHTML = `<option value="all">كل الدروس (18 درس + المراجعات)</option>` + opts;

  if (state.lessons.length) {
    const m = (state.lessons[0].lesson || '').match(/^([0-9]+-[0-9]+)/);
    const idx = m ? keys.indexOf(m[1]) : -1;
    if (idx >= 0 && idx + 1 < keys.length) $('addLessonCode').value = keys[idx + 1];
    else if (idx >= 0) $('addLessonCode').value = keys[idx];
  }
}

function renderAll() {
  renderDictationTab();
  renderSbDirectory();
  if (state.selectedSbCode) renderSbLessonView();
  renderWbExercises();
  renderWbListening();
  renderQuizSetup();
  renderSpeakingTab();
  renderGrammarTab();
  renderReviewBank();
}

// ==================== TAB 1: DICTATION ====================

function renderDictationTab() {
  const q = ($('lessonSearch').value || '').trim().toLowerCase();
  const lessons = state.lessons;

  let totalCorrect = 0, totalWrong = 0;
  lessons.forEach((l) => (l.sentences || []).forEach((s) => { if (s.wrong) totalWrong++; else totalCorrect++; }));
  const avg = lessons.length ? (totalCorrect / lessons.length).toFixed(1) : '0';

  $('statsGrid').innerHTML = `
    <div class="stat-box"><div class="lbl">أيام الإملاء</div><div class="val">${lessons.length}</div></div>
    <div class="stat-box"><div class="lbl">المتوسط</div><div class="val" dir="ltr">${avg}/10</div></div>
    <div class="stat-box"><div class="lbl">أخطاء إملاء</div><div class="val red">${totalWrong}</div></div>
  `;

  const chrono = [...lessons].reverse();
  $('scoreBars').innerHTML = chrono.map((l) => {
    const tot = (l.sentences || []).length || 10;
    const wr = (l.sentences || []).filter((s) => s.wrong).length;
    const sc = tot - wr;
    const pct = Math.round((sc / tot) * 100);
    const col = pct <= 50 ? '#cc1f1f' : '#0f6d63';
    return `<div class="bar-col">
      <div class="bar-sc" style="color:${col}">${sc}/${tot}</div>
      <div class="bar-fill" style="height:${Math.max(12, Math.round(pct * 0.62))}%; background:${col}"></div>
      <div class="bar-dt">${(l.date || '').slice(5)}</div>
    </div>`;
  }).join('');

  const filtered = lessons.filter((l) => !q || [l.unit, l.lesson, l.date, ...(l.sentences || []).map((s) => s.kr + ' ' + s.ar)].join(' ').toLowerCase().includes(q));

  $('lessonsList').innerHTML = filtered.length ? filtered.map((l) => {
    const tot = (l.sentences || []).length;
    const wr = (l.sentences || []).filter((s) => s.wrong).length;
    const sc = tot - wr;
    return `<div class="lesson-card" data-slug="${escapeHtml(l.slug)}">
      <div style="min-width:0;">
        <div class="lesson-title">${escapeHtml(l.lesson)}</div>
        <div class="lesson-sub">${escapeHtml(l.unit)} • ${fmtDate(l.date)} • أخطاء: ${wr}</div>
      </div>
      <div class="score-badge ${tot > 0 && sc / tot <= 0.5 ? 'low' : ''}">${sc} / ${tot}</div>
    </div>`;
  }).join('') : '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش نتائج</div>';

  $('lessonsList').querySelectorAll('.lesson-card').forEach((card) => {
    card.addEventListener('click', () => {
      const found = state.lessons.find((x) => x.slug === card.dataset.slug);
      if (found) openLessonDetail(found);
    });
  });
}

function renderTipsHtml(tips) {
  if (!tips || !tips.length) return '';
  return `<div class="tips-card">
    <div class="tips-head"><span>ملاحظات سريعة على الأخطاء</span><span>오답 복습 포인트</span></div>
    ${tips.map((t) => `<div class="tip-row">
      <div class="tip-row-head"><span class="tip-num">#${escapeHtml(t.num)}</span><span class="tip-focus">${escapeHtml(t.focus)}</span></div>
      <div dir="rtl">${formatBidiAr(t.note)}</div>
    </div>`).join('')}
  </div>`;
}

function openLessonDetail(lesson) {
  state.selectedLesson = JSON.parse(JSON.stringify(lesson));
  $('btnSaveDetail').classList.add('hidden');
  $('viewDictation').classList.add('hidden');
  $('viewDetail').classList.remove('hidden');
  $('detailSentences').className = '';
  renderLessonDetail();
  window.scrollTo({ top: 0 });
}

function renderLessonDetail() {
  const l = state.selectedLesson;
  const tot = (l.sentences || []).length;
  const wr = (l.sentences || []).filter((s) => s.wrong).length;
  const sc = tot - wr;
  $('detailHeaderCard').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
      <div style="flex:1; min-width:0;">
        <div class="kr-ltr" style="font-size:12px; color:var(--muted); font-weight:700;">${escapeHtml(l.unit)} • ${fmtDate(l.date)}</div>
        <div class="kr-ltr" style="font-family:'Noto Sans KR',sans-serif; font-size:15px; font-weight:800; margin-top:3px;">${escapeHtml(l.lesson)}</div>
      </div>
      <div class="score-badge ${tot > 0 && sc / tot <= 0.5 ? 'low' : ''}">${sc} / ${tot}</div>
    </div>`;

  $('detailSentences').innerHTML = (l.sentences || []).map((s, idx) => `
    <div class="sentence-item ${s.wrong ? 'wrong' : ''}" data-idx="${idx}">
      <div class="sent-num">${s.num}</div>
      <div class="sent-body"><div class="sent-kr">${escapeHtml(s.kr)}</div><div class="sent-ar">${escapeHtml(s.ar)}</div></div>
    </div>`).join('');

  $('detailSentences').querySelectorAll('.sent-num').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.parentElement.dataset.idx);
      l.sentences[idx].wrong = !l.sentences[idx].wrong;
      $('btnSaveDetail').classList.remove('hidden');
      renderLessonDetail();
    });
  });
  $('detailSentences').querySelectorAll('.sent-kr, .sent-ar').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
  $('detailTips').innerHTML = renderTipsHtml(l.tips);
}

function initWrongChips() {
  const box = $('wrongChips');
  box.innerHTML = Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `<button type="button" class="num-chip" data-n="${n}">${n}</button>`).join('');
  box.querySelectorAll('.num-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = Number(btn.dataset.n);
      $('chkPerfectScore').checked = false;
      if (state.wrongChipSet.has(n)) { state.wrongChipSet.delete(n); btn.classList.remove('wrong'); }
      else { state.wrongChipSet.add(n); btn.classList.add('wrong'); }
    });
  });
  $('chkPerfectScore').addEventListener('change', (e) => {
    if (e.target.checked) { state.wrongChipSet.clear(); box.querySelectorAll('.num-chip').forEach((b) => b.classList.remove('wrong')); }
  });
}

function renderDraftPreview() {
  const l = state.draftLesson;
  if (!l) return;
  const tot = l.sentences.length;
  const wr = l.sentences.filter((s) => s.wrong).length;
  $('previewTitle').textContent = `معاينة: ${l.lesson} (${tot - wr} / ${tot})`;
  $('previewSentences').innerHTML = l.sentences.map((s, idx) => `
    <div class="sentence-item ${s.wrong ? 'wrong' : ''}" data-idx="${idx}">
      <div class="sent-num">${s.num}</div>
      <div class="sent-body"><div class="sent-kr">${escapeHtml(s.kr)}</div><div class="sent-ar">${escapeHtml(s.ar)}</div></div>
    </div>`).join('');
  $('previewSentences').querySelectorAll('.sent-num').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.parentElement.dataset.idx);
      l.sentences[idx].wrong = !l.sentences[idx].wrong;
      renderDraftPreview();
    });
  });
  $('previewTips').innerHTML = renderTipsHtml(l.tips);
  $('ocrPreviewBox').classList.remove('hidden');
}

// ==================== TAB 2: STUDENT'S BOOK LESSONS (ALL 18!) ====================

function renderSbDirectory() {
  const sb = BOOKS().studentBook || {};
  const q = ($('sbSearch').value || '').trim().toLowerCase();
  const keys = Object.keys(state.curriculum);
  const byUnit = {};

  keys.forEach((code) => {
    const info = state.curriculum[code];
    const data = sb[code] || { vocab: [], texts: [] };
    if (q) {
      const hay = [
        code, info.unit, info.lesson,
        ...(data.vocab || []).map((v) => v.kr + ' ' + v.ar),
        ...(data.texts || []).flatMap((t) => (t.lines || []).map((l) => l.kr + ' ' + l.ar)),
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return;
    }
    if (!byUnit[info.unit]) byUnit[info.unit] = [];
    byUnit[info.unit].push({ code, info, data });
  });

  const html = Object.keys(byUnit).map((unit) => {
    const cards = byUnit[unit].map(({ code, info, data }) => {
      const vCnt = (data.vocab || []).length;
      const tCnt = (data.texts || []).length;
      const gCnt = window.SNU2B_DATA.grammar.filter((g) => g.lessonId === code).length;
      const skillHint = code.endsWith('-2')
        ? '📰 قراءة (읽기 1&2) • ✍️ كتابة • 🇰🇷 ثقافة'
        : '💬 محادثة • 🎧 استماع';
      return `<div class="lesson-card" data-sbcode="${code}">
        <div style="min-width:0;">
          <div class="lesson-title">${escapeHtml(info.lesson)}</div>
          <div class="lesson-sub">🔤 ${vCnt} كلمة • 📜 ${tCnt} نصوص • 📐 ${gCnt} قواعد</div>
          <div class="lesson-sub" style="color:var(--teal); font-weight:700; margin-top:2px;">${skillHint}</div>
        </div>
        <div class="score-badge">${code}</div>
      </div>`;
    }).join('');
    return `<div class="unit-header">${escapeHtml(unit)}</div>${cards}`;
  }).join('');

  $('sbDirectory').innerHTML = html || '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش نتائج مطابقة</div>';
  $('sbDirectory').querySelectorAll('.lesson-card').forEach((card) => {
    card.addEventListener('click', () => openSbLesson(card.dataset.sbcode));
  });
}

function openSbLesson(code) {
  state.selectedSbCode = code;
  state.activeSbSub = 'vocab';
  state.sbSkillFilter = 'all';
  $('sbSkillChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.toggle('active', x.dataset.sk === 'all'));
  $('sbIndexView').classList.add('hidden');
  $('sbLessonView').classList.remove('hidden');
  switchSbSub('vocab');
  renderSbLessonView();
  window.scrollTo({ top: 0 });
}

function switchSbSub(sub) {
  state.activeSbSub = sub;
  $('sbSubTabs').querySelectorAll('.subtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.sub === sub));
  $('sbSubVocab').classList.toggle('hidden', sub !== 'vocab');
  $('sbSubTexts').classList.toggle('hidden', sub !== 'texts');
  $('sbSubGrammar').classList.toggle('hidden', sub !== 'grammar');
  $('sbSubWb').classList.toggle('hidden', sub !== 'wb');
}

function renderSbLessonView() {
  const code = state.selectedSbCode;
  if (!code) return;
  const info = state.curriculum[code] || { unit: '', lesson: code };
  const sbData = (BOOKS().studentBook && BOOKS().studentBook[code]) || { vocab: [], texts: [] };

  $('sbLessonHeader').innerHTML = `
    <div class="kr-ltr" style="font-size:12px; color:var(--muted); font-weight:700;">${escapeHtml(info.unit)}</div>
    <div class="kr-ltr" style="font-family:'Noto Sans KR',sans-serif; font-size:15.5px; font-weight:800; margin-top:2px;">${escapeHtml(info.lesson)}</div>
  `;

  // 1) VOCAB IMAGES + VOCAB GRID
  const vImgs = sbData.vocabImgs || [];
  $('sbVocabImgs').innerHTML = vImgs.map((src, idx) => `
    <div class="book-img-thumb" data-zoom="${escapeHtml(src)}">
      <img src="./${escapeHtml(src)}" loading="lazy" alt="صفحة الكلمات ${idx + 1}" />
      <div class="book-img-cap">🔍 صورة الكلمات ${idx + 1}</div>
    </div>`).join('');
  $('sbVocabImgs').querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));

  const vFlags = state.hub.vocabFlags || {};
  $('sbVocabGrid').innerHTML = (sbData.vocab || []).map((v) => {
    const key = `${code}::${v.kr}`;
    const fl = vFlags[key] || '';
    const dot = fl === 'hard' ? '🔴' : fl === 'ok' ? '🟢' : '⚪';
    return `<div class="vocab-card ${fl ? 'flag-' + fl : ''}" data-vkey="${escapeHtml(key)}">
      <div class="vocab-top">
        <div class="vocab-kr">${escapeHtml(v.kr)}</div>
        <span class="vocab-dot">${dot}</span>
      </div>
      <div class="vocab-ar">${escapeHtml(v.ar)}</div>
    </div>`;
  }).join('') || '<div class="panel-card">لا توجد كلمات مسجلة.</div>';

  $('sbVocabGrid').querySelectorAll('.vocab-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('vocab-kr') && $('sbVocabGrid').classList.contains('hide-kr')) {
        e.target.classList.toggle('revealed'); return;
      }
      if (e.target.classList.contains('vocab-ar') && $('sbVocabGrid').classList.contains('hide-ar')) {
        e.target.classList.toggle('revealed'); return;
      }
      const key = card.dataset.vkey;
      if (!state.hub.vocabFlags) state.hub.vocabFlags = {};
      const cur = state.hub.vocabFlags[key] || '';
      state.hub.vocabFlags[key] = cur === '' ? 'hard' : cur === 'hard' ? 'ok' : '';
      saveHubCloud();
      renderSbLessonView();
      renderReviewBank();
    });
  });

  // 2) TEXTS, DIALOGUES, 3-SCENARIO COLOR TABLES, READING, WRITING, LISTENING, CULTURE
  const lineFlags = state.hub.textLineFlags || {};
  const blockFlags = state.hub.textBlockFlags || {};
  const texts = [...(sbData.texts || [])];
  const customLines = (state.hub.lessonTexts && state.hub.lessonTexts[code] && state.hub.lessonTexts[code].lines) || [];
  if (customLines.length) {
    texts.push({ title: 'إضافاتك الشخصية للدرس', skill: 'custom', kind: 'custom', lines: customLines });
  }

  const skf = state.sbSkillFilter;
  const visibleTexts = texts.map((t, origIdx) => ({ t, origIdx })).filter(({ t }) => {
    if (skf === 'all') return true;
    const sk = t.skill || (t.kind === 'dialogue' ? 'speaking' : t.kind);
    return sk === skf;
  });

  const sibCode = code.endsWith('-1') ? code.replace(/-1$/, '-2') : code.endsWith('-2') ? code.replace(/-2$/, '-1') : '';
  const sibEmptyHtml = sibCode && state.curriculum[sibCode]
    ? `<div class="panel-card" style="text-align:center;">
        <div style="font-size:13.5px; color:var(--muted); margin-bottom:10px; line-height:1.6;">
          ${code.endsWith('-1')
            ? `نصوص القراءة (읽기 1&amp;2) والكتابة والثقافة في الوحدة دي موجودة في الدرس <strong>${sibCode}</strong>!`
            : `نصوص المحادثة والاستماع الأساسية في الوحدة دي موجودة في الدرس <strong>${sibCode}</strong>!`}
        </div>
        <button type="button" class="btn btn-primary btn-jump-sibling" data-sib="${sibCode}" data-sk="${skf}">➡️ افتح الدرس ${sibCode} على طول</button>
      </div>`
    : '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش نصوص في المهارة دي جوه الدرس ده.</div>';

  $('sbTextsBox').innerHTML = visibleTexts.length ? visibleTexts.map(({ t, origIdx }) => {
    const sk = t.skill || (t.kind === 'dialogue' ? 'speaking' : t.kind || 'speaking');
    const kLabel = sk === 'listening' ? '🎧 استماع' : sk === 'reading' ? '📰 قراءة' : sk === 'writing' ? '✍️ كتابة' : sk === 'culture' ? '🇰🇷 ثقافة ونطق' : sk === 'custom' ? '⭐ إضافاتك' : '💬 محادثة';
    const scKey = `${code}::${origIdx}`;
    const hasScenarios = Array.isArray(t.scenarios) && t.scenarios.length > 0;
    const activeScIdx = hasScenarios && state.activeScenarios[scKey] !== undefined ? state.activeScenarios[scKey] : -1;
    const activeScObj = activeScIdx >= 0 ? t.scenarios[activeScIdx] : null;
    const isBlockHard = blockFlags[scKey] === 'hard';
    const isLineMode = !!state.lineByLineBlocks[scKey];
    const lines = t.lines || [];
    const isDialogue = lines.some((ln) => ln.speaker) || sk === 'speaking';

    const imgHtml = t.pageImg ? `
      <div class="book-img-strip">
        <div class="book-img-thumb" data-zoom="${escapeHtml(t.pageImg)}">
          <img src="./${escapeHtml(t.pageImg)}" loading="lazy" alt="صورة ${escapeHtml(t.title)}" />
          <div class="book-img-cap">🔍 صورة الكتاب الأصلية (اضغط للتكبير)</div>
        </div>
      </div>` : '';

    let bodyHtml = '';
    if (!isLineMode) {
      if (isDialogue) {
        const krLines = lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${renderSlottedText(ln.kr, activeScObj, 'kr')}</div>`).join('');
        const arLines = lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${renderSlottedText(ln.ar, activeScObj, 'ar')}</div>`).join('');
        bodyHtml = `<div class="full-kr-box">${krLines}</div><div class="full-ar-box">${arLines}</div>`;
      } else {
        const krParagraph = lines.map((ln) => renderSlottedText(ln.kr, activeScObj, 'kr')).join(' ');
        const arParagraph = lines.map((ln) => renderSlottedText(ln.ar, activeScObj, 'ar')).join(' ');
        bodyHtml = `<div class="full-kr-box">${krParagraph}</div><div class="full-ar-box">${arParagraph}</div>`;
      }
    } else {
      bodyHtml = lines.map((ln, lIdx) => {
        const fKey = `${code}::${origIdx}::${lIdx}`;
        const fl = lineFlags[fKey] || 'normal';
        const icon = fl === 'hard' ? '🔴' : fl === 'review' ? '🟡' : fl === 'ok' ? '🟢' : String(lIdx + 1);
        const krHtml = renderSlottedText(ln.kr, activeScObj, 'kr');
        const arHtml = renderSlottedText(ln.ar, activeScObj, 'ar');
        return `<div class="sentence-item flag-${fl}" data-fkey="${fKey}">
          <div class="sent-num">${icon}</div>
          <div class="sent-body">
            <div class="sent-kr">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${krHtml}</div>
            <div class="sent-ar">${arHtml}</div>
          </div>
        </div>`;
      }).join('');
    }

    let scenariosHtml = '';
    if (hasScenarios) {
      const pills = [
        `<button type="button" class="sc-btn ${activeScIdx === -1 ? 'active' : ''}" data-sckey="${scKey}" data-scidx="-1">الأصلي</button>`,
        ...t.scenarios.map((sc, sIdx) => `<button type="button" class="sc-btn ${activeScIdx === sIdx ? 'active' : ''}" data-sckey="${scKey}" data-scidx="${sIdx}">${escapeHtml(sc.label || ('سيناريو ' + (sIdx + 1)))}</button>`)
      ].join('');

      const cards = t.scenarios.map((sc, sIdx) => {
        const slotKeys = Object.keys(sc.slots || {}).sort();
        const rows = slotKeys.map((k) => {
          const sl = sc.slots[k];
          return `<span class="sc-slot-pill slot-${k}">${escapeHtml(sl.raw || sl.kr || '')}</span>`;
        }).join('');
        return `<div class="sc-card ${activeScIdx === sIdx ? 'active' : ''}" data-sckey="${scKey}" data-scidx="${sIdx}">
          <div class="sc-card-title">${escapeHtml(sc.label || ('سيناريو ' + (sIdx + 1)))}</div>
          ${rows}
        </div>`;
      }).join('');

      scenariosHtml = `
        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border);">
          <div style="font-size:12px; font-weight:800; color:var(--teal); margin-bottom:4px;">🎨 بدّل السيناريوهات (اضغط لتغيير الأجزاء الملونة جوه الحوار):</div>
          <div class="scenario-bar">${pills}</div>
          <div class="sc-grid">${cards}</div>
        </div>`;
    }

    return `<div class="text-block ${isBlockHard ? 'flag-hard' : ''}">
      <div class="text-block-head">
        <div class="text-block-title kr-ltr">${escapeHtml(t.title)}</div>
        <div class="text-block-acts">
          <span class="kind-pill ${sk}">${kLabel}</span>
          <button type="button" class="mini-act btn-blk-flag" data-bkey="${scKey}">${isBlockHard ? '🔴 صعب' : '⚪ صعب'}</button>
          <button type="button" class="mini-act btn-blk-mode" data-bkey="${scKey}">${isLineMode ? '📄 نص كامل' : '🔀 سطر بسطر'}</button>
        </div>
      </div>
      ${imgHtml}
      ${bodyHtml}
      ${scenariosHtml}
    </div>`;
  }).join('') : sibEmptyHtml;

  $('sbTextsBox').querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));
  $('sbTextsBox').querySelectorAll('[data-sckey]').forEach((el) => {
    el.addEventListener('click', () => {
      state.activeScenarios[el.dataset.sckey] = Number(el.dataset.scidx);
      renderSbLessonView();
    });
  });
  $('sbTextsBox').querySelectorAll('.btn-blk-flag').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bk = btn.dataset.bkey;
      if (!state.hub.textBlockFlags) state.hub.textBlockFlags = {};
      state.hub.textBlockFlags[bk] = state.hub.textBlockFlags[bk] === 'hard' ? '' : 'hard';
      saveHubCloud();
      renderSbLessonView();
      renderReviewBank();
    });
  });
  $('sbTextsBox').querySelectorAll('.btn-blk-mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bk = btn.dataset.bkey;
      state.lineByLineBlocks[bk] = !state.lineByLineBlocks[bk];
      renderSbLessonView();
    });
  });
  $('sbTextsBox').querySelectorAll('.btn-jump-sibling').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetCode = btn.dataset.sib;
      const targetSk = btn.dataset.sk || 'all';
      state.selectedSbCode = targetCode;
      state.sbSkillFilter = targetSk;
      $('sbSkillChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.toggle('active', x.dataset.sk === targetSk));
      switchSbSub('texts');
      renderSbLessonView();
      window.scrollTo({ top: 0 });
    });
  });
  $('sbTextsBox').querySelectorAll('.sent-num').forEach((numEl) => {
    numEl.addEventListener('click', () => {
      const fKey = numEl.parentElement.dataset.fkey;
      const order = ['normal', 'hard', 'review', 'ok'];
      if (!state.hub.textLineFlags) state.hub.textLineFlags = {};
      const cur = state.hub.textLineFlags[fKey] || 'normal';
      state.hub.textLineFlags[fKey] = order[(order.indexOf(cur) + 1) % order.length];
      saveHubCloud();
      renderSbLessonView();
      renderReviewBank();
    });
  });
  $('sbTextsBox').querySelectorAll('.sent-kr, .sent-ar, .full-kr-box, .full-ar-box').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));

  // 3) LESSON GRAMMAR (The exact 2 grammar points of this lesson!)
  const lessonGrammars = window.SNU2B_DATA.grammar.filter((g) => g.lessonId === code);
  $('sbLessonGrammarBox').innerHTML = renderGrammarCardsHtml(lessonGrammars, true);
  bindGrammarCardEvents($('sbLessonGrammarBox'), () => { renderSbLessonView(); renderGrammarTab(); renderReviewBank(); });

  // 4) LESSON WORKBOOK EXERCISES
  const wbEntry = (BOOKS().workbookLessons && BOOKS().workbookLessons[code]) || { exercises: [] };
  $('sbLessonWbBox').innerHTML = renderWbExercisesHtml(wbEntry.exercises || [], false);
  bindWbExerciseEvents($('sbLessonWbBox'));
}

// ==================== TAB 3: WORKBOOK (EXERCISES + LISTENING + QUIZZES) ====================

function renderWbExercisesHtml(exercises, forceReveal) {
  const wbFlags = state.hub.wbFlags || {};
  if (!exercises.length) return '<div class="panel-card" style="text-align:center; color:var(--muted);">لا توجد تمارين مسجلة لهذا الدرس.</div>';
  return exercises.map((ex, i) => {
    const isHard = wbFlags[ex.id] === 'hard';
    return `<div class="wb-ex-card ${isHard ? 'flag-hard' : ''}" data-wbid="${escapeHtml(ex.id)}">
      <div class="wb-ex-top">
        <span class="wb-sec">${escapeHtml(ex.section || 'تمرين')} #${i + 1}</span>
        <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wb-flag">${isHard ? '🔴 صعب (للمراجعة)' : '⚪ علّم صعب'}</button>
      </div>
      <div class="wb-prompt">${escapeHtml(ex.promptAr || '')}</div>
      <div class="wb-qkr">${escapeHtml(ex.qKr || ex.korean || '')}</div>
      <button type="button" class="btn btn-sm btn-wb-toggle">${forceReveal ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية والشرح'}</button>
      <div class="wb-ans-box ${forceReveal ? '' : 'hidden'}">
        <div class="wb-ans-kr">✅ ${escapeHtml(ex.answer || '')}</div>
        ${ex.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(ex.explainAr)}</div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function bindWbExerciseEvents(container) {
  container.querySelectorAll('.btn-wb-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.nextElementSibling;
      const hidden = box.classList.toggle('hidden');
      btn.textContent = hidden ? '👁 إظهار الإجابة النموذجية والشرح' : '🙈 إخفاء الإجابة';
    });
  });
  container.querySelectorAll('.btn-wb-flag').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.wb-ex-card').dataset.wbid;
      if (!state.hub.wbFlags) state.hub.wbFlags = {};
      state.hub.wbFlags[id] = state.hub.wbFlags[id] === 'hard' ? '' : 'hard';
      saveHubCloud();
      renderWbExercises();
      if (state.selectedSbCode) renderSbLessonView();
      renderReviewBank();
    });
  });
}

function renderWbExercises() {
  const code = $('wbLessonSelect').value || '10-1';
  const entry = (BOOKS().workbookLessons && BOOKS().workbookLessons[code]) || { exercises: [] };
  $('wbExercisesList').innerHTML = renderWbExercisesHtml(entry.exercises || [], state.wbRevealAll);
  bindWbExerciseEvents($('wbExercisesList'));
}

function renderWbListening() {
  const tracks = (BOOKS().reviewListening && BOOKS().reviewListening[state.wbListenRev]) || [];
  $('wbListeningBox').innerHTML = tracks.map((tr, tIdx) => {
    const wKey = `wb::${state.wbListenRev}::${tIdx}`;
    const isLineMode = !!state.lineByLineBlocks[wKey];
    const lines = tr.lines || [];
    const bodyHtml = !isLineMode
      ? `<div class="full-kr-box">${lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.kr)}</div>`).join('')}</div>
         <div class="full-ar-box">${lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.ar)}</div>`).join('')}</div>`
      : lines.map((ln, idx) => `
          <div class="sentence-item flag-normal">
            <div class="sent-num">${idx + 1}</div>
            <div class="sent-body">
              <div class="sent-kr">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.kr)}</div>
              <div class="sent-ar">${escapeHtml(ln.ar)}</div>
            </div>
          </div>`).join('');

    return `<div class="text-block">
      <div class="text-block-head">
        <div class="text-block-title kr-ltr">${escapeHtml(tr.title)}</div>
        <div class="text-block-acts">
          <span class="kind-pill listening">🎧 듣기 지문</span>
          <button type="button" class="mini-act btn-wb-mode" data-wkey="${wKey}">${isLineMode ? '📄 نص كامل' : '🔀 سطر بسطر'}</button>
        </div>
      </div>
      ${bodyHtml}
    </div>`;
  }).join('') || '<div class="panel-card">لا توجد نصوص استماع.</div>';

  $('wbListeningBox').querySelectorAll('.btn-wb-mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lineByLineBlocks[btn.dataset.wkey] = !state.lineByLineBlocks[btn.dataset.wkey];
      renderWbListening();
    });
  });
  $('wbListeningBox').querySelectorAll('.sent-kr, .sent-ar, .full-kr-box, .full-ar-box').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
}

function getQuestionsForBlock(blockId) {
  const wbQs = BOOKS().reviewQuestions || [];
  const starters = window.SNU2B_DATA.starterQuestions || [];
  const custom = state.hub.customQuestions || [];
  const all = [...custom, ...wbQs, ...starters];
  if (blockId === 'weak') {
    const wrongIds = new Set(state.hub.wrongQuestionIds || []);
    const weakQs = all.filter((q) => wrongIds.has(q.id));
    return weakQs.length ? weakQs : all.slice(0, 10);
  }
  return all.filter((q) => q.reviewId === blockId);
}

function renderQuizSetup() {
  const b = state.activeReviewBlock;
  const qs = getQuestionsForBlock(b);
  const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
  $('reviewBlockMeta').textContent = blockObj
    ? `${blockObj.title} (${blockObj.subtitle}) • متاح ${qs.length} سؤال من الورك بوك والقواعد!`
    : `مراجعة الأسئلة الصعبة واللي غلطت فيها (${qs.length} سؤال)`;

  const hist = state.hub.quizHistory || [];
  $('quizHistoryList').innerHTML = hist.length ? hist.slice(0, 8).map((h) => `
    <div class="lesson-card" style="cursor:default; margin-bottom:6px;">
      <div><div style="font-weight:800; font-size:13px;">${escapeHtml(h.label)}</div><div class="lesson-sub">${fmtDate(h.date)}</div></div>
      <div class="score-badge ${h.score / h.total <= 0.5 ? 'low' : ''}">${h.score} / ${h.total}</div>
    </div>`).join('') : '<div style="font-size:12.5px; color:var(--muted);">لسه ما امتحنتش نفسك — جرّب ابدأ اختبار فوق!</div>';
}

function startQuiz(questions, label) {
  if (!questions || !questions.length) return showToast('مفيش أسئلة هنا — اضغط «✨ امتحان جديد بـ AI»!');
  const shuffledPool = [...questions].sort(() => Math.random() - 0.5).slice(0, 12);
  const prepared = shuffledPool.map((q) => {
    const indexed = q.options.map((opt, idx) => ({ opt, isAns: idx === q.answerIndex }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    return {
      id: q.id || ('q_' + Math.random().toString(36).slice(2, 8)),
      q: q.q,
      options: indexed.map((x) => x.opt),
      answerIndex: indexed.findIndex((x) => x.isAns),
      explainAr: q.explainAr || '',
    };
  });
  state.activeQuiz = { label, questions: prepared, idx: 0, score: 0, answered: false };
  $('quizSetupView').classList.add('hidden');
  $('quizResultView').classList.add('hidden');
  $('quizRunnerView').classList.remove('hidden');
  renderQuizQuestion();
  window.scrollTo({ top: 0 });
}

function renderQuizQuestion() {
  const qz = state.activeQuiz;
  const item = qz.questions[qz.idx];
  qz.answered = false;
  $('quizCounter').textContent = `سؤال ${qz.idx + 1} من ${qz.questions.length}`;
  $('quizProgressFill').style.width = `${Math.round((qz.idx / qz.questions.length) * 100)}%`;
  $('quizQuestionText').innerHTML = formatBidiAr(item.q);
  $('quizExplainBox').classList.add('hidden');
  $('btnNextQuestion').classList.add('hidden');
  $('quizOptionsBox').innerHTML = item.options.map((opt, i) => `<button type="button" class="quiz-opt" data-oi="${i}">${escapeHtml(opt)}</button>`).join('');
  $('quizOptionsBox').querySelectorAll('.quiz-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (qz.answered) return;
      qz.answered = true;
      const chosen = Number(btn.dataset.oi);
      const isRight = chosen === item.answerIndex;
      if (isRight) {
        qz.score++; btn.classList.add('correct');
        state.hub.wrongQuestionIds = (state.hub.wrongQuestionIds || []).filter((id) => id !== item.id);
      } else {
        btn.classList.add('wrong');
        const rightBtn = $('quizOptionsBox').querySelector(`[data-oi="${item.answerIndex}"]`);
        if (rightBtn) rightBtn.classList.add('correct');
        if (!state.hub.wrongQuestionIds) state.hub.wrongQuestionIds = [];
        if (!state.hub.wrongQuestionIds.includes(item.id)) state.hub.wrongQuestionIds.push(item.id);
      }
      if (item.explainAr) {
        $('quizExplainBox').innerHTML = (isRight ? '✅ صح! ' : '❌ غلط — ') + formatBidiAr(item.explainAr);
        $('quizExplainBox').classList.remove('hidden');
      }
      $('btnNextQuestion').textContent = qz.idx + 1 < qz.questions.length ? 'السؤال التالي ←' : 'عرض النتيجة 🏆';
      $('btnNextQuestion').classList.remove('hidden');
    });
  });
}

function finishQuiz() {
  const qz = state.activeQuiz;
  $('quizRunnerView').classList.add('hidden');
  $('quizResultView').classList.remove('hidden');
  const pct = Math.round((qz.score / qz.questions.length) * 100);
  $('quizResultEmoji').textContent = pct >= 80 ? '🎉' : pct >= 50 ? '👍' : '💪';
  $('quizResultScore').textContent = `${qz.score} / ${qz.questions.length}`;
  $('quizResultMsg').textContent = pct >= 80 ? 'ممتاز جدًا! مستواك في المراجعة دي عالي!' : 'عاش! الأسئلة اللي غلطت فيها اتحفظتلك تلقائيًا في النقاط الصعبة.';
  if (!state.hub.quizHistory) state.hub.quizHistory = [];
  state.hub.quizHistory.unshift({ label: qz.label, score: qz.score, total: qz.questions.length, date: todayKstIso() });
  state.hub.quizHistory = state.hub.quizHistory.slice(0, 25);
  saveHubCloud(true);
  renderQuizSetup();
}

// ==================== TAB 4: SPEAKING BANK (212 QUESTIONS WITH DUAL EDITABLE ANSWERS!) ====================

function renderSpeakingTab() {
  const bank = BOOKS().speakingBank || [];
  const flags = state.hub.speakingFlags || {};
  const overrides = state.hub.speakingOverrides || {};
  const q = ($('speakingSearch').value || '').trim().toLowerCase();
  const sf = state.speakingFilter;
  const lf = state.speakingLessonFilter;

  const filtered = bank.filter((sp) => {
    if (sf === 'hard' && flags[sp.id] !== 'hard') return false;
    if (sf === 'wb_only' && !String(sp.source || '').toLowerCase().includes('workbook')) return false;
    if (['rev4', 'rev5', 'rev6'].includes(sf) && sp.reviewId !== sf) return false;
    if (lf !== 'all' && sp.lessonId !== lf) return false;
    if (q) {
      const ov = overrides[sp.id] || {};
      const hay = `${sp.source} ${sp.grammar} ${sp.qKr} ${sp.qAr} ${ov.easyKr || sp.easyKr} ${ov.advKr || sp.advKr}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $('speakingStatsSub').textContent = `عرض ${filtered.length} من ${bank.length} سؤال محادثة (كل سؤال بإجابتين بقواعد 2B — قابلة للتعديل والحذف والإضافة!)`;

  const container = $('speakingList');
  container.classList.toggle('hide-sp-ans', state.speakingHideAns);

  if (!filtered.length) {
    container.innerHTML = '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش أسئلة محادثة في الفلتر ده.</div>';
    return;
  }

  // Render first 60 cards cleanly (fast on mobile) with "Show All" button if more
  const slice = filtered.slice(0, 60);
  container.innerHTML = slice.map((sp) => {
    const ov = overrides[sp.id] || {};
    const isHard = flags[sp.id] === 'hard';
    const easyKr = ov.easyKr !== undefined ? ov.easyKr : sp.easyKr;
    const easyAr = ov.easyAr !== undefined ? ov.easyAr : sp.easyAr;
    const advKr = ov.advKr !== undefined ? ov.advKr : sp.advKr;
    const advAr = ov.advAr !== undefined ? ov.advAr : sp.advAr;
    const customList = ov.customAnswers || [];

    return `<div class="sp-card ${isHard ? 'flag-hard' : ''}" data-spid="${escapeHtml(sp.id)}">
      <div class="sp-top">
        <div class="sp-badges">
          <span class="sp-src">${escapeHtml(sp.source || sp.lessonId)}</span>
          ${sp.grammar ? `<span class="sp-gram">${escapeHtml(sp.grammar)}</span>` : ''}
        </div>
        <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-sp-flag">${isHard ? '🔴 للمراجعة' : '⚪ علّم'}</button>
      </div>
      <div class="sp-qkr">${escapeHtml(sp.qKr)}</div>
      <div class="sp-qar">${escapeHtml(sp.qAr)}</div>

      ${!ov.hideEasy ? `<div class="sp-ans easy">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">🟢 إجابة 1 (سهلة ومباشرة)</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-sp-edit" data-which="easy">✏️ تعديل</button>
            <button type="button" class="mini-act btn-sp-hide" data-which="easy">🗑 شيل</button>
          </div>
        </div>
        <div class="sp-ans-kr">${escapeHtml(easyKr)}</div>
        <div class="sp-ans-ar">${escapeHtml(easyAr)}</div>
      </div>` : `<button type="button" class="btn btn-sm btn-sp-restore" data-which="easy" style="margin-bottom:6px;">↩️ استرجاع الإجابة السهلة</button>`}

      ${!ov.hideAdv ? `<div class="sp-ans adv">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">🔵 إجابة 2 (متقدمة بقواعد 2B)</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-sp-edit" data-which="adv">✏️ تعديل</button>
            <button type="button" class="mini-act btn-sp-hide" data-which="adv">🗑 شيل</button>
          </div>
        </div>
        <div class="sp-ans-kr">${escapeHtml(advKr)}</div>
        <div class="sp-ans-ar">${escapeHtml(advAr)}</div>
      </div>` : `<button type="button" class="btn btn-sm btn-sp-restore" data-which="adv" style="margin-bottom:6px;">↩️ استرجاع الإجابة المتقدمة</button>`}

      ${customList.map((ca, cIdx) => `<div class="sp-ans custom">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">⭐ إجابتك الخاصة #${cIdx + 1}</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-sp-del-custom" data-cidx="${cIdx}">🗑 حذف</button>
          </div>
        </div>
        <div class="sp-ans-kr">${escapeHtml(ca.kr)}</div>
        <div class="sp-ans-ar">${escapeHtml(ca.ar)}</div>
      </div>`).join('')}

      <button type="button" class="btn btn-sm btn-sp-add-custom" style="margin-top:4px;">➕ أضف إجابتك الخاصة</button>
    </div>`;
  }).join('') + (filtered.length > 60 ? `<div class="panel-card" style="text-align:center; font-size:12.5px; color:var(--muted);">معروض أول 60 سؤال — استخدم فلتر الدرس أو المراجعة فوق لعرض درس معين بالظبط.</div>` : '');

  // Bind Speaking events
  container.querySelectorAll('.sp-card').forEach((card) => {
    const spid = card.dataset.spid;
    const orig = bank.find((x) => x.id === spid);
    const getOv = () => {
      if (!state.hub.speakingOverrides) state.hub.speakingOverrides = {};
      if (!state.hub.speakingOverrides[spid]) state.hub.speakingOverrides[spid] = {};
      return state.hub.speakingOverrides[spid];
    };

    card.querySelector('.btn-sp-flag').addEventListener('click', () => {
      if (!state.hub.speakingFlags) state.hub.speakingFlags = {};
      state.hub.speakingFlags[spid] = state.hub.speakingFlags[spid] === 'hard' ? '' : 'hard';
      saveHubCloud();
      renderSpeakingTab();
      renderReviewBank();
    });

    card.querySelectorAll('.btn-sp-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        const curKr = w === 'easy' ? (ov.easyKr ?? orig.easyKr) : (ov.advKr ?? orig.advKr);
        const curAr = w === 'easy' ? (ov.easyAr ?? orig.easyAr) : (ov.advAr ?? orig.advAr);
        const newKr = prompt('عدّل الإجابة بالكوري:', curKr);
        if (newKr === null) return;
        const newAr = prompt('عدّل الترجمة بالمصري:', curAr);
        if (newAr === null) return;
        if (w === 'easy') { ov.easyKr = newKr.trim(); ov.easyAr = newAr.trim(); }
        else { ov.advKr = newKr.trim(); ov.advAr = newAr.trim(); }
        saveHubCloud(true);
        renderSpeakingTab();
        showToast('✅ تم تعديل الإجابة وحفظها');
      });
    });

    card.querySelectorAll('.btn-sp-hide').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        if (w === 'easy') ov.hideEasy = true; else ov.hideAdv = true;
        saveHubCloud(true);
        renderSpeakingTab();
        showToast('🗑 تم إخفاء الإجابة (تقدر ترجعها في أي وقت)');
      });
    });

    card.querySelectorAll('.btn-sp-restore').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        if (w === 'easy') ov.hideEasy = false; else ov.hideAdv = false;
        saveHubCloud(true);
        renderSpeakingTab();
      });
    });

    card.querySelector('.btn-sp-add-custom').addEventListener('click', () => {
      const kr = prompt('اكتب إجابتك الخاصة بالكوري:');
      if (!kr || !kr.trim()) return;
      const ar = prompt('اكتب معناها بالمصري (اختياري):') || '';
      const ov = getOv();
      if (!ov.customAnswers) ov.customAnswers = [];
      ov.customAnswers.push({ kr: kr.trim(), ar: ar.trim() });
      saveHubCloud(true);
      renderSpeakingTab();
      showToast('⭐ تمت إضافة إجابتك وحفظها على Google Drive');
    });

    card.querySelectorAll('.btn-sp-del-custom').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ov = getOv();
        if (ov.customAnswers) ov.customAnswers.splice(Number(btn.dataset.cidx), 1);
        saveHubCloud(true);
        renderSpeakingTab();
      });
    });

    card.querySelectorAll('.sp-ans-kr, .sp-ans-ar').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
  });
}

// ==================== TAB 5: GRAMMAR BOOK (REUSABLE RENDERER!) ====================

function renderGrammarCardsHtml(list, forceOpen = false) {
  const stMap = state.hub.grammarStatus || {};
  const notesMap = state.hub.grammarNotes || {};
  if (!list.length) return '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش قواعد مطابقة</div>';

  return list.map((g) => {
    const st = stMap[g.id] || '';
    const isOpen = forceOpen || state.openGrammarIds.has(g.id);
    const badge = st === 'ok' ? '🟢' : st === 'hard' ? '🔴' : st === 'review' ? '🟡' : '⚪';
    const noteVal = notesMap[g.id] || '';
    return `<div class="grammar-card ${st ? 'status-' + st : ''}" data-gid="${g.id}">
      <div class="grammar-head">
        <div class="grammar-head-left">
          <div class="grammar-top-line"><span class="grammar-tag">${g.lessonId}</span><span class="grammar-pattern">${escapeHtml(g.pattern)}</span></div>
          <div class="grammar-ar-title">${escapeHtml(g.title)}</div>
        </div>
        <div style="font-size:16px; flex-shrink:0;">${badge} ${isOpen ? '▴' : '▾'}</div>
      </div>
      <div class="grammar-body ${isOpen ? '' : 'hidden'}">
        <div class="status-bar">
          <button type="button" class="st-btn ok ${st === 'ok' ? 'active' : ''}" data-st="ok">🟢 فاهمها</button>
          <button type="button" class="st-btn review ${st === 'review' ? 'active' : ''}" data-st="review">🟡 نص نص</button>
          <button type="button" class="st-btn hard ${st === 'hard' ? 'active' : ''}" data-st="hard">🔴 محتاجة مراجعة</button>
        </div>
        <div class="g-explain">${formatBidiAr(g.explainAr)}</div>
        <table class="g-table">${g.forms.map((row) => `<tr><td>${formatBidiAr(row[0])}</td><td>${escapeHtml(row[1])}</td></tr>`).join('')}</table>
        <div class="g-examples">${g.examples.map((ex) => `<div class="g-ex"><div class="g-ex-kr">${escapeHtml(ex.kr)}</div><div class="g-ex-ar">${escapeHtml(ex.ar)}</div></div>`).join('')}</div>
        ${g.tipAr ? `<div class="g-tip">💡 <strong>خلي بالك:</strong> ${formatBidiAr(g.tipAr)}</div>` : ''}
        <label class="field-label" style="margin-top:4px;">📝 ملاحظاتك أو أمثلة إضافية:</label>
        <textarea class="input g-note-input" rows="2" placeholder="اكتب ملاحظة تساعدك تفتكر القاعدة...">${escapeHtml(noteVal)}</textarea>
      </div>
    </div>`;
  }).join('');
}

function bindGrammarCardEvents(container, onUpdate) {
  container.querySelectorAll('.grammar-card').forEach((card) => {
    const gid = card.dataset.gid;
    card.querySelector('.grammar-head').addEventListener('click', () => {
      if (state.openGrammarIds.has(gid)) state.openGrammarIds.delete(gid);
      else state.openGrammarIds.add(gid);
      onUpdate();
    });
    card.querySelectorAll('.st-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = btn.dataset.st;
        if (!state.hub.grammarStatus) state.hub.grammarStatus = {};
        state.hub.grammarStatus[gid] = state.hub.grammarStatus[gid] === next ? '' : next;
        saveHubCloud();
        onUpdate();
      });
    });
    const ta = card.querySelector('.g-note-input');
    if (ta) {
      ta.addEventListener('input', () => {
        if (!state.hub.grammarNotes) state.hub.grammarNotes = {};
        state.hub.grammarNotes[gid] = ta.value;
        saveHubCloud();
      });
    }
  });
}

function renderGrammarTab() {
  const all = window.SNU2B_DATA.grammar;
  const stMap = state.hub.grammarStatus || {};
  const notesMap = state.hub.grammarNotes || {};
  const q = ($('grammarSearch').value || '').trim().toLowerCase();

  let okCnt = 0, hardCnt = 0;
  all.forEach((g) => { if (stMap[g.id] === 'ok') okCnt++; if (stMap[g.id] === 'hard') hardCnt++; });
  $('grammarStatsSub').textContent = `35 قاعدة كاملة • 🟢 فاهمها: ${okCnt} • 🔴 محتاجة مراجعة: ${hardCnt}`;

  const filtered = all.filter((g) => {
    const st = stMap[g.id] || '';
    if (state.grammarFilter === 'hard' && st !== 'hard') return false;
    if (state.grammarFilter === 'review' && st !== 'review') return false;
    if (['rev4', 'rev5', 'rev6'].includes(state.grammarFilter) && g.reviewId !== state.grammarFilter) return false;
    if (q && !`${g.lessonId} ${g.pattern} ${g.title} ${g.explainAr} ${g.tipAr} ${notesMap[g.id] || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  $('grammarList').innerHTML = renderGrammarCardsHtml(filtered, false);
  bindGrammarCardEvents($('grammarList'), () => { renderGrammarTab(); renderReviewBank(); });
}

// ==================== TAB 6: UNIFIED WEAK-SPOTS REVIEW BANK ====================

function renderReviewBank() {
  const q = ($('bankSearch').value || '').trim().toLowerCase();
  const f = state.bankFilter;
  const items = [];
  const sb = BOOKS().studentBook || {};

  if (f === 'all' || f === 'dictation') {
    state.lessons.forEach((l) => (l.sentences || []).forEach((s) => {
      if (s.wrong) items.push({ type: '✍️ إملاء', kr: s.kr, ar: s.ar, src: `${fmtDate(l.date)} — ${l.lesson}` });
    }));
  }

  if (f === 'all' || f === 'vocab') {
    const vFlags = state.hub.vocabFlags || {};
    Object.keys(sb).forEach((code) => {
      (sb[code].vocab || []).forEach((v) => {
        if (vFlags[`${code}::${v.kr}`] === 'hard') {
          items.push({ type: '🔤 كلمة صعبة', kr: v.kr, ar: v.ar, src: `درس ${code}` });
        }
      });
    });
  }

  if (f === 'all' || f === 'texts') {
    const lineFlags = state.hub.textLineFlags || {};
    const blockFlags = state.hub.textBlockFlags || {};
    Object.keys(sb).forEach((code) => {
      (sb[code].texts || []).forEach((t, tIdx) => {
        if (blockFlags[`${code}::${tIdx}`] === 'hard') {
          const fullKr = (t.lines || []).map((ln) => (ln.speaker ? `${ln.speaker}: ` : '') + stripSlots(ln.kr)).join(' ');
          const fullAr = (t.lines || []).map((ln) => stripSlots(ln.ar)).join(' ');
          items.push({ type: '📖 نص كامل صعب', kr: fullKr, ar: fullAr, src: `${code} • ${t.title}` });
        }
        (t.lines || []).forEach((ln, lIdx) => {
          const fl = lineFlags[`${code}::${tIdx}::${lIdx}`];
          if (fl === 'hard' || fl === 'review') {
            items.push({ type: fl === 'hard' ? '📖 نص صعب' : '📖 نص للمراجعة', kr: stripSlots(ln.kr), ar: stripSlots(ln.ar), src: `${code} • ${t.title}`, isAmber: fl === 'review' });
          }
        });
      });
    });
  }

  if (f === 'all' || f === 'grammar') {
    const stMap = state.hub.grammarStatus || {};
    window.SNU2B_DATA.grammar.forEach((g) => {
      if (stMap[g.id] === 'hard' || stMap[g.id] === 'review') {
        items.push({ type: stMap[g.id] === 'hard' ? '📐 قاعدة صعبة' : '📐 قاعدة نص نص', kr: `${g.pattern} (${g.lessonId})`, ar: `${g.title} — ${g.tipAr || g.explainAr}`, src: `القواعد • ${g.lessonId}`, isAmber: stMap[g.id] === 'review' });
      }
    });
  }

  if (f === 'all' || f === 'workbook') {
    const wbFlags = state.hub.wbFlags || {};
    const wbMap = BOOKS().workbookLessons || {};
    Object.keys(wbMap).forEach((code) => {
      (wbMap[code].exercises || []).forEach((ex) => {
        if (wbFlags[ex.id] === 'hard') {
          items.push({ type: '📘 تمرين ورك بوك', kr: `${ex.qKr || ''} → ${ex.answer}`, ar: ex.explainAr || ex.promptAr || '', src: `ورك بوك ${code}` });
        }
      });
    });
  }

  if (f === 'all' || f === 'speaking') {
    const spFlags = state.hub.speakingFlags || {};
    (BOOKS().speakingBank || []).forEach((sp) => {
      if (spFlags[sp.id] === 'hard') {
        items.push({ type: '🗣️ سؤال محادثة', kr: `${sp.qKr} / ${sp.easyKr}`, ar: `${sp.qAr} — ${sp.easyAr}`, src: sp.source || sp.lessonId });
      }
    });
  }

  if (f === 'all' || f === 'phrases') {
    (state.hub.phrases || []).forEach((p) => {
      items.push({ type: '⭐ عبارة مهمة', kr: p.kr, ar: p.ar, src: 'عباراتك المهمة', isAmber: true });
    });
  }

  const filtered = items.filter((it) => !q || `${it.kr} ${it.ar} ${it.src} ${it.type}`.toLowerCase().includes(q));
  $('reviewBankSub').textContent = `إجمالي النقاط في بنك المراجعة: ${items.length} نقطة`;

  $('reviewBankList').innerHTML = filtered.length ? filtered.map((it, idx) => `
    <div class="sentence-item ${it.isAmber ? 'flag-review' : 'flag-hard'}">
      <div class="sent-num">${idx + 1}</div>
      <div class="sent-body">
        <div class="sent-kr">${escapeHtml(it.kr)}</div>
        <div class="sent-ar">${formatBidiAr(it.ar)}</div>
        <div class="sent-src">${escapeHtml(it.type)} • ${escapeHtml(it.src)}</div>
      </div>
    </div>`).join('') : '<div class="panel-card" style="text-align:center; color:var(--green); font-weight:700;">ممتاز! مفيش نقاط صعبة في القسم ده حاليًا 🎉</div>';

  $('reviewBankList').querySelectorAll('.sent-kr').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
}

// ==================== NAVIGATION & EVENTS ====================

function switchTab(tab) {
  state.activeTab = tab;
  ['viewDictation', 'viewDetail', 'viewAddDictation', 'viewLessonsBook', 'viewWorkbook', 'viewSpeaking', 'viewGrammar', 'viewReviewBank', 'viewSettings']
    .forEach((id) => $(id).classList.add('hidden'));

  if (tab === 'dictation') $('viewDictation').classList.remove('hidden');
  else if (tab === 'lessons') { $('viewLessonsBook').classList.remove('hidden'); $('sbIndexView').classList.remove('hidden'); $('sbLessonView').classList.add('hidden'); }
  else if (tab === 'workbook') $('viewWorkbook').classList.remove('hidden');
  else if (tab === 'speaking') $('viewSpeaking').classList.remove('hidden');
  else if (tab === 'grammar') $('viewGrammar').classList.remove('hidden');
  else if (tab === 'review') $('viewReviewBank').classList.remove('hidden');
  else if (tab === 'settings') $('viewSettings').classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  window.scrollTo({ top: 0 });
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  $('btnRefresh').addEventListener('click', () => syncFromCloud(false));
  $('btnOpenSettings').addEventListener('click', () => switchTab('settings'));
  $('btnCloseSettings').addEventListener('click', () => switchTab('dictation'));

  // Dictation
  $('lessonSearch').addEventListener('input', renderDictationTab);
  $('btnOpenAddDictation').addEventListener('click', () => { $('viewDictation').classList.add('hidden'); $('viewAddDictation').classList.remove('hidden'); window.scrollTo({ top: 0 }); });
  $('btnBackFromAdd').addEventListener('click', () => switchTab('dictation'));
  $('btnBackLessons').addEventListener('click', () => switchTab('dictation'));
  $('btnDetailHideKr').addEventListener('click', (e) => { $('detailSentences').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnDetailHideAr').addEventListener('click', (e) => { $('detailSentences').classList.toggle('hide-ar'); e.target.classList.toggle('active'); });
  $('btnDetailOnlyWrong').addEventListener('click', (e) => { $('detailSentences').classList.toggle('only-wrong'); e.target.classList.toggle('active'); });

  $('btnSaveDetail').addEventListener('click', async () => {
    const btn = $('btnSaveDetail'); btn.disabled = true; btn.textContent = '⏳...';
    try {
      const res = await apiPost({ action: 'app_save_lesson', lesson: state.selectedLesson, originalSlug: state.selectedLesson.slug, regenerateTips: true });
      state.lessons = res.lessons || state.lessons;
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      const refreshed = state.lessons.find((x) => x.slug === state.selectedLesson.slug);
      if (refreshed) state.selectedLesson = JSON.parse(JSON.stringify(refreshed));
      btn.classList.add('hidden'); renderLessonDetail(); renderAll();
      showToast('✅ تم الحفظ وتحديث الـ PDF على Google Drive!');
    } catch (err) { showToast('⚠️ ' + err.message); }
    finally { btn.disabled = false; btn.textContent = '💾 حفظ وتحديث PDF'; }
  });

  $('btnDeleteLesson').addEventListener('click', async () => {
    if (!confirm('متأكد إنك عايز تحذف درس الإملاء ده؟')) return;
    try {
      const res = await apiPost({ action: 'app_delete_lesson', slug: state.selectedLesson.slug });
      state.lessons = res.lessons || [];
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      renderAll(); switchTab('dictation'); showToast('🗑 تم الحذف');
    } catch (err) { showToast('⚠️ ' + err.message); }
  });

  $('modePhotoBtn').addEventListener('click', () => { state.addMode = 'photo'; $('modePhotoBtn').classList.add('active'); $('modeTextBtn').classList.remove('active'); $('photoInputWrap').classList.remove('hidden'); $('textInputWrap').classList.add('hidden'); });
  $('modeTextBtn').addEventListener('click', () => { state.addMode = 'text'; $('modeTextBtn').classList.add('active'); $('modePhotoBtn').classList.remove('active'); $('textInputWrap').classList.remove('hidden'); $('photoInputWrap').classList.add('hidden'); });
  $('photoDrop').addEventListener('click', () => $('photoFileInput').click());
  $('photoFileInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const { dataUrl, base64 } = await compressImageToBase64(f);
    state.pickedImageBase64 = base64; $('photoPreview').src = dataUrl; $('photoPreview').classList.remove('hidden');
  });

  $('btnRunOcr').addEventListener('click', async () => {
    if (state.addMode === 'photo' && !state.pickedImageBase64) return showToast('📸 اختار الصورة الأول');
    if (state.addMode === 'text' && !$('rawKoreanInput').value.trim()) return showToast('📝 الصق الجمل الأول');
    $('btnRunOcr').disabled = true; $('ocrLoading').classList.remove('hidden'); $('ocrPreviewBox').classList.add('hidden');
    try {
      const payload = { action: 'app_ocr', lessonId: $('addLessonCode').value, date: $('addDate').value || todayKstIso(), wrongNums: Array.from(state.wrongChipSet), explicitPerfect: $('chkPerfectScore').checked };
      if (state.addMode === 'photo') { payload.imageBase64 = state.pickedImageBase64; payload.mimeType = 'image/jpeg'; }
      else { payload.rawText = $('rawKoreanInput').value.trim(); }
      const res = await apiPost(payload);
      state.draftLesson = res.lesson; renderDraftPreview(); showToast('✅ تم القراءة! راجع واضغط حفظ');
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnRunOcr').disabled = false; $('ocrLoading').classList.add('hidden'); }
  });

  $('btnConfirmSave').addEventListener('click', async () => {
    if (!state.draftLesson) return;
    const btn = $('btnConfirmSave'); btn.disabled = true; btn.textContent = '⏳ جاري الحفظ...';
    try {
      const res = await apiPost({ action: 'app_save_lesson', lesson: state.draftLesson, regenerateTips: true });
      state.lessons = res.lessons || state.lessons;
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      state.draftLesson = null; state.pickedImageBase64 = ''; state.wrongChipSet.clear();
      $('photoFileInput').value = ''; $('photoPreview').classList.add('hidden'); $('rawKoreanInput').value = '';
      $('chkPerfectScore').checked = false; $('wrongChips').querySelectorAll('.num-chip').forEach((b) => b.classList.remove('wrong'));
      $('ocrPreviewBox').classList.add('hidden'); populateSelects(); renderAll(); switchTab('dictation');
      showToast('🎉 تم الحفظ وتحديث الـ PDF على Drive وتيليجرام!', 4000);
    } catch (err) { showToast('⚠️ ' + err.message); }
    finally { btn.disabled = false; btn.textContent = '💾 حفظ وتحديث Google Drive والـ PDF المجمّع'; }
  });

  // Student's Book Lessons
  $('sbSearch').addEventListener('input', renderSbDirectory);
  $('btnBackSb').addEventListener('click', () => { state.selectedSbCode = null; $('sbLessonView').classList.add('hidden'); $('sbIndexView').classList.remove('hidden'); });
  $('sbSubTabs').querySelectorAll('.subtab-btn').forEach((b) => b.addEventListener('click', () => switchSbSub(b.dataset.sub)));
  $('sbSkillChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('sbSkillChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      state.sbSkillFilter = c.dataset.sk;
      renderSbLessonView();
    });
  });
  $('btnCloseLightbox').addEventListener('click', () => $('imgLightbox').classList.add('hidden'));
  $('imgLightbox').addEventListener('click', (e) => { if (e.target === $('imgLightbox')) $('imgLightbox').classList.add('hidden'); });
  $('btnJumpLessonSpeaking').addEventListener('click', () => {
    const code = state.selectedSbCode;
    state.speakingFilter = 'all';
    state.speakingLessonFilter = code || 'all';
    $('speakingLessonFilter').value = state.speakingLessonFilter;
    $('speakingFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.toggle('active', x.dataset.sf === 'all'));
    renderSpeakingTab();
    switchTab('speaking');
  });
  $('btnVocabHideKr').addEventListener('click', (e) => { $('sbVocabGrid').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnVocabHideAr').addEventListener('click', (e) => { $('sbVocabGrid').classList.toggle('hide-ar'); e.target.classList.toggle('active'); });
  $('btnSbHideKr').addEventListener('click', (e) => { $('sbTextsBox').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnSbHideAr').addEventListener('click', (e) => { $('sbTextsBox').classList.toggle('hide-ar'); e.target.classList.toggle('active'); });
  $('btnSbOnlyHard').addEventListener('click', (e) => { $('sbTextsBox').classList.toggle('only-wrong'); e.target.classList.toggle('active'); });
  $('btnAddManualLine').addEventListener('click', () => {
    const code = state.selectedSbCode; const kr = $('manualLineKr').value.trim(); const ar = $('manualLineAr').value.trim();
    if (!code || !kr) return showToast('اكتب الجملة الكوري الأول');
    if (!state.hub.lessonTexts) state.hub.lessonTexts = {};
    if (!state.hub.lessonTexts[code]) state.hub.lessonTexts[code] = { lines: [] };
    state.hub.lessonTexts[code].lines.push({ speaker: '', kr, ar });
    $('manualLineKr').value = ''; $('manualLineAr').value = '';
    saveHubCloud(true); renderSbLessonView(); showToast('✅ تمت الإضافة والحفظ');
  });

  // Workbook
  $('wbMainSubTabs').querySelectorAll('.subtab-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.activeWbSub = b.dataset.wbt;
      $('wbMainSubTabs').querySelectorAll('.subtab-btn').forEach((x) => x.classList.toggle('active', x === b));
      $('wbSubExercises').classList.toggle('hidden', state.activeWbSub !== 'exercises');
      $('wbSubListening').classList.toggle('hidden', state.activeWbSub !== 'listening');
      $('wbSubQuiz').classList.toggle('hidden', state.activeWbSub !== 'quiz');
    });
  });
  $('wbLessonSelect').addEventListener('change', renderWbExercises);
  $('btnWbRevealAll').addEventListener('click', (e) => {
    state.wbRevealAll = !state.wbRevealAll;
    e.target.textContent = state.wbRevealAll ? '🙈 إخفاء كل الإجابات' : '👁 إظهار كل الإجابات';
    renderWbExercises();
  });
  $('wbListenChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('wbListenChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.wbListenRev = c.dataset.wl; renderWbListening();
    });
  });
  $('btnWbListHideKr').addEventListener('click', (e) => { $('wbListeningBox').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnWbListHideAr').addEventListener('click', (e) => { $('wbListeningBox').classList.toggle('hide-ar'); e.target.classList.toggle('active'); });

  // Quiz
  $('reviewBlockChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('reviewBlockChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.activeReviewBlock = c.dataset.rb; renderQuizSetup();
    });
  });
  $('btnStartBankQuiz').addEventListener('click', () => {
    const b = state.activeReviewBlock;
    const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
    startQuiz(getQuestionsForBlock(b), blockObj ? blockObj.title : 'اختبار النقاط الصعبة');
  });
  $('btnGenerateAiQuiz').addEventListener('click', async () => {
    const b = state.activeReviewBlock;
    const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
    const scopeLabel = blockObj ? `${blockObj.title} (${blockObj.subtitle})` : 'Weak points across SNU Korean+ 2B';
    const weakBits = [];
    const stMap = state.hub.grammarStatus || {};
    window.SNU2B_DATA.grammar.forEach((g) => { if (stMap[g.id] === 'hard' || (blockObj && g.reviewId === b)) weakBits.push(`${g.lessonId}: ${g.pattern}`); });
    state.lessons.forEach((l) => (l.sentences || []).forEach((s) => { if (s.wrong) weakBits.push('Missed dictation: ' + s.kr); }));
    $('btnGenerateAiQuiz').disabled = true; $('aiQuizLoading').classList.remove('hidden');
    try {
      const res = await apiPost({ action: 'app_generate_quiz', scopeLabel, focusSummary: weakBits.slice(0, 18).join('\n') });
      startQuiz(res.questions, '✨ اختبار AI — ' + (blockObj ? blockObj.title : 'النقاط الصعبة'));
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnGenerateAiQuiz').disabled = false; $('aiQuizLoading').classList.add('hidden'); }
  });
  $('btnNextQuestion').addEventListener('click', () => { const qz = state.activeQuiz; if (qz.idx + 1 < qz.questions.length) { qz.idx++; renderQuizQuestion(); } else finishQuiz(); });
  $('btnExitQuiz').addEventListener('click', () => { $('quizRunnerView').classList.add('hidden'); $('quizSetupView').classList.remove('hidden'); });
  $('btnFinishQuiz').addEventListener('click', () => { $('quizResultView').classList.add('hidden'); $('quizSetupView').classList.remove('hidden'); });

  $('wbTabManual').addEventListener('click', () => { $('wbTabManual').classList.add('active'); $('wbTabPhoto').classList.remove('active'); $('wbManualWrap').classList.remove('hidden'); $('wbPhotoWrap').classList.add('hidden'); });
  $('wbTabPhoto').addEventListener('click', () => { $('wbTabPhoto').classList.add('active'); $('wbTabManual').classList.remove('active'); $('wbPhotoWrap').classList.remove('hidden'); $('wbManualWrap').classList.add('hidden'); });
  $('wbPhotoDrop').addEventListener('click', () => $('wbPhotoInput').click());
  $('wbPhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const { dataUrl, base64 } = await compressImageToBase64(f);
    state.wbPickedBase64 = base64; $('wbPhotoPreview').src = dataUrl; $('wbPhotoPreview').classList.remove('hidden');
  });
  $('btnRunScanWb').addEventListener('click', async () => {
    if (!state.wbPickedBase64) return showToast('📘 صوّر الصفحة الأول');
    const targetBlock = state.activeReviewBlock === 'weak' ? 'rev4' : state.activeReviewBlock;
    $('btnRunScanWb').disabled = true; $('wbScanLoading').classList.remove('hidden');
    try {
      const res = await apiPost({ action: 'app_scan_workbook', reviewId: targetBlock, imageBase64: state.wbPickedBase64, mimeType: 'image/jpeg' });
      const added = (res.questions || []).map((q, i) => ({ id: 'wb_' + Date.now() + '_' + i, reviewId: targetBlock, q: q.q, options: q.options, answerIndex: q.answerIndex || 0, explainAr: q.explainAr || '' }));
      if (!state.hub.customQuestions) state.hub.customQuestions = [];
      state.hub.customQuestions = added.concat(state.hub.customQuestions);
      saveHubCloud(true); state.wbPickedBase64 = ''; $('wbPhotoInput').value = ''; $('wbPhotoPreview').classList.add('hidden');
      renderQuizSetup(); showToast(`✅ تم استيراد ${added.length} سؤال!`);
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnRunScanWb').disabled = false; $('wbScanLoading').classList.add('hidden'); }
  });
  $('btnSavePhrase').addEventListener('click', () => {
    const kr = $('phraseKr').value.trim(); const ar = $('phraseAr').value.trim();
    if (!kr) return showToast('اكتب العبارة الكوري الأول');
    if (!state.hub.phrases) state.hub.phrases = [];
    state.hub.phrases.unshift({ kr, ar, date: todayKstIso() });
    $('phraseKr').value = ''; $('phraseAr').value = '';
    saveHubCloud(true); renderReviewBank(); showToast('⭐ تم حفظ العبارة المهمة في بنك المراجعة');
  });
  $('btnSaveCustomQ').addEventListener('click', () => {
    const q = $('cqPrompt').value.trim();
    const opts = [$('cqOpt0').value.trim(), $('cqOpt1').value.trim(), $('cqOpt2').value.trim(), $('cqOpt3').value.trim()].filter(Boolean);
    if (!q || opts.length < 2) return showToast('اكتب السؤال واختيارين على الأقل');
    const targetBlock = state.activeReviewBlock === 'weak' ? 'rev4' : state.activeReviewBlock;
    if (!state.hub.customQuestions) state.hub.customQuestions = [];
    state.hub.customQuestions.unshift({ id: 'cq_' + Date.now(), reviewId: targetBlock, q, options: opts, answerIndex: 0, explainAr: $('cqExplain').value.trim() });
    ['cqPrompt', 'cqOpt0', 'cqOpt1', 'cqOpt2', 'cqOpt3', 'cqExplain'].forEach((id) => { $(id).value = ''; });
    saveHubCloud(true); renderQuizSetup(); showToast('✅ تم إضافة السؤال لبنك المراجعة');
  });

  // Speaking
  $('speakingFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('speakingFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.speakingFilter = c.dataset.sf; renderSpeakingTab();
    });
  });
  $('speakingLessonFilter').addEventListener('change', (e) => { state.speakingLessonFilter = e.target.value; renderSpeakingTab(); });
  $('speakingSearch').addEventListener('input', renderSpeakingTab);
  $('btnSpeakingHideAns').addEventListener('click', (e) => {
    state.speakingHideAns = !state.speakingHideAns;
    e.target.classList.toggle('active', state.speakingHideAns);
    $('speakingList').classList.toggle('hide-sp-ans', state.speakingHideAns);
  });

  // Grammar
  $('grammarFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('grammarFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.grammarFilter = c.dataset.gf; renderGrammarTab();
    });
  });
  $('grammarSearch').addEventListener('input', renderGrammarTab);

  // Review Bank
  $('bankFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('bankFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.bankFilter = c.dataset.bf; renderReviewBank();
    });
  });
  $('bankSearch').addEventListener('input', renderReviewBank);
  $('btnBankHideKr').addEventListener('click', (e) => { $('reviewBankList').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });

  // Settings & Lock
  $('btnCopyMagicLink').addEventListener('click', async () => {
    const link = `${window.location.origin}${window.location.pathname}#api=${encodeURIComponent(state.apiUrl)}&pin=${encodeURIComponent(state.pin)}`;
    try { await navigator.clipboard.writeText(link); showToast('✅ تم نسخ رابط الدخول السريع'); }
    catch { prompt('انسخ الرابط ده لجهازك التاني:', link); }
  });
  $('btnLogout').addEventListener('click', () => { if (!confirm('تسجيل الخروج من هذا الجهاز؟')) return; localStorage.clear(); location.reload(); });
  $('btnUnlock').addEventListener('click', async () => {
    const api = $('setupApi').value.trim(); const pin = $('setupPin').value.trim();
    $('lockError').textContent = '';
    if (!api || !pin) return ($('lockError').textContent = 'أدخل الرابط والرمز السري.');
    state.apiUrl = api; state.pin = pin;
    $('btnUnlock').disabled = true; $('btnUnlock').textContent = '⏳ جاري التحقق...';
    const ok = await syncFromCloud(true);
    $('btnUnlock').disabled = false; $('btnUnlock').textContent = 'دخول ومزامنة';
    if (ok) { localStorage.setItem('kd_api_url', api); localStorage.setItem('kd_pin', pin); $('lockScreen').classList.add('hidden'); $('appShell').classList.remove('hidden'); showToast('🎉 أهلاً بيك!'); }
    else { $('lockError').textContent = 'الرابط أو الرمز السري غير صحيح.'; }
  });

  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.deferredInstallPrompt = e; $('installBanner').classList.remove('hidden'); $('btnInstallSettings').classList.remove('hidden'); });
  const triggerInstall = async () => { if (!state.deferredInstallPrompt) return; state.deferredInstallPrompt.prompt(); await state.deferredInstallPrompt.userChoice; state.deferredInstallPrompt = null; $('installBanner').classList.add('hidden'); };
  $('btnInstallApp').addEventListener('click', triggerInstall);
  $('btnInstallSettings').addEventListener('click', triggerInstall);
}

async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  checkMagicHash();
  initWrongChips();
  $('addDate').value = todayKstIso();
  populateSelects();
  updateDriveLinks();
  bindEvents();

  if (state.apiUrl && state.pin) {
    $('appShell').classList.remove('hidden');
    renderAll();
    const ok = await syncFromCloud(true);
    if (!ok && !state.lessons.length) {
      $('appShell').classList.add('hidden');
      $('setupApi').value = state.apiUrl;
      $('lockScreen').classList.remove('hidden');
    }
  } else {
    $('lockScreen').classList.remove('hidden');
  }
}

boot();
