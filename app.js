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
  // Grammar
  grammarFilter: 'all',
  openGrammarIds: new Set(['g10-1-1']),
  // Texts
  selectedTextLessonId: null,
  txtScanMode: 'photo',
  txtPickedBase64: '',
  // Quiz & Workbook
  activeReviewBlock: 'rev4',
  wbPickedBase64: '',
  activeQuiz: null,
  // Review Bank
  bankFilter: 'all',
  // PWA Install
  deferredInstallPrompt: null,
};

const $ = (id) => document.getElementById(id);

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
        canvas.width = w;
        canvas.height = h;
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
    try {
      await apiPost({ action: 'app_save_hub', hub: state.hub });
    } catch (e) {
      showToast('⚠️ تعذّر حفظ التغيير سحابيًا: ' + e.message);
    }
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
    populateCurriculumSelect();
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

// ==================== MASTER RENDER ====================

function renderAll() {
  renderDictationTab();
  renderGrammarTab();
  renderTextsDirectory();
  if (state.selectedTextLessonId) renderTextLessonDetail();
  renderQuizSetup();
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

  const filtered = lessons.filter((l) => {
    if (!q) return true;
    const hay = [l.unit, l.lesson, l.date, ...(l.sentences || []).map((s) => s.kr + ' ' + s.ar)].join(' ').toLowerCase();
    return hay.includes(q);
  });

  if (!filtered.length) {
    $('lessonsList').innerHTML = '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش دروس مطابقة</div>';
    return;
  }

  $('lessonsList').innerHTML = filtered.map((l) => {
    const tot = (l.sentences || []).length;
    const wr = (l.sentences || []).filter((s) => s.wrong).length;
    const sc = tot - wr;
    const low = tot > 0 && sc / tot <= 0.5;
    return `<div class="lesson-card" data-slug="${escapeHtml(l.slug)}">
      <div style="min-width:0;">
        <div class="lesson-title">${escapeHtml(l.lesson)}</div>
        <div class="lesson-sub">${escapeHtml(l.unit)} • ${fmtDate(l.date)} • أخطاء: ${wr}</div>
      </div>
      <div class="score-badge ${low ? 'low' : ''}">${sc} / ${tot}</div>
    </div>`;
  }).join('');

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
  $('btnDetailHideKr').classList.remove('active');
  $('btnDetailHideAr').classList.remove('active');
  $('btnDetailOnlyWrong').classList.remove('active');
  renderLessonDetail();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLessonDetail() {
  const l = state.selectedLesson;
  const tot = (l.sentences || []).length;
  const wr = (l.sentences || []).filter((s) => s.wrong).length;
  const sc = tot - wr;
  const low = tot > 0 && sc / tot <= 0.5;

  $('detailHeaderCard').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
      <div>
        <div style="font-size:12px; color:var(--muted); font-weight:700;">${escapeHtml(l.unit)} • ${fmtDate(l.date)}</div>
        <div style="font-family:'Noto Sans KR',sans-serif; font-size:15.5px; font-weight:800; margin-top:3px; direction:ltr; text-align:right;">${escapeHtml(l.lesson)}</div>
      </div>
      <div class="score-badge ${low ? 'low' : ''}">${sc} / ${tot}</div>
    </div>
  `;

  $('detailSentences').innerHTML = (l.sentences || []).map((s, idx) => `
    <div class="sentence-item ${s.wrong ? 'wrong' : ''}" data-idx="${idx}">
      <div class="sent-num">${s.num}</div>
      <div class="sent-body">
        <div class="sent-kr">${escapeHtml(s.kr)}</div>
        <div class="sent-ar">${escapeHtml(s.ar)}</div>
      </div>
    </div>
  `).join('');

  $('detailSentences').querySelectorAll('.sent-num').forEach((numEl) => {
    numEl.addEventListener('click', () => {
      const idx = Number(numEl.parentElement.dataset.idx);
      l.sentences[idx].wrong = !l.sentences[idx].wrong;
      $('btnSaveDetail').classList.remove('hidden');
      renderLessonDetail();
    });
  });

  $('detailSentences').querySelectorAll('.sent-kr, .sent-ar').forEach((el) => {
    el.addEventListener('click', () => el.classList.toggle('revealed'));
  });

  $('detailTips').innerHTML = renderTipsHtml(l.tips);
}

function populateCurriculumSelect() {
  const sel = $('addLessonCode');
  const keys = Object.keys(state.curriculum);
  sel.innerHTML = keys.map((k) => `<option value="${k}">${escapeHtml(state.curriculum[k].lesson)}</option>`).join('');
  if (state.lessons.length) {
    const m = (state.lessons[0].lesson || '').match(/^([0-9]+-[0-9]+)/);
    const idx = m ? keys.indexOf(m[1]) : -1;
    if (idx >= 0 && idx + 1 < keys.length) sel.value = keys[idx + 1];
    else if (idx >= 0) sel.value = keys[idx];
  }
}

function initWrongChips() {
  const box = $('wrongChips');
  box.innerHTML = Array.from({ length: 10 }, (_, i) => i + 1)
    .map((n) => `<button type="button" class="num-chip" data-n="${n}">${n}</button>`)
    .join('');

  box.querySelectorAll('.num-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = Number(btn.dataset.n);
      $('chkPerfectScore').checked = false;
      if (state.wrongChipSet.has(n)) {
        state.wrongChipSet.delete(n);
        btn.classList.remove('wrong');
      } else {
        state.wrongChipSet.add(n);
        btn.classList.add('wrong');
      }
    });
  });

  $('chkPerfectScore').addEventListener('change', (e) => {
    if (e.target.checked) {
      state.wrongChipSet.clear();
      box.querySelectorAll('.num-chip').forEach((b) => b.classList.remove('wrong'));
    }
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
      <div class="sent-body">
        <div class="sent-kr">${escapeHtml(s.kr)}</div>
        <div class="sent-ar">${escapeHtml(s.ar)}</div>
      </div>
    </div>
  `).join('');

  $('previewSentences').querySelectorAll('.sent-num').forEach((numEl) => {
    numEl.addEventListener('click', () => {
      const idx = Number(numEl.parentElement.dataset.idx);
      l.sentences[idx].wrong = !l.sentences[idx].wrong;
      renderDraftPreview();
    });
  });

  $('previewTips').innerHTML = renderTipsHtml(l.tips);
  $('ocrPreviewBox').classList.remove('hidden');
}

// ==================== TAB 2: GRAMMAR (35 POINTS) ====================

function renderGrammarTab() {
  const all = window.SNU2B_DATA.grammar;
  const stMap = state.hub.grammarStatus || {};
  const notesMap = state.hub.grammarNotes || {};
  const q = ($('grammarSearch').value || '').trim().toLowerCase();

  let okCnt = 0, hardCnt = 0;
  all.forEach((g) => {
    if (stMap[g.id] === 'ok') okCnt++;
    if (stMap[g.id] === 'hard') hardCnt++;
  });
  $('grammarStatsSub').textContent = `35 قاعدة كاملة • 🟢 فاهمها: ${okCnt} • 🔴 محتاجة مراجعة: ${hardCnt}`;

  const filtered = all.filter((g) => {
    const st = stMap[g.id] || '';
    if (state.grammarFilter === 'hard' && st !== 'hard') return false;
    if (state.grammarFilter === 'review' && st !== 'review') return false;
    if (['rev4', 'rev5', 'rev6'].includes(state.grammarFilter) && g.reviewId !== state.grammarFilter) return false;
    if (q) {
      const hay = `${g.lessonId} ${g.pattern} ${g.title} ${g.explainAr} ${g.tipAr} ${notesMap[g.id] || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    $('grammarList').innerHTML = '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش قواعد في الفلتر ده حاليًا</div>';
    return;
  }

  $('grammarList').innerHTML = filtered.map((g) => {
    const st = stMap[g.id] || '';
    const isOpen = state.openGrammarIds.has(g.id);
    const badge = st === 'ok' ? '🟢' : st === 'hard' ? '🔴' : st === 'review' ? '🟡' : '⚪';
    const noteVal = notesMap[g.id] || '';

    return `<div class="grammar-card ${st ? 'status-' + st : ''}" data-gid="${g.id}">
      <div class="grammar-head">
        <div class="grammar-head-left">
          <div><span class="grammar-tag">${g.lessonId}</span><span class="grammar-pattern">${escapeHtml(g.pattern)}</span></div>
          <div class="grammar-ar-title">${escapeHtml(g.title)}</div>
        </div>
        <div style="font-size:17px; flex-shrink:0;">${badge} ${isOpen ? '▴' : '▾'}</div>
      </div>
      <div class="grammar-body ${isOpen ? '' : 'hidden'}">
        <div class="status-bar">
          <button type="button" class="st-btn ok ${st === 'ok' ? 'active' : ''}" data-st="ok">🟢 فاهمها</button>
          <button type="button" class="st-btn review ${st === 'review' ? 'active' : ''}" data-st="review">🟡 نص نص</button>
          <button type="button" class="st-btn hard ${st === 'hard' ? 'active' : ''}" data-st="hard">🔴 محتاجة مراجعة</button>
        </div>
        <div class="g-explain">${formatBidiAr(g.explainAr)}</div>
        <table class="g-table">
          ${g.forms.map((row) => `<tr><td>${formatBidiAr(row[0])}</td><td>${escapeHtml(row[1])}</td></tr>`).join('')}
        </table>
        <div class="g-examples">
          ${g.examples.map((ex) => `<div class="g-ex"><div class="g-ex-kr">${escapeHtml(ex.kr)}</div><div class="g-ex-ar">${escapeHtml(ex.ar)}</div></div>`).join('')}
        </div>
        ${g.tipAr ? `<div class="g-tip">💡 <strong>خلي بالك:</strong> ${formatBidiAr(g.tipAr)}</div>` : ''}
        <label class="field-label" style="margin-top:4px;">📝 ملاحظاتك أو أمثلة إضافية (بتتحفظ أوتوماتيك):</label>
        <textarea class="input g-note-input" rows="2" placeholder="اكتب ملاحظة أو جملة تساعدك تفتكر القاعدة...">${escapeHtml(noteVal)}</textarea>
      </div>
    </div>`;
  }).join('');

  $('grammarList').querySelectorAll('.grammar-card').forEach((card) => {
    const gid = card.dataset.gid;
    card.querySelector('.grammar-head').addEventListener('click', () => {
      if (state.openGrammarIds.has(gid)) state.openGrammarIds.delete(gid);
      else state.openGrammarIds.add(gid);
      renderGrammarTab();
    });
    card.querySelectorAll('.st-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = btn.dataset.st;
        if (!state.hub.grammarStatus) state.hub.grammarStatus = {};
        state.hub.grammarStatus[gid] = state.hub.grammarStatus[gid] === next ? '' : next;
        saveHubCloud();
        renderGrammarTab();
        renderReviewBank();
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

// ==================== TAB 3: LESSON TEXTS ====================

function renderTextsDirectory() {
  const keys = Object.keys(state.curriculum);
  const byUnit = {};
  keys.forEach((k) => {
    const u = state.curriculum[k].unit;
    if (!byUnit[u]) byUnit[u] = [];
    byUnit[u].push({ code: k, lesson: state.curriculum[k].lesson });
  });

  const textsMap = state.hub.lessonTexts || {};
  $('textsLessonDirectory').innerHTML = Object.keys(byUnit).map((unit) => {
    const cards = byUnit[unit].map((item) => {
      const entry = textsMap[item.code];
      const lineCount = entry && entry.lines ? entry.lines.length : 0;
      const hardCount = entry && entry.lines ? entry.lines.filter((x) => x.flag === 'hard').length : 0;
      const badge = lineCount
        ? `<div class="score-badge ${hardCount ? 'low' : ''}">${lineCount} جملة${hardCount ? ' • 🔴' + hardCount : ''}</div>`
        : `<div class="score-badge amber">➕ أضف النص</div>`;
      return `<div class="lesson-card" data-lcode="${item.code}">
        <div style="min-width:0;">
          <div class="lesson-title">${escapeHtml(item.lesson)}</div>
          <div class="lesson-sub">${lineCount ? 'اضغط للمذاكرة وتحديد الجمل الصعبة' : 'صوّر نص الدرس من كتاب الطالب مرة واحدة'}</div>
        </div>
        ${badge}
      </div>`;
    }).join('');
    return `<div class="unit-header">${escapeHtml(unit)}</div>${cards}`;
  }).join('');

  $('textsLessonDirectory').querySelectorAll('.lesson-card').forEach((card) => {
    card.addEventListener('click', () => openTextLesson(card.dataset.lcode));
  });
}

function openTextLesson(code) {
  state.selectedTextLessonId = code;
  $('textsIndexView').classList.add('hidden');
  $('textLessonDetailView').classList.remove('hidden');
  $('scanTextCard').classList.add('hidden');
  $('textLinesBox').className = '';
  $('btnTextHideKr').classList.remove('active');
  $('btnTextHideAr').classList.remove('active');
  $('btnTextOnlyHard').classList.remove('active');
  renderTextLessonDetail();
  window.scrollTo({ top: 0 });
}

function renderTextLessonDetail() {
  const code = state.selectedTextLessonId;
  if (!code) return;
  const info = state.curriculum[code] || { unit: '', lesson: code };
  const entry = (state.hub.lessonTexts && state.hub.lessonTexts[code]) || { title: info.lesson, lines: [], expressions: [] };

  $('textDetailHeader').innerHTML = `
    <div style="font-size:12px; color:var(--muted); font-weight:700;">${escapeHtml(info.unit)}</div>
    <div style="font-family:'Noto Sans KR',sans-serif; font-size:15.5px; font-weight:800; margin-top:3px; direction:ltr; text-align:right;">${escapeHtml(info.lesson)}</div>
  `;

  if (!entry.lines || !entry.lines.length) {
    $('textLinesBox').innerHTML = '<div class="panel-card" style="text-align:center; color:var(--muted);">لسه ما ضفتش نص للدرس ده — اضغط <strong>«📸 استيراد نص من الكتاب»</strong> فوق أو أضف جملة تحت!</div>';
  } else {
    $('textLinesBox').innerHTML = entry.lines.map((ln, idx) => {
      const fl = ln.flag || 'normal';
      const icon = fl === 'hard' ? '🔴' : fl === 'review' ? '🟡' : fl === 'ok' ? '🟢' : String(idx + 1);
      return `<div class="sentence-item flag-${fl}" data-lidx="${idx}">
        <div class="sent-num">${icon}</div>
        <div class="sent-body">
          <div class="sent-kr">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.kr)}</div>
          <div class="sent-ar">${escapeHtml(ln.ar)}</div>
        </div>
      </div>`;
    }).join('');

    $('textLinesBox').querySelectorAll('.sent-num').forEach((numEl) => {
      numEl.addEventListener('click', () => {
        const idx = Number(numEl.parentElement.dataset.lidx);
        const order = ['normal', 'hard', 'review', 'ok'];
        const cur = entry.lines[idx].flag || 'normal';
        entry.lines[idx].flag = order[(order.indexOf(cur) + 1) % order.length];
        if (!state.hub.lessonTexts) state.hub.lessonTexts = {};
        state.hub.lessonTexts[code] = entry;
        saveHubCloud();
        renderTextLessonDetail();
        renderTextsDirectory();
        renderReviewBank();
      });
    });

    $('textLinesBox').querySelectorAll('.sent-kr, .sent-ar').forEach((el) => {
      el.addEventListener('click', () => el.classList.toggle('revealed'));
    });
  }

  if (entry.expressions && entry.expressions.length) {
    $('textExprBox').innerHTML = `<div class="panel-card" style="margin-top:10px;">
      <h2>🔑 أهم التعبيرات في الدرس</h2>
      <div>${entry.expressions.map((ex) => `<span class="expr-chip"><b>${escapeHtml(ex.kr)}</b> <span>${escapeHtml(ex.ar)}</span></span>`).join('')}</div>
    </div>`;
  } else {
    $('textExprBox').innerHTML = '';
  }
}

// ==================== TAB 4: 3-UNIT REVIEW & QUIZ ====================

function getQuestionsForBlock(blockId) {
  const starters = window.SNU2B_DATA.starterQuestions || [];
  const custom = state.hub.customQuestions || [];
  const all = [...custom, ...starters];
  if (blockId === 'weak') {
    const wrongIds = new Set(state.hub.wrongQuestionIds || []);
    const weakQs = all.filter((q) => wrongIds.has(q.id));
    return weakQs.length ? weakQs : all.slice(0, 8);
  }
  return all.filter((q) => q.reviewId === blockId);
}

function renderQuizSetup() {
  const b = state.activeReviewBlock;
  const qs = getQuestionsForBlock(b);
  const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
  $('reviewBlockMeta').textContent = blockObj
    ? `${blockObj.title} — ${blockObj.subtitle} • متاح حاليًا ${qs.length} سؤال للمراجعة`
    : `مراجعة الأسئلة الصعبة واللي غلطت فيها (${qs.length} سؤال)`;

  // Important Phrases
  const phrases = state.hub.phrases || [];
  $('phrasesCount').textContent = phrases.length;
  if (!phrases.length) {
    $('phrasesList').innerHTML = '<div style="font-size:13px; color:var(--muted);">لسه ما ضفتش عبارات — تقدر تضيف أي عبارة مهمة من فوق!</div>';
  } else {
    $('phrasesList').innerHTML = phrases.map((p, idx) => `
      <div class="sentence-item flag-review">
        <div class="sent-num" data-delp="${idx}" title="حذف">⭐</div>
        <div class="sent-body">
          <div class="sent-kr">${escapeHtml(p.kr)}</div>
          <div class="sent-ar">${escapeHtml(p.ar)}</div>
        </div>
      </div>
    `).join('');
  }

  // Quiz History
  const hist = state.hub.quizHistory || [];
  if (!hist.length) {
    $('quizHistoryList').innerHTML = '<div style="font-size:13px; color:var(--muted);">لسه ما امتحنتش نفسك — جرّب ابدأ أول اختبار فوق!</div>';
  } else {
    $('quizHistoryList').innerHTML = hist.slice(0, 8).map((h) => `
      <div class="lesson-card" style="cursor:default; margin-bottom:7px;">
        <div>
          <div style="font-weight:800; font-size:13.5px;">${escapeHtml(h.label)}</div>
          <div class="lesson-sub">${fmtDate(h.date)}</div>
        </div>
        <div class="score-badge ${h.score / h.total <= 0.5 ? 'low' : ''}">${h.score} / ${h.total}</div>
      </div>
    `).join('');
  }
}

function startQuiz(questions, label) {
  if (!questions || !questions.length) {
    showToast('مفيش أسئلة في القسم ده — اضغط «✨ امتحان جديد بـ AI» أو أضف أسئلة!');
    return;
  }
  // Shuffle options per question so answers aren't always option 0!
  const prepared = questions.map((q) => {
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
  $('quizProgressFill').style.width = `${Math.round(((qz.idx) / qz.questions.length) * 100)}%`;
  $('quizQuestionText').innerHTML = formatBidiAr(item.q);
  $('quizExplainBox').classList.add('hidden');
  $('btnNextQuestion').classList.add('hidden');

  $('quizOptionsBox').innerHTML = item.options
    .map((opt, i) => `<button type="button" class="quiz-opt" data-oi="${i}">${escapeHtml(opt)}</button>`)
    .join('');

  $('quizOptionsBox').querySelectorAll('.quiz-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (qz.answered) return;
      qz.answered = true;
      const chosen = Number(btn.dataset.oi);
      const isRight = chosen === item.answerIndex;
      if (isRight) {
        qz.score++;
        btn.classList.add('correct');
        // Remove from wrongQuestionIds if mastered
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
  $('quizResultMsg').textContent = pct >= 80
    ? 'ممتاز جدًا! مستواك في الجزء ده عالي!'
    : 'كويس جدًا — الأسئلة اللي غلطت فيها اتحفظتلك تلقائيًا للمراجعة!';

  if (!state.hub.quizHistory) state.hub.quizHistory = [];
  state.hub.quizHistory.unshift({ label: qz.label, score: qz.score, total: qz.questions.length, date: todayKstIso() });
  state.hub.quizHistory = state.hub.quizHistory.slice(0, 25);
  saveHubCloud(true);
  renderQuizSetup();
}

// ==================== TAB 5: UNIFIED WEAK-SPOTS REVIEW BANK ====================

function renderReviewBank() {
  const q = ($('bankSearch').value || '').trim().toLowerCase();
  const f = state.bankFilter;
  const items = [];

  // 1. Wrong dictation sentences
  if (f === 'all' || f === 'dictation') {
    state.lessons.forEach((l) => {
      (l.sentences || []).forEach((s) => {
        if (s.wrong) {
          items.push({ type: '✍️ إملاء', kr: s.kr, ar: s.ar, src: `${fmtDate(l.date)} — ${l.lesson} (#${s.num})` });
        }
      });
    });
  }

  // 2. Hard / Review grammar points
  if (f === 'all' || f === 'grammar') {
    const stMap = state.hub.grammarStatus || {};
    window.SNU2B_DATA.grammar.forEach((g) => {
      if (stMap[g.id] === 'hard' || stMap[g.id] === 'review') {
        items.push({
          type: stMap[g.id] === 'hard' ? '📐 قاعدة صعبة' : '📐 قاعدة نص نص',
          kr: `${g.pattern} (${g.lessonId})`,
          ar: `${g.title} — ${g.tipAr || g.explainAr}`,
          src: `القواعد • ${g.lessonId}`,
          isAmber: stMap[g.id] === 'review',
        });
      }
    });
  }

  // 3. Hard / Review lesson text lines
  if (f === 'all' || f === 'texts') {
    const textsMap = state.hub.lessonTexts || {};
    Object.keys(textsMap).forEach((code) => {
      const entry = textsMap[code];
      (entry.lines || []).forEach((ln) => {
        if (ln.flag === 'hard' || ln.flag === 'review') {
          items.push({
            type: ln.flag === 'hard' ? '📖 نص صعب' : '📖 نص للمراجعة',
            kr: ln.kr,
            ar: ln.ar,
            src: `النصوص • ${code}`,
            isAmber: ln.flag === 'review',
          });
        }
      });
    });
  }

  // 4. Important phrases
  if (f === 'all' || f === 'phrases') {
    (state.hub.phrases || []).forEach((p) => {
      items.push({ type: '⭐ عبارة مهمة', kr: p.kr, ar: p.ar, src: 'عباراتك المهمة', isAmber: true });
    });
  }

  const filtered = items.filter((it) => !q || `${it.kr} ${it.ar} ${it.src} ${it.type}`.toLowerCase().includes(q));
  $('reviewBankSub').textContent = `إجمالي النقاط في بنك المراجعة: ${items.length} نقطة`;

  if (!filtered.length) {
    $('reviewBankList').innerHTML = '<div class="panel-card" style="text-align:center; color:var(--green); font-weight:700;">ممتاز! مفيش نقاط صعبة في القسم ده حاليًا 🎉</div>';
    return;
  }

  $('reviewBankList').innerHTML = filtered.map((it, idx) => `
    <div class="sentence-item ${it.isAmber ? 'flag-review' : 'flag-hard'}">
      <div class="sent-num">${idx + 1}</div>
      <div class="sent-body">
        <div class="sent-kr">${escapeHtml(it.kr)}</div>
        <div class="sent-ar">${formatBidiAr(it.ar)}</div>
        <div class="sent-src">${escapeHtml(it.type)} • ${escapeHtml(it.src)}</div>
      </div>
    </div>
  `).join('');

  $('reviewBankList').querySelectorAll('.sent-kr').forEach((el) => {
    el.addEventListener('click', () => el.classList.toggle('revealed'));
  });
}

// ==================== NAVIGATION & EVENTS ====================

function switchTab(tab) {
  state.activeTab = tab;
  ['viewDictation', 'viewDetail', 'viewAddDictation', 'viewGrammar', 'viewTexts', 'viewQuiz', 'viewReviewBank', 'viewSettings']
    .forEach((id) => $(id).classList.add('hidden'));

  if (tab === 'dictation') $('viewDictation').classList.remove('hidden');
  else if (tab === 'grammar') $('viewGrammar').classList.remove('hidden');
  else if (tab === 'texts') {
    $('viewTexts').classList.remove('hidden');
    $('textsIndexView').classList.remove('hidden');
    $('textLessonDetailView').classList.add('hidden');
  }
  else if (tab === 'quiz') $('viewQuiz').classList.remove('hidden');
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

  // Dictation events
  $('lessonSearch').addEventListener('input', renderDictationTab);
  $('btnOpenAddDictation').addEventListener('click', () => {
    $('viewDictation').classList.add('hidden');
    $('viewAddDictation').classList.remove('hidden');
    window.scrollTo({ top: 0 });
  });
  $('btnBackFromAdd').addEventListener('click', () => switchTab('dictation'));
  $('btnBackLessons').addEventListener('click', () => switchTab('dictation'));

  $('btnDetailHideKr').addEventListener('click', (e) => { $('detailSentences').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnDetailHideAr').addEventListener('click', (e) => { $('detailSentences').classList.toggle('hide-ar'); e.target.classList.toggle('active'); });
  $('btnDetailOnlyWrong').addEventListener('click', (e) => { $('detailSentences').classList.toggle('only-wrong'); e.target.classList.toggle('active'); });

  $('btnSaveDetail').addEventListener('click', async () => {
    const btn = $('btnSaveDetail');
    btn.disabled = true; btn.textContent = '⏳...';
    try {
      const res = await apiPost({ action: 'app_save_lesson', lesson: state.selectedLesson, originalSlug: state.selectedLesson.slug, regenerateTips: true });
      state.lessons = res.lessons || state.lessons;
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      const refreshed = state.lessons.find((x) => x.slug === state.selectedLesson.slug);
      if (refreshed) state.selectedLesson = JSON.parse(JSON.stringify(refreshed));
      btn.classList.add('hidden');
      renderLessonDetail();
      renderAll();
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
      renderAll();
      switchTab('dictation');
      showToast('🗑 تم الحذف وتحديث التقرير');
    } catch (err) { showToast('⚠️ ' + err.message); }
  });

  // Add Dictation photo/text
  $('modePhotoBtn').addEventListener('click', () => {
    state.addMode = 'photo';
    $('modePhotoBtn').classList.add('active'); $('modeTextBtn').classList.remove('active');
    $('photoInputWrap').classList.remove('hidden'); $('textInputWrap').classList.add('hidden');
  });
  $('modeTextBtn').addEventListener('click', () => {
    state.addMode = 'text';
    $('modeTextBtn').classList.add('active'); $('modePhotoBtn').classList.remove('active');
    $('textInputWrap').classList.remove('hidden'); $('photoInputWrap').classList.add('hidden');
  });
  $('photoDrop').addEventListener('click', () => $('photoFileInput').click());
  $('photoFileInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const { dataUrl, base64 } = await compressImageToBase64(file);
    state.pickedImageBase64 = base64;
    $('photoPreview').src = dataUrl;
    $('photoPreview').classList.remove('hidden');
  });

  $('btnRunOcr').addEventListener('click', async () => {
    if (state.addMode === 'photo' && !state.pickedImageBase64) return showToast('📸 اختار أو صوّر ورقة الجمل الأول');
    if (state.addMode === 'text' && !$('rawKoreanInput').value.trim()) return showToast('📝 الصق الجمل الكوري الأول');
    $('btnRunOcr').disabled = true; $('ocrLoading').classList.remove('hidden'); $('ocrPreviewBox').classList.add('hidden');
    try {
      const payload = {
        action: 'app_ocr',
        lessonId: $('addLessonCode').value,
        date: $('addDate').value || todayKstIso(),
        wrongNums: Array.from(state.wrongChipSet),
        explicitPerfect: $('chkPerfectScore').checked,
      };
      if (state.addMode === 'photo') { payload.imageBase64 = state.pickedImageBase64; payload.mimeType = 'image/jpeg'; }
      else { payload.rawText = $('rawKoreanInput').value.trim(); }
      const res = await apiPost(payload);
      state.draftLesson = res.lesson;
      renderDraftPreview();
      showToast('✅ تم قراءة الجمل! راجعها واضغط حفظ');
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnRunOcr').disabled = false; $('ocrLoading').classList.add('hidden'); }
  });

  $('btnConfirmSave').addEventListener('click', async () => {
    if (!state.draftLesson) return;
    const btn = $('btnConfirmSave');
    btn.disabled = true; btn.textContent = '⏳ جاري الحفظ وتحديث Google Drive...';
    try {
      const res = await apiPost({ action: 'app_save_lesson', lesson: state.draftLesson, regenerateTips: true });
      state.lessons = res.lessons || state.lessons;
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      state.draftLesson = null; state.pickedImageBase64 = ''; state.wrongChipSet.clear();
      $('photoFileInput').value = ''; $('photoPreview').classList.add('hidden'); $('rawKoreanInput').value = '';
      $('chkPerfectScore').checked = false;
      $('wrongChips').querySelectorAll('.num-chip').forEach((b) => b.classList.remove('wrong'));
      $('ocrPreviewBox').classList.add('hidden');
      populateCurriculumSelect();
      renderAll();
      switchTab('dictation');
      showToast('🎉 تم الحفظ وتحديث الـ PDF على Drive وتيليجرام!', 4000);
    } catch (err) { showToast('⚠️ ' + err.message); }
    finally { btn.disabled = false; btn.textContent = '💾 حفظ وتحديث Google Drive والـ PDF المجمّع'; }
  });

  // Grammar filters & search
  $('grammarFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('grammarFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      state.grammarFilter = c.dataset.gf;
      renderGrammarTab();
    });
  });
  $('grammarSearch').addEventListener('input', renderGrammarTab);

  // Texts tab events
  $('btnBackTexts').addEventListener('click', () => {
    state.selectedTextLessonId = null;
    $('textLessonDetailView').classList.add('hidden');
    $('textsIndexView').classList.remove('hidden');
  });
  $('btnToggleScanText').addEventListener('click', () => $('scanTextCard').classList.toggle('hidden'));
  $('txtModePhoto').addEventListener('click', () => {
    state.txtScanMode = 'photo';
    $('txtModePhoto').classList.add('active'); $('txtModePaste').classList.remove('active');
    $('txtPhotoWrap').classList.remove('hidden'); $('txtPasteWrap').classList.add('hidden');
  });
  $('txtModePaste').addEventListener('click', () => {
    state.txtScanMode = 'paste';
    $('txtModePaste').classList.add('active'); $('txtModePhoto').classList.remove('active');
    $('txtPasteWrap').classList.remove('hidden'); $('txtPhotoWrap').classList.add('hidden');
  });
  $('txtPhotoDrop').addEventListener('click', () => $('txtPhotoInput').click());
  $('txtPhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const { dataUrl, base64 } = await compressImageToBase64(f);
    state.txtPickedBase64 = base64;
    $('txtPhotoPreview').src = dataUrl;
    $('txtPhotoPreview').classList.remove('hidden');
  });

  $('btnRunScanText').addEventListener('click', async () => {
    const code = state.selectedTextLessonId;
    if (!code) return;
    if (state.txtScanMode === 'photo' && !state.txtPickedBase64) return showToast('📸 صوّر صفحة النص الأول');
    if (state.txtScanMode === 'paste' && !$('txtPasteInput').value.trim()) return showToast('📝 الصق النص الأول');
    $('btnRunScanText').disabled = true; $('scanTextLoading').classList.remove('hidden');
    try {
      const payload = { action: 'app_scan_text', lessonId: code };
      if (state.txtScanMode === 'photo') { payload.imageBase64 = state.txtPickedBase64; payload.mimeType = 'image/jpeg'; }
      else { payload.rawText = $('txtPasteInput').value.trim(); }
      const res = await apiPost(payload);
      const td = res.textData || { lines: [], expressions: [] };
      const newLines = (td.lines || []).map((ln) => ({ speaker: ln.speaker || '', kr: ln.kr || '', ar: ln.ar || '', flag: 'normal' }));
      if (!state.hub.lessonTexts) state.hub.lessonTexts = {};
      const existing = state.hub.lessonTexts[code] || { title: td.title || code, lines: [], expressions: [] };
      existing.lines = existing.lines.concat(newLines);
      existing.expressions = (existing.expressions || []).concat(td.expressions || []);
      state.hub.lessonTexts[code] = existing;
      saveHubCloud(true);
      state.txtPickedBase64 = ''; $('txtPhotoInput').value = ''; $('txtPhotoPreview').classList.add('hidden'); $('txtPasteInput').value = '';
      $('scanTextCard').classList.add('hidden');
      renderTextLessonDetail();
      renderTextsDirectory();
      showToast(`✅ تم استيراد ${newLines.length} جملة وترجمتها بالمصري!`);
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnRunScanText').disabled = false; $('scanTextLoading').classList.add('hidden'); }
  });

  $('btnAddManualLine').addEventListener('click', () => {
    const code = state.selectedTextLessonId;
    const kr = $('manualLineKr').value.trim();
    const ar = $('manualLineAr').value.trim();
    if (!code || !kr) return showToast('اكتب الجملة الكوري الأول');
    if (!state.hub.lessonTexts) state.hub.lessonTexts = {};
    if (!state.hub.lessonTexts[code]) state.hub.lessonTexts[code] = { title: code, lines: [], expressions: [] };
    state.hub.lessonTexts[code].lines.push({ speaker: '', kr, ar, flag: 'normal' });
    $('manualLineKr').value = ''; $('manualLineAr').value = '';
    saveHubCloud(true);
    renderTextLessonDetail();
    renderTextsDirectory();
    showToast('✅ تمت الإضافة والحفظ');
  });

  $('btnTextHideKr').addEventListener('click', (e) => { $('textLinesBox').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnTextHideAr').addEventListener('click', (e) => { $('textLinesBox').classList.toggle('hide-ar'); e.target.classList.toggle('active'); });
  $('btnTextOnlyHard').addEventListener('click', (e) => { $('textLinesBox').classList.toggle('only-wrong'); e.target.classList.toggle('active'); });

  // Quiz & Workbook tab events
  $('reviewBlockChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('reviewBlockChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      state.activeReviewBlock = c.dataset.rb;
      renderQuizSetup();
    });
  });

  $('btnStartBankQuiz').addEventListener('click', () => {
    const b = state.activeReviewBlock;
    const qs = getQuestionsForBlock(b);
    const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
    startQuiz(qs, blockObj ? blockObj.title : 'اختبار النقاط الصعبة');
  });

  $('btnGenerateAiQuiz').addEventListener('click', async () => {
    const b = state.activeReviewBlock;
    const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
    const scopeLabel = blockObj ? `${blockObj.title} (${blockObj.subtitle})` : 'Weak points across SNU Korean+ 2B';

    // Gather student's actual weak spots to personalize the AI exam!
    const weakBits = [];
    const stMap = state.hub.grammarStatus || {};
    window.SNU2B_DATA.grammar.forEach((g) => {
      if (stMap[g.id] === 'hard' || (blockObj && g.reviewId === b)) {
        weakBits.push(`${g.lessonId}: ${g.pattern} (${stMap[g.id] === 'hard' ? 'WEAK' : 'in scope'})`);
      }
    });
    state.lessons.forEach((l) => (l.sentences || []).forEach((s) => { if (s.wrong) weakBits.push('Missed dictation: ' + s.kr); }));

    $('btnGenerateAiQuiz').disabled = true; $('aiQuizLoading').classList.remove('hidden');
    try {
      const res = await apiPost({ action: 'app_generate_quiz', scopeLabel, focusSummary: weakBits.slice(0, 18).join('\n') });
      startQuiz(res.questions, '✨ اختبار AI — ' + (blockObj ? blockObj.title : 'النقاط الصعبة'));
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnGenerateAiQuiz').disabled = false; $('aiQuizLoading').classList.add('hidden'); }
  });

  $('btnNextQuestion').addEventListener('click', () => {
    const qz = state.activeQuiz;
    if (qz.idx + 1 < qz.questions.length) { qz.idx++; renderQuizQuestion(); }
    else finishQuiz();
  });
  $('btnExitQuiz').addEventListener('click', () => { $('quizRunnerView').classList.add('hidden'); $('quizSetupView').classList.remove('hidden'); });
  $('btnFinishQuiz').addEventListener('click', () => { $('quizResultView').classList.add('hidden'); $('quizSetupView').classList.remove('hidden'); });

  // Workbook scanner & manual question / phrase
  $('wbTabPhoto').addEventListener('click', () => {
    $('wbTabPhoto').classList.add('active'); $('wbTabManual').classList.remove('active');
    $('wbPhotoWrap').classList.remove('hidden'); $('wbManualWrap').classList.add('hidden');
  });
  $('wbTabManual').addEventListener('click', () => {
    $('wbTabManual').classList.add('active'); $('wbTabPhoto').classList.remove('active');
    $('wbManualWrap').classList.remove('hidden'); $('wbPhotoWrap').classList.add('hidden');
  });
  $('wbPhotoDrop').addEventListener('click', () => $('wbPhotoInput').click());
  $('wbPhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const { dataUrl, base64 } = await compressImageToBase64(f);
    state.wbPickedBase64 = base64;
    $('wbPhotoPreview').src = dataUrl;
    $('wbPhotoPreview').classList.remove('hidden');
  });

  $('btnRunScanWb').addEventListener('click', async () => {
    if (!state.wbPickedBase64) return showToast('📘 صوّر صفحة الـ Workbook الأول');
    const targetBlock = state.activeReviewBlock === 'weak' ? 'rev4' : state.activeReviewBlock;
    $('btnRunScanWb').disabled = true; $('wbScanLoading').classList.remove('hidden');
    try {
      const res = await apiPost({ action: 'app_scan_workbook', reviewId: targetBlock, imageBase64: state.wbPickedBase64, mimeType: 'image/jpeg' });
      const added = (res.questions || []).map((q, i) => ({
        id: 'wb_' + Date.now() + '_' + i,
        reviewId: targetBlock,
        q: q.q,
        options: q.options,
        answerIndex: q.answerIndex || 0,
        explainAr: q.explainAr || '',
      }));
      if (!state.hub.customQuestions) state.hub.customQuestions = [];
      state.hub.customQuestions = added.concat(state.hub.customQuestions);
      saveHubCloud(true);
      state.wbPickedBase64 = ''; $('wbPhotoInput').value = ''; $('wbPhotoPreview').classList.add('hidden');
      renderQuizSetup();
      showToast(`✅ تم استيراد ${added.length} سؤال من الـ Workbook!`);
    } catch (err) { showToast('⚠️ ' + err.message, 4500); }
    finally { $('btnRunScanWb').disabled = false; $('wbScanLoading').classList.add('hidden'); }
  });

  $('btnSavePhrase').addEventListener('click', () => {
    const kr = $('phraseKr').value.trim();
    const ar = $('phraseAr').value.trim();
    if (!kr) return showToast('اكتب العبارة الكوري الأول');
    if (!state.hub.phrases) state.hub.phrases = [];
    state.hub.phrases.unshift({ kr, ar, date: todayKstIso() });
    $('phraseKr').value = ''; $('phraseAr').value = '';
    saveHubCloud(true);
    renderQuizSetup();
    renderReviewBank();
    showToast('⭐ تم حفظ العبارة المهمة');
  });

  $('btnSaveCustomQ').addEventListener('click', () => {
    const q = $('cqPrompt').value.trim();
    const opts = [$('cqOpt0').value.trim(), $('cqOpt1').value.trim(), $('cqOpt2').value.trim(), $('cqOpt3').value.trim()].filter(Boolean);
    if (!q || opts.length < 2) return showToast('اكتب السؤال واختيارين على الأقل');
    const targetBlock = state.activeReviewBlock === 'weak' ? 'rev4' : state.activeReviewBlock;
    if (!state.hub.customQuestions) state.hub.customQuestions = [];
    state.hub.customQuestions.unshift({
      id: 'cq_' + Date.now(),
      reviewId: targetBlock,
      q,
      options: opts,
      answerIndex: 0,
      explainAr: $('cqExplain').value.trim(),
    });
    ['cqPrompt', 'cqOpt0', 'cqOpt1', 'cqOpt2', 'cqOpt3', 'cqExplain'].forEach((id) => { $(id).value = ''; });
    saveHubCloud(true);
    renderQuizSetup();
    showToast('✅ تم إضافة السؤال لبنك المراجعة');
  });

  // Review Bank filters
  $('bankFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('bankFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      state.bankFilter = c.dataset.bf;
      renderReviewBank();
    });
  });
  $('bankSearch').addEventListener('input', renderReviewBank);
  $('btnBankHideKr').addEventListener('click', (e) => { $('reviewBankList').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });

  // Settings & Lock screen
  $('btnCopyMagicLink').addEventListener('click', async () => {
    const link = `${window.location.origin}${window.location.pathname}#api=${encodeURIComponent(state.apiUrl)}&pin=${encodeURIComponent(state.pin)}`;
    try { await navigator.clipboard.writeText(link); showToast('✅ تم نسخ رابط الدخول السريع'); }
    catch { prompt('انسخ الرابط ده لجهازك التاني:', link); }
  });
  $('btnLogout').addEventListener('click', () => {
    if (!confirm('تسجيل الخروج من هذا الجهاز؟')) return;
    localStorage.clear();
    location.reload();
  });
  $('btnUnlock').addEventListener('click', async () => {
    const api = $('setupApi').value.trim();
    const pin = $('setupPin').value.trim();
    $('lockError').textContent = '';
    if (!api || !pin) return ($('lockError').textContent = 'أدخل الرابط والرمز السري.');
    state.apiUrl = api; state.pin = pin;
    $('btnUnlock').disabled = true; $('btnUnlock').textContent = '⏳ جاري التحقق...';
    const ok = await syncFromCloud(true);
    $('btnUnlock').disabled = false; $('btnUnlock').textContent = 'دخول ومزامنة';
    if (ok) {
      localStorage.setItem('kd_api_url', api); localStorage.setItem('kd_pin', pin);
      $('lockScreen').classList.add('hidden'); $('appShell').classList.remove('hidden');
      showToast('🎉 أهلاً بيك في 서울대 한국어+ 2B!');
    } else {
      $('lockError').textContent = 'الرابط أو الرمز السري غير صحيح.';
    }
  });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    $('installBanner').classList.remove('hidden');
    $('btnInstallSettings').classList.remove('hidden');
  });
  const triggerInstall = async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    $('installBanner').classList.add('hidden');
  };
  $('btnInstallApp').addEventListener('click', triggerInstall);
  $('btnInstallSettings').addEventListener('click', triggerInstall);
}

async function boot() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  checkMagicHash();
  initWrongChips();
  $('addDate').value = todayKstIso();
  populateCurriculumSelect();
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
