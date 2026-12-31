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

const state = {
  apiUrl: localStorage.getItem('kd_api_url') || '',
  pin: localStorage.getItem('kd_pin') || '',
  lessons: JSON.parse(localStorage.getItem('kd_lessons_cache') || '[]'),
  curriculum: DEFAULT_CURRICULUM,
  drive: {
    folder: 'https://drive.google.com/drive/folders/12hUPn1oS99OXeNawf4j_8tm-FeN7u3SS',
    notebookPdf: 'https://drive.google.com/file/d/1TxuxrYRa7fztY_nQUnjt2JaQp9LNjLQC/view',
    wrongPdf: 'https://drive.google.com/file/d/1cjFLls3xfzJKCdynhITf84r8WJoDEuIy/view',
  },
  activeTab: 'lessons',
  selectedLesson: null,
  detailDirty: false,
  addMode: 'photo',
  pickedImageBase64: '',
  wrongChipSet: new Set(),
  draftLesson: null,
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

// ==================== API LAYER (CORS-safe Apps Script) ====================

async function apiGetState() {
  const url = `${state.apiUrl}?action=app_state&secret=${encodeURIComponent(state.pin)}`;
  const res = await fetch(url, { redirect: 'follow' });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'فشل الاتصال');
  return data;
}

async function apiPost(payload) {
  // Use text/plain so browser performs a simple CORS request (no OPTIONS preflight!)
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

// ==================== BOOT & MAGIC LINK ====================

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
      // Clean URL bar immediately so PIN doesn't stay visible
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }
}

async function syncFromCloud(silent = false) {
  try {
    if (!silent) $('btnRefresh').textContent = '⏳...';
    const data = await apiGetState();
    state.lessons = data.lessons || [];
    if (data.curriculum) state.curriculum = data.curriculum;
    if (data.drive) state.drive = data.drive;
    localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
    updateDriveLinks();
    populateCurriculumSelect();
    renderAll();
    if (!silent) showToast('✅ تم التحديث والمزامنة بنجاح');
    return true;
  } catch (err) {
    if (!silent) showToast('⚠️ ' + err.message);
    return false;
  } finally {
    $('btnRefresh').textContent = '🔄 مزامنة';
  }
}

function updateDriveLinks() {
  $('linkNotebookPdf').href = state.drive.notebookPdf;
  $('linkWrongPdf').href = state.drive.wrongPdf;
  $('setDriveFolder').href = state.drive.folder;
  $('setNotebookPdf').href = state.drive.notebookPdf;
  $('setWrongPdf').href = state.drive.wrongPdf;
}

// ==================== RENDERING ====================

function renderAll() {
  renderLessonsTab();
  renderWrongBank();
}

function renderLessonsTab() {
  const q = ($('lessonSearch').value || '').trim().toLowerCase();
  const lessons = state.lessons;

  let totalSent = 0, totalCorrect = 0, totalWrong = 0;
  lessons.forEach((l) => {
    (l.sentences || []).forEach((s) => {
      totalSent++;
      if (s.wrong) totalWrong++; else totalCorrect++;
    });
  });
  const avg = lessons.length ? (totalCorrect / lessons.length).toFixed(1) : '0';

  $('statsGrid').innerHTML = `
    <div class="stat-box"><div class="lbl">الدروس</div><div class="val">${lessons.length}</div></div>
    <div class="stat-box"><div class="lbl">متوسط الدرجة</div><div class="val" dir="ltr">${avg}/10</div></div>
    <div class="stat-box"><div class="lbl">للمراجعة</div><div class="val red">${totalWrong}</div></div>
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
      <div class="bar-fill" style="height:${Math.max(12, Math.round(pct * 0.65))}%; background:${col}"></div>
      <div class="bar-dt">${(l.date || '').slice(5)}</div>
    </div>`;
  }).join('');

  const filtered = lessons.filter((l) => {
    if (!q) return true;
    const hay = [l.unit, l.lesson, l.date, ...(l.sentences || []).map((s) => s.kr + ' ' + s.ar)].join(' ').toLowerCase();
    return hay.includes(q);
  });

  if (!filtered.length) {
    $('lessonsList').innerHTML = '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش دروس مطابقة للبحث</div>';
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
  state.detailDirty = false;
  $('btnSaveDetail').classList.add('hidden');
  $('viewLessons').classList.add('hidden');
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
        <div style="font-size:12.5px; color:var(--muted); font-weight:700;">${escapeHtml(l.unit)} • ${fmtDate(l.date)}</div>
        <div style="font-family:'Noto Sans KR',sans-serif; font-size:16px; font-weight:800; margin-top:4px; direction:ltr; text-align:right;">${escapeHtml(l.lesson)}</div>
      </div>
      <div class="score-badge ${low ? 'low' : ''}">${sc} / ${tot}</div>
    </div>
  `;

  $('detailSentences').innerHTML = (l.sentences || []).map((s, idx) => `
    <div class="sentence-item ${s.wrong ? 'wrong' : ''}" data-idx="${idx}">
      <div class="sent-num" title="اضغط للتبديل صح/غلط">${s.num}</div>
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
      state.detailDirty = true;
      $('btnSaveDetail').classList.remove('hidden');
      renderLessonDetail();
    });
  });

  $('detailSentences').querySelectorAll('.sent-kr, .sent-ar').forEach((el) => {
    el.addEventListener('click', () => el.classList.toggle('revealed'));
  });

  $('detailTips').innerHTML = renderTipsHtml(l.tips);
}

function renderWrongBank() {
  const q = ($('wrongSearch').value || '').trim().toLowerCase();
  const items = [];
  state.lessons.forEach((l) => {
    (l.sentences || []).forEach((s) => {
      if (s.wrong) items.push({ date: l.date, lesson: l.lesson, num: s.num, kr: s.kr, ar: s.ar });
    });
  });

  const filtered = items.filter((w) => !q || `${w.kr} ${w.ar} ${w.lesson} ${w.date}`.toLowerCase().includes(q));
  $('wrongBankSub').textContent = `إجمالي الجمل للمراجعة: ${items.length} جملة (الأحدث فالأقدم)`;

  if (!filtered.length) {
    $('wrongBankList').innerHTML = '<div class="panel-card" style="text-align:center; color:var(--green); font-weight:700;">ممتاز! مفيش أخطاء هنا 🎉</div>';
    return;
  }

  $('wrongBankList').innerHTML = filtered.map((w, i) => `
    <div class="sentence-item wrong">
      <div class="sent-num">${i + 1}</div>
      <div class="sent-body">
        <div class="sent-kr">${escapeHtml(w.kr)}</div>
        <div class="sent-ar">${escapeHtml(w.ar)}</div>
        <div class="sent-src">${fmtDate(w.date)} — ${escapeHtml(w.lesson)} (#${w.num})</div>
      </div>
    </div>
  `).join('');

  $('wrongBankList').querySelectorAll('.sent-kr').forEach((el) => {
    el.addEventListener('click', () => el.classList.toggle('revealed'));
  });
}

// ==================== ADD LESSON FLOW ====================

function populateCurriculumSelect() {
  const sel = $('addLessonCode');
  const keys = Object.keys(state.curriculum);
  sel.innerHTML = keys.map((k) => `<option value="${k}">${escapeHtml(state.curriculum[k].lesson)}</option>`).join('');

  // Auto-suggest next lesson code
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

function renderDraftPreview() {
  const l = state.draftLesson;
  if (!l) return;
  const tot = l.sentences.length;
  const wr = l.sentences.filter((s) => s.wrong).length;
  $('previewTitle').textContent = `معاينة: ${l.lesson} (${tot - wr} / ${tot})`;

  $('previewSentences').innerHTML = l.sentences.map((s, idx) => `
    <div class="sentence-item ${s.wrong ? 'wrong' : ''}" data-idx="${idx}">
      <div class="sent-num" title="اضغط للتبديل صح/غلط">${s.num}</div>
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

// ==================== NAVIGATION & EVENTS ====================

function switchTab(tab) {
  state.activeTab = tab;
  $('viewLessons').classList.toggle('hidden', tab !== 'lessons');
  $('viewDetail').classList.add('hidden');
  $('viewAdd').classList.toggle('hidden', tab !== 'add');
  $('viewWrong').classList.toggle('hidden', tab !== 'wrong');
  $('viewSettings').classList.toggle('hidden', tab !== 'settings');
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  window.scrollTo({ top: 0 });
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  $('btnRefresh').addEventListener('click', () => syncFromCloud(false));
  $('lessonSearch').addEventListener('input', renderLessonsTab);
  $('wrongSearch').addEventListener('input', renderWrongBank);

  $('btnBackLessons').addEventListener('click', () => {
    $('viewDetail').classList.add('hidden');
    $('viewLessons').classList.remove('hidden');
  });

  $('btnDetailHideKr').addEventListener('click', (e) => {
    $('detailSentences').classList.toggle('hide-kr');
    e.target.classList.toggle('active');
  });
  $('btnDetailHideAr').addEventListener('click', (e) => {
    $('detailSentences').classList.toggle('hide-ar');
    e.target.classList.toggle('active');
  });
  $('btnDetailOnlyWrong').addEventListener('click', (e) => {
    $('detailSentences').classList.toggle('only-wrong');
    e.target.classList.toggle('active');
  });
  $('btnWrongHideKr').addEventListener('click', (e) => {
    $('wrongBankList').classList.toggle('hide-kr');
    e.target.classList.toggle('active');
  });

  // Save edited detail
  $('btnSaveDetail').addEventListener('click', async () => {
    const btn = $('btnSaveDetail');
    btn.disabled = true;
    btn.textContent = '⏳ جاري الحفظ...';
    try {
      const res = await apiPost({
        action: 'app_save_lesson',
        lesson: state.selectedLesson,
        originalSlug: state.selectedLesson.slug,
        regenerateTips: true,
      });
      state.lessons = res.lessons || state.lessons;
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      const refreshed = state.lessons.find((x) => x.slug === state.selectedLesson.slug);
      if (refreshed) state.selectedLesson = JSON.parse(JSON.stringify(refreshed));
      state.detailDirty = false;
      btn.classList.add('hidden');
      renderLessonDetail();
      renderAll();
      showToast('✅ تم الحفظ! الـ PDF بيتحدّث على Google Drive (~25 ثانية)');
    } catch (err) {
      showToast('⚠️ ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '💾 حفظ التعديل وتحديث PDF';
    }
  });

  // Delete lesson
  $('btnDeleteLesson').addEventListener('click', async () => {
    if (!confirm('متأكد إنك عايز تحذف الدرس ده؟ (تقدر ترجّعه بـ /redo في تيليجرام)')) return;
    try {
      const res = await apiPost({ action: 'app_delete_lesson', slug: state.selectedLesson.slug });
      state.lessons = res.lessons || [];
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      renderAll();
      switchTab('lessons');
      showToast('🗑 تم الحذف وتحديث التقرير');
    } catch (err) {
      showToast('⚠️ ' + err.message);
    }
  });

  // Add mode switch
  $('modePhotoBtn').addEventListener('click', () => {
    state.addMode = 'photo';
    $('modePhotoBtn').classList.add('active');
    $('modeTextBtn').classList.remove('active');
    $('photoInputWrap').classList.remove('hidden');
    $('textInputWrap').classList.add('hidden');
  });
  $('modeTextBtn').addEventListener('click', () => {
    state.addMode = 'text';
    $('modeTextBtn').classList.add('active');
    $('modePhotoBtn').classList.remove('active');
    $('textInputWrap').classList.remove('hidden');
    $('photoInputWrap').classList.add('hidden');
  });

  // Photo picker
  $('photoDrop').addEventListener('click', () => $('photoFileInput').click());
  $('photoFileInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const { dataUrl, base64 } = await compressImageToBase64(file);
      state.pickedImageBase64 = base64;
      $('photoPreview').src = dataUrl;
      $('photoPreview').classList.remove('hidden');
    } catch (err) {
      showToast('⚠️ تعذّر قراءة الصورة');
    }
  });

  // Run OCR
  $('btnRunOcr').addEventListener('click', async () => {
    if (state.addMode === 'photo' && !state.pickedImageBase64) {
      showToast('📸 اختار أو صوّر ورقة الجمل الأول');
      return;
    }
    if (state.addMode === 'text' && !$('rawKoreanInput').value.trim()) {
      showToast('📝 الصق الجمل الكوري الأول');
      return;
    }
    $('btnRunOcr').disabled = true;
    $('ocrLoading').classList.remove('hidden');
    $('ocrPreviewBox').classList.add('hidden');
    try {
      const payload = {
        action: 'app_ocr',
        lessonId: $('addLessonCode').value,
        date: $('addDate').value || todayKstIso(),
        wrongNums: Array.from(state.wrongChipSet),
        explicitPerfect: $('chkPerfectScore').checked,
      };
      if (state.addMode === 'photo') {
        payload.imageBase64 = state.pickedImageBase64;
        payload.mimeType = 'image/jpeg';
      } else {
        payload.rawText = $('rawKoreanInput').value.trim();
      }
      const res = await apiPost(payload);
      state.draftLesson = res.lesson;
      renderDraftPreview();
      showToast('✅ تم قراءة الجمل! راجعها واضغط حفظ');
    } catch (err) {
      showToast('⚠️ ' + err.message, 4500);
    } finally {
      $('btnRunOcr').disabled = false;
      $('ocrLoading').classList.add('hidden');
    }
  });

  // Confirm save draft lesson
  $('btnConfirmSave').addEventListener('click', async () => {
    if (!state.draftLesson) return;
    const btn = $('btnConfirmSave');
    btn.disabled = true;
    btn.textContent = '⏳ جاري الحفظ وتحديث Google Drive...';
    try {
      const res = await apiPost({
        action: 'app_save_lesson',
        lesson: state.draftLesson,
        regenerateTips: true,
      });
      state.lessons = res.lessons || state.lessons;
      localStorage.setItem('kd_lessons_cache', JSON.stringify(state.lessons));
      // Reset add form
      state.draftLesson = null;
      state.pickedImageBase64 = '';
      state.wrongChipSet.clear();
      $('photoFileInput').value = '';
      $('photoPreview').classList.add('hidden');
      $('rawKoreanInput').value = '';
      $('chkPerfectScore').checked = false;
      $('wrongChips').querySelectorAll('.num-chip').forEach((b) => b.classList.remove('wrong'));
      $('ocrPreviewBox').classList.add('hidden');
      populateCurriculumSelect();
      renderAll();
      switchTab('lessons');
      showToast('🎉 تم حفظ الدرس وتحديث الـ PDF على Drive وتيليجرام!', 4200);
    } catch (err) {
      showToast('⚠️ ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = '💾 حفظ وتحديث Google Drive والـ PDF المجمّع';
    }
  });

  // Settings actions
  $('btnCopyMagicLink').addEventListener('click', async () => {
    const base = window.location.origin + window.location.pathname;
    const link = `${base}#api=${encodeURIComponent(state.apiUrl)}&pin=${encodeURIComponent(state.pin)}`;
    try {
      await navigator.clipboard.writeText(link);
      showToast('✅ تم نسخ رابط الدخول السريع');
    } catch {
      prompt('انسخ الرابط ده لجهازك التاني:', link);
    }
  });

  $('btnLogout').addEventListener('click', () => {
    if (!confirm('تسجيل الخروج من هذا الجهاز؟')) return;
    localStorage.removeItem('kd_api_url');
    localStorage.removeItem('kd_pin');
    localStorage.removeItem('kd_lessons_cache');
    location.reload();
  });

  // Lock screen submit
  $('btnUnlock').addEventListener('click', async () => {
    const api = $('setupApi').value.trim();
    const pin = $('setupPin').value.trim();
    $('lockError').textContent = '';
    if (!api || !pin) {
      $('lockError').textContent = 'أدخل الرابط والرمز السري.';
      return;
    }
    state.apiUrl = api;
    state.pin = pin;
    $('btnUnlock').disabled = true;
    $('btnUnlock').textContent = '⏳ جاري التحقق...';
    const ok = await syncFromCloud(true);
    $('btnUnlock').disabled = false;
    $('btnUnlock').textContent = 'دخول ومزامنة';
    if (ok) {
      localStorage.setItem('kd_api_url', api);
      localStorage.setItem('kd_pin', pin);
      $('lockScreen').classList.add('hidden');
      $('appShell').classList.remove('hidden');
      showToast('🎉 أهلاً بيك! كل دروسك اتزامنت بنجاح');
    } else {
      $('lockError').textContent = 'الرابط أو الرمز السري غير صحيح — تأكد وحاول تاني.';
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
    if (state.lessons.length) renderAll();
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
