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
  vocabFlags: {},       // "10-1::설명하다" or "u10::custom::단어" -> "hard" | "ok"
  textLineFlags: {},    // "10-1::0::2" -> "hard" | "review" | "ok"
  textBlockFlags: {},   // "10-2::0" -> "hard" | ""
  wbFlags: {},          // "wb_10-1_1" -> "hard"
  speakingFlags: {},    // "sp_..." -> "hard"
  speakingOverrides: {},// "sp_..." -> { easyKr?, easyAr?, hideEasy?, advKr?, advAr?, hideAdv?, customAnswers?: [{kr, ar}] }
  writingFlags: {},     // "wr_..." -> "hard"
  writingOverrides: {}, // "wr_..." -> { e1Title?, e1Kr?, e1Ar?, hideE1?, e2Title?, e2Kr?, e2Ar?, hideE2?, customEssays?: [{title, kr, ar}] }
  customWriting: [],    // [{ id, unitNum, sourceType: 'custom', sourceBadge, titleKr, titleAr, promptKr, promptAr, grammarUsed: [], essay1Title, essay1Kr, essay1Ar, isCustom: true }]
  customVocab: {},      // { "10": [{ id, kr, ar }] }
  customTexts: {},      // { "10": [{ id, title, skill, lines: [{ speaker, kr, ar }] }] }
  customGrammar: [],    // [{ id, unitNum, lessonId, reviewId, pattern, title, explainAr, forms, examples, tipAr, isCustom: true }]
  customSpeaking: [],   // [{ id, unitNum, lessonId, reviewId, source, grammar, qKr, qAr, easyKr, easyAr, advKr, advAr, isCustom: true }]
  customWbExercises: {},// { "10": [{ id, section, promptAr, qKr, answer, explainAr, isCustom: true }] }
  textAudio: {},        // { "10-1::3" | "wb::rev4::0": { fileId, name, mimeType, size, url } }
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
  // Student's Book Unified Units (9 Units: 10..18)
  selectedUnitNum: null,
  activeSbSub: 'vocab',
  sbVocabFilter: 'all',
  sbSkillFilter: 'all',
  activeScenarios: {},  // "10-1::0" -> -1 (Original) | 0 | 1 | 2
  lineByLineBlocks: {}, // "10-2::0" or "wb::rev4::0" -> true for line-by-line mode (default false = Full-Flow!)
  // Translations HIDDEN by default on study tabs, EXCEPT Grammar Book examples shown inline side-by-side!
  sbShowAllAr: false,
  sbGramHl: true,
  vocabShowAllAr: false,
  wbRevShowAllAr: false,
  speakingShowAllAr: false,
  grammarShowExAr: true,
  pronFilter: 'all',
  pronShowAllAr: false,
  writingFilter: 'all',
  writingShowAllAr: false,
  writingWongojiMode: true,
  openWritingIds: new Set(['wr_u10']),
  wrEditCtx: null,
  lightboxZoom: 1,
  wbTableReveal: {},
  openAr: {},           // per-card / per-block Arabic reveal toggles
  sbListenPicked: {},   // interactive answers for SB listening comprehension questions
  // Universal Add Modal (Camera + Manual across all sections)
  uAdd: { section: 'vocab', mode: 'cam', imageBase64: '' },
  // Audio Attachments (IndexedDB + Google Drive Sync)
  pendingAudioKey: null,
  localAudioKeys: new Set(),
  localAudioNames: {},
  audioBlobUrls: {},
  audioUploading: {},
  audioDownloading: {},
  // Workbook
  activeWbSub: 'exercises',
  wbUnitSecFilter: 'all',
  wbListenRev: 'rev4',
  wbRevSkill: 'listening',
  wbRevRevealAns: false,
  wbRevShowAllScripts: false,
  openScripts: {},
  revPickedOpts: {},
  wbRevealAll: false,
  activeReviewBlock: 'rev4',
  wbPickedBase64: '',
  activeQuiz: null,
  // Speaking
  speakingFilter: 'all',
  speakingLessonFilter: 'all', // now holds 'all' or unitNum ('10'..'18')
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
const WB_FULL = () => window.SNU2B_WB_FULL || { units: {}, reviews: {} };

function getUnitsList() {
  const map = {};
  Object.keys(state.curriculum).forEach((code) => {
    const uNum = String(code).split('-')[0];
    const info = state.curriculum[code];
    if (!map[uNum]) {
      const n = Number(uNum);
      const reviewId = n <= 12 ? 'rev4' : n <= 15 ? 'rev5' : 'rev6';
      map[uNum] = { unitNum: uNum, title: info.unit, codes: [], lessons: [], reviewId };
    }
    map[uNum].codes.push(code);
    map[uNum].lessons.push({ code, title: info.lesson });
  });
  return Object.keys(map).sort((a, b) => Number(a) - Number(b)).map((k) => map[k]);
}

function getUnitInfo(unitNum) {
  const list = getUnitsList();
  return list.find((u) => u.unitNum === String(unitNum)) || list[0];
}

function isPronunciationText(t) {
  return !!(t && String(t.title || '').trim().startsWith('발음'));
}

function isCultureText(t) {
  if (!t) return false;
  if (isPronunciationText(t)) return false;
  const title = String(t.title || '').trim();
  return title.startsWith('문화') || t.skill === 'culture' || t.kind === 'culture';
}

function getTextSkill(t) {
  if (!t) return 'speaking';
  if (isPronunciationText(t)) return 'pronunciation';
  if (isCultureText(t)) return 'culture';
  return t.skill || (t.kind === 'dialogue' ? 'speaking' : t.kind || 'speaking');
}

function getAllGrammar() {
  return [...(state.hub.customGrammar || []), ...(window.SNU2B_DATA.grammar || [])];
}

function getAllSpeaking() {
  return [...(state.hub.customSpeaking || []), ...(BOOKS().speakingBank || [])];
}

function getAllWriting() {
  return [...(state.hub.customWriting || []), ...(BOOKS().writingBank || [])];
}

function getUnitWorkbookSections(unitNum) {
  const u = getUnitInfo(unitNum);
  const fullUnits = WB_FULL().units || {};
  const sections = [];
  const custom = (state.hub.customWbExercises && state.hub.customWbExercises[u.unitNum]) || [];
  if (custom.length) {
    sections.push({
      id: `wb_u${u.unitNum}_custom`,
      lessonId: `${u.unitNum}단원`,
      sectionType: 'custom',
      grammarId: '',
      title: '⭐ تمارينك المضافة للوحدة',
      bookPages: 'إضافتك',
      pageImgs: [],
      exercises: custom.map((ex) => ({
        ...ex,
        unitNum: u.unitNum,
        isCustom: true,
        sourceBadge: `⭐ إضافتك • ${u.unitNum}단원`,
      })),
    });
  }
  const uObj = fullUnits[u.unitNum];
  if (uObj && Array.isArray(uObj.sections) && uObj.sections.length) {
    uObj.sections.forEach((sec) => sections.push(sec));
  } else {
    // Fallback to legacy workbookLessons if wb_full_2b.js didn't load
    const wbMap = BOOKS().workbookLessons || {};
    u.codes.forEach((code) => {
      const exs = (wbMap[code] && wbMap[code].exercises) || [];
      if (exs.length) {
        sections.push({
          id: `wb_${code}_legacy`,
          lessonId: code,
          sectionType: 'vocab',
          grammarId: '',
          title: `${code} تمارين الورك بوك`,
          bookPages: '',
          pageImgs: [],
          exercises: exs.map((ex) => ({ ...ex, sourceBadge: `📘 WB ${code}` })),
        });
      }
    });
  }
  return sections;
}

function getUnitWorkbookExercises(unitNum) {
  const list = [];
  getUnitWorkbookSections(unitNum).forEach((sec) => {
    (sec.exercises || []).forEach((ex) => {
      list.push({
        ...ex,
        lessonTag: ex.isCustom ? '⭐ إضافتك' : sec.lessonId,
        unitNum: String(unitNum),
        sourceBadge: ex.sourceBadge || `📘 WB ${sec.lessonId} ${sec.bookPages || ''}`.trim(),
      });
    });
  });
  return list;
}

function getTablesForGrammar(grammarId) {
  if (!grammarId) return [];
  const results = [];
  const units = WB_FULL().units || {};
  Object.keys(units).forEach((uKey) => {
    (units[uKey].sections || []).forEach((sec) => {
      if (sec.grammarId === grammarId && Array.isArray(sec.tables) && sec.tables.length) {
        sec.tables.forEach((tbl, ti) => {
          results.push({ ...tbl, _tid: `${sec.id}_t${ti}` });
        });
      }
    });
  });
  return results;
}

function getExercisesForGrammar(grammarId) {
  if (!grammarId) return [];
  const results = [];
  const units = WB_FULL().units || {};
  Object.keys(units).forEach((uKey) => {
    (units[uKey].sections || []).forEach((sec) => {
      if (sec.grammarId === grammarId) {
        (sec.exercises || []).forEach((ex) => {
          results.push({
            ...ex,
            sectionTitle: sec.title,
            bookPages: sec.bookPages,
            sourceBadge: ex.sourceBadge || `📘 WB ${sec.lessonId} ${sec.bookPages || ''} • ${sec.sectionType === 'grammar1' ? '문법 1' : '문법 2'}`,
            badgeKind: 'wb',
          });
        });
      }
    });
  });
  const revs = WB_FULL().reviews || {};
  Object.keys(revs).forEach((rk) => {
    const rev = revs[rk];
    (rev.vocabGrammar || []).forEach((q) => {
      if (q.grammarId === grammarId) {
        results.push({
          id: q.id,
          exGroup: `🎯 ${rk === 'rev4' ? '복습 4' : rk === 'rev5' ? '복습 5' : '복습 6'} — 어휘 및 문법 #${q.num}`,
          promptAr: q.promptAr || '',
          qKr: q.qKr + (q.options && q.options.length ? '\n' + q.options.map((o, idx) => `${['①','②','③','④'][idx] || (idx+1)} ${o}`).join('   ') : ''),
          answer: q.answer,
          explainAr: q.explainAr || '',
          pageImg: q.pageImg || '',
          sourceBadge: q.sourceBadge || `🎯 ${rk} ${q.bookPage || ''}`,
          badgeKind: 'rev',
        });
      }
    });
  });
  return results;
}

function renderSourceBadge(text, kind = '') {
  if (!text) return '';
  const cls = kind || (String(text).includes('복습') ? 'rev' : String(text).includes('القواعد') || String(text).includes('📗') ? 'gb' : String(text).includes('⭐') ? 'custom' : '');
  return `<span class="src-badge ${cls}">${escapeHtml(text)}</span>`;
}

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

function setLightboxZoom(z) {
  const clamped = Math.max(1, Math.min(3, Math.round(z * 100) / 100));
  state.lightboxZoom = clamped;
  const img = $('lightboxImg');
  const stage = $('lightboxStage');
  if (!img || !stage) return;
  if (clamped <= 1.01) {
    img.style.width = '';
    stage.classList.remove('zoomed');
  } else {
    img.style.width = Math.round(clamped * 100) + '%';
    stage.classList.add('zoomed');
  }
  document.querySelectorAll('.lightbox-zoom-grp .lb-btn[data-z]').forEach((b) => {
    b.classList.toggle('active', Math.abs(Number(b.dataset.z) - clamped) < 0.08);
  });
}

function openLightbox(src) {
  if (!src) return;
  $('lightboxImg').src = src;
  setLightboxZoom(1);
  if ($('lightboxStage')) { $('lightboxStage').scrollTop = 0; $('lightboxStage').scrollLeft = 0; }
  $('imgLightbox').classList.remove('hidden');
}

// Color-coded Lesson Grammar Highlighter for all 9 SNU 2B Units!
const UNIT_GRAMMAR_HIGHLIGHTS = {
  '10': [
    { cls: 'ghl-1', label: '10-1 반말 1 (-아/어, 이야/야)', re: /([가-힣]+(?:이야|어때|있어|없어|좋아|맞아|괜찮아|고마워|미안해|공부해|먹어|마셔|몰라|알아)(?=[?!.,\s]|$))/g },
    { cls: 'ghl-2', label: '10-1 반말 2 (-(으)ㄹ까, -자, -지 마, -(으)ㄹ 거야)', re: /([가-힣]+(?:을|ㄹ)까\??|[가-힣]+(?:하자|가자|먹자|보자|풀자|질문하자|정하자|지내자)|[가-힣]+지\s*말?[아자]?|[가-힣]+(?:을|ㄹ)\s*거야|[가-힣]+(?:았|었|했)지\??)/g },
    { cls: 'ghl-3', label: '10-2 -나요? / -(으)ㄴ가요? / 인가요?', re: /([가-힣]+(?:나요|은가요|ㄴ가요|인가요)\??)/g },
    { cls: 'ghl-4', label: '10-2 -(으)려면', re: /([가-힣]+(?:으)?려면)/g },
  ],
  '11': [
    { cls: 'ghl-1', label: '11-1 -는데 / -(으)ㄴ데', re: /([가-힣]+(?:는데|은데|ㄴ데|인데)(?=[\s,.?!]|$))/g },
    { cls: 'ghl-2', label: '11-1 -(으)ㄹ래요', re: /([가-힣]+(?:을|ㄹ)래(?:요)?\??)/g },
    { cls: 'ghl-3', label: '11-2 [명] 중에서', re: /([가-힣]+\s+중에서)/g },
    { cls: 'ghl-4', label: '11-2 -아다/어다 주다', re: /([가-힣]+(?:아다|어다|해다|갖다|사다|데려다|모셔다|가져다)\s*[가-힣]*(?:주[가-힣]*|드[가-힣]*|줘[가-힣]*))/g },
  ],
  '12': [
    { cls: 'ghl-1', label: '12-1 ㅎ 불규칙', re: /((?:빨간|빨개|파란|파래|노란|노래|하얀|하얘|까만|까매|동그란|동그래|어떤|어때|이런|이래|그런|그래|저런|저래)[가-힣]*)/g },
    { cls: 'ghl-2', label: '12-1 -고 있다', re: /([가-힣]+고\s+있[가-힣]+)/g },
    { cls: 'ghl-3', label: '12-2 [명]처럼 / 같이', re: /([가-힣]+(?:처럼|같이)(?=[\s,.?!]|$))/g },
    { cls: 'ghl-4', label: '12-2 -았으면/었으면 좋겠다', re: /([가-힣]+(?:았으면|었으면|했으면|였으면)\s+좋겠[가-힣]*)/g },
  ],
  '13': [
    { cls: 'ghl-1', label: '13-1 [명] 때문에', re: /([가-힣]+\s+때문에)/g },
    { cls: 'ghl-2', label: '13-1 -겠-', re: /([가-힣]+겠[가-힣]+)/g },
    { cls: 'ghl-3', label: '13-2 -(으)ㄹ 때', re: /([가-힣]+(?:을|ㄹ)\s+때(?:마다)?)/g },
    { cls: 'ghl-4', label: '13-2 -아/어지다', re: /([가-힣]+(?:아지|어지|해지|아졌|어졌|해졌|아져|어져|해져)[가-힣]*)/g },
  ],
  '14': [
    { cls: 'ghl-1', label: '14-1 -(으)ㄴ 덕분에', re: /([가-힣]+(?:은|ㄴ)?\s+덕분에)/g },
    { cls: 'ghl-2', label: '14-1 -게 되다', re: /([가-힣]+게\s+(?:되|됐|돼)[가-힣]*)/g },
    { cls: 'ghl-3', label: '14-2 형-게', re: /((?:친절하게|따뜻하게|쉽게|편하게|즐겁게|행복하게|안전하게|깨끗하게|조용하게|빠르게|크게|작게|예쁘게|맛있게|재미있게|열심히|건강하게|자세하게|정확하게|다정하게|반갑게|고맙게|미안하게|밝게|짧게|길게|높게|낮게|넓게|깊게|늦게)[가-힣]*)/g },
    { cls: 'ghl-4', label: '14-2 -(으)ㄴ 적이 있다/없다', re: /([가-힣]+(?:은|ㄴ)\s+적이\s+(?:있|없)[가-힣]+)/g },
  ],
  '15': [
    { cls: 'ghl-1', label: '15-1 -기 좋다/편하다/불편하다', re: /([가-힣]+기\s+(?:좋|편|불편|어렵|어려|쉽|쉬|나쁘|나빠)[가-힣]*)/g },
    { cls: 'ghl-2', label: '15-1 [명]밖에', re: /([가-힣]+밖에)/g },
    { cls: 'ghl-3', label: '15-2 -아/어 있다', re: /([가-힣]+(?:아|어|해|여|와|켜|꺼|열려|닫혀|걸려|놓여|쓰여|앉아|서|누워|피어|떨어져)\s+있[가-힣]+)/g },
    { cls: 'ghl-4', label: '15-2 -기 때문에', re: /([가-힣]+기\s+때문에)/g },
  ],
  '16': [
    { cls: 'ghl-1', label: '16-1 -는데 / -(으)ㄴ데 2', re: /([가-힣]+(?:는데|은데|ㄴ데|인데)(?=[\s,.?!]|$))/g },
    { cls: 'ghl-2', label: '16-1 -아도/어도 되다', re: /([가-힣]+(?:아도|어도|해도|여도|돼도)\s+(?:되|돼)[가-힣]*)/g },
    { cls: 'ghl-3', label: '16-2 -는 중이다 / [명] 중이다', re: /([가-힣]+(?:는)?\s+중(?:이|에)[가-힣]*)/g },
    { cls: 'ghl-4', label: '16-2 -(으)면 안 되다', re: /([가-힣]+(?:으)?면\s+안\s+(?:되|돼)[가-힣]*)/g },
  ],
  '17': [
    { cls: 'ghl-1', label: '17-1 -기 위해(서)', re: /([가-힣]+(?:기|을|를)\s+위해(?:서)?)/g },
    { cls: 'ghl-2', label: '17-1 -아/어 놓다', re: /([가-힣]+(?:아|어|해|여)\s+놓[가-힣]+)/g },
    { cls: 'ghl-3', label: '17-2 -는다/ㄴ다, -다, (이)다', re: /([가-힣]+(?:는다|ㄴ다|였다|았다|었다|했다|이다)(?=[.?!]|$))/g },
  ],
  '18': [
    { cls: 'ghl-1', label: '18-1 -기는 하지만 / 한데', re: /([가-힣]+기는\s+(?:하지만|한데|해))/g },
    { cls: 'ghl-2', label: '18-1 -(으)ㄹ지 모르겠다', re: /([가-힣]+(?:을|ㄹ)지\s+모르[가-힣]+)/g },
    { cls: 'ghl-3', label: '18-2 -(으)ㄴ 지', re: /([가-힣]+(?:은|ㄴ)\s+지(?=\s))/g },
    { cls: 'ghl-4', label: '18-2 [명](이)나 2', re: /([0-9가-힣]+(?:이나|나)(?=\s+(?:됐|되었|걸렸|먹었|마셨|잤|읽었|갔|왔|기다렸|있었)))/g },
  ],
};

function highlightUnitGrammar(htmlStr, unitNum) {
  if (!state.sbGramHl) return htmlStr;
  const rules = UNIT_GRAMMAR_HIGHLIGHTS[String(unitNum)];
  if (!rules || !rules.length) return htmlStr;
  // Only highlight text outside HTML tags & never inside existing highlighted spans
  const tokens = String(htmlStr).split(/(<span\b[^>]*>[\s\S]*?<\/span>|<[^>]+>)/g);
  return tokens.map((tok) => {
    if (!tok || tok.startsWith('<')) return tok;
    let out = tok;
    rules.forEach((rule) => {
      // Split again so already-matched <mark> is not re-matched
      const parts = out.split(/(<mark\b[^>]*>[\s\S]*?<\/mark>)/g);
      out = parts.map((p) => {
        if (!p || p.startsWith('<mark')) return p;
        return p.replace(rule.re, `<mark class="ghl-mark ${rule.cls}" title="${escapeHtml(rule.label)}">$1</mark>`);
      }).join('');
    });
    return out;
  }).join('');
}

function renderUnitGramLegend(unitNum) {
  const rules = UNIT_GRAMMAR_HIGHLIGHTS[String(unitNum)];
  if (!state.sbGramHl || !rules || !rules.length) return '';
  return `<div class="gram-legend-bar">
    <span class="gram-legend-lbl">🎨 ألوان قواعد الوحدة:</span>
    ${rules.map((r) => `<span class="ghl-pill ${r.cls}">${escapeHtml(r.label)}</span>`).join('')}
  </div>`;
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
  return esc
    .replace(re, (m) => `<bdi dir="ltr" class="kr-inline">${m.trim()}</bdi>`)
    .replace(/→/g, '<span class="arr-sym">→</span>');
}

function fmtDate(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]} / ${m[2]} / ${m[1]}` : String(iso || '');
}

function todayKstIso() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// ==================== AUDIO ATTACHMENTS (INDEXEDDB + GOOGLE DRIVE SYNC) ====================

function openAudioDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return resolve(null);
    const req = indexedDB.open('kd_audio_db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function audioDbPut(key, blob, name, mimeType) {
  try {
    const db = await openAudioDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').put({ key, blob, name: name || 'audio.mp3', mimeType: mimeType || blob.type || 'audio/mpeg', updatedAt: Date.now() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    state.localAudioKeys.add(key);
    state.localAudioNames[key] = name || 'audio.mp3';
  } catch (e) { console.warn('audioDbPut failed', e); }
}

async function audioDbGet(key) {
  try {
    const db = await openAudioDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function audioDbDelete(key) {
  try {
    const db = await openAudioDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').delete(key);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
  state.localAudioKeys.delete(key);
  delete state.localAudioNames[key];
}

async function audioDbLoadAllKeys() {
  try {
    const db = await openAudioDb();
    if (!db) return;
    await new Promise((resolve) => {
      const tx = db.transaction('tracks', 'readonly');
      const req = tx.objectStore('tracks').openCursor();
      req.onsuccess = (e) => {
        const cur = e.target.result;
        if (cur) {
          state.localAudioKeys.add(cur.value.key);
          state.localAudioNames[cur.value.key] = cur.value.name || 'audio.mp3';
          cur.continue();
        } else resolve();
      };
      req.onerror = resolve;
    });
  } catch {}
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function base64ToBlob(b64, mimeType) {
  const bin = atob(b64);
  const len = bin.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mimeType || 'audio/mpeg' });
}

function triggerPickAudio(trackKey) {
  state.pendingAudioKey = trackKey;
  const inp = $('audioFilePicker');
  inp.value = '';
  inp.click();
}

function refreshAudioViews() {
  if (state.selectedUnitNum) renderSbLessonView();
  renderWbListening();
  renderPronunciationTab();
}

async function handleAudioFilePicked(file) {
  const key = state.pendingAudioKey;
  state.pendingAudioKey = null;
  if (!file || !key) return;

  const mime = file.type || (file.name.toLowerCase().endsWith('.m4a') ? 'audio/mp4' : file.name.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mpeg');
  const prevUrl = state.audioBlobUrls[key];
  if (prevUrl) { try { URL.revokeObjectURL(prevUrl); } catch {} }

  await audioDbPut(key, file, file.name, mime);
  state.audioBlobUrls[key] = URL.createObjectURL(file);

  const maxCloudBytes = 12 * 1024 * 1024;
  if (file.size > maxCloudBytes) {
    refreshAudioViews();
    showToast('✅ الصوت شغال محليًا! (الملفات فوق 12 ميجا تشتغل على الجهاز ده بس)');
    return;
  }

  state.audioUploading[key] = true;
  refreshAudioViews();
  showToast('🎧 الصوت جاهز للتشغيل — جاري مزامنته مع Google Drive...');

  try {
    const audioBase64 = await fileToBase64(file);
    const oldMeta = state.hub.textAudio && state.hub.textAudio[key];
    const res = await apiPost({
      action: 'app_upload_audio',
      trackKey: key,
      fileName: file.name,
      mimeType: mime,
      audioBase64,
      oldFileId: oldMeta && oldMeta.fileId ? oldMeta.fileId : '',
    });
    if (!state.hub.textAudio) state.hub.textAudio = {};
    state.hub.textAudio[key] = {
      fileId: res.fileId,
      name: res.name || file.name,
      mimeType: res.mimeType || mime,
      size: res.size || file.size,
      url: res.url || '',
    };
    saveHubCloud(true);
    showToast('☁️ تم رفع الصوت ومزامنته على Google Drive بنجاح!');
  } catch (err) {
    showToast('⚠️ الصوت شغال محليًا، لكن تعذّر الرفع لـ Drive: ' + err.message, 4500);
  } finally {
    delete state.audioUploading[key];
    refreshAudioViews();
  }
}

function getAudioMeta(trackKey) {
  const userMeta = state.hub.textAudio && state.hub.textAudio[trackKey];
  if (userMeta) return userMeta.deleted ? null : userMeta;
  const defAudio = BOOKS().defaultAudio || {};
  return defAudio[trackKey] || null;
}

async function downloadAudioFromDrive(trackKey, autoPlay = true) {
  const meta = getAudioMeta(trackKey);
  if (!meta || !meta.fileId) return;
  if (state.audioDownloading[trackKey]) return;

  state.audioDownloading[trackKey] = true;
  refreshAudioViews();
  try {
    const url = `${state.apiUrl}?action=app_get_audio&fileId=${encodeURIComponent(meta.fileId)}&secret=${encodeURIComponent(state.pin)}`;
    const resp = await fetch(url, { redirect: 'follow' });
    const data = await resp.json();
    if (!data.ok || !data.base64) throw new Error(data.error || 'تعذّر تحميل الصوت');
    const blob = base64ToBlob(data.base64, data.mimeType || meta.mimeType || 'audio/mpeg');
    await audioDbPut(trackKey, blob, data.name || meta.name || 'audio.mp3', data.mimeType || meta.mimeType);
    if (state.audioBlobUrls[trackKey]) { try { URL.revokeObjectURL(state.audioBlobUrls[trackKey]); } catch {} }
    state.audioBlobUrls[trackKey] = URL.createObjectURL(blob);
    delete state.audioDownloading[trackKey];
    refreshAudioViews();
    if (autoPlay) {
      setTimeout(() => {
        const el = document.querySelector(`audio[data-akey="${CSS.escape(trackKey)}"]`);
        if (el) el.play().catch(() => {});
      }, 60);
    }
  } catch (err) {
    delete state.audioDownloading[trackKey];
    refreshAudioViews();
    showToast('⚠️ ' + err.message, 4000);
  }
}

async function removeAudioForKey(trackKey) {
  if (!confirm('متأكد إنك عايز تشيل الملف الصوتي ده؟')) return;
  const userMeta = state.hub.textAudio && state.hub.textAudio[trackKey];
  const hasDefault = !!(BOOKS().defaultAudio && BOOKS().defaultAudio[trackKey]);
  if (state.audioBlobUrls[trackKey]) {
    try { URL.revokeObjectURL(state.audioBlobUrls[trackKey]); } catch {}
    delete state.audioBlobUrls[trackKey];
  }
  await audioDbDelete(trackKey);
  if (!state.hub.textAudio) state.hub.textAudio = {};
  if (hasDefault) {
    state.hub.textAudio[trackKey] = { deleted: true };
    saveHubCloud(true);
  } else if (userMeta) {
    delete state.hub.textAudio[trackKey];
    saveHubCloud(true);
    if (userMeta.fileId) {
      apiPost({ action: 'app_delete_audio', fileId: userMeta.fileId }).catch(() => {});
    }
  }
  refreshAudioViews();
  showToast('🗑 تم إزالة الملف الصوتي');
}

function hasAudioForKey(trackKey) {
  return !!(getAudioMeta(trackKey) || state.localAudioKeys.has(trackKey) || state.audioBlobUrls[trackKey]);
}

function renderAudioBoxHtml(trackKey) {
  if (!hasAudioForKey(trackKey)) return '';
  const meta = getAudioMeta(trackKey);
  const name = (meta && meta.name) || state.localAudioNames[trackKey] || 'audio.mp3';
  const isUploading = !!state.audioUploading[trackKey];
  const isDownloading = !!state.audioDownloading[trackKey];
  const blobUrl = state.audioBlobUrls[trackKey] || '';
  const isLocal = state.localAudioKeys.has(trackKey);
  const driveUrl = (meta && meta.url) || (meta && meta.fileId ? `https://drive.google.com/file/d/${meta.fileId}/view` : '');
  const isLarge = meta && meta.size && Number(meta.size) > 12 * 1024 * 1024;

  const syncPill = isUploading
    ? '<span class="audio-sync-pill uploading">⏳ جاري الرفع...</span>'
    : (meta && meta.fileId ? '<span class="audio-sync-pill">☁️ Drive</span>' : '<span class="audio-sync-pill">📱 محلي</span>');

  let playerHtml = '';
  if (blobUrl) {
    playerHtml = `
      <audio class="audio-el" controls preload="metadata" src="${blobUrl}" data-akey="${escapeHtml(trackKey)}"></audio>
      <div class="audio-ctrl-bar" data-akey="${escapeHtml(trackKey)}">
        <button type="button" class="audio-ctl-btn audio-ctl-seek" data-delta="-5">⏪ -5s</button>
        <button type="button" class="audio-ctl-btn audio-ctl-seek" data-delta="5">+5s ⏩</button>
        <button type="button" class="audio-ctl-btn audio-ctl-speed" data-spd="0.75">0.75x</button>
        <button type="button" class="audio-ctl-btn audio-ctl-speed active" data-spd="1">1x</button>
        <button type="button" class="audio-ctl-btn audio-ctl-speed" data-spd="1.25">1.25x</button>
        <button type="button" class="audio-ctl-btn audio-ctl-loop">🔁 تكرار</button>
      </div>`;
  } else if (isLocal) {
    playerHtml = `
      <audio class="audio-el audio-hydrate" controls preload="metadata" data-akey="${escapeHtml(trackKey)}"></audio>
      <div class="audio-ctrl-bar" data-akey="${escapeHtml(trackKey)}">
        <button type="button" class="audio-ctl-btn audio-ctl-seek" data-delta="-5">⏪ -5s</button>
        <button type="button" class="audio-ctl-btn audio-ctl-seek" data-delta="5">+5s ⏩</button>
        <button type="button" class="audio-ctl-btn audio-ctl-speed" data-spd="0.75">0.75x</button>
        <button type="button" class="audio-ctl-btn audio-ctl-speed active" data-spd="1">1x</button>
        <button type="button" class="audio-ctl-btn audio-ctl-speed" data-spd="1.25">1.25x</button>
        <button type="button" class="audio-ctl-btn audio-ctl-loop">🔁 تكرار</button>
      </div>`;
  } else if (isLarge && driveUrl) {
    playerHtml = `
      <div class="row-2">
        <button type="button" class="btn btn-primary btn-sm btn-audio-fetch" data-akey="${escapeHtml(trackKey)}" ${isDownloading ? 'disabled' : ''}>
          ${isDownloading ? '⏳ جاري التحميل...' : '▶️ تشغيل داخل التطبيق'}
        </button>
        <a class="btn btn-sm" href="${escapeHtml(driveUrl)}" target="_blank" rel="noopener">☁️ تشغيل من Drive</a>
      </div>`;
  } else {
    playerHtml = `
      <button type="button" class="btn btn-primary btn-sm btn-full btn-audio-fetch" data-akey="${escapeHtml(trackKey)}" ${isDownloading ? 'disabled' : ''}>
        ${isDownloading ? '⏳ جاري تحميل الصوت...' : '▶️ تشغيل الصوت (يتحفظ أوفلاين بعد أول مرة)'}
      </button>`;
  }

  return `<div class="audio-box" data-akey="${escapeHtml(trackKey)}">
    <div class="audio-top">
      <div class="audio-meta">
        <span>🎧</span>
        <span class="audio-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
        ${syncPill}
      </div>
      <div class="audio-acts">
        <button type="button" class="mini-act btn-audio-pick" data-akey="${escapeHtml(trackKey)}" title="تغيير الملف الصوتي">🔄</button>
        <button type="button" class="btn-del-mini btn-audio-del" data-akey="${escapeHtml(trackKey)}" title="حذف الصوت">🗑</button>
      </div>
    </div>
    ${playerHtml}
  </div>`;
}

function bindAudioEvents(container) {
  container.querySelectorAll('.btn-audio-pick').forEach((btn) => {
    btn.addEventListener('click', () => triggerPickAudio(btn.dataset.akey));
  });
  container.querySelectorAll('.btn-audio-del').forEach((btn) => {
    btn.addEventListener('click', () => removeAudioForKey(btn.dataset.akey));
  });
  container.querySelectorAll('.btn-audio-fetch').forEach((btn) => {
    btn.addEventListener('click', () => downloadAudioFromDrive(btn.dataset.akey, true));
  });
  container.querySelectorAll('audio.audio-hydrate').forEach(async (audioEl) => {
    const key = audioEl.dataset.akey;
    if (state.audioBlobUrls[key]) { audioEl.src = state.audioBlobUrls[key]; return; }
    const rec = await audioDbGet(key);
    if (rec && rec.blob) {
      const url = URL.createObjectURL(rec.blob);
      state.audioBlobUrls[key] = url;
      audioEl.src = url;
    }
  });
  container.querySelectorAll('.audio-ctrl-bar').forEach((bar) => {
    const key = bar.dataset.akey;
    const getAudio = () => bar.closest('.audio-box').querySelector('audio');
    bar.querySelectorAll('.audio-ctl-seek').forEach((btn) => {
      btn.addEventListener('click', () => {
        const a = getAudio();
        if (!a) return;
        a.currentTime = Math.max(0, Math.min(a.duration || 99999, (a.currentTime || 0) + Number(btn.dataset.delta)));
      });
    });
    bar.querySelectorAll('.audio-ctl-speed').forEach((btn) => {
      btn.addEventListener('click', () => {
        const a = getAudio();
        if (!a) return;
        a.playbackRate = Number(btn.dataset.spd);
        bar.querySelectorAll('.audio-ctl-speed').forEach((x) => x.classList.toggle('active', x === btn));
      });
    });
    const loopBtn = bar.querySelector('.audio-ctl-loop');
    if (loopBtn) {
      loopBtn.addEventListener('click', () => {
        const a = getAudio();
        if (!a) return;
        a.loop = !a.loop;
        loopBtn.classList.toggle('active', a.loop);
      });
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
  const lessonOpts = keys.map((k) => `<option value="${k}">${escapeHtml(state.curriculum[k].lesson)}</option>`).join('');
  $('addLessonCode').innerHTML = lessonOpts;

  const units = getUnitsList();
  const unitOpts = units.map((u) => `<option value="${u.unitNum}">${escapeHtml(u.title)} (${u.codes.join(' + ')})</option>`).join('');
  const prevWb = $('wbLessonSelect').value;
  $('wbLessonSelect').innerHTML = unitOpts;
  if (prevWb && units.some((u) => u.unitNum === prevWb)) $('wbLessonSelect').value = prevWb;

  $('uAddUnitSelect').innerHTML = unitOpts;
  if ($('blankWongojiUnit')) $('blankWongojiUnit').innerHTML = unitOpts;
  $('speakingLessonFilter').innerHTML = `<option value="all">كل الوحدات (10–18 + المراجعات)</option>` + unitOpts;
  if (state.speakingLessonFilter && state.speakingLessonFilter !== 'all') {
    $('speakingLessonFilter').value = state.speakingLessonFilter;
  }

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
  if (state.selectedUnitNum) renderSbLessonView();
  renderWbExercises();
  renderWbListening();
  renderQuizSetup();
  renderSpeakingTab();
  renderGrammarTab();
  renderPronunciationTab();
  if (state.activeTab === 'writing') {
    renderBlankWongojiSheet();
    renderWritingTab();
  }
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
  $('detailSentences').className = 'collapse-ar';
  $('btnDetailHideAr').classList.remove('active');
  $('btnDetailHideAr').textContent = '👁 إظهار الترجمة';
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
  $('detailSentences').querySelectorAll('.sent-body').forEach((el) => {
    el.addEventListener('click', () => {
      const ar = el.querySelector('.sent-ar');
      if (ar) ar.classList.toggle('ar-open');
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

// ==================== TAB 2: STUDENT'S BOOK UNIFIED UNITS (ALL 9 UNITS — 4 SKILLS IN EACH!) ====================

function renderSbDirectory() {
  const sb = BOOKS().studentBook || {};
  const q = ($('sbSearch').value || '').trim().toLowerCase();
  const units = getUnitsList();
  const allGram = getAllGrammar();

  const revLabels = {
    rev4: '📚 복습 4 — الوحدات 10 إلى 12',
    rev5: '📚 복습 5 — الوحدات 13 إلى 15',
    rev6: '📚 복습 6 — الوحدات 16 إلى 18',
  };

  const byRev = { rev4: [], rev5: [], rev6: [] };
  units.forEach((u) => {
    const customV = (state.hub.customVocab && state.hub.customVocab[u.unitNum]) || [];
    const customT = (state.hub.customTexts && state.hub.customTexts[u.unitNum]) || [];
    const allVocab = [...customV];
    const allTexts = [...customT];
    u.codes.forEach((code) => {
      const d = sb[code] || { vocab: [], texts: [] };
      (d.vocab || []).forEach((v) => allVocab.push(v));
      (d.texts || []).forEach((t) => { if (!isCultureText(t) && !isPronunciationText(t)) allTexts.push(t); });
    });

    if (q) {
      const hay = [
        u.unitNum, u.title,
        ...u.lessons.map((l) => l.title),
        ...allVocab.map((v) => v.kr + ' ' + v.ar),
        ...allTexts.flatMap((t) => [t.title || '', ...(t.lines || []).map((l) => l.kr + ' ' + l.ar)]),
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return;
    }

    const gCnt = allGram.filter((g) => String(g.lessonId || '').startsWith(u.unitNum + '-') || String(g.unitNum || '') === u.unitNum).length;
    const wbCnt = getUnitWorkbookExercises(u.unitNum).length;
    byRev[u.reviewId].push({ u, vCnt: allVocab.length, tCnt: allTexts.length, gCnt, wbCnt });
  });

  const html = ['rev4', 'rev5', 'rev6'].map((rk) => {
    const arr = byRev[rk];
    if (!arr.length) return '';
    const cards = arr.map(({ u, vCnt, tCnt, gCnt, wbCnt }) => `
      <div class="unit-card" data-unitnum="${u.unitNum}">
        <div class="unit-card-top">
          <div class="unit-card-title">${escapeHtml(u.title)}</div>
          <div class="score-badge">${u.unitNum}단원</div>
        </div>
        <div class="unit-card-lessons">
          ${u.lessons.map((l) => `<div>• ${escapeHtml(l.title)}</div>`).join('')}
        </div>
        <div class="unit-card-meta">
          <span>🔤 ${vCnt} كلمة</span>
          <span>• 📜 ${tCnt} نصوص (💬🎧📰✍️)</span>
          <span>• 📐 ${gCnt} قواعد</span>
          <span>• 📘 ${wbCnt} تمرين</span>
        </div>
      </div>`).join('');
    return `<div class="unit-header">${revLabels[rk]}</div>${cards}`;
  }).join('');

  $('sbDirectory').innerHTML = html || '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش نتائج مطابقة</div>';
  $('sbDirectory').querySelectorAll('.unit-card').forEach((card) => {
    card.addEventListener('click', () => openSbUnit(card.dataset.unitnum));
  });
}

function openSbUnit(unitNum) {
  state.selectedUnitNum = String(unitNum);
  state.activeSbSub = 'vocab';
  state.sbVocabFilter = 'all';
  state.sbSkillFilter = 'all';
  $('sbVocabFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.toggle('active', x.dataset.vf === 'all'));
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
  const unitNum = state.selectedUnitNum;
  if (!unitNum) return;
  const u = getUnitInfo(unitNum);
  const sb = BOOKS().studentBook || {};

  $('sbLessonHeader').innerHTML = `
    <div class="kr-ltr" style="font-family:'Noto Sans KR',sans-serif; font-size:16.5px; font-weight:800; color:var(--teal-dark);">${escapeHtml(u.title)}</div>
    <div class="kr-ltr" style="font-family:'Noto Sans KR',sans-serif; font-size:12.5px; color:var(--muted); margin-top:4px; line-height:1.55;">
      ${u.lessons.map((l) => `<div>• ${escapeHtml(l.title)}</div>`).join('')}
    </div>
  `;

  // Update -1 / -2 vocab filter labels dynamically (e.g. 10-1 / 10-2)
  const chip1 = $('sbVocabFilterChips').querySelector('[data-vf="1"]');
  const chip2 = $('sbVocabFilterChips').querySelector('[data-vf="2"]');
  if (chip1) chip1.textContent = `${unitNum}-1`;
  if (chip2) chip2.textContent = `${unitNum}-2`;

  // 1) UNIFIED VOCAB IMAGES + VOCAB GRID (-1 + -2 + Custom User Vocab!)
  const vImgs = [];
  u.codes.forEach((code) => {
    ((sb[code] && sb[code].vocabImgs) || []).forEach((src) => vImgs.push({ src, code }));
  });
  $('sbVocabImgs').innerHTML = vImgs.map((it, idx) => `
    <div class="book-img-thumb" data-zoom="${escapeHtml(it.src)}">
      <img src="./${escapeHtml(it.src)}" loading="lazy" alt="كلمات ${escapeHtml(it.code)} (${idx + 1})" />
      <div class="book-img-cap">🔍 كلمات ${escapeHtml(it.code)}</div>
    </div>`).join('');
  $('sbVocabImgs').querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));

  const vFlags = state.hub.vocabFlags || {};
  const vocabAll = [];
  const customV = (state.hub.customVocab && state.hub.customVocab[unitNum]) || [];
  customV.forEach((v, cIdx) => {
    vocabAll.push({ kr: v.kr, ar: v.ar, tag: '⭐ إضافتك', key: `u${unitNum}::custom::${v.kr}`, part: 'custom', cIdx, isCustom: true });
  });
  u.codes.forEach((code) => {
    const part = code.endsWith('-1') ? '1' : '2';
    ((sb[code] && sb[code].vocab) || []).forEach((v) => {
      vocabAll.push({ kr: v.kr, ar: v.ar, tag: code, key: `${code}::${v.kr}`, part, isCustom: false });
    });
  });

  const vf = state.sbVocabFilter;
  const visibleVocab = vocabAll.filter((v) => {
    if (vf === 'all') return true;
    if (vf === 'hard') return vFlags[v.key] === 'hard';
    return v.part === vf;
  });

  $('sbVocabGrid').classList.toggle('collapse-ar', !state.vocabShowAllAr);
  $('sbVocabGrid').innerHTML = visibleVocab.length ? visibleVocab.map((v) => {
    const fl = vFlags[v.key] || '';
    const dot = fl === 'hard' ? '🔴' : fl === 'ok' ? '🟢' : '⚪';
    const isArOpen = state.vocabShowAllAr || !!state.openAr['v::' + v.key];
    return `<div class="vocab-card ${fl ? 'flag-' + fl : ''}" data-vkey="${escapeHtml(v.key)}">
      <div class="vocab-top">
        <div class="vocab-kr">${escapeHtml(v.kr)}</div>
        <span class="vocab-dot" title="اضغط لتغيير الحالة (صعب/متقن)">${dot}</span>
      </div>
      <div class="vocab-ar ${isArOpen ? 'ar-open' : ''}">${escapeHtml(v.ar)}</div>
      <div class="vocab-foot">
        <span class="mini-tag ${v.isCustom ? 'custom' : ''}">${escapeHtml(v.tag)}</span>
        <div style="display:flex; gap:4px; align-items:center;">
          ${!state.vocabShowAllAr ? `<span style="font-size:10.5px; color:var(--muted);">${isArOpen ? '🙈' : '👁 معنى'}</span>` : ''}
          ${v.isCustom ? `<button type="button" class="btn-del-mini btn-del-cvocab" data-cidx="${v.cIdx}">🗑</button>` : ''}
        </div>
      </div>
    </div>`;
  }).join('') : '<div class="panel-card" style="grid-column:1/-1; text-align:center; color:var(--muted);">مفيش كلمات في الفلتر ده — تقدر تضيف كلماتك بالزرار فوق!</div>';

  $('sbVocabGrid').querySelectorAll('.btn-del-cvocab').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(btn.dataset.cidx);
      if (state.hub.customVocab && state.hub.customVocab[unitNum]) {
        state.hub.customVocab[unitNum].splice(idx, 1);
        saveHubCloud(true);
        renderSbLessonView();
        renderSbDirectory();
        renderReviewBank();
        showToast('🗑 تم حذف الكلمة');
      }
    });
  });

  $('sbVocabGrid').querySelectorAll('.vocab-dot').forEach((dotEl) => {
    dotEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = dotEl.closest('.vocab-card').dataset.vkey;
      if (!state.hub.vocabFlags) state.hub.vocabFlags = {};
      const cur = state.hub.vocabFlags[key] || '';
      state.hub.vocabFlags[key] = cur === '' ? 'hard' : cur === 'hard' ? 'ok' : '';
      saveHubCloud();
      renderSbLessonView();
      renderReviewBank();
    });
  });

  $('sbVocabGrid').querySelectorAll('.vocab-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.btn-del-cvocab') || e.target.closest('.vocab-dot')) return;
      if (e.target.classList.contains('vocab-kr') && $('sbVocabGrid').classList.contains('hide-kr')) {
        e.target.classList.toggle('revealed'); return;
      }
      const key = card.dataset.vkey;
      state.openAr['v::' + key] = !state.openAr['v::' + key];
      renderSbLessonView();
    });
  });

  // 2) UNIFIED TEXTS ACROSS THE 4 CORE SKILLS (Culture removed! Pronunciation moved to its own 🔊 tab!)
  const lineFlags = state.hub.textLineFlags || {};
  const blockFlags = state.hub.textBlockFlags || {};
  const allTexts = [];

  const customTexts = (state.hub.customTexts && state.hub.customTexts[unitNum]) || [];
  customTexts.forEach((ct, cIdx) => {
    allTexts.push({
      t: ct,
      scKey: `u${unitNum}::ct::${ct.id || cIdx}`,
      lessonTag: '⭐ إضافتك',
      isCustom: true,
      cIdx,
    });
  });

  u.codes.forEach((code) => {
    const sbData = sb[code] || { texts: [] };
    (sbData.texts || []).forEach((t, origIdx) => {
      if (isCultureText(t) || isPronunciationText(t)) return;
      allTexts.push({
        t,
        scKey: `${code}::${origIdx}`,
        lessonTag: code,
        isCustom: false,
      });
    });
    const legacyLines = (state.hub.lessonTexts && state.hub.lessonTexts[code] && state.hub.lessonTexts[code].lines) || [];
    if (legacyLines.length) {
      allTexts.push({
        t: { title: `إضافاتك السابقة (${code})`, skill: 'custom', kind: 'custom', lines: legacyLines },
        scKey: `${code}::legacy`,
        lessonTag: '⭐ إضافتك',
        isCustom: false,
      });
    }
  });

  const skf = state.sbSkillFilter;
  const visibleTexts = allTexts.filter(({ t, isCustom }) => {
    if (skf === 'all') return true;
    if (skf === 'custom') return isCustom || getTextSkill(t) === 'custom';
    return getTextSkill(t) === skf;
  });

  const sbListenQMap = BOOKS().sbListeningQuestions || {};
  if ($('sbGramLegend')) $('sbGramLegend').innerHTML = renderUnitGramLegend(unitNum);

  $('sbTextsBox').innerHTML = visibleTexts.length ? visibleTexts.map(({ t, scKey, lessonTag, isCustom, cIdx }) => {
    const sk = getTextSkill(t);
    const kLabel = sk === 'listening' ? '🎧 استماع' : sk === 'reading' ? '📰 قراءة' : sk === 'writing' ? '✍️ كتابة' : sk === 'custom' ? '⭐ إضافتك' : '💬 محادثة';
    const hasScenarios = Array.isArray(t.scenarios) && t.scenarios.length > 0;
    const activeScIdx = hasScenarios && state.activeScenarios[scKey] !== undefined ? state.activeScenarios[scKey] : -1;
    const activeScObj = activeScIdx >= 0 ? t.scenarios[activeScIdx] : null;
    const isBlockHard = blockFlags[scKey] === 'hard';
    const isLineMode = !!state.lineByLineBlocks[scKey];
    const isArOpen = state.sbShowAllAr || !!state.openAr[scKey];
    const isListen = sk === 'listening';
    const isScriptOpen = !isListen || !!state.openScripts['sb::' + scKey];
    const lines = t.lines || [];
    const isDialogue = lines.some((ln) => ln.speaker) || sk === 'speaking';

    const subtitleHtml = t.subtitleKr ? `<div class="sb-subtitle-kr">📌 ${escapeHtml(t.subtitleKr)}</div>` : '';

    const imgHtml = t.pageImg ? `
      <div class="book-img-strip">
        <div class="book-img-thumb" data-zoom="${escapeHtml(t.pageImg)}">
          <img src="./${escapeHtml(t.pageImg)}" loading="lazy" alt="صورة ${escapeHtml(t.title)}" />
          <div class="book-img-cap">🔍 صورة الكتاب الأصلية عالية الدقة (اضغط للزوم)</div>
        </div>
      </div>` : '';

    // Student's Book Listening Comprehension Questions (with EXACT official Korean headings & titles!)
    const lQs = isListen ? (sbListenQMap[scKey] || []) : [];
    let listenQsHtml = '';
    if (lQs.length) {
      const secHeadKr = lQs[0].sectionHeadingKr || '';
      const secHeadAr = lQs[0].sectionHeadingAr || '';
      listenQsHtml = `<div class="sb-listen-qs">
        <div class="sb-listen-qs-head">
          <span>📝 أسئلة الاستماع من الكتاب (${lQs.length} أسئلة — اسمع وحل الأول!)</span>
        </div>
        ${secHeadKr ? `<div class="sb-sec-head-kr">${escapeHtml(secHeadKr)}</div>` : ''}
        ${secHeadAr ? `<div class="sb-sec-head-ar">${escapeHtml(secHeadAr)}</div>` : ''}
        ${lQs.map((q) => {
          const picked = state.sbListenPicked[q.id];
          const hasOpts = q.options && q.options.length > 0 && q.answerIndex >= 0;
          const showAns = picked !== undefined || !!state.openAr['sblq::' + q.id];
          const optsHtml = hasOpts ? `<div class="rev-mcq-opts" data-sblqid="${escapeHtml(q.id)}">
            ${q.options.map((opt, oi) => {
              let cls = '';
              if (showAns) {
                if (oi === q.answerIndex) cls = 'correct';
                else if (picked === oi) cls = 'wrong';
              }
              return `<button type="button" class="rev-mcq-opt sblq-opt ${cls}" data-sblqid="${escapeHtml(q.id)}" data-oi="${oi}">${escapeHtml(opt)}</button>`;
            }).join('')}
          </div>` : '';
          return `<div class="wb-ex-card" style="margin-bottom:7px; padding:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; flex-wrap:wrap;">
              ${renderSourceBadge(q.sourceBadge || `📕 SB ${lessonTag} • 듣기`)}
              ${q.promptAr ? `<span style="font-size:11.5px; color:var(--muted); font-weight:700;">${escapeHtml(q.promptAr)}</span>` : ''}
            </div>
            ${q.headingKr ? `<div class="sb-q-head-kr">${escapeHtml(q.headingKr)}</div>` : ''}
            <div class="wb-qkr" style="margin-bottom:6px;">${escapeHtml(q.num && !String(q.qKr || '').startsWith(String(q.num)) ? (q.num + ') ') : '')}${escapeHtml(q.qKr || '')}</div>
            ${optsHtml}
            <button type="button" class="btn btn-sm btn-sblq-ans" data-sblqid="${escapeHtml(q.id)}">${showAns ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية'}</button>
            <div class="wb-ans-box ${showAns ? '' : 'hidden'}">
              <div class="wb-ans-kr">✅ ${escapeHtml(q.answer || '')}</div>
              ${q.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(q.explainAr)}</div>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;
    }

    let scriptToggleHtml = '';
    if (isListen) {
      scriptToggleHtml = `<div style="margin:7px 0; display:flex; gap:6px; flex-wrap:wrap;">
        <button type="button" class="btn btn-sm btn-sb-script" data-skey="${escapeHtml(scKey)}">
          ${isScriptOpen ? '🙈 إخفاء سكريبت الاستماع' : '👁 إظهار سكريبت الاستماع (듣기 지문)'}
        </button>
        ${isScriptOpen ? `<button type="button" class="btn btn-sm btn-blk-ar" data-arkey="${escapeHtml(scKey)}">${isArOpen ? '🙈 إخفاء الترجمة' : '👁 إظهار الترجمة'}</button>` : ''}
      </div>`;
    }

    let bodyHtml = '';
    if (isScriptOpen) {
      if (!isLineMode) {
        if (isDialogue) {
          const krLines = lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${highlightUnitGrammar(renderSlottedText(ln.kr, activeScObj, 'kr'), unitNum)}</div>`).join('');
          const arLines = lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${renderSlottedText(ln.ar, activeScObj, 'ar')}</div>`).join('');
          bodyHtml = `<div class="full-kr-box">${krLines}</div>${isArOpen ? `<div class="full-ar-box">${arLines}</div>` : ''}`;
        } else {
          const krParagraph = lines.map((ln) => highlightUnitGrammar(renderSlottedText(ln.kr, activeScObj, 'kr'), unitNum)).join(' ');
          const arParagraph = lines.map((ln) => renderSlottedText(ln.ar, activeScObj, 'ar')).join(' ');
          bodyHtml = `<div class="full-kr-box">${krParagraph}</div>${isArOpen ? `<div class="full-ar-box">${arParagraph}</div>` : ''}`;
        }
      } else {
        bodyHtml = lines.map((ln, lIdx) => {
          const fKey = `${scKey}::${lIdx}`;
          const fl = lineFlags[fKey] || 'normal';
          const icon = fl === 'hard' ? '🔴' : fl === 'review' ? '🟡' : fl === 'ok' ? '🟢' : String(lIdx + 1);
          const krHtml = highlightUnitGrammar(renderSlottedText(ln.kr, activeScObj, 'kr'), unitNum);
          const arHtml = renderSlottedText(ln.ar, activeScObj, 'ar');
          return `<div class="sentence-item flag-${fl}" data-fkey="${fKey}">
            <div class="sent-num">${icon}</div>
            <div class="sent-body">
              <div class="sent-kr">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${krHtml}</div>
              ${isArOpen ? `<div class="sent-ar">${arHtml}</div>` : ''}
            </div>
          </div>`;
        }).join('');
      }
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

    const hasAudio = hasAudioForKey(scKey);
    const audioBoxHtml = renderAudioBoxHtml(scKey);

    // Exact User-Requested Order for Listening (and clean order for all texts):
    // 1) Official Book Page Image -> 2) MP3 Audio Player -> 3) Questions (with official headings) -> 4) Script Toggle -> 5) Script/Body -> 6) Scenarios!
    return `<div class="text-block ${isBlockHard ? 'flag-hard' : ''}">
      <div class="text-block-head">
        <div class="text-block-title kr-ltr"><span class="mini-tag ${isCustom ? 'custom' : ''}" style="margin-right:5px;">${escapeHtml(lessonTag)}</span>${escapeHtml(t.title)}</div>
        <div class="text-block-acts">
          <span class="kind-pill ${sk}">${kLabel}</span>
          ${!hasAudio ? `<button type="button" class="mini-act audio-add-btn btn-audio-pick" data-akey="${escapeHtml(scKey)}">🎧 ${isListen ? 'أضف MP3' : 'صوت'}</button>` : ''}
          ${!isListen ? `<button type="button" class="mini-act btn-blk-ar" data-arkey="${escapeHtml(scKey)}">${isArOpen ? '🙈 ترجمة' : '👁 ترجمة'}</button>` : ''}
          <button type="button" class="mini-act btn-blk-flag" data-bkey="${scKey}">${isBlockHard ? '🔴 صعب' : '⚪ صعب'}</button>
          ${isScriptOpen ? `<button type="button" class="mini-act btn-blk-mode" data-bkey="${scKey}">${isLineMode ? '📄 نص كامل' : '🔀 سطر بسطر'}</button>` : ''}
          ${isCustom ? `<button type="button" class="btn-del-mini btn-del-ctext" data-cidx="${cIdx}">🗑</button>` : ''}
        </div>
      </div>
      ${subtitleHtml}
      ${imgHtml}
      ${audioBoxHtml}
      ${listenQsHtml}
      ${scriptToggleHtml}
      ${bodyHtml}
      ${scenariosHtml}
    </div>`;
  }).join('') : '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش نصوص في الفلتر ده — تقدر تضيف نصوصك بالكاميرا أو يدوي فوق!</div>';

  // If user selected 'writing' or 'all', also attach the rich 2-Model Editable Writing Card for this Unit!
  const unitWr = (skf === 'all' || skf === 'writing') ? getAllWriting().find((x) => x.id === `wr_u${unitNum}`) : null;
  if (unitWr) {
    $('sbTextsBox').innerHTML += `<div class="unit-header">✍️ نموذجَي الكتابة للوحدة (${unitNum}단원 — فورما TOPIK 300자 원고지)</div>` + renderWritingCardsHtml([unitWr], state.sbShowAllAr, true);
    bindWritingCardEvents($('sbTextsBox'), [unitWr], () => renderSbLessonView());
  }

  $('sbTextsBox').querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));
  $('sbTextsBox').querySelectorAll('[data-sckey]').forEach((el) => {
    el.addEventListener('click', () => {
      state.activeScenarios[el.dataset.sckey] = Number(el.dataset.scidx);
      renderSbLessonView();
    });
  });
  $('sbTextsBox').querySelectorAll('.btn-blk-ar').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.arkey;
      state.openAr[k] = !(state.sbShowAllAr || state.openAr[k]);
      renderSbLessonView();
    });
  });
  $('sbTextsBox').querySelectorAll('.btn-sb-script').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = 'sb::' + btn.dataset.skey;
      state.openScripts[k] = !state.openScripts[k];
      renderSbLessonView();
    });
  });
  $('sbTextsBox').querySelectorAll('.sblq-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sbListenPicked[btn.dataset.sblqid] = Number(btn.dataset.oi);
      renderSbLessonView();
    });
  });
  $('sbTextsBox').querySelectorAll('.btn-sblq-ans').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = 'sblq::' + btn.dataset.sblqid;
      state.openAr[k] = !state.openAr[k];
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
  $('sbTextsBox').querySelectorAll('.btn-del-ctext').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('حذف النص المضاف ده؟')) return;
      const idx = Number(btn.dataset.cidx);
      if (state.hub.customTexts && state.hub.customTexts[unitNum]) {
        state.hub.customTexts[unitNum].splice(idx, 1);
        saveHubCloud(true);
        renderSbLessonView();
        renderSbDirectory();
        renderReviewBank();
        showToast('🗑 تم حذف النص');
      }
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
  bindAudioEvents($('sbTextsBox'));

  // 3) UNIFIED UNIT GRAMMAR (All grammar points of -1 & -2 + Custom!)
  const unitGrammars = getAllGrammar().filter((g) => String(g.lessonId || '').startsWith(unitNum + '-') || String(g.unitNum || '') === unitNum);
  $('sbLessonGrammarBox').innerHTML = renderGrammarCardsHtml(unitGrammars, true);
  bindGrammarCardEvents($('sbLessonGrammarBox'), () => { renderSbLessonView(); renderGrammarTab(); renderReviewBank(); renderSbDirectory(); });

  // 4) UNIFIED UNIT WORKBOOK EXERCISES (Exact 12-Page Structure: 6p Lesson -1 + 6p Lesson -2 + Custom!)
  const unitWbSections = getUnitWorkbookSections(unitNum);
  $('sbLessonWbBox').innerHTML = renderWbSectionsHtml(unitWbSections, false, 'all');
  bindWbExerciseEvents($('sbLessonWbBox'));
}

// ==================== TAB 3: WORKBOOK (FULL 12-PAGE UNITS + VERBATIM 복습 4–6 + UNIFIED QUESTION BANK) ====================

function renderWbTablesHtml(tables, forceReveal = false, prefixId = 'tbl') {
  if (!Array.isArray(tables) || !tables.length) return '';
  return tables.map((tbl, ti) => {
    const tid = tbl._tid || `${prefixId}_${ti}`;
    const isRevealed = forceReveal || state.wbTableReveal[tid] !== false;
    // Default: show answers cleanly when studying OR allow hiding all cells to quiz yourself!
    const groupsHtml = (tbl.groups || []).map((grp) => `
      <table class="wb-conj-tbl">
        <thead>
          <tr>
            <th>${escapeHtml(grp.headerBase || '원형')}</th>
            <th>${escapeHtml(grp.headerForm || '')}</th>
          </tr>
        </thead>
        <tbody>
          ${(grp.rows || []).map((r) => {
            const isEx = !!r.isExample;
            const maskedCls = (!isEx && !isRevealed) ? 'masked' : '';
            const noteHtml = r.note ? `<span class="conj-note">${escapeHtml(r.note)}</span>` : '';
            return `<tr>
              <td class="wb-conj-base">${escapeHtml(r.base || '')}</td>
              <td class="wb-conj-ans ${isEx ? 'is-example' : maskedCls}" data-isex="${isEx ? '1' : '0'}">${escapeHtml(r.form || '')}${noteHtml}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`).join('');

    return `<div class="wb-conj-card" data-tid="${escapeHtml(tid)}">
      <div class="wb-conj-top">
        <div style="flex:1; min-width:0;">
          ${tbl.sourceBadge ? `<div style="margin-bottom:4px;">${renderSourceBadge(tbl.sourceBadge)}</div>` : ''}
          <div class="wb-conj-title-kr">${escapeHtml(tbl.titleKr || ((tbl.num || '1.') + ' 빈칸에 알맞게 쓰세요.'))}</div>
          ${tbl.titleAr ? `<div class="wb-conj-title-ar">${formatBidiAr(tbl.titleAr)}</div>` : ''}
        </div>
        <button type="button" class="btn btn-sm btn-conj-toggle" data-tid="${escapeHtml(tid)}">${isRevealed ? '🙈 اختبر نفسك (إخفاء الجدول)' : '👁 إظهار كل الجدول'}</button>
      </div>
      <div class="wb-conj-grid">${groupsHtml}</div>
    </div>`;
  }).join('');
}

function renderWbSectionsHtml(sections, forceReveal, secFilter = 'all') {
  const wbFlags = state.hub.wbFlags || {};
  const visible = (sections || []).filter((s) => secFilter === 'all' || s.id === secFilter);
  if (!visible.length) return '<div class="panel-card" style="text-align:center; color:var(--muted);">لا توجد تمارين مسجلة لهذه الوحدة.</div>';

  return visible.map((sec) => {
    const imgsHtml = (sec.pageImgs && sec.pageImgs.length) ? `
      <div class="book-img-strip">
        ${sec.pageImgs.map((src, idx) => `
          <div class="book-img-thumb" data-zoom="${escapeHtml(src)}">
            <img src="./${escapeHtml(src)}" loading="lazy" alt="صفحة الورك بوك ${idx + 1}" />
            <div class="book-img-cap">🔍 ${escapeHtml(sec.lessonId)} (${escapeHtml(sec.bookPages || ('صفحة ' + (idx + 1)))}) — اضغط للزوم</div>
          </div>`).join('')}
      </div>` : '';

    const typeIcon = sec.sectionType === 'vocab' ? '🔤' : sec.sectionType === 'custom' ? '⭐' : '📐';
    const tablesHtml = renderWbTablesHtml(sec.tables, forceReveal, sec.id);
    const exs = sec.exercises || [];
    let lastGroup = null;
    const exHtml = exs.map((ex, i) => {
      const isHard = wbFlags[ex.id] === 'hard';
      let groupBanner = '';
      if (ex.exGroup && ex.exGroup !== lastGroup) {
        lastGroup = ex.exGroup;
        const wbChips = (Array.isArray(ex.wordBank) && ex.wordBank.length) ? `
          <div class="wb-wordbank">
            <div class="wb-wordbank-lbl">📦 صندوق الكلمات (<span dir="ltr">보기</span>):</div>
            <div class="wb-wordbank-chips">${ex.wordBank.map((w) => `<span class="wb-wb-chip">${escapeHtml(w)}</span>`).join('')}</div>
          </div>` : '';
        const exBox = ex.exampleKr ? `
          <div class="wb-example-box"><span class="wb-example-lbl">보기 مثال</span>${escapeHtml(ex.exampleKr)}</div>` : '';
        groupBanner = `<div class="wb-group-banner">
          <div class="wb-group-kr">${escapeHtml(ex.exGroup)}</div>
          ${ex.promptAr ? `<div class="wb-group-ar">${formatBidiAr(ex.promptAr)}</div>` : ''}
          ${wbChips}
          ${exBox}
        </div>`;
      }
      const badge = renderSourceBadge(ex.sourceBadge || `📘 WB ${sec.lessonId} ${sec.bookPages || ''}`, ex.isCustom ? 'custom' : '');
      return `${groupBanner}
      <div class="wb-ex-card ${isHard ? 'flag-hard' : ''}" data-wbid="${escapeHtml(ex.id)}" data-u="${escapeHtml(ex.unitNum || '')}">
        <div class="wb-ex-top">
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            ${badge}
          </div>
          <div style="display:flex; gap:5px; align-items:center;">
            <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wb-flag">${isHard ? '🔴 صعب' : '⚪ صعب'}</button>
            ${ex.isCustom ? `<button type="button" class="btn-del-mini btn-del-cwb" data-wbid="${escapeHtml(ex.id)}" data-u="${escapeHtml(ex.unitNum || '')}">🗑</button>` : ''}
          </div>
        </div>
        ${(!ex.exGroup && ex.promptAr) ? `<div class="wb-prompt">${formatBidiAr(ex.promptAr)}</div>` : ''}
        <div class="wb-qkr" style="white-space:pre-line;">${escapeHtml(ex.qKr || ex.korean || '')}</div>
        <button type="button" class="btn btn-sm btn-wb-toggle">${forceReveal ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية (모범 답안)'}</button>
        <div class="wb-ans-box ${forceReveal ? '' : 'hidden'}">
          <div class="wb-ans-kr" style="white-space:pre-line;">✅ ${escapeHtml(ex.answer || '')}</div>
          ${ex.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(ex.explainAr)}</div>` : ''}
        </div>
      </div>`;
    }).join('');

    const tblRowsCnt = (sec.tables || []).reduce((acc, t) => acc + (t.groups || []).reduce((a2, g) => a2 + (g.rows || []).length, 0), 0);
    return `<div class="wb-section-block">
      <div class="wb-section-head">
        <div class="wb-section-title">${typeIcon} ${escapeHtml(sec.title)}</div>
        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
          ${sec.bookPages ? `<span class="src-badge">📘 ${escapeHtml(sec.bookPages)}</span>` : ''}
          ${tblRowsCnt ? `<span class="mini-tag" style="background:#e9efe2; color:#2f5422;">📊 جدول (${tblRowsCnt})</span>` : ''}
          <span class="mini-tag">${exs.length} سؤال</span>
        </div>
      </div>
      ${imgsHtml}
      ${tablesHtml}
      ${exHtml}
    </div>`;
  }).join('');
}

function renderWbExercisesHtml(exercises, forceReveal) {
  const wbFlags = state.hub.wbFlags || {};
  if (!exercises.length) return '<div class="panel-card" style="text-align:center; color:var(--muted);">لا توجد تمارين مسجلة.</div>';
  return exercises.map((ex, i) => {
    const isHard = wbFlags[ex.id] === 'hard';
    const badge = renderSourceBadge(ex.sourceBadge || `📘 WB ${ex.lessonTag || ''}`, ex.badgeKind || (ex.isCustom ? 'custom' : ''));
    return `<div class="wb-ex-card ${isHard ? 'flag-hard' : ''}" data-wbid="${escapeHtml(ex.id)}" data-u="${escapeHtml(ex.unitNum || '')}">
      <div class="wb-ex-top">
        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
          ${badge}
        </div>
        <div style="display:flex; gap:5px; align-items:center;">
          <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wb-flag">${isHard ? '🔴 صعب' : '⚪ صعب'}</button>
          ${ex.isCustom ? `<button type="button" class="btn-del-mini btn-del-cwb" data-wbid="${escapeHtml(ex.id)}" data-u="${escapeHtml(ex.unitNum || '')}">🗑</button>` : ''}
        </div>
      </div>
      ${ex.exGroup ? `<div class="wb-prompt" style="direction:ltr; text-align:left; font-family:'Noto Sans KR',sans-serif; color:var(--teal);">${escapeHtml(ex.exGroup)}</div>` : ''}
      ${ex.promptAr ? `<div class="wb-prompt">${escapeHtml(ex.promptAr)}</div>` : ''}
      <div class="wb-qkr" style="white-space:pre-line;">${escapeHtml(ex.qKr || ex.korean || '')}</div>
      <button type="button" class="btn btn-sm btn-wb-toggle">${forceReveal ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية والشرح'}</button>
      <div class="wb-ans-box ${forceReveal ? '' : 'hidden'}">
        <div class="wb-ans-kr" style="white-space:pre-line;">✅ ${escapeHtml(ex.answer || '')}</div>
        ${ex.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(ex.explainAr)}</div>` : ''}
      </div>
    </div>`;
  }).join('');
}

function bindWbExerciseEvents(container) {
  container.querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));
  container.querySelectorAll('.wb-conj-ans').forEach((cell) => {
    if (cell.dataset.isex === '1') return;
    cell.addEventListener('click', () => cell.classList.toggle('masked'));
  });
  container.querySelectorAll('.btn-conj-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.tid;
      const cur = state.wbTableReveal[tid] !== false;
      state.wbTableReveal[tid] = !cur;
      const card = btn.closest('.wb-conj-card');
      if (card) {
        card.querySelectorAll('.wb-conj-ans[data-isex="0"]').forEach((c) => c.classList.toggle('masked', cur));
        btn.textContent = cur ? '👁 إظهار كل الجدول' : '🙈 اختبر نفسك (إخفاء الجدول)';
      }
    });
  });
  container.querySelectorAll('.btn-wb-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.nextElementSibling;
      const hidden = box.classList.toggle('hidden');
      btn.textContent = hidden ? '👁 إظهار الإجابة النموذجية (모범 답안)' : '🙈 إخفاء الإجابة';
    });
  });
  container.querySelectorAll('.btn-wb-flag').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.closest('.wb-ex-card').dataset.wbid;
      if (!state.hub.wbFlags) state.hub.wbFlags = {};
      state.hub.wbFlags[id] = state.hub.wbFlags[id] === 'hard' ? '' : 'hard';
      saveHubCloud();
      renderWbExercises();
      if (state.selectedUnitNum) renderSbLessonView();
      renderGrammarTab();
      renderReviewBank();
    });
  });
  container.querySelectorAll('.btn-del-cwb').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('حذف التمرين المضاف ده؟')) return;
      const uNum = btn.dataset.u;
      const wid = btn.dataset.wbid;
      if (state.hub.customWbExercises && state.hub.customWbExercises[uNum]) {
        state.hub.customWbExercises[uNum] = state.hub.customWbExercises[uNum].filter((x) => x.id !== wid);
        saveHubCloud(true);
        renderWbExercises();
        if (state.selectedUnitNum) renderSbLessonView();
        renderSbDirectory();
        renderReviewBank();
        showToast('🗑 تم حذف التمرين');
      }
    });
  });
}

function renderWbExercises() {
  const unitNum = $('wbLessonSelect').value || '10';
  const sections = getUnitWorkbookSections(unitNum);
  const validIds = new Set(sections.map((s) => s.id));
  if (state.wbUnitSecFilter !== 'all' && !validIds.has(state.wbUnitSecFilter)) {
    state.wbUnitSecFilter = 'all';
  }

  // Render 6-section (12-page) filter chips cleanly with exact Lesson + Grammar names!
  const chipsEl = $('wbUnitSecChips');
  if (chipsEl) {
    const totalEx = sections.reduce((acc, s) => acc + (s.exercises || []).length, 0);
    chipsEl.innerHTML = [
      `<button class="filter-chip ${state.wbUnitSecFilter === 'all' ? 'active' : ''}" data-sec="all">الكل (${totalEx} سؤال)</button>`,
      ...sections.map((s) => {
        const icon = s.sectionType === 'vocab' ? '🔤' : s.sectionType === 'custom' ? '⭐' : '📐';
        const lbl = s.shortLabel
          ? `${icon} ${escapeHtml(s.shortLabel)}`
          : (s.sectionType === 'vocab' ? `🔤 ${escapeHtml(s.lessonId)} كلمات`
            : s.sectionType === 'grammar1' ? `📐 ${escapeHtml(s.lessonId)} قاعدة 1`
            : s.sectionType === 'grammar2' ? `📐 ${escapeHtml(s.lessonId)} قاعدة 2`
            : '⭐ إضافاتي');
        return `<button class="filter-chip ${state.wbUnitSecFilter === s.id ? 'active' : ''}" data-sec="${escapeHtml(s.id)}">${lbl}</button>`;
      }),
    ].join('');
    chipsEl.querySelectorAll('.filter-chip').forEach((c) => {
      c.addEventListener('click', () => {
        state.wbUnitSecFilter = c.dataset.sec;
        renderWbExercises();
      });
    });
  }

  $('wbExercisesList').innerHTML = renderWbSectionsHtml(sections, state.wbRevealAll, state.wbUnitSecFilter);
  bindWbExerciseEvents($('wbExercisesList'));
}

function renderWbListening() {
  const rev = state.wbListenRev;
  const skill = state.wbRevSkill || 'listening';
  const revLabel = rev === 'rev4' ? '복습 4 (الوحدات 10–12)' : rev === 'rev5' ? '복습 5 (الوحدات 13–15)' : '복습 6 (الوحدات 16–18)';
  const revData = (WB_FULL().reviews && WB_FULL().reviews[rev]) || null;
  const scripts = (BOOKS().reviewListening && BOOKS().reviewListening[rev]) || [];
  const wbFlags = state.hub.wbFlags || {};

  // Show/hide the "Toggle all scripts" pill only on Listening skill
  if ($('btnWbRevToggleScripts')) {
    $('btnWbRevToggleScripts').classList.toggle('hidden', skill !== 'listening');
    $('btnWbRevToggleScripts').textContent = state.wbRevShowAllScripts ? '🙈 إخفاء كل السكريبت' : '👁 إظهار كل السكريبت';
  }
  if ($('btnWbRevRevealAns')) {
    $('btnWbRevRevealAns').textContent = state.wbRevRevealAns ? '🙈 إخفاء كل الإجابات' : '👁 إظهار كل الإجابات';
  }

  if (!revData) {
    $('wbListeningBox').innerHTML = '<div class="panel-card">لا توجد بيانات مراجعة.</div>';
    return;
  }

  let html = '';

  // Helper to render interactive MCQ options for a review question
  const renderRevMcq = (q) => {
    if (!q.options || !q.options.length) return '';
    const picked = state.revPickedOpts[q.id];
    const showAns = state.wbRevRevealAns || picked !== undefined;
    return `<div class="rev-mcq-opts" data-qid="${escapeHtml(q.id)}" data-ans="${q.answerIndex}">
      ${q.options.map((opt, idx) => {
        let cls = '';
        if (showAns) {
          if (idx === q.answerIndex) cls = 'correct';
          else if (picked === idx) cls = 'wrong';
        }
        return `<button type="button" class="rev-mcq-opt ${cls}" data-oi="${idx}">${['①','②','③','④'][idx] || (idx + 1)} ${escapeHtml(opt)}</button>`;
      }).join('')}
    </div>`;
  };

  if (skill === 'listening') {
    // 1) Official Full Review Listening MP3 Player right at top!
    const fullListenKey = `wb_full::${rev}::listen`;
    if (hasAudioForKey(fullListenKey)) {
      html += `<div class="panel-card" style="border:1.5px solid #b5dad3; background:#f7fcfb;">
        <h2 style="margin-bottom:7px;">🎧 ملف الاستماع الرسمي الكامل لـ ${revLabel}</h2>
        ${renderAudioBoxHtml(fullListenKey)}
        <div style="font-size:11.5px; color:var(--muted);">💡 اسمع الصوت وجاوب الأسئلة تحت الأول — والسكريبت مخفي افتراضيًا، اضغط <strong>👁 إظهار السكريبت</strong> على أي سؤال لو حبيت تراجعه!</div>
      </div>`;
    }

    // Collect unique workbook page images for quick zoomable overview
    const lQs = revData.listening || [];
    let lastPage = '';
    html += lQs.map((q) => {
      const isHard = wbFlags[q.id] === 'hard';
      const showPageBanner = q.pageImg && (q.hasPicture || q.pageImg !== lastPage);
      if (q.pageImg) lastPage = q.pageImg;

      const scriptObj = typeof q.scriptIdx === 'number' ? scripts[q.scriptIdx] : null;
      const isScriptOpen = state.wbRevShowAllScripts || !!state.openScripts[q.id];
      const wKey = `wb::${rev}::q${q.num}`;
      const showAnsBox = state.wbRevRevealAns || state.revPickedOpts[q.id] !== undefined;

      let scriptHtml = '';
      if (scriptObj) {
        const lines = scriptObj.lines || [];
        const isScrArOpen = state.wbRevShowAllAr || !!state.openAr['revscr::' + q.id];
        scriptHtml = `
          <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <button type="button" class="btn btn-sm btn-toggle-script" data-sid="${escapeHtml(q.id)}">
              ${isScriptOpen ? '🙈 إخفاء السكريبت' : '👁 إظهار السكريبت (듣기 지문)'}
            </button>
            ${isScriptOpen ? `<button type="button" class="btn btn-sm btn-rev-ar" data-arkey="revscr::${escapeHtml(q.id)}">${isScrArOpen ? '🙈 إخفاء الترجمة' : '👁 إظهار الترجمة'}</button>` : ''}
            ${!hasAudioForKey(wKey) ? `<button type="button" class="mini-act audio-add-btn btn-audio-pick" data-akey="${escapeHtml(wKey)}">🎧 أضف مقطع MP3</button>` : ''}
          </div>
          ${isScriptOpen ? `<div class="script-spoiler-box">
            <div style="font-size:11.5px; font-weight:800; color:var(--blue); margin-bottom:6px;">📜 ${escapeHtml(scriptObj.title)}</div>
            <div class="full-kr-box">${lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.kr)}</div>`).join('')}</div>
            ${isScrArOpen ? `<div class="full-ar-box">${lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.ar)}</div>`).join('')}</div>` : ''}
          </div>` : ''}`;
      }

      return `<div class="wb-ex-card ${isHard ? 'flag-hard' : ''}" data-wbid="${escapeHtml(q.id)}">
        <div class="wb-ex-top">
          ${renderSourceBadge(q.sourceBadge || `🎧 ${rev} ${q.bookPage || ''}`, 'rev')}
          <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wb-flag">${isHard ? '🔴 صعب' : '⚪ صعب'}</button>
        </div>
        ${renderAudioBoxHtml(wKey)}
        ${showPageBanner ? `<div class="book-img-strip">
          <div class="book-img-thumb" data-zoom="${escapeHtml(q.pageImg)}">
            <img src="./${escapeHtml(q.pageImg)}" loading="lazy" alt="صورة السؤال ${q.num}" style="${q.hasPicture ? 'height:210px;' : ''}" />
            <div class="book-img-cap">🔍 ${q.hasPicture ? 'صور السؤال الأصلية (اضغط للتكبير)' : ('صفحة الكتاب ' + escapeHtml(q.bookPage || ''))}</div>
          </div>
        </div>` : ''}
        <div class="wb-prompt">${escapeHtml(q.promptAr || '')}</div>
        <div class="wb-qkr">${q.num}. ${escapeHtml(q.qKr || '')}</div>
        ${renderRevMcq(q)}
        <button type="button" class="btn btn-sm btn-wb-toggle">${showAnsBox ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية والشرح'}</button>
        <div class="wb-ans-box ${showAnsBox ? '' : 'hidden'}">
          <div class="wb-ans-kr">✅ ${escapeHtml(q.answer || '')}</div>
          ${q.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(q.explainAr)}</div>` : ''}
        </div>
        ${scriptHtml}
      </div>`;
    }).join('');
  } else if (skill === 'vocabGrammar') {
    const qs = revData.vocabGrammar || [];
    const uniqImgs = [...new Set(qs.map((q) => q.pageImg).filter(Boolean))];
    if (uniqImgs.length) {
      html += `<div class="book-img-strip">${uniqImgs.map((src, i) => `
        <div class="book-img-thumb" data-zoom="${escapeHtml(src)}">
          <img src="./${escapeHtml(src)}" loading="lazy" alt="صفحة ${i + 1}" />
          <div class="book-img-cap">🔍 صفحة المراجعة ${i + 1}</div>
        </div>`).join('')}</div>`;
    }
    html += qs.map((q) => {
      const isHard = wbFlags[q.id] === 'hard';
      const showAnsBox = state.wbRevRevealAns || state.revPickedOpts[q.id] !== undefined;
      return `<div class="wb-ex-card ${isHard ? 'flag-hard' : ''}" data-wbid="${escapeHtml(q.id)}">
        <div class="wb-ex-top">
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            ${renderSourceBadge(q.sourceBadge || `🎯 ${rev} ${q.bookPage || ''}`, 'rev')}
            ${q.grammarId ? `<span class="mini-tag">📐 ${escapeHtml(q.grammarId.replace(/^g/, ''))}</span>` : ''}
          </div>
          <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wb-flag">${isHard ? '🔴 صعب' : '⚪ صعب'}</button>
        </div>
        ${q.promptAr ? `<div class="wb-prompt">${escapeHtml(q.promptAr)}</div>` : ''}
        <div class="wb-qkr" style="white-space:pre-line;">${q.num}. ${escapeHtml(q.qKr || '')}</div>
        ${renderRevMcq(q)}
        <button type="button" class="btn btn-sm btn-wb-toggle">${showAnsBox ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية والشرح'}</button>
        <div class="wb-ans-box ${showAnsBox ? '' : 'hidden'}">
          <div class="wb-ans-kr" style="white-space:pre-line;">✅ ${escapeHtml(q.answer || '')}</div>
          ${q.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(q.explainAr)}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  } else if (skill === 'reading') {
    const qs = revData.reading || [];
    let lastPass = '';
    let lastImg = '';
    html += qs.map((q) => {
      const isHard = wbFlags[q.id] === 'hard';
      const showImg = q.pageImg && q.pageImg !== lastImg;
      if (q.pageImg) lastImg = q.pageImg;
      const showPass = q.passageKr && q.passageKr !== lastPass;
      if (q.passageKr) lastPass = q.passageKr;
      const showAnsBox = state.wbRevRevealAns || state.revPickedOpts[q.id] !== undefined;

      return `<div class="wb-ex-card ${isHard ? 'flag-hard' : ''}" data-wbid="${escapeHtml(q.id)}">
        <div class="wb-ex-top">
          ${renderSourceBadge(q.sourceBadge || `📰 ${rev} ${q.bookPage || ''}`, 'rev')}
          <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wb-flag">${isHard ? '🔴 صعب' : '⚪ صعب'}</button>
        </div>
        ${showImg ? `<div class="book-img-strip">
          <div class="book-img-thumb" data-zoom="${escapeHtml(q.pageImg)}">
            <img src="./${escapeHtml(q.pageImg)}" loading="lazy" alt="صفحة القراءة" />
            <div class="book-img-cap">🔍 صفحة القراءة الأصلية (${escapeHtml(q.bookPage || '')})</div>
          </div>
        </div>` : ''}
        ${showPass ? (() => {
          const pArKey = 'revpass::' + q.id;
          const isPArOpen = state.wbRevShowAllAr || !!state.openAr[pArKey];
          return `<div class="wb-passage-box">
            <div class="full-kr-box" style="white-space:pre-line;">${escapeHtml(q.passageKr)}</div>
            ${q.passageAr ? `<button type="button" class="btn btn-sm btn-rev-ar" data-arkey="${escapeHtml(pArKey)}" style="margin-top:4px;">${isPArOpen ? '🙈 إخفاء الترجمة' : '👁 ترجمة النص بالمصري'}</button>${isPArOpen ? `<div class="full-ar-box" style="white-space:pre-line; margin-top:6px;">${escapeHtml(q.passageAr)}</div>` : ''}` : ''}
          </div>`;
        })() : ''}
        ${q.promptAr ? `<div class="wb-prompt">${escapeHtml(q.promptAr)}</div>` : ''}
        <div class="wb-qkr">${q.num}. ${escapeHtml(q.qKr || '')}</div>
        ${renderRevMcq(q)}
        <button type="button" class="btn btn-sm btn-wb-toggle">${showAnsBox ? '🙈 إخفاء الإجابة' : '👁 إظهار الإجابة النموذجية والشرح'}</button>
        <div class="wb-ans-box ${showAnsBox ? '' : 'hidden'}">
          <div class="wb-ans-kr">✅ ${escapeHtml(q.answer || '')}</div>
          ${q.explainAr ? `<div class="wb-ans-ar">${formatBidiAr(q.explainAr)}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  } else if (skill === 'writing') {
    const w = revData.writing || {};
    const wrItem = getAllWriting().find((x) => x.id === `wr_${rev}`);
    if (wrItem) {
      html = renderWritingCardsHtml([wrItem], state.wbRevShowAllAr, true);
    } else {
      const wArKey = 'revwrite::' + rev;
      const isWArOpen = state.wbRevShowAllAr || !!state.openAr[wArKey];
      html = `<div class="panel-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
          <h2 style="margin:0;">✍️ موضوع الكتابة (쓰기) — ${revLabel}</h2>
          ${w.bookPage ? renderSourceBadge(`✍️ ${revLabel.split(' ')[0]} ${w.bookPage}`, 'rev') : ''}
        </div>
        ${w.pageImg ? `<div class="book-img-strip"><div class="book-img-thumb" data-zoom="${escapeHtml(w.pageImg)}"><img src="./${escapeHtml(w.pageImg)}" loading="lazy" alt="صفحة الكتابة" /><div class="book-img-cap">🔍 صفحة الكتابة الأصلية</div></div></div>` : ''}
        <div class="wb-qkr">${escapeHtml(w.promptKr || '')}</div>
        <div class="wb-prompt">${escapeHtml(w.promptAr || '')}</div>
        <button type="button" class="btn btn-primary btn-sm btn-wb-toggle">${state.wbRevRevealAns ? '🙈 إخفاء النموذج' : '👁 إظهار موضوع نموذجي بقواعد 2B'}</button>
        <div class="wb-ans-box ${state.wbRevRevealAns ? '' : 'hidden'}" style="margin-top:9px;">
          <div class="full-kr-box" style="white-space:pre-line;">${escapeHtml(w.modelKr || '')}</div>
          <button type="button" class="btn btn-sm btn-rev-ar" data-arkey="${wArKey}" style="margin-top:4px;">${isWArOpen ? '🙈 إخفاء الترجمة' : '👁 ترجمة الموضوع بالمصري'}</button>
          ${isWArOpen ? `<div class="full-ar-box" style="white-space:pre-line; margin-top:6px;">${escapeHtml(w.modelAr || '')}</div>` : ''}
        </div>
      </div>`;
    }
  } else if (skill === 'speaking') {
    const sp = revData.speaking || {};
    const imgs = sp.pageImgs || [];
    const qaItems = (sp.qaItems || []).map((qa, idx) => ({
      id: qa.id || `wb_${rev}_sp_${idx + 1}`,
      source: qa.source || `📘 Workbook ${revLabel.split(' ')[0]} (말하기)`,
      grammar: qa.grammar || '',
      qKr: qa.qKr || '',
      qAr: qa.qAr || '',
      easyKr: qa.easyKr || qa.modelKr || '',
      easyAr: qa.easyAr || '',
      advKr: qa.advKr || '',
      advAr: qa.advAr || '',
      isCustom: false,
    }));
    html = `<div class="panel-card" style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
        <h2 style="margin:0;">🗣️ نشاط المحادثة والقصة المصورة (말하기)</h2>
        ${sp.bookPages ? renderSourceBadge(`🗣️ ${sp.bookPages}`, 'rev') : ''}
      </div>
      ${imgs.length ? `<div class="book-img-strip">${imgs.map((src, i) => `
        <div class="book-img-thumb" data-zoom="${escapeHtml(src)}">
          <img src="./${escapeHtml(src)}" loading="lazy" alt="صفحة المحادثة ${i + 1}" style="height:200px;" />
          <div class="book-img-cap">🔍 صفحة المحادثة ${i + 1} (اضغط للتكبير)</div>
        </div>`).join('')}</div>` : ''}
      ${sp.storyPromptAr ? `<div class="edit-hint">📖 ${escapeHtml(sp.storyPromptAr)}</div>` : ''}
    </div>` + renderSpeakingCardsHtml(qaItems, state.wbRevShowAllAr);
  } else if (skill === 'pronunciation') {
    const pr = revData.pronunciation || {};
    html = `<div class="panel-card" style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
        <h2 style="margin:0;">🔊 قواعد وتمارين النطق (발음) — ${revLabel}</h2>
        ${pr.bookPage ? renderSourceBadge(`🔊 ${pr.bookPage}`, 'rev') : ''}
      </div>
      ${pr.pageImg ? `<div class="book-img-strip"><div class="book-img-thumb" data-zoom="${escapeHtml(pr.pageImg)}"><img src="./${escapeHtml(pr.pageImg)}" loading="lazy" alt="صفحة النطق" /><div class="book-img-cap">🔍 صفحة النطق الأصلية</div></div></div>` : ''}
    </div>`;
    html += (pr.rules || []).map((r, rIdx) => {
      const pArKey = `revpron::${rev}::${rIdx}`;
      const isPArOpen = state.wbRevShowAllAr || !!state.openAr[pArKey];
      return `<div class="text-block">
        <div class="text-block-head">
          <div class="text-block-title kr-ltr">${escapeHtml(r.unit || '')}</div>
          <div class="text-block-acts">
            <span class="kind-pill culture">🔊 발음</span>
            <button type="button" class="mini-act btn-rev-ar" data-arkey="${pArKey}">${isPArOpen ? '🙈 ترجمة' : '👁 ترجمة'}</button>
          </div>
        </div>
        ${r.audioKey ? renderAudioBoxHtml(r.audioKey) : ''}
        <div class="g-explain">${formatBidiAr(r.ruleAr || '')}</div>
        ${r.ruleKr ? `<div class="wb-qkr" style="font-size:13px;">${escapeHtml(r.ruleKr)}</div>` : ''}
        <div class="g-examples">${(r.examples || []).map((ex) => `
          <div class="g-ex">
            <div class="g-ex-kr">${escapeHtml(ex.kr)} ${ex.pron ? `<span class="mini-tag" style="margin-left:6px;">${escapeHtml(ex.pron)}</span>` : ''}</div>
            ${(isPArOpen && ex.ar) ? `<div class="g-ex-ar">${escapeHtml(ex.ar)}</div>` : ''}
          </div>`).join('')}</div>
      </div>`;
    }).join('');
  }

  $('wbListeningBox').innerHTML = html || '<div class="panel-card">لا يوجد محتوى.</div>';

  // Bind all interactive events in Review View
  bindWbExerciseEvents($('wbListeningBox'));
  bindAudioEvents($('wbListeningBox'));
  if (skill === 'writing') {
    const wrItem = getAllWriting().find((x) => x.id === `wr_${rev}`);
    if (wrItem) bindWritingCardEvents($('wbListeningBox'), [wrItem], () => renderWbListening());
  }
  if (skill === 'speaking') {
    const qaList = ((revData.speaking && revData.speaking.qaItems) || []).map((qa, idx) => ({
      id: qa.id || `wb_${rev}_sp_${idx + 1}`,
      easyKr: qa.easyKr || qa.modelKr || '',
      easyAr: qa.easyAr || '',
      advKr: qa.advKr || '',
      advAr: qa.advAr || '',
    }));
    bindSpeakingCardEvents($('wbListeningBox'), qaList, () => renderWbListening());
  }
  $('wbListeningBox').querySelectorAll('.btn-rev-ar').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.arkey;
      state.openAr[k] = !(state.wbRevShowAllAr || state.openAr[k]);
      renderWbListening();
    });
  });
  $('wbListeningBox').querySelectorAll('.btn-toggle-script').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.dataset.sid;
      state.openScripts[sid] = !state.openScripts[sid];
      renderWbListening();
    });
  });
  $('wbListeningBox').querySelectorAll('.rev-mcq-opts').forEach((box) => {
    const qid = box.dataset.qid;
    box.querySelectorAll('.rev-mcq-opt').forEach((optBtn) => {
      optBtn.addEventListener('click', () => {
        state.revPickedOpts[qid] = Number(optBtn.dataset.oi);
        renderWbListening();
      });
    });
  });
  $('wbListeningBox').querySelectorAll('.sent-kr, .sent-ar, .full-kr-box, .full-ar-box').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
}

function getQuestionsForBlock(blockId) {
  const fullRevs = WB_FULL().reviews || {};
  const pool = [];
  const custom = (state.hub.customQuestions || []).map((q) => ({
    ...q,
    sourceBadge: q.sourceBadge || '⭐ سؤال من إضافتك',
    badgeKind: 'custom',
  }));
  pool.push(...custom);

  ['rev4', 'rev5', 'rev6'].forEach((rk) => {
    const rv = fullRevs[rk];
    if (!rv) return;
    (rv.vocabGrammar || []).forEach((q) => {
      if (q.options && q.options.length >= 2 && q.answerIndex >= 0) {
        pool.push({
          id: q.id,
          reviewId: rk,
          q: (q.promptAr ? q.promptAr + '\n' : '') + q.qKr,
          options: q.options,
          answerIndex: q.answerIndex,
          explainAr: q.explainAr || '',
          sourceBadge: q.sourceBadge || `🎯 ${rk} ${q.bookPage || ''} • 어휘·문법`,
          badgeKind: 'rev',
          pageImg: q.pageImg || '',
          hasPicture: false,
        });
      }
    });
    (rv.listening || []).forEach((q) => {
      if (q.options && q.options.length >= 2 && q.answerIndex >= 0) {
        pool.push({
          id: q.id,
          reviewId: rk,
          q: (q.promptAr ? q.promptAr + '\n' : '') + q.qKr,
          options: q.options,
          answerIndex: q.answerIndex,
          explainAr: q.explainAr || '',
          sourceBadge: q.sourceBadge || `🎧 ${rk} ${q.bookPage || ''} • 듣기`,
          badgeKind: 'rev',
          pageImg: q.pageImg || '',
          hasPicture: !!q.hasPicture,
          scriptIdx: q.scriptIdx,
        });
      }
    });
    (rv.reading || []).forEach((q) => {
      if (q.options && q.options.length >= 2 && q.answerIndex >= 0) {
        pool.push({
          id: q.id,
          reviewId: rk,
          q: (q.promptAr ? q.promptAr + '\n' : '') + q.qKr,
          options: q.options,
          answerIndex: q.answerIndex,
          explainAr: q.explainAr || '',
          sourceBadge: q.sourceBadge || `📰 ${rk} ${q.bookPage || ''} • 읽기`,
          badgeKind: 'rev',
          pageImg: q.pageImg || '',
          passageKr: q.passageKr || '',
          passageAr: q.passageAr || '',
        });
      }
    });
  });

  if (blockId === 'weak') {
    const wrongIds = new Set(state.hub.wrongQuestionIds || []);
    const wbFlags = state.hub.wbFlags || {};
    const weakQs = pool.filter((q) => wrongIds.has(q.id) || wbFlags[q.id] === 'hard');
    return weakQs.length ? weakQs : pool.slice(0, 12);
  }
  return pool.filter((q) => q.reviewId === blockId);
}

function renderQuizSetup() {
  const b = state.activeReviewBlock;
  const qs = getQuestionsForBlock(b);
  const blockObj = window.SNU2B_DATA.reviewBlocks.find((x) => x.id === b);
  $('reviewBlockMeta').textContent = blockObj
    ? `${blockObj.title} (${blockObj.subtitle}) • متاح ${qs.length} سؤال رسمي من الورك بوك (كلمات + قواعد + استماع + قراءة)!`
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
      sourceBadge: q.sourceBadge || '✨ اختبار تفاعلي',
      badgeKind: q.badgeKind || 'rev',
      reviewId: q.reviewId || '',
      pageImg: q.pageImg || '',
      hasPicture: !!q.hasPicture,
      passageKr: q.passageKr || '',
      passageAr: q.passageAr || '',
      scriptIdx: q.scriptIdx,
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

  // Origin Source Badge!
  $('quizSourceBadge').innerHTML = renderSourceBadge(item.sourceBadge, item.badgeKind);

  // Media box (Picture for picture questions, or Reading passage!)
  let mediaHtml = '';
  if (item.hasPicture && item.pageImg) {
    mediaHtml += `<div class="book-img-strip"><div class="book-img-thumb" data-zoom="${escapeHtml(item.pageImg)}"><img src="./${escapeHtml(item.pageImg)}" style="height:200px;" alt="صورة السؤال" /><div class="book-img-cap">🔍 صورة السؤال (اضغط للتكبير)</div></div></div>`;
  }
  if (item.passageKr) {
    mediaHtml += `<div class="wb-passage-box"><div class="full-kr-box" style="white-space:pre-line;">${escapeHtml(item.passageKr)}</div></div>`;
  }
  $('quizMediaBox').innerHTML = mediaHtml;
  $('quizMediaBox').querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));

  // Hidden-by-default script toggle for listening questions in quiz!
  const scripts = item.reviewId && BOOKS().reviewListening ? (BOOKS().reviewListening[item.reviewId] || []) : [];
  const scObj = typeof item.scriptIdx === 'number' ? scripts[item.scriptIdx] : null;
  if (scObj) {
    const lines = scObj.lines || [];
    $('quizScriptToggleBox').innerHTML = `
      <div style="margin-bottom:9px;">
        <button type="button" id="btnQuizRevealScript" class="btn btn-sm">👁 إظهار سكريبت الاستماع (مخفي افتراضيًا)</button>
        <div id="quizScriptBody" class="script-spoiler-box hidden">
          <div class="full-kr-box">${lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.kr)}</div>`).join('')}</div>
          <div class="full-ar-box">${lines.map((ln) => `<div class="dlg-line">${ln.speaker ? `<span class="sent-speaker">${escapeHtml(ln.speaker)}</span>` : ''}${escapeHtml(ln.ar)}</div>`).join('')}</div>
        </div>
      </div>`;
    $('btnQuizRevealScript').addEventListener('click', (e) => {
      const hidden = $('quizScriptBody').classList.toggle('hidden');
      e.target.textContent = hidden ? '👁 إظهار سكريبت الاستماع (مخفي افتراضيًا)' : '🙈 إخفاء السكريبت';
    });
  } else {
    $('quizScriptToggleBox').innerHTML = '';
  }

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

// ==================== TAB 4: SPEAKING BANK (REUSABLE DUAL-ANSWER EDITABLE CARDS!) ====================

function renderSpeakingCardsHtml(list, showAllAr = false) {
  const flags = state.hub.speakingFlags || {};
  const overrides = state.hub.speakingOverrides || {};
  if (!list || !list.length) {
    return '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش أسئلة محادثة في الفلتر ده.</div>';
  }
  return list.map((sp) => {
    const ov = overrides[sp.id] || {};
    const isHard = flags[sp.id] === 'hard';
    const easyKr = ov.easyKr !== undefined ? ov.easyKr : sp.easyKr;
    const easyAr = ov.easyAr !== undefined ? ov.easyAr : sp.easyAr;
    const advKr = ov.advKr !== undefined ? ov.advKr : sp.advKr;
    const advAr = ov.advAr !== undefined ? ov.advAr : sp.advAr;
    const customList = ov.customAnswers || [];
    const isArOpen = showAllAr || !!state.openAr['sp::' + sp.id];

    return `<div class="sp-card ${isHard ? 'flag-hard' : ''}" data-spid="${escapeHtml(sp.id)}">
      <div class="sp-top">
        <div class="sp-badges">
          <span class="sp-src">${escapeHtml(sp.source || sp.lessonId || '')}</span>
          ${sp.grammar ? `<span class="sp-gram">${escapeHtml(sp.grammar)}</span>` : ''}
        </div>
        <div style="display:flex; gap:5px; align-items:center;">
          <button type="button" class="mini-act btn-sp-ar">${isArOpen ? '🙈 ترجمة' : '👁 ترجمة'}</button>
          <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-sp-flag">${isHard ? '🔴 للمراجعة' : '⚪ علّم'}</button>
          ${sp.isCustom ? `<button type="button" class="btn-del-mini btn-sp-del-q">🗑</button>` : ''}
        </div>
      </div>
      <div class="sp-qkr">${escapeHtml(sp.qKr)}</div>
      ${(isArOpen && sp.qAr) ? `<div class="sp-qar">${escapeHtml(sp.qAr)}</div>` : ''}

      ${!ov.hideEasy && easyKr ? `<div class="sp-ans easy" style="margin-top:8px;">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">🟢 إجابة 1 (سهلة ومباشرة)</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-sp-edit" data-which="easy">✏️ تعديل</button>
            <button type="button" class="mini-act btn-sp-hide" data-which="easy">🗑 شيل</button>
          </div>
        </div>
        <div class="sp-ans-kr">${escapeHtml(easyKr)}</div>
        ${(isArOpen && easyAr) ? `<div class="sp-ans-ar">${escapeHtml(easyAr)}</div>` : ''}
      </div>` : (ov.hideEasy ? `<button type="button" class="btn btn-sm btn-sp-restore" data-which="easy" style="margin:6px 0;">↩️ استرجاع الإجابة السهلة</button>` : '')}

      ${!ov.hideAdv && advKr ? `<div class="sp-ans adv">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">🔵 إجابة 2 (متقدمة بقواعد 2B)</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-sp-edit" data-which="adv">✏️ تعديل</button>
            <button type="button" class="mini-act btn-sp-hide" data-which="adv">🗑 شيل</button>
          </div>
        </div>
        <div class="sp-ans-kr">${escapeHtml(advKr)}</div>
        ${(isArOpen && advAr) ? `<div class="sp-ans-ar">${escapeHtml(advAr)}</div>` : ''}
      </div>` : (ov.hideAdv ? `<button type="button" class="btn btn-sm btn-sp-restore" data-which="adv" style="margin-bottom:6px;">↩️ استرجاع الإجابة المتقدمة</button>` : '')}

      ${customList.map((ca, cIdx) => `<div class="sp-ans custom">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">⭐ إجابتك الخاصة #${cIdx + 1}</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-sp-del-custom" data-cidx="${cIdx}">🗑 حذف</button>
          </div>
        </div>
        <div class="sp-ans-kr">${escapeHtml(ca.kr)}</div>
        ${(isArOpen && ca.ar) ? `<div class="sp-ans-ar">${escapeHtml(ca.ar)}</div>` : ''}
      </div>`).join('')}

      <button type="button" class="btn btn-sm btn-sp-add-custom" style="margin-top:4px;">➕ أضف إجابتك الخاصة</button>
    </div>`;
  }).join('');
}

function bindSpeakingCardEvents(container, bankList, onRefresh) {
  container.querySelectorAll('.sp-card').forEach((card) => {
    const spid = card.dataset.spid;
    const orig = bankList.find((x) => x.id === spid) || { easyKr: '', easyAr: '', advKr: '', advAr: '' };
    const getOv = () => {
      if (!state.hub.speakingOverrides) state.hub.speakingOverrides = {};
      if (!state.hub.speakingOverrides[spid]) state.hub.speakingOverrides[spid] = {};
      return state.hub.speakingOverrides[spid];
    };

    const arBtn = card.querySelector('.btn-sp-ar');
    if (arBtn) {
      arBtn.addEventListener('click', () => {
        state.openAr['sp::' + spid] = !state.openAr['sp::' + spid];
        onRefresh();
      });
    }

    const delQBtn = card.querySelector('.btn-sp-del-q');
    if (delQBtn) {
      delQBtn.addEventListener('click', () => {
        if (!confirm('حذف سؤال المحادثة المضاف ده؟')) return;
        state.hub.customSpeaking = (state.hub.customSpeaking || []).filter((x) => x.id !== spid);
        saveHubCloud(true);
        onRefresh();
        renderReviewBank();
        showToast('🗑 تم حذف السؤال');
      });
    }

    card.querySelector('.btn-sp-flag').addEventListener('click', () => {
      if (!state.hub.speakingFlags) state.hub.speakingFlags = {};
      state.hub.speakingFlags[spid] = state.hub.speakingFlags[spid] === 'hard' ? '' : 'hard';
      saveHubCloud();
      onRefresh();
      renderReviewBank();
    });

    card.querySelectorAll('.btn-sp-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        const curKr = w === 'easy' ? (ov.easyKr ?? orig.easyKr) : (ov.advKr ?? orig.advKr);
        const curAr = w === 'easy' ? (ov.easyAr ?? orig.easyAr) : (ov.advAr ?? orig.advAr);
        const newKr = prompt('عدّل الإجابة بالكوري:', curKr || '');
        if (newKr === null) return;
        const newAr = prompt('عدّل الترجمة بالمصري:', curAr || '');
        if (newAr === null) return;
        if (w === 'easy') { ov.easyKr = newKr.trim(); ov.easyAr = newAr.trim(); }
        else { ov.advKr = newKr.trim(); ov.advAr = newAr.trim(); }
        saveHubCloud(true);
        onRefresh();
        showToast('✅ تم تعديل الإجابة وحفظها');
      });
    });

    card.querySelectorAll('.btn-sp-hide').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        if (w === 'easy') ov.hideEasy = true; else ov.hideAdv = true;
        saveHubCloud(true);
        onRefresh();
        showToast('🗑 تم إخفاء الإجابة (تقدر ترجعها في أي وقت)');
      });
    });

    card.querySelectorAll('.btn-sp-restore').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        if (w === 'easy') ov.hideEasy = false; else ov.hideAdv = false;
        saveHubCloud(true);
        onRefresh();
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
      onRefresh();
      showToast('⭐ تمت إضافة إجابتك وحفظها على Google Drive');
    });

    card.querySelectorAll('.btn-sp-del-custom').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ov = getOv();
        if (ov.customAnswers) ov.customAnswers.splice(Number(btn.dataset.cidx), 1);
        saveHubCloud(true);
        onRefresh();
      });
    });

    card.querySelectorAll('.sp-ans-kr, .sp-ans-ar').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
  });
}

function renderSpeakingTab() {
  const bank = getAllSpeaking();
  const flags = state.hub.speakingFlags || {};
  const overrides = state.hub.speakingOverrides || {};
  const q = ($('speakingSearch').value || '').trim().toLowerCase();
  const sf = state.speakingFilter;
  const uf = state.speakingLessonFilter;

  const filtered = bank.filter((sp) => {
    if (sf === 'hard' && flags[sp.id] !== 'hard') return false;
    if (sf === 'wb_only' && !String(sp.source || '').toLowerCase().includes('workbook')) return false;
    if (['rev4', 'rev5', 'rev6'].includes(sf) && sp.reviewId !== sf) return false;
    if (uf !== 'all') {
      const spUnit = String(sp.unitNum || String(sp.lessonId || '').split('-')[0]);
      if (spUnit !== uf) return false;
    }
    if (q) {
      const ov = overrides[sp.id] || {};
      const hay = `${sp.source} ${sp.grammar} ${sp.qKr} ${sp.qAr} ${ov.easyKr || sp.easyKr} ${ov.advKr || sp.advKr}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $('speakingStatsSub').textContent = `عرض ${filtered.length} من ${bank.length} سؤال محادثة (كل سؤال بإجابتين بقواعد 2B — الترجمة مخفية افتراضيًا!)`;
  const container = $('speakingList');
  container.classList.toggle('hide-sp-ans', state.speakingHideAns);
  const slice = filtered.slice(0, 60);
  container.innerHTML = renderSpeakingCardsHtml(slice, state.speakingShowAllAr)
    + (filtered.length > 60 ? `<div class="panel-card" style="text-align:center; font-size:12.5px; color:var(--muted);">معروض أول 60 سؤال — استخدم فلتر الوحدة أو المراجعة فوق لعرض وحدة معينة بالظبط.</div>` : '');
  bindSpeakingCardEvents(container, bank, () => renderSpeakingTab());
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

    // Real Grammar Book reference pages AT THE TOP of every grammar explanation!
    const gbImgsHtml = (g.pageImgs && g.pageImgs.length) ? `
      <div class="book-img-strip" style="margin-top:9px;">
        ${g.pageImgs.map((src, idx) => `
          <div class="book-img-thumb" data-zoom="${escapeHtml(src)}">
            <img src="./${escapeHtml(src)}" loading="lazy" alt="صفحة كتاب القواعد ${idx + 1}" />
            <div class="book-img-cap">🔍 صفحة كتاب القواعد الأصلية ${g.bookPages ? '(' + escapeHtml(g.bookPages) + ')' : ''}</div>
          </div>`).join('')}
      </div>` : '';

    // Intro illustration speech-bubble dialogue from the Grammar Book
    const introHtml = (g.introDialogue && g.introDialogue.length) ? `
      <div class="g-intro-box">
        ${g.introDialogue.map((ln) => `<div class="g-intro-line">
          <div class="g-ex-kr">💬 ${escapeHtml(ln.kr)}</div>
          <div class="g-ex-ar">${escapeHtml(ln.ar)}</div>
        </div>`).join('')}
      </div>` : '';

    // ALL Important Notes (TIPS / 주의 / irregulars / restrictions) from the Grammar Book
    const notesHtml = (g.notes && g.notes.length) ? `
      <div class="g-notes-box">
        <div class="g-notes-title">📌 ملاحظات وتنبيهات مهمة من كتاب القواعد (TIPS &amp; 주의):</div>
        <ul class="g-notes-list">
          ${g.notes.map((n) => `<li>${formatBidiAr(n)}</li>`).join('')}
        </ul>
      </div>` : '';

    // ALL Structured Grammar Comparison Tables!
    const compHtml = (g.comparisons && g.comparisons.length) ? g.comparisons.map((cp) => `
      <div class="g-comp-card">
        <div class="g-comp-head">⚖️ ${escapeHtml(cp.title || 'مقارنة بين القواعد')}</div>
        <table class="g-comp-table">
          <thead><tr><th>القاعدة</th><th>الفرق والاستخدام</th><th>مثال</th></tr></thead>
          <tbody>
            ${(cp.rows || []).map((r) => `<tr>
              <td class="g-comp-gram">${escapeHtml(r.grammar || '')}</td>
              <td>${formatBidiAr(r.usageAr || '')}</td>
              <td>
                <div class="g-comp-exkr">${escapeHtml(r.exKr || '')}</div>
                <div class="g-comp-exar">${escapeHtml(r.exAr || '')}</div>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`).join('') : '';

    // Cross-Linked Workbook Conjugation Table(s) + Practice Exercises from Workbook & Reviews!
    const wbTables = isOpen ? getTablesForGrammar(g.id) : [];
    const wbTablesHtml = wbTables.length ? renderWbTablesHtml(wbTables, false, 'gtbl_' + g.id) : '';
    const practiceList = isOpen ? getExercisesForGrammar(g.id) : [];
    const practiceHtml = practiceList.length ? `
      <details class="gram-practice-box">
        <summary>
          <span>📘 تمارين على القاعدة دي من الورك بوك والمراجعات (${practiceList.length} تمرين)</span>
          <span>▾</span>
        </summary>
        <div class="gram-practice-inner">
          ${renderWbExercisesHtml(practiceList, false)}
        </div>
      </details>` : '';

    return `<div class="grammar-card ${st ? 'status-' + st : ''}" data-gid="${g.id}">
      <div class="grammar-head">
        <div class="grammar-head-left">
          <div class="grammar-top-line">
            <span class="grammar-tag">${escapeHtml(g.lessonId || (g.unitNum + '단원'))}</span>
            ${g.bookPages ? `<span class="src-badge gb">📗 ${escapeHtml(g.bookPages)}</span>` : ''}
            ${g.isCustom ? '<span class="mini-tag custom">⭐ إضافتك</span>' : ''}
            <span class="grammar-pattern">${escapeHtml(g.pattern)}</span>
          </div>
          <div class="grammar-ar-title">${escapeHtml(g.title)}</div>
        </div>
        <div style="font-size:16px; flex-shrink:0;">${badge} ${isOpen ? '▴' : '▾'}</div>
      </div>
      <div class="grammar-body ${isOpen ? '' : 'hidden'}">
        ${gbImgsHtml}
        ${introHtml}
        <div class="status-bar">
          <button type="button" class="st-btn ok ${st === 'ok' ? 'active' : ''}" data-st="ok">🟢 فاهمها</button>
          <button type="button" class="st-btn review ${st === 'review' ? 'active' : ''}" data-st="review">🟡 نص نص</button>
          <button type="button" class="st-btn hard ${st === 'hard' ? 'active' : ''}" data-st="hard">🔴 محتاجة مراجعة</button>
        </div>
        <div class="g-explain">${formatBidiAr(g.explainAr || '')}</div>
        ${(g.forms && g.forms.length) ? `<table class="g-table">${g.forms.map((row) => `<tr><td>${formatBidiAr(row[0])}</td><td>${formatBidiAr(row[1])}</td></tr>`).join('')}</table>` : ''}
        ${wbTablesHtml}
        ${(g.examples && g.examples.length) ? (() => {
          const isExAr = state.openAr['gex::' + g.id] !== undefined ? !!state.openAr['gex::' + g.id] : state.grammarShowExAr;
          return `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span style="font-size:12px; font-weight:800; color:var(--teal);">✏️ أمثلة كتاب القواعد (${g.examples.length} جملة بالترجمة)</span>
            <button type="button" class="mini-act btn-gex-ar" data-gid="${escapeHtml(g.id)}">${isExAr ? '🙈 إخفاء الترجمة' : '👁 إظهار الترجمة'}</button>
          </div>
          <div class="g-examples">${g.examples.map((ex) => `<div class="g-ex ${isExAr ? 'has-ar' : ''}"><div class="g-ex-kr">${escapeHtml(ex.kr)}</div>${isExAr ? `<div class="g-ex-ar">${escapeHtml(ex.ar)}</div>` : ''}</div>`).join('')}</div>`;
        })() : ''}
        ${notesHtml}
        ${compHtml}
        ${g.tipAr ? `<div class="g-tip">💡 <strong>خلاصة سريعة:</strong> ${formatBidiAr(g.tipAr)}</div>` : ''}
        ${practiceHtml}
        <label class="field-label" style="margin-top:4px;">📝 ملاحظاتك أو أمثلة إضافية:</label>
        <textarea class="input g-note-input" rows="2" placeholder="اكتب ملاحظة تساعدك تفتكر القاعدة...">${escapeHtml(noteVal)}</textarea>
        ${g.isCustom ? `<button type="button" class="btn btn-danger btn-sm btn-del-cgram" style="margin-top:8px;">🗑 حذف القاعدة المضافة</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

function bindGrammarCardEvents(container, onUpdate) {
  bindWbExerciseEvents(container);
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
    const delBtn = card.querySelector('.btn-del-cgram');
    const exArBtn = card.querySelector('.btn-gex-ar');
    if (exArBtn) {
      exArBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cur = state.openAr['gex::' + gid] !== undefined ? !!state.openAr['gex::' + gid] : state.grammarShowExAr;
        state.openAr['gex::' + gid] = !cur;
        onUpdate();
      });
    }
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (!confirm('حذف القاعدة المضافة دي؟')) return;
        state.hub.customGrammar = (state.hub.customGrammar || []).filter((x) => x.id !== gid);
        saveHubCloud(true);
        onUpdate();
        showToast('🗑 تم حذف القاعدة');
      });
    }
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
  const all = getAllGrammar();
  const stMap = state.hub.grammarStatus || {};
  const notesMap = state.hub.grammarNotes || {};
  const q = ($('grammarSearch').value || '').trim().toLowerCase();

  let okCnt = 0, hardCnt = 0;
  all.forEach((g) => { if (stMap[g.id] === 'ok') okCnt++; if (stMap[g.id] === 'hard') hardCnt++; });
  $('grammarStatsSub').textContent = `${all.length} قاعدة • 🟢 فاهمها: ${okCnt} • 🔴 محتاجة مراجعة: ${hardCnt}`;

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

// ==================== TAB 6: DEDICATED PRONUNCIATION TAB (🔊 النطق — SB 9 UNITS + WB 복습 4–6 + ALL 21 MP3s!) ====================

function renderPronunciationTab() {
  const container = $('pronList');
  if (!container) return;
  const pf = state.pronFilter || 'all';
  const sb = BOOKS().studentBook || {};
  const revs = WB_FULL().reviews || {};
  let html = '';
  let sbCount = 0;
  let wbCount = 0;

  if (pf === 'all' || pf === 'sb') {
    const sbCards = [];
    getUnitsList().forEach((u) => {
      u.codes.forEach((code) => {
        const texts = (sb[code] && sb[code].texts) || [];
        texts.forEach((t, origIdx) => {
          if (!isPronunciationText(t)) return;
          sbCount++;
          const scKey = `${code}::${origIdx}`;
          const arKey = 'pron_sb::' + scKey;
          const isArOpen = state.pronShowAllAr || !!state.openAr[arKey];
          const lines = t.lines || [];
          const hasAudio = hasAudioForKey(scKey);

          sbCards.push(`<div class="text-block">
            <div class="text-block-head">
              <div class="text-block-title kr-ltr">${escapeHtml(u.title)} — ${escapeHtml(t.title)}</div>
              <div class="text-block-acts">
                ${renderSourceBadge(`📕 SB ${code}`)}
                ${!hasAudio ? `<button type="button" class="mini-act audio-add-btn btn-audio-pick" data-akey="${escapeHtml(scKey)}">🎧 أضف MP3</button>` : ''}
                <button type="button" class="mini-act btn-pron-ar" data-arkey="${escapeHtml(arKey)}">${isArOpen ? '🙈 ترجمة' : '👁 ترجمة'}</button>
              </div>
            </div>
            ${renderAudioBoxHtml(scKey)}
            ${t.pageImg ? `<div class="book-img-strip"><div class="book-img-thumb" data-zoom="${escapeHtml(t.pageImg)}"><img src="./${escapeHtml(t.pageImg)}" loading="lazy" alt="صورة النطق" /><div class="book-img-cap">🔍 صفحة النطق الأصلية (اضغط للتكبير)</div></div></div>` : ''}
            <div class="full-kr-box">${lines.map((ln) => `<div class="dlg-line">${escapeHtml(ln.kr)}</div>`).join('')}</div>
            ${isArOpen ? `<div class="full-ar-box">${lines.map((ln) => `<div class="dlg-line">${escapeHtml(ln.ar)}</div>`).join('')}</div>` : ''}
          </div>`);
        });
      });
    });
    if (sbCards.length) {
      html += `<div class="unit-header">📕 تمارين النطق في كتاب الطالب (Student's Book — 9 وحدات)</div>` + sbCards.join('');
    }
  }

  if (pf === 'all' || pf === 'wb') {
    const wbCards = [];
    ['rev4', 'rev5', 'rev6'].forEach((rk) => {
      const rv = revs[rk];
      if (!rv || !rv.pronunciation) return;
      const pr = rv.pronunciation;
      const revName = rk === 'rev4' ? '복습 4 (10–12)' : rk === 'rev5' ? '복습 5 (13–15)' : '복습 6 (16–18)';
      wbCards.push(`<div class="panel-card" style="margin-bottom:8px; padding:11px 13px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
          <strong style="color:var(--teal-dark); font-size:13.5px;">📘 الورك بوك — ${revName}</strong>
          ${pr.bookPage ? renderSourceBadge(`📘 WB ${pr.bookPage}`, 'rev') : ''}
        </div>
        ${pr.pageImg ? `<div class="book-img-strip" style="margin-bottom:0;"><div class="book-img-thumb" data-zoom="${escapeHtml(pr.pageImg)}"><img src="./${escapeHtml(pr.pageImg)}" loading="lazy" alt="صفحة النطق ${revName}" /><div class="book-img-cap">🔍 صفحة النطق الأصلية (${escapeHtml(pr.bookPage || '')})</div></div></div>` : ''}
      </div>`);

      (pr.rules || []).forEach((r, rIdx) => {
        wbCount++;
        const arKey = `pron_wb::${rk}::${rIdx}`;
        const isArOpen = state.pronShowAllAr || !!state.openAr[arKey];
        wbCards.push(`<div class="text-block">
          <div class="text-block-head">
            <div class="text-block-title kr-ltr">${escapeHtml(r.unit || revName)}</div>
            <div class="text-block-acts">
              ${renderSourceBadge(`📘 WB ${revName.split(' ')[0]}`, 'rev')}
              <button type="button" class="mini-act btn-pron-ar" data-arkey="${arKey}">${isArOpen ? '🙈 ترجمة' : '👁 ترجمة'}</button>
            </div>
          </div>
          ${r.audioKey ? renderAudioBoxHtml(r.audioKey) : ''}
          <div class="g-explain">${formatBidiAr(r.ruleAr || '')}</div>
          ${r.ruleKr ? `<div class="wb-qkr" style="font-size:13px;">${escapeHtml(r.ruleKr)}</div>` : ''}
          <div class="g-examples">${(r.examples || []).map((ex) => `
            <div class="g-ex">
              <div class="g-ex-kr">${escapeHtml(ex.kr)} ${ex.pron ? `<span class="mini-tag" style="margin-left:6px;">${escapeHtml(ex.pron)}</span>` : ''}</div>
              ${(isArOpen && ex.ar) ? `<div class="g-ex-ar">${escapeHtml(ex.ar)}</div>` : ''}
            </div>`).join('')}</div>
        </div>`);
      });
    });
    if (wbCards.length) {
      html += `<div class="unit-header">📘 تمارين النطق في الورك بوك (Workbook — 복습 4 / 5 / 6)</div>` + wbCards.join('');
    }
  }

  container.innerHTML = html || '<div class="panel-card">لا توجد تمارين نطق.</div>';
  container.querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));
  container.querySelectorAll('.btn-pron-ar').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.arkey;
      state.openAr[k] = !(state.pronShowAllAr || state.openAr[k]);
      renderPronunciationTab();
    });
  });
  bindAudioEvents(container);
}

// ==================== AUTHENTIC KOREAN TOPIK 원고지 (300자 SQUARED PAPER ENGINE) ====================

function buildWongojiLayout(rawText, minRows = 15) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const rows = [];
  const ensureRow = (r) => {
    while (rows.length <= r) {
      rows.push(Array.from({ length: 20 }, () => ({ ch: '', cls: '', tuck: '' })));
    }
  };
  let row = 0;
  let col = 0;
  let lastCell = 0;

  if (text) {
    const paras = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
    paras.forEach((para, pIdx) => {
      if (pIdx > 0 && col > 0) { row++; col = 0; }
      ensureRow(row);
      // Official NIIED TOPIK Rule 1: 들여쓰기 (1 empty square at start of every paragraph)
      rows[row][0] = { ch: '', cls: 'wg-indent', tuck: '' };
      col = 1;

      // Tokenize: 2 consecutive ASCII digits share 1 square; single digit takes 1 square
      const tokens = [];
      for (let i = 0; i < para.length; i++) {
        const c = para[i];
        if (/[0-9]/.test(c) && i + 1 < para.length && /[0-9]/.test(para[i + 1])) {
          tokens.push({ ch: c + para[i + 1], twoDigit: true });
          i++;
        } else {
          tokens.push({ ch: c, twoDigit: false });
        }
      }

      let prevTok = '';
      tokens.forEach((tok) => {
        const c = tok.ch;
        if (c === ' ') {
          // Official NIIED TOPIK Rules:
          // - NO blank square after period (.) or comma (,)!
          // - NO blank square at start of a wrapped line (col === 0)!
          // - YES 1 blank square after ? and ! and between Korean words!
          if (col === 0 || prevTok === '.' || prevTok === ',') return;
          ensureRow(row);
          col++;
          if (col >= 20) { row++; col = 0; }
          return;
        }
        // Official 끼워 넣기: never start a new line with . , ? ! ’ ” )
        if ((c === '.' || c === ',' || c === '?' || c === '!' || c === '’' || c === '”' || c === ')') && col === 0 && row > 0) {
          ensureRow(row - 1);
          rows[row - 1][19].tuck += c;
          prevTok = c;
          return;
        }
        // Never leave opening quote (‘ “) alone at col 20 — start on next line col 1
        if ((c === '‘' || c === '“') && col === 19) {
          row++;
          col = 0;
        }
        ensureRow(row);
        let cls = '';
        if (tok.twoDigit) cls = 'wg-two-digit';
        else if (c === '.' || c === ',') cls = 'wg-punct-bl';
        else if (c === '‘' || c === '“') cls = 'wg-q-open';
        else if (c === '’' || c === '”') cls = 'wg-q-close';
        rows[row][col] = { ch: c, cls, tuck: '' };
        lastCell = row * 20 + (col + 1);
        prevTok = c;
        col++;
        if (col >= 20) { row++; col = 0; }
      });
    });
  }

  const totalRows = Math.max(minRows, rows.length);
  ensureRow(totalRows - 1);
  return { rows, lastCell, totalCells: totalRows * 20 };
}

function renderWongojiHtml(rawText, opts = {}) {
  const minRows = opts.minRows || 15;
  const isBlank = !String(rawText || '').trim();
  const { rows, lastCell } = buildWongojiLayout(rawText, minRows);
  const reached = lastCell >= 280;

  const gridRowsHtml = rows.map((cells, rIdx) => {
    const endNum = (rIdx + 1) * 20;
    const isMile = endNum % 100 === 0;
    const cellsHtml = cells.map((cell) => {
      const tuckHtml = cell.tuck ? `<span class="wg-tuck">${escapeHtml(cell.tuck)}</span>` : '';
      return `<div class="wg-cell ${cell.cls}">${escapeHtml(cell.ch)}${tuckHtml}</div>`;
    }).join('');
    const gapHtml = isMile
      ? `<div class="wg-row-gap milestone"><span class="wg-row-num">줄 ${rIdx + 1}</span><span class="wg-mile-tag">${endNum}자</span></div>`
      : `<div class="wg-row-gap"><span class="wg-row-num">${endNum}</span></div>`;
    return `<div class="wg-row">${cellsHtml}</div>${gapHtml}`;
  }).join('');

  const metaHtml = opts.hideMeta ? '' : `
    <div class="wg-sheet-meta">
      <span class="wg-count-badge ${reached ? 'ok' : ''}">
        ${isBlank ? '📝 ورقة فاضية (300 مربع — 15 صف × 20)' : `📊 وصلت لمربع ${lastCell} / 300자 ${reached ? '✅ (متوافق مع الامتحان)' : ''}`}
      </span>
      <span style="font-size:11px; color:var(--muted); font-weight:700;">↔️ اسحب يمين/شمال على الموبايل لو الشاشة صغيرة</span>
    </div>`;

  return `<div class="wg-sheet-wrap">${metaHtml}<div class="wg-scroll"><div class="wg-paper">${gridRowsHtml}</div></div></div>`;
}

function renderBlankWongojiSheet() {
  const inp = $('blankWongojiInput');
  const box = $('blankWongojiGrid');
  const cnt = $('blankWongojiCounter');
  if (!box) return;
  const txt = inp ? inp.value : '';
  const { lastCell } = buildWongojiLayout(txt, 15);
  if (cnt) {
    cnt.classList.toggle('reached', lastCell >= 280);
    cnt.innerHTML = `📊 عدد المربعات: <strong>${lastCell} / 300자</strong> ${lastCell >= 280 ? '✅ ممتاز (وصلت لحد الامتحان!)' : '(الهدف: 280–300자)'}`;
  }
  box.innerHTML = renderWongojiHtml(txt, { minRows: 15, hideMeta: true });
}

function printBlankWongojiSheet() {
  const txt = ($('blankWongojiInput') && $('blankWongojiInput').value) || '';
  const gridHtml = renderWongojiHtml(txt, { minRows: 15, hideMeta: true });
  const w = window.open('', '_blank');
  if (!w) return showToast('⚠️ اسمح بفتح النوافذ المنبثقة للطباعة');
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>TOPIK 쓰기 답안지 (300자 원고지)</title>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@500;700;800&display=swap" rel="stylesheet">
    <style>
      body { font-family: "Noto Sans KR", sans-serif; margin: 18mm 14mm; background: #fff; color: #111; }
      h1 { text-align: center; font-size: 18px; color: #a9322c; margin: 0 0 6px; }
      .sub { text-align: center; font-size: 12px; color: #555; margin-bottom: 14px; }
      .wg-paper { border: 2.5px double #c94b45; padding: 10px 8px 6px; background: #fff; }
      .wg-row { display: grid; grid-template-columns: repeat(20, 1fr); border: 1.5px solid #c94b45; }
      .wg-cell { position: relative; height: 32px; border-right: 1px solid #e29e9a; display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; }
      .wg-cell:last-child { border-right: none; }
      .wg-cell:nth-child(10) { border-right: 1.5px solid #d47b76; }
      .wg-cell.wg-punct-bl { align-items: flex-end; justify-content: flex-start; padding: 0 0 3px 3px; }
      .wg-cell.wg-two-digit { font-size: 12px; }
      .wg-tuck { position: absolute; right: 1px; bottom: 1px; font-size: 12px; }
      .wg-row-gap { height: 7px; display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #c94b45; }
      .wg-row-gap.milestone { height: 18px; background: #fff3f2; padding: 0 5px; margin: 1px 0 3px; }
      .wg-mile-tag { background: #c94b45; color: #fff; padding: 1px 6px; border-radius: 99px; font-weight: 800; }
      @media print { body { margin: 10mm; } }
    </style></head><body>
    <h1>TOPIK 쓰기 답안지 (300자 원고지)</h1>
    <div class="sub">서울대 한국어+ 2B • 이름: __________________ • 날짜: __________________</div>
    ${gridHtml}
    <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 350); };</script>
    </body></html>`);
  w.document.close();
}

// ==================== DEDICATED WRITING BANK (✍️ 12 OFFICIAL TOPICS — DUAL 300자 TOPIK 원고지 MODELS!) ====================

function renderWritingCardsHtml(list, showAllAr = false, forceExpand = false) {
  const flags = state.hub.writingFlags || {};
  const overrides = state.hub.writingOverrides || {};
  const useGrid = state.writingWongojiMode !== false;
  if (!list || !list.length) {
    return '<div class="panel-card" style="text-align:center; color:var(--muted);">مفيش مواضيع كتابة في الفلتر ده.</div>';
  }
  const renderEssayBody = (kr, unitNum) => {
    if (useGrid) return renderWongojiHtml(kr, { minRows: 15 });
    return `<div class="wr-essay-kr">${highlightUnitGrammar(escapeHtml(kr), unitNum)}</div>`;
  };
  return list.map((w, idx) => {
    const ov = overrides[w.id] || {};
    const isHard = flags[w.id] === 'hard';
    const isExpanded = forceExpand || list.length === 1 || state.openWritingIds.has(w.id);
    const isArOpen = showAllAr || !!state.openAr['wr::' + w.id];
    const e1Title = ov.e1Title !== undefined ? ov.e1Title : (w.essay1Title || 'فكرة 1 (برجرافين)');
    const e1Kr = ov.e1Kr !== undefined ? ov.e1Kr : (w.essay1Kr || '');
    const e1Ar = ov.e1Ar !== undefined ? ov.e1Ar : (w.essay1Ar || '');
    const e2Title = ov.e2Title !== undefined ? ov.e2Title : (w.essay2Title || 'فكرة 2 مختلفة (برجرافين)');
    const e2Kr = ov.e2Kr !== undefined ? ov.e2Kr : (w.essay2Kr || '');
    const e2Ar = ov.e2Ar !== undefined ? ov.e2Ar : (w.essay2Ar || '');
    const customList = ov.customEssays || [];

    const collapsedBody = !isExpanded ? `
      <button type="button" class="btn btn-primary btn-sm btn-full btn-wr-expand" style="margin-top:8px;">📝 فتح الموضوع والحلّين في ورقة TOPIK (300자 원고지) ▾</button>
    ` : `
      ${w.pageImg ? `<div class="book-img-strip" style="margin-top:8px;"><div class="book-img-thumb" data-zoom="${escapeHtml(w.pageImg)}"><img src="./${escapeHtml(w.pageImg)}" loading="lazy" alt="صفحة الكتابة" /><div class="book-img-cap">🔍 صفحة الكتابة الأصلية (اضغط للزوم)</div></div></div>` : ''}
      ${w.promptKr ? `<div class="wb-qkr" style="font-size:13px; white-space:pre-line; margin-bottom:5px;">${escapeHtml(w.promptKr)}</div>` : ''}
      ${(isArOpen && w.promptAr) ? `<div class="wb-prompt" style="margin-bottom:8px;">${escapeHtml(w.promptAr)}</div>` : ''}
      ${(Array.isArray(w.vocabUsed) && w.vocabUsed.length) ? `<div class="wr-vocab-row"><span class="wr-vocab-lbl">🔤 كلمات الوحدة المستخدمة:</span>${w.vocabUsed.map((v) => `<span class="wr-vocab-chip">${escapeHtml(v)}</span>`).join('')}</div>` : ''}

      ${!ov.hideE1 && e1Kr ? `<div class="sp-ans easy" style="margin-top:8px;">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">🟢 نموذج 1 (فورما TOPIK — 300 مربع سهل للحفظ)</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-wr-edit" data-which="e1">✏️ تعديل</button>
            <button type="button" class="mini-act btn-wr-hide" data-which="e1">🗑 شيل</button>
          </div>
        </div>
        <div class="wr-idea-sub">💡 ${escapeHtml(e1Title)}</div>
        ${renderEssayBody(e1Kr, w.unitNum)}
        ${(isArOpen && e1Ar) ? `<div class="wr-essay-ar">${escapeHtml(e1Ar)}</div>` : ''}
      </div>` : (ov.hideE1 ? `<button type="button" class="btn btn-sm btn-wr-restore" data-which="e1" style="margin:6px 0;">↩️ استرجاع نموذج 1</button>` : '')}

      ${!ov.hideE2 && e2Kr ? `<div class="sp-ans adv">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">🔵 نموذج 2 (فكرة تانية — فورما TOPIK 300 مربع)</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-wr-edit" data-which="e2">✏️ تعديل</button>
            <button type="button" class="mini-act btn-wr-hide" data-which="e2">🗑 شيل</button>
          </div>
        </div>
        <div class="wr-idea-sub">💡 ${escapeHtml(e2Title)}</div>
        ${renderEssayBody(e2Kr, w.unitNum)}
        ${(isArOpen && e2Ar) ? `<div class="wr-essay-ar">${escapeHtml(e2Ar)}</div>` : ''}
      </div>` : (ov.hideE2 ? `<button type="button" class="btn btn-sm btn-wr-restore" data-which="e2" style="margin-bottom:6px;">↩️ استرجاع نموذج 2</button>` : '')}

      ${customList.map((ce, cIdx) => `<div class="sp-ans custom">
        <div class="sp-ans-head">
          <span class="sp-ans-lbl">⭐ قطعتك الخاصة #${cIdx + 1}</span>
          <div class="sp-ans-acts">
            <button type="button" class="mini-act btn-wr-edit-custom" data-cidx="${cIdx}">✏️ تعديل</button>
            <button type="button" class="mini-act btn-wr-del-custom" data-cidx="${cIdx}">🗑 حذف</button>
          </div>
        </div>
        ${ce.title ? `<div class="wr-idea-sub">💡 ${escapeHtml(ce.title)}</div>` : ''}
        ${renderEssayBody(ce.kr, w.unitNum)}
        ${(isArOpen && ce.ar) ? `<div class="wr-essay-ar">${escapeHtml(ce.ar)}</div>` : ''}
      </div>`).join('')}

      <button type="button" class="btn btn-sm btn-wr-add-custom" style="margin-top:4px;">➕ اكتب قطعتك الخاصة على الموضوع ده</button>
    `;

    return `<div class="sp-card ${isHard ? 'flag-hard' : ''}" data-wrid="${escapeHtml(w.id)}">
      <div class="sp-top">
        <div class="sp-badges">
          ${renderSourceBadge(w.sourceBadge || (w.isCustom ? '⭐ موضوعك الخاص' : '✍️ كتابة'), w.sourceType === 'wb' ? 'rev' : w.isCustom ? 'custom' : '')}
          ${(w.grammarUsed || []).map((gr) => `<span class="sp-gram">${escapeHtml(gr)}</span>`).join('')}
        </div>
        <div style="display:flex; gap:5px; align-items:center;">
          ${!forceExpand && list.length > 1 ? `<button type="button" class="mini-act btn-wr-expand">${isExpanded ? '▴ طي' : '▾ فتح'}</button>` : ''}
          ${isExpanded ? `<button type="button" class="mini-act btn-wr-ar">${isArOpen ? '🙈 ترجمة' : '👁 ترجمة'}</button>` : ''}
          <button type="button" class="btn btn-sm ${isHard ? 'btn-danger' : ''} btn-wr-flag">${isHard ? '🔴 للمراجعة' : '⚪ علّم'}</button>
          ${w.isCustom ? `<button type="button" class="btn-del-mini btn-wr-del-topic">🗑</button>` : ''}
        </div>
      </div>

      <div class="sp-qkr" style="margin-bottom:4px;">${escapeHtml(w.titleKr || '')}</div>
      ${w.titleAr ? `<div style="font-size:13px; color:var(--teal-dark); font-weight:700; margin-bottom:2px;">${escapeHtml(w.titleAr)}</div>` : ''}
      ${collapsedBody}
    </div>`;
  }).join('');
}

function updateWrEditCounter() {
  const el = $('wrEditCountBar');
  if (!el) return;
  const { lastCell } = buildWongojiLayout($('wrEditKr').value || '', 15);
  el.classList.toggle('reached', lastCell >= 280);
  el.innerHTML = `📊 عدّاد مربعات TOPIK: <strong>${lastCell} / 300자</strong> ${lastCell >= 280 ? '✅ ممتاز!' : ''}`;
}

function openWritingEditor(ctx) {
  state.wrEditCtx = ctx;
  $('wrEditTitle').textContent = ctx.modalTitle || '✏️ تعديل قطعة الكتابة';
  $('wrEditSubTitle').value = ctx.title || '';
  $('wrEditKr').value = ctx.kr || '';
  $('wrEditAr').value = ctx.ar || '';
  updateWrEditCounter();
  $('writingEditModal').classList.remove('hidden');
}

function saveWritingEditor() {
  const ctx = state.wrEditCtx;
  if (!ctx) return;
  const kr = ($('wrEditKr').value || '').trim();
  const ar = ($('wrEditAr').value || '').trim();
  const title = ($('wrEditSubTitle').value || '').trim();
  if (!kr) return showToast('اكتب النص الكوري الأول');

  if (!state.hub.writingOverrides) state.hub.writingOverrides = {};
  if (!state.hub.writingOverrides[ctx.wid]) state.hub.writingOverrides[ctx.wid] = {};
  const ov = state.hub.writingOverrides[ctx.wid];

  if (ctx.kind === 'e1') {
    ov.e1Title = title || 'فكرة 1';
    ov.e1Kr = kr;
    ov.e1Ar = ar;
  } else if (ctx.kind === 'e2') {
    ov.e2Title = title || 'فكرة 2';
    ov.e2Kr = kr;
    ov.e2Ar = ar;
  } else if (ctx.kind === 'custom_add') {
    if (!ov.customEssays) ov.customEssays = [];
    ov.customEssays.push({ title: title || 'قطعتي الخاصة', kr, ar });
  } else if (ctx.kind === 'custom_edit') {
    if (ov.customEssays && ov.customEssays[ctx.cidx]) {
      ov.customEssays[ctx.cidx] = { title: title || 'قطعتي الخاصة', kr, ar };
    }
  }

  saveHubCloud(true);
  $('writingEditModal').classList.add('hidden');
  state.wrEditCtx = null;
  if (typeof ctx.onRefresh === 'function') ctx.onRefresh();
  renderWritingTab();
  showToast('✅ تم حفظ قطعتك ومزامنتها على Google Drive!');
}

function bindWritingCardEvents(container, list, onRefresh) {
  container.querySelectorAll('.book-img-thumb').forEach((el) => el.addEventListener('click', () => openLightbox('./' + el.dataset.zoom)));
  container.querySelectorAll('.sp-card[data-wrid]').forEach((card) => {
    const wid = card.dataset.wrid;
    const orig = list.find((x) => x.id === wid) || {};
    const getOv = () => {
      if (!state.hub.writingOverrides) state.hub.writingOverrides = {};
      if (!state.hub.writingOverrides[wid]) state.hub.writingOverrides[wid] = {};
      return state.hub.writingOverrides[wid];
    };

    card.querySelectorAll('.btn-wr-expand').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.openWritingIds.has(wid)) state.openWritingIds.delete(wid);
        else state.openWritingIds.add(wid);
        onRefresh();
      });
    });

    const arBtn = card.querySelector('.btn-wr-ar');
    if (arBtn) {
      arBtn.addEventListener('click', () => {
        state.openAr['wr::' + wid] = !state.openAr['wr::' + wid];
        onRefresh();
      });
    }

    const delTopic = card.querySelector('.btn-wr-del-topic');
    if (delTopic) {
      delTopic.addEventListener('click', () => {
        if (!confirm('حذف موضوع الكتابة المضاف ده؟')) return;
        state.hub.customWriting = (state.hub.customWriting || []).filter((x) => x.id !== wid);
        saveHubCloud(true);
        onRefresh();
        showToast('🗑 تم حذف الموضوع');
      });
    }

    card.querySelector('.btn-wr-flag').addEventListener('click', () => {
      if (!state.hub.writingFlags) state.hub.writingFlags = {};
      state.hub.writingFlags[wid] = state.hub.writingFlags[wid] === 'hard' ? '' : 'hard';
      saveHubCloud();
      onRefresh();
    });

    card.querySelectorAll('.btn-wr-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        openWritingEditor({
          wid,
          kind: w,
          modalTitle: w === 'e1' ? '✏️ تعديل نموذج 1' : '✏️ تعديل نموذج 2',
          title: w === 'e1' ? (ov.e1Title ?? orig.essay1Title) : (ov.e2Title ?? orig.essay2Title),
          kr: w === 'e1' ? (ov.e1Kr ?? orig.essay1Kr) : (ov.e2Kr ?? orig.essay2Kr),
          ar: w === 'e1' ? (ov.e1Ar ?? orig.essay1Ar) : (ov.e2Ar ?? orig.essay2Ar),
          onRefresh,
        });
      });
    });

    card.querySelectorAll('.btn-wr-hide').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        if (w === 'e1') ov.hideE1 = true; else ov.hideE2 = true;
        saveHubCloud(true);
        onRefresh();
        showToast('🗑 تم إخفاء النموذج (تقدر تسترجعه في أي وقت)');
      });
    });

    card.querySelectorAll('.btn-wr-restore').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.which;
        const ov = getOv();
        if (w === 'e1') ov.hideE1 = false; else ov.hideE2 = false;
        saveHubCloud(true);
        onRefresh();
      });
    });

    const addCustomBtn = card.querySelector('.btn-wr-add-custom');
    if (addCustomBtn) {
      addCustomBtn.addEventListener('click', () => {
        openWritingEditor({
          wid,
          kind: 'custom_add',
          modalTitle: '⭐ اكتب قطعتك الخاصة على الموضوع',
          title: '',
          kr: '',
          ar: '',
          onRefresh,
        });
      });
    }

    card.querySelectorAll('.btn-wr-edit-custom').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cidx = Number(btn.dataset.cidx);
        const ov = getOv();
        const ce = (ov.customEssays && ov.customEssays[cidx]) || {};
        openWritingEditor({
          wid,
          kind: 'custom_edit',
          cidx,
          modalTitle: `✏️ تعديل قطعتك الخاصة #${cidx + 1}`,
          title: ce.title || '',
          kr: ce.kr || '',
          ar: ce.ar || '',
          onRefresh,
        });
      });
    });

    card.querySelectorAll('.btn-wr-del-custom').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('حذف قطعتك دي؟')) return;
        const ov = getOv();
        if (ov.customEssays) ov.customEssays.splice(Number(btn.dataset.cidx), 1);
        saveHubCloud(true);
        onRefresh();
      });
    });
  });
}

function renderWritingTab() {
  const container = $('writingList');
  if (!container) return;
  const all = getAllWriting();
  const flags = state.hub.writingFlags || {};
  const q = ($('writingSearch') && $('writingSearch').value || '').trim().toLowerCase();
  const wf = state.writingFilter || 'all';

  const filtered = all.filter((w) => {
    if (wf === 'sb' && w.sourceType !== 'sb') return false;
    if (wf === 'wb' && w.sourceType !== 'wb') return false;
    if (wf === 'custom' && !w.isCustom) return false;
    if (wf === 'hard' && flags[w.id] !== 'hard') return false;
    if (q) {
      const hay = `${w.titleKr} ${w.titleAr} ${w.promptKr} ${w.promptAr} ${w.essay1Kr} ${w.essay2Kr} ${(w.grammarUsed || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if ($('writingStatsSub')) {
    $('writingStatsSub').textContent = `عرض ${filtered.length} من ${all.length} موضوع كتابة (9 وحدات + 3 مراجعات — كل موضوع بحلّين برجرافين قابلين للتعديل والإضافة!)`;
  }
  container.innerHTML = renderWritingCardsHtml(filtered, state.writingShowAllAr);
  bindWritingCardEvents(container, all, () => renderWritingTab());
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
          items.push({ type: '🔤 كلمة صعبة', kr: v.kr, ar: v.ar, src: `وحدة ${code.split('-')[0]} (${code})` });
        }
      });
    });
    const cVocab = state.hub.customVocab || {};
    Object.keys(cVocab).forEach((uNum) => {
      (cVocab[uNum] || []).forEach((v) => {
        if (vFlags[`u${uNum}::custom::${v.kr}`] === 'hard') {
          items.push({ type: '🔤 كلمة صعبة (إضافتك)', kr: v.kr, ar: v.ar, src: `${uNum}단원` });
        }
      });
    });
  }

  if (f === 'all' || f === 'texts') {
    const lineFlags = state.hub.textLineFlags || {};
    const blockFlags = state.hub.textBlockFlags || {};
    Object.keys(sb).forEach((code) => {
      (sb[code].texts || []).forEach((t, tIdx) => {
        const scKey = `${code}::${tIdx}`;
        if (blockFlags[scKey] === 'hard') {
          const fullKr = (t.lines || []).map((ln) => (ln.speaker ? `${ln.speaker}: ` : '') + stripSlots(ln.kr)).join(' ');
          const fullAr = (t.lines || []).map((ln) => stripSlots(ln.ar)).join(' ');
          items.push({ type: '📖 نص كامل صعب', kr: fullKr, ar: fullAr, src: `${code} • ${t.title}` });
        }
        (t.lines || []).forEach((ln, lIdx) => {
          const fl = lineFlags[`${scKey}::${lIdx}`];
          if (fl === 'hard' || fl === 'review') {
            items.push({ type: fl === 'hard' ? '📖 نص صعب' : '📖 نص للمراجعة', kr: stripSlots(ln.kr), ar: stripSlots(ln.ar), src: `${code} • ${t.title}`, isAmber: fl === 'review' });
          }
        });
      });
    });
    const cTexts = state.hub.customTexts || {};
    Object.keys(cTexts).forEach((uNum) => {
      (cTexts[uNum] || []).forEach((ct, cIdx) => {
        const scKey = `u${uNum}::ct::${ct.id || cIdx}`;
        if (blockFlags[scKey] === 'hard') {
          const fullKr = (ct.lines || []).map((ln) => (ln.speaker ? `${ln.speaker}: ` : '') + stripSlots(ln.kr)).join(' ');
          const fullAr = (ct.lines || []).map((ln) => stripSlots(ln.ar)).join(' ');
          items.push({ type: '📖 نص صعب (إضافتك)', kr: fullKr, ar: fullAr, src: `${uNum}단원 • ${ct.title}` });
        }
        (ct.lines || []).forEach((ln, lIdx) => {
          const fl = lineFlags[`${scKey}::${lIdx}`];
          if (fl === 'hard' || fl === 'review') {
            items.push({ type: fl === 'hard' ? '📖 نص صعب' : '📖 نص للمراجعة', kr: stripSlots(ln.kr), ar: stripSlots(ln.ar), src: `${uNum}단원 • ${ct.title}`, isAmber: fl === 'review' });
          }
        });
      });
    });
  }

  if (f === 'all' || f === 'grammar') {
    const stMap = state.hub.grammarStatus || {};
    getAllGrammar().forEach((g) => {
      if (stMap[g.id] === 'hard' || stMap[g.id] === 'review') {
        items.push({ type: stMap[g.id] === 'hard' ? '📐 قاعدة صعبة' : '📐 قاعدة نص نص', kr: `${g.pattern} (${g.lessonId || g.unitNum + '단원'})`, ar: `${g.title} — ${g.tipAr || g.explainAr}`, src: `القواعد • ${g.lessonId || g.unitNum + '단원'}`, isAmber: stMap[g.id] === 'review' });
      }
    });
  }

  if (f === 'all' || f === 'workbook') {
    const wbFlags = state.hub.wbFlags || {};
    getUnitsList().forEach((u) => {
      getUnitWorkbookExercises(u.unitNum).forEach((ex) => {
        if (wbFlags[ex.id] === 'hard') {
          items.push({ type: ex.sourceBadge || '📘 تمرين ورك بوك', kr: `${ex.qKr || ''} → ${ex.answer}`, ar: ex.explainAr || ex.promptAr || '', src: `ورك بوك ${u.unitNum}단원` });
        }
      });
    });
    const fullRevs = WB_FULL().reviews || {};
    ['rev4', 'rev5', 'rev6'].forEach((rk) => {
      const rv = fullRevs[rk];
      if (!rv) return;
      [...(rv.vocabGrammar || []), ...(rv.listening || []), ...(rv.reading || [])].forEach((q) => {
        if (wbFlags[q.id] === 'hard') {
          items.push({ type: q.sourceBadge || `🎯 ${rk}`, kr: `${q.qKr || ''} → ${q.answer}`, ar: q.explainAr || q.promptAr || '', src: `مراجعة ${rk}` });
        }
      });
    });
  }

  if (f === 'all' || f === 'speaking') {
    const spFlags = state.hub.speakingFlags || {};
    getAllSpeaking().forEach((sp) => {
      if (spFlags[sp.id] === 'hard') {
        items.push({ type: '🗣️ سؤال محادثة', kr: `${sp.qKr} / ${sp.easyKr || ''}`, ar: `${sp.qAr} — ${sp.easyAr || ''}`, src: sp.source || sp.lessonId || '' });
      }
    });
  }

  if (f === 'all' || f === 'phrases') {
    (state.hub.phrases || []).forEach((p, pIdx) => {
      items.push({ type: '⭐ عبارة مهمة', kr: p.kr, ar: p.ar, src: 'عباراتك المهمة', isAmber: true, phraseIdx: pIdx });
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
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-top:4px;">
          <div class="sent-src" style="margin-top:0;">${escapeHtml(it.type)} • ${escapeHtml(it.src)}</div>
          ${it.phraseIdx !== undefined ? `<button type="button" class="btn-del-mini btn-del-phrase" data-pidx="${it.phraseIdx}">🗑 حذف</button>` : ''}
        </div>
      </div>
    </div>`).join('') : '<div class="panel-card" style="text-align:center; color:var(--green); font-weight:700;">ممتاز! مفيش نقاط صعبة في القسم ده حاليًا 🎉</div>';

  $('reviewBankList').querySelectorAll('.sent-kr').forEach((el) => el.addEventListener('click', () => el.classList.toggle('revealed')));
  $('reviewBankList').querySelectorAll('.btn-del-phrase').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.pidx);
      if (state.hub.phrases) {
        state.hub.phrases.splice(idx, 1);
        saveHubCloud(true);
        renderReviewBank();
        showToast('🗑 تم حذف العبارة');
      }
    });
  });
}

// ==================== UNIVERSAL ADD MODAL (MANUAL + PHONE CAMERA OCR FOR EVERY SECTION!) ====================

const UADD_META = {
  vocab: {
    title: '➕ إضافة كلمات جديدة',
    showUnit: true,
    showSkill: false,
    camHint: '📸 صوّر أي صفحة كلمات أو كراسة أو سبورة — Gemini هيطلع كل الكلمات الكوري وترجمتها بالمصري تلقائيًا ويضيفها للوحدة!',
  },
  text: {
    title: '➕ إضافة نص / حوار جديد',
    showUnit: true,
    showSkill: true,
    camHint: '📸 صوّر أي نص قراءة أو حوار أو ورقة من الدرس — Gemini هيقرأ النص كامل ويترجمه بالمصري ويضيفه بنظام العرض الكامل!',
  },
  grammar: {
    title: '➕ إضافة قاعدة / ملاحظة جديدة',
    showUnit: true,
    showSkill: false,
    camHint: '📸 صوّر القاعدة من السبورة أو الكراسة — Gemini هيكتبلك القاعدة، الشرح بالمصري، جدول التصريف، والأمثلة في كارت منظم!',
  },
  workbook_ex: {
    title: '➕ إضافة تمرين ورك بوك',
    showUnit: true,
    showSkill: false,
    camHint: '📸 صوّر أي تمرين أو ورقة أسئلة — Gemini هيقرأ التمرين ويجهزلك الإجابة النموذجية والشرح بالمصري!',
  },
  speaking: {
    title: '➕ إضافة سؤال محادثة جديد',
    showUnit: true,
    showSkill: false,
    camHint: '📸 صوّر أي أسئلة محادثة — Gemini هيقرأها ويكتبلك لكل سؤال إجابتين (سهلة + متقدمة بقواعد 2B) بالمصري!',
  },
  phrase: {
    title: '➕ إضافة عبارة مهمة للمراجعة',
    showUnit: false,
    showSkill: false,
    camHint: '📸 صوّر أي جمل أو تعبيرات مهمة — Gemini هيستخرجها ويترجمها بالمصري ويحفظها في بنك المراجعة!',
  },
  writing: {
    title: '➕ إضافة موضوع أو قطعة كتابة جديدة',
    showUnit: true,
    showSkill: false,
    camHint: '📸 صوّر أي قطعة كتابة (مكتوبة بإيدك أو من ورقة) — Gemini هيقرأها بالكوري ويترجمها بالمصري ويحفظها في بنك الكتابة!',
  },
};

function openUniversalAdd(section, defaultUnitNum) {
  const meta = UADD_META[section] || UADD_META.vocab;
  state.uAdd = { section, mode: 'cam', imageBase64: '' };
  $('uAddTitle').textContent = meta.title;
  $('uAddUnitRow').classList.toggle('hidden', !meta.showUnit);
  $('uAddSkillRow').classList.toggle('hidden', !meta.showSkill);
  if (defaultUnitNum && $('uAddUnitSelect').querySelector(`option[value="${defaultUnitNum}"]`)) {
    $('uAddUnitSelect').value = String(defaultUnitNum);
  }
  $('uCamHint').textContent = meta.camHint;
  $('uCamPreview').classList.add('hidden');
  $('uCamPreview').src = '';
  $('uCamCaptureInput').value = '';
  $('uCamGalleryInput').value = '';
  $('uCamLoading').classList.add('hidden');
  $('btnURunOcr').disabled = false;

  setUAddMode('cam');
  renderUAddManualFields(section);
  $('uAddModal').classList.remove('hidden');
}

function closeUniversalAdd() {
  $('uAddModal').classList.add('hidden');
}

function setUAddMode(mode) {
  state.uAdd.mode = mode;
  $('uModeCamBtn').classList.toggle('active', mode === 'cam');
  $('uModeManBtn').classList.toggle('active', mode === 'man');
  $('uCamPanel').classList.toggle('hidden', mode !== 'cam');
  $('uManPanel').classList.toggle('hidden', mode !== 'man');
}

function renderUAddManualFields(section) {
  const box = $('uManFields');
  if (section === 'vocab' || section === 'phrase') {
    box.innerHTML = `
      <label class="field-label" style="margin-top:0;">الكلمة أو العبارة بالكوري *</label>
      <textarea id="umKr" class="input input-ltr" rows="2" placeholder="مثال: 기숙사  (أو عدة كلمات تحت بعض: كلمة = معنى)"></textarea>
      <label class="field-label">معناها بالمصري</label>
      <input id="umAr" class="input" placeholder="مثال: سكن جامعي / يمتحن" />
      <div style="font-size:11.5px; color:var(--muted); margin-top:6px;">💡 تقدر تكتب كلمة واحدة، أو كذا كلمة تحت بعض بصيغة: <code>기숙사 = سكن جامعي</code></div>
    `;
  } else if (section === 'text') {
    box.innerHTML = `
      <label class="field-label" style="margin-top:0;">عنوان النص (اختياري)</label>
      <input id="umTitle" class="input input-ltr" placeholder="مثال: 읽기 추가 / ملاحظة من الحصة" />
      <label class="field-label">النص بالكوري *</label>
      <textarea id="umKr" class="input input-ltr" rows="4" placeholder="اكتب أو الصق النص الكوري هنا (كل جملة في سطر لو حابب)..."></textarea>
      <label class="field-label">الترجمة بالمصري</label>
      <textarea id="umAr" class="input" rows="4" placeholder="اكتب الترجمة بالمصري هنا..."></textarea>
    `;
  } else if (section === 'grammar') {
    box.innerHTML = `
      <label class="field-label" style="margin-top:0;">القاعدة بالكوري *</label>
      <input id="umPattern" class="input input-ltr" placeholder="مثال: -(으)ㄴ/는 편이다" />
      <label class="field-label">عنوان مختصر بالمصري</label>
      <input id="umTitle" class="input" placeholder="مثال: يميل إلى / نوعاً ما" />
      <label class="field-label">الشرح بالمصري *</label>
      <textarea id="umExplain" class="input" rows="3" placeholder="اشرح القاعدة واستخدامها..."></textarea>
      <label class="field-label">مثال بالكوري (اختياري)</label>
      <input id="umExKr" class="input input-ltr" placeholder="저는 매운 음식을 잘 먹는 편이에요." />
      <label class="field-label">ترجمة المثال بالمصري</label>
      <input id="umExAr" class="input" placeholder="أنا نوعاً ما بعرف آكل الأكل الحراق كويس." />
    `;
  } else if (section === 'workbook_ex') {
    box.innerHTML = `
      <label class="field-label" style="margin-top:0;">عنوان/نوع التمرين</label>
      <input id="umSec" class="input input-ltr" placeholder="مثال: 문법 연습 / إضافي" value="تمرين إضافي" />
      <label class="field-label">السؤال بالكوري *</label>
      <textarea id="umQKr" class="input input-ltr" rows="2" placeholder="اكتب الجملة أو السؤال بالكوري..."></textarea>
      <label class="field-label">الإجابة النموذجية *</label>
      <input id="umAns" class="input input-ltr" placeholder="الإجابة الصحيحة بالكوري..." />
      <label class="field-label">شرح الإجابة بالمصري (اختياري)</label>
      <input id="umExplain" class="input" placeholder="ليه الإجابة دي صح..." />
    `;
  } else if (section === 'speaking') {
    box.innerHTML = `
      <label class="field-label" style="margin-top:0;">السؤال بالكوري *</label>
      <input id="umQKr" class="input input-ltr" placeholder="한국어 수업에서 뭐가 제일 재미있어요?" />
      <label class="field-label">معنى السؤال بالمصري</label>
      <input id="umQAr" class="input" placeholder="إيه أكتر حاجة ممتعة في حصة الكوري؟" />
      <label class="field-label">إجابة 1 (سهلة - كوري)</label>
      <input id="umEasyKr" class="input input-ltr" placeholder="말하기 시간이 제일 재미있어요." />
      <label class="field-label">ترجمة إجابة 1 (مصري)</label>
      <input id="umEasyAr" class="input" placeholder="وقت المحادثة أكتر حاجة ممتعة." />
      <label class="field-label">إجابة 2 (متقدمة بقواعد 2B - كوري)</label>
      <input id="umAdvKr" class="input input-ltr" placeholder="اختياري..." />
      <label class="field-label">ترجمة إجابة 2 (مصري)</label>
      <input id="umAdvAr" class="input" placeholder="اختياري..." />
    `;
  } else if (section === 'writing') {
    box.innerHTML = `
      <label class="field-label" style="margin-top:0;">عنوان الموضوع بالكوري أو العربي *</label>
      <input id="umTitle" class="input" placeholder="مثال: 나의 한국 생활 / حياتي في كوريا" />
      <label class="field-label">قطعة الكتابة بالكوري (اضغط Enter مرتين بين البرجرافين — بتتعرض فورًا في ورق TOPIK المربعات!) *</label>
      <textarea id="umKr" class="input input-ltr" rows="6" placeholder="اكتب القطعة الكورية هنا..."></textarea>
      <div id="umWrCountBar" class="wg-live-counter">📊 عدّاد مربعات TOPIK: <strong>0 / 300자</strong></div>
      <label class="field-label">الترجمة بالمصري (اختياري)</label>
      <textarea id="umAr" class="input" rows="4" placeholder="ترجمة القطعة بالمصري..."></textarea>
    `;
    const krTa = $('umKr');
    if (krTa) {
      krTa.addEventListener('input', () => {
        const { lastCell } = buildWongojiLayout(krTa.value || '', 15);
        const bar = $('umWrCountBar');
        if (bar) {
          bar.classList.toggle('reached', lastCell >= 280);
          bar.innerHTML = `📊 عدّاد مربعات TOPIK: <strong>${lastCell} / 300자</strong> ${lastCell >= 280 ? '✅ ممتاز (وصلت لحد الامتحان!)' : ''}`;
        }
      });
    }
  }
}

async function handleUAddImagePick(file) {
  if (!file) return;
  const { dataUrl, base64 } = await compressImageToBase64(file);
  state.uAdd.imageBase64 = base64;
  $('uCamPreview').src = dataUrl;
  $('uCamPreview').classList.remove('hidden');
}

async function runUAddCameraOcr() {
  if (!state.uAdd.imageBase64) return showToast('📸 صوّر أو اختار صورة الأول');
  const section = state.uAdd.section;
  const unitNum = $('uAddUnitSelect').value || state.selectedUnitNum || '10';
  const u = getUnitInfo(unitNum);
  const skill = $('uAddSkillSelect').value || 'reading';
  const apiSection = section === 'phrase' ? 'vocab' : section === 'writing' ? 'text' : section;

  $('btnURunOcr').disabled = true;
  $('uCamLoading').classList.remove('hidden');
  try {
    const res = await apiPost({
      action: 'app_ocr_section',
      section: apiSection,
      unitNum,
      skill,
      imageBase64: state.uAdd.imageBase64,
      mimeType: 'image/jpeg',
    });
    const data = res.data || {};
    let addedCount = 0;

    if (section === 'vocab') {
      const items = Array.isArray(data.items) ? data.items : [];
      if (!state.hub.customVocab) state.hub.customVocab = {};
      if (!state.hub.customVocab[unitNum]) state.hub.customVocab[unitNum] = [];
      items.forEach((it) => {
        if (it && it.kr) {
          state.hub.customVocab[unitNum].unshift({ id: 'cv_' + Date.now() + '_' + addedCount, kr: String(it.kr).trim(), ar: String(it.ar || '').trim() });
          addedCount++;
        }
      });
    } else if (section === 'phrase') {
      const items = Array.isArray(data.items) ? data.items : [];
      if (!state.hub.phrases) state.hub.phrases = [];
      items.forEach((it) => {
        if (it && it.kr) {
          state.hub.phrases.unshift({ kr: String(it.kr).trim(), ar: String(it.ar || '').trim(), date: todayKstIso() });
          addedCount++;
        }
      });
    } else if (section === 'text') {
      const lines = Array.isArray(data.lines) ? data.lines : [];
      if (lines.length) {
        if (!state.hub.customTexts) state.hub.customTexts = {};
        if (!state.hub.customTexts[unitNum]) state.hub.customTexts[unitNum] = [];
        state.hub.customTexts[unitNum].unshift({
          id: 'ct_' + Date.now(),
          title: data.title || 'نص مضاف بالكاميرا',
          skill: skill || data.skill || 'reading',
          lines: lines.map((l) => ({ speaker: l.speaker || '', kr: String(l.kr || '').trim(), ar: String(l.ar || '').trim() })).filter((l) => l.kr),
        });
        addedCount = 1;
      }
    } else if (section === 'grammar') {
      const items = Array.isArray(data.items) ? data.items : [];
      if (!state.hub.customGrammar) state.hub.customGrammar = [];
      items.forEach((it) => {
        if (it && it.pattern) {
          const gid = 'cg_' + Date.now() + '_' + addedCount;
          state.hub.customGrammar.unshift({
            id: gid,
            unitNum,
            lessonId: `${unitNum}단원`,
            reviewId: u.reviewId,
            pattern: String(it.pattern).trim(),
            title: String(it.title || '').trim(),
            explainAr: String(it.explainAr || '').trim(),
            forms: Array.isArray(it.forms) ? it.forms : [],
            examples: Array.isArray(it.examples) ? it.examples : [],
            tipAr: String(it.tipAr || '').trim(),
            isCustom: true,
          });
          state.openGrammarIds.add(gid);
          addedCount++;
        }
      });
    } else if (section === 'workbook_ex') {
      const items = Array.isArray(data.items) ? data.items : [];
      if (!state.hub.customWbExercises) state.hub.customWbExercises = {};
      if (!state.hub.customWbExercises[unitNum]) state.hub.customWbExercises[unitNum] = [];
      items.forEach((it) => {
        if (it && (it.qKr || it.answer)) {
          state.hub.customWbExercises[unitNum].unshift({
            id: 'cwb_' + Date.now() + '_' + addedCount,
            section: String(it.section || 'تمرين مصوّر').trim(),
            promptAr: String(it.promptAr || '').trim(),
            qKr: String(it.qKr || '').trim(),
            answer: String(it.answer || '').trim(),
            explainAr: String(it.explainAr || '').trim(),
            isCustom: true,
          });
          addedCount++;
        }
      });
    } else if (section === 'speaking') {
      const items = Array.isArray(data.items) ? data.items : [];
      if (!state.hub.customSpeaking) state.hub.customSpeaking = [];
      items.forEach((it) => {
        if (it && it.qKr) {
          state.hub.customSpeaking.unshift({
            id: 'csp_' + Date.now() + '_' + addedCount,
            unitNum,
            lessonId: `${unitNum}-1`,
            reviewId: u.reviewId,
            source: `⭐ إضافتك (${unitNum}단원)`,
            grammar: String(it.grammar || '').trim(),
            qKr: String(it.qKr).trim(),
            qAr: String(it.qAr || '').trim(),
            easyKr: String(it.easyKr || '').trim(),
            easyAr: String(it.easyAr || '').trim(),
            advKr: String(it.advKr || '').trim(),
            advAr: String(it.advAr || '').trim(),
            isCustom: true,
          });
          addedCount++;
        }
      });
    } else if (section === 'writing') {
      const lines = Array.isArray(data.lines) ? data.lines : [];
      if (lines.length) {
        if (!state.hub.customWriting) state.hub.customWriting = [];
        const newId = 'cwr_' + Date.now();
        state.hub.customWriting.unshift({
          id: newId,
          unitNum,
          reviewId: u.reviewId,
          sourceType: 'custom',
          sourceBadge: `⭐ قطعتك (${unitNum}단원)`,
          titleKr: data.title || 'قطعة كتابة مصوّرة',
          titleAr: '',
          promptKr: '',
          promptAr: '',
          grammarUsed: [],
          essay1Title: 'القطعة المستخرجة بالكاميرا',
          essay1Kr: lines.map((l) => String(l.kr || '').trim()).filter(Boolean).join('\n'),
          essay1Ar: lines.map((l) => String(l.ar || '').trim()).filter(Boolean).join('\n'),
          essay2Title: '',
          essay2Kr: '',
          essay2Ar: '',
          isCustom: true,
        });
        state.openWritingIds.add(newId);
        addedCount = 1;
      }
    }

    if (!addedCount) {
      return showToast('⚠️ ماقدرناش نقرأ محتوى واضح من الصورة — جرّب صورة أوضح');
    }
    saveHubCloud(true);
    renderAll();
    closeUniversalAdd();
    showToast(`🎉 تم الاستخراج والإضافة بنجاح (${addedCount}) وحفظها على Google Drive!`, 4000);
  } catch (err) {
    showToast('⚠️ ' + err.message, 4500);
  } finally {
    $('btnURunOcr').disabled = false;
    $('uCamLoading').classList.add('hidden');
  }
}

function saveUAddManual() {
  const section = state.uAdd.section;
  const unitNum = $('uAddUnitSelect').value || state.selectedUnitNum || '10';
  const u = getUnitInfo(unitNum);

  if (section === 'vocab') {
    const raw = ($('umKr').value || '').trim();
    const arSingle = ($('umAr').value || '').trim();
    if (!raw) return showToast('اكتب الكلمة بالكوري الأول');
    if (!state.hub.customVocab) state.hub.customVocab = {};
    if (!state.hub.customVocab[unitNum]) state.hub.customVocab[unitNum] = [];
    const lines = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    lines.forEach((ln, idx) => {
      const m = ln.match(/^(.+?)\s*[=:：-]\s*(.+)$/);
      const kr = m ? m[1].trim() : ln;
      const ar = m ? m[2].trim() : (lines.length === 1 ? arSingle : '');
      state.hub.customVocab[unitNum].unshift({ id: 'cv_' + Date.now() + '_' + idx, kr, ar });
    });
  } else if (section === 'phrase') {
    const raw = ($('umKr').value || '').trim();
    const arSingle = ($('umAr').value || '').trim();
    if (!raw) return showToast('اكتب العبارة بالكوري الأول');
    if (!state.hub.phrases) state.hub.phrases = [];
    const lines = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    lines.forEach((ln) => {
      const m = ln.match(/^(.+?)\s*[=:：-]\s*(.+)$/);
      const kr = m ? m[1].trim() : ln;
      const ar = m ? m[2].trim() : (lines.length === 1 ? arSingle : '');
      state.hub.phrases.unshift({ kr, ar, date: todayKstIso() });
    });
  } else if (section === 'text') {
    const title = ($('umTitle').value || '').trim() || 'نص إضافي';
    const krRaw = ($('umKr').value || '').trim();
    const arRaw = ($('umAr').value || '').trim();
    if (!krRaw) return showToast('اكتب النص الكوري الأول');
    const krLines = krRaw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const arLines = arRaw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const lines = krLines.map((k, i) => ({ speaker: '', kr: k, ar: arLines[i] || (i === 0 ? arRaw : '') }));
    if (!state.hub.customTexts) state.hub.customTexts = {};
    if (!state.hub.customTexts[unitNum]) state.hub.customTexts[unitNum] = [];
    state.hub.customTexts[unitNum].unshift({
      id: 'ct_' + Date.now(),
      title,
      skill: $('uAddSkillSelect').value || 'reading',
      lines,
    });
  } else if (section === 'grammar') {
    const pattern = ($('umPattern').value || '').trim();
    const explainAr = ($('umExplain').value || '').trim();
    if (!pattern || !explainAr) return showToast('اكتب القاعدة والشرح بالمصري');
    if (!state.hub.customGrammar) state.hub.customGrammar = [];
    const exKr = ($('umExKr').value || '').trim();
    const exAr = ($('umExAr').value || '').trim();
    const gid = 'cg_' + Date.now();
    state.hub.customGrammar.unshift({
      id: gid,
      unitNum,
      lessonId: `${unitNum}단원`,
      reviewId: u.reviewId,
      pattern,
      title: ($('umTitle').value || '').trim() || 'قاعدة إضافية',
      explainAr,
      forms: [],
      examples: exKr ? [{ kr: exKr, ar: exAr }] : [],
      tipAr: '',
      isCustom: true,
    });
    state.openGrammarIds.add(gid);
  } else if (section === 'workbook_ex') {
    const qKr = ($('umQKr').value || '').trim();
    const answer = ($('umAns').value || '').trim();
    if (!qKr || !answer) return showToast('اكتب السؤال والإجابة النموذجية');
    if (!state.hub.customWbExercises) state.hub.customWbExercises = {};
    if (!state.hub.customWbExercises[unitNum]) state.hub.customWbExercises[unitNum] = [];
    state.hub.customWbExercises[unitNum].unshift({
      id: 'cwb_' + Date.now(),
      section: ($('umSec').value || '').trim() || 'تمرين إضافي',
      promptAr: '',
      qKr,
      answer,
      explainAr: ($('umExplain').value || '').trim(),
      isCustom: true,
    });
  } else if (section === 'speaking') {
    const qKr = ($('umQKr').value || '').trim();
    if (!qKr) return showToast('اكتب السؤال بالكوري الأول');
    if (!state.hub.customSpeaking) state.hub.customSpeaking = [];
    state.hub.customSpeaking.unshift({
      id: 'csp_' + Date.now(),
      unitNum,
      lessonId: `${unitNum}-1`,
      reviewId: u.reviewId,
      source: `⭐ إضافتك (${unitNum}단원)`,
      grammar: '',
      qKr,
      qAr: ($('umQAr').value || '').trim(),
      easyKr: ($('umEasyKr').value || '').trim(),
      easyAr: ($('umEasyAr').value || '').trim(),
      advKr: ($('umAdvKr').value || '').trim(),
      advAr: ($('umAdvAr').value || '').trim(),
      isCustom: true,
    });
  } else if (section === 'writing') {
    const title = ($('umTitle').value || '').trim();
    const kr = ($('umKr').value || '').trim();
    const ar = ($('umAr').value || '').trim();
    if (!kr) return showToast('اكتب القطعة الكورية الأول');
    if (!state.hub.customWriting) state.hub.customWriting = [];
    const newId = 'cwr_' + Date.now();
    state.hub.customWriting.unshift({
      id: newId,
      unitNum,
      reviewId: u.reviewId,
      sourceType: 'custom',
      sourceBadge: `⭐ قطعتك (${unitNum}단원)`,
      titleKr: title || 'قطعة كتابة خاصة',
      titleAr: '',
      promptKr: '',
      promptAr: '',
      grammarUsed: [],
      essay1Title: 'قطعتك الخاصة في ورقة TOPIK',
      essay1Kr: kr,
      essay1Ar: ar,
      essay2Title: '',
      essay2Kr: '',
      essay2Ar: '',
      isCustom: true,
    });
    state.openWritingIds.add(newId);
  }

  saveHubCloud(true);
  renderAll();
  closeUniversalAdd();
  showToast('✅ تم الحفظ والمزامنة مع Google Drive!');
}

// ==================== NAVIGATION, PHONE BACK-BUTTON HISTORY & EVENTS ====================

const navTabHistory = [];
let _lastExitBackAt = 0;

function initPhoneBackGuard() {
  if (!window.history || !history.pushState) return;
  try {
    history.replaceState({ kdGuard: 'exit' }, '', window.location.href);
    history.pushState({ kdGuard: 'app' }, '', window.location.href);
  } catch {}
  window.addEventListener('popstate', () => {
    const keepInApp = () => {
      try { history.pushState({ kdGuard: 'app' }, '', window.location.href); } catch {}
    };

    // 1. Close any open modal first (Lightbox -> Writing Edit -> Universal Add)
    if ($('imgLightbox') && !$('imgLightbox').classList.contains('hidden')) {
      $('imgLightbox').classList.add('hidden');
      keepInApp();
      return;
    }
    if ($('writingEditModal') && !$('writingEditModal').classList.contains('hidden')) {
      $('writingEditModal').classList.add('hidden');
      keepInApp();
      return;
    }
    if ($('uAddModal') && !$('uAddModal').classList.contains('hidden')) {
      closeUniversalAdd();
      keepInApp();
      return;
    }

    // 2. Step back out of nested sub-views inside the current tab
    if (state.activeTab === 'lessons' && $('sbLessonView') && !$('sbLessonView').classList.contains('hidden')) {
      state.selectedUnitNum = null;
      $('sbLessonView').classList.add('hidden');
      $('sbIndexView').classList.remove('hidden');
      window.scrollTo({ top: 0 });
      keepInApp();
      return;
    }
    if (state.activeTab === 'dictation' && (
      ($('viewDetail') && !$('viewDetail').classList.contains('hidden')) ||
      ($('viewAddDictation') && !$('viewAddDictation').classList.contains('hidden'))
    )) {
      $('viewDetail').classList.add('hidden');
      $('viewAddDictation').classList.add('hidden');
      $('viewDictation').classList.remove('hidden');
      window.scrollTo({ top: 0 });
      keepInApp();
      return;
    }
    if (state.activeTab === 'workbook' && (
      ($('quizRunnerView') && !$('quizRunnerView').classList.contains('hidden')) ||
      ($('quizResultView') && !$('quizResultView').classList.contains('hidden'))
    )) {
      $('quizRunnerView').classList.add('hidden');
      $('quizResultView').classList.add('hidden');
      $('quizSetupView').classList.remove('hidden');
      window.scrollTo({ top: 0 });
      keepInApp();
      return;
    }

    // 3. Return to previous tab in history stack
    if (navTabHistory.length > 0) {
      const prevTab = navTabHistory.pop();
      switchTab(prevTab, true);
      keepInApp();
      return;
    }
    if (state.activeTab !== 'dictation') {
      switchTab('dictation', true);
      keepInApp();
      return;
    }

    // 4. Already at Home root: Double-back-to-exit guard so accidental swipes NEVER exit the app!
    const now = Date.now();
    if (now - _lastExitBackAt < 2200) {
      return; // Allow natural browser/PWA exit on 2nd quick back press
    }
    _lastExitBackAt = now;
    keepInApp();
    showToast('⬅️ اضغط رجوع مرة تانية للخروج من التطبيق', 2100);
  });
}

function switchTab(tab, fromBack = false) {
  if (!fromBack && state.activeTab && state.activeTab !== tab) {
    if (navTabHistory[navTabHistory.length - 1] !== state.activeTab) {
      navTabHistory.push(state.activeTab);
      if (navTabHistory.length > 20) navTabHistory.shift();
    }
  }
  state.activeTab = tab;
  ['viewDictation', 'viewDetail', 'viewAddDictation', 'viewLessonsBook', 'viewWorkbook', 'viewSpeaking', 'viewGrammar', 'viewWriting', 'viewPronunciation', 'viewReviewBank', 'viewSettings']
    .forEach((id) => $(id).classList.add('hidden'));

  if (tab === 'dictation') $('viewDictation').classList.remove('hidden');
  else if (tab === 'lessons') { $('viewLessonsBook').classList.remove('hidden'); $('sbIndexView').classList.remove('hidden'); $('sbLessonView').classList.add('hidden'); }
  else if (tab === 'workbook') $('viewWorkbook').classList.remove('hidden');
  else if (tab === 'speaking') $('viewSpeaking').classList.remove('hidden');
  else if (tab === 'grammar') $('viewGrammar').classList.remove('hidden');
  else if (tab === 'writing') { $('viewWriting').classList.remove('hidden'); renderBlankWongojiSheet(); renderWritingTab(); }
  else if (tab === 'pronunciation') $('viewPronunciation').classList.remove('hidden');
  else if (tab === 'review') $('viewReviewBank').classList.remove('hidden');
  else if (tab === 'settings') $('viewSettings').classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  window.scrollTo({ top: 0 });
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  $('btnOpenWriting').addEventListener('click', () => switchTab('writing'));
  $('btnOpenWritingFromUnits').addEventListener('click', () => switchTab('writing'));
  $('btnBackFromWriting').addEventListener('click', () => switchTab('lessons'));
  $('btnWritingToggleGrid').addEventListener('click', (e) => {
    state.writingWongojiMode = !state.writingWongojiMode;
    e.target.classList.toggle('active', state.writingWongojiMode);
    e.target.textContent = state.writingWongojiMode ? '📝 ورقة TOPIK (مربعات)' : '📄 عرض كنص عادي';
    renderWritingTab();
    if (state.selectedUnitNum) renderSbLessonView();
    renderWbListening();
  });
  $('btnToggleBlankSheet').addEventListener('click', (e) => {
    const hidden = $('blankWongojiBody').classList.toggle('hidden');
    e.target.textContent = hidden ? '▾ فتح الورقة الفاضية' : '▴ طي الورقة';
  });
  $('blankWongojiInput').addEventListener('input', renderBlankWongojiSheet);
  $('btnClearBlankWongoji').addEventListener('click', () => {
    $('blankWongojiInput').value = '';
    renderBlankWongojiSheet();
  });
  $('btnPrintBlankWongoji').addEventListener('click', printBlankWongojiSheet);
  $('btnSaveBlankWongoji').addEventListener('click', () => {
    const kr = ($('blankWongojiInput').value || '').trim();
    if (!kr) return showToast('اكتب قطعتك الأول عشان تحفظها في بنكي');
    const unitNum = ($('blankWongojiUnit') && $('blankWongojiUnit').value) || '10';
    const u = getUnitInfo(unitNum);
    const title = (($('blankWongojiTitle') && $('blankWongojiTitle').value) || '').trim() || `تمرين ورقة TOPIK (${unitNum}단원)`;
    if (!state.hub.customWriting) state.hub.customWriting = [];
    const newId = 'cwr_' + Date.now();
    state.hub.customWriting.unshift({
      id: newId,
      unitNum,
      reviewId: u.reviewId,
      sourceType: 'custom',
      sourceBadge: `⭐ قطعتك (${unitNum}단원)`,
      titleKr: title,
      titleAr: '',
      promptKr: '',
      promptAr: '',
      grammarUsed: [],
      essay1Title: 'قطعتك من ورقة التمرين (원고지)',
      essay1Kr: kr,
      essay1Ar: '',
      essay2Title: '',
      essay2Kr: '',
      essay2Ar: '',
      isCustom: true,
    });
    state.openWritingIds.add(newId);
    if ($('blankWongojiTitle')) $('blankWongojiTitle').value = '';
    saveHubCloud(true);
    renderWritingTab();
    showToast('💾 تم حفظ قطعتك وتنسيقها في ورقة TOPIK المربعات ومزامنتها على Drive!');
  });
  $('wrEditKr').addEventListener('input', updateWrEditCounter);
  $('btnWritingShowAr').addEventListener('click', (e) => {
    state.writingShowAllAr = !state.writingShowAllAr;
    e.target.classList.toggle('active', state.writingShowAllAr);
    e.target.textContent = state.writingShowAllAr ? '🙈 إخفاء الترجمة' : '👁 إظهار الترجمة';
    renderWritingTab();
  });
  $('btnAddWritingGlobal').addEventListener('click', () => openUniversalAdd('writing', '10'));
  $('writingFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('writingFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.writingFilter = c.dataset.wf; renderWritingTab();
    });
  });
  $('writingSearch').addEventListener('input', renderWritingTab);
  $('btnCloseWrEdit').addEventListener('click', () => $('writingEditModal').classList.add('hidden'));
  $('writingEditModal').addEventListener('click', (e) => { if (e.target === $('writingEditModal')) $('writingEditModal').classList.add('hidden'); });
  $('btnSaveWrEdit').addEventListener('click', saveWritingEditor);
  $('btnRefresh').addEventListener('click', () => syncFromCloud(false));
  $('btnOpenSettings').addEventListener('click', () => switchTab('settings'));
  $('btnCloseSettings').addEventListener('click', () => switchTab('dictation'));

  // Dictation
  $('lessonSearch').addEventListener('input', renderDictationTab);
  $('btnOpenAddDictation').addEventListener('click', () => { $('viewDictation').classList.add('hidden'); $('viewAddDictation').classList.remove('hidden'); window.scrollTo({ top: 0 }); });
  $('btnBackFromAdd').addEventListener('click', () => switchTab('dictation'));
  $('btnBackLessons').addEventListener('click', () => switchTab('dictation'));
  $('btnDetailHideKr').addEventListener('click', (e) => { $('detailSentences').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnDetailHideAr').addEventListener('click', (e) => {
    const collapsed = $('detailSentences').classList.toggle('collapse-ar');
    e.target.classList.toggle('active', !collapsed);
    e.target.textContent = collapsed ? '👁 إظهار الترجمة' : '🙈 إخفاء الترجمة';
  });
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
  const handleDictImg = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const { dataUrl, base64 } = await compressImageToBase64(f);
    state.pickedImageBase64 = base64; $('photoPreview').src = dataUrl; $('photoPreview').classList.remove('hidden');
  };
  $('btnDictCam').addEventListener('click', () => $('photoCameraInput').click());
  $('photoDrop').addEventListener('click', () => $('photoFileInput').click());
  $('photoCameraInput').addEventListener('change', handleDictImg);
  $('photoFileInput').addEventListener('change', handleDictImg);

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

  // Student's Book Unified Units
  $('sbSearch').addEventListener('input', renderSbDirectory);
  $('btnBackSb').addEventListener('click', () => { state.selectedUnitNum = null; $('sbLessonView').classList.add('hidden'); $('sbIndexView').classList.remove('hidden'); });
  $('sbSubTabs').querySelectorAll('.subtab-btn').forEach((b) => b.addEventListener('click', () => switchSbSub(b.dataset.sub)));
  $('sbVocabFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('sbVocabFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      state.sbVocabFilter = c.dataset.vf;
      renderSbLessonView();
    });
  });
  $('sbSkillChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('sbSkillChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      state.sbSkillFilter = c.dataset.sk;
      renderSbLessonView();
    });
  });
  $('btnCloseLightbox').addEventListener('click', () => $('imgLightbox').classList.add('hidden'));
  $('lightboxStage').addEventListener('click', (e) => { if (e.target === $('lightboxStage')) $('imgLightbox').classList.add('hidden'); });
  $('lightboxImg').addEventListener('click', () => setLightboxZoom(state.lightboxZoom > 1.1 ? 1 : 2));
  $('btnZoomOut').addEventListener('click', () => setLightboxZoom(state.lightboxZoom - 0.5));
  $('btnZoomIn').addEventListener('click', () => setLightboxZoom(state.lightboxZoom + 0.5));
  document.querySelectorAll('.lightbox-zoom-grp .lb-btn[data-z]').forEach((b) => {
    b.addEventListener('click', () => setLightboxZoom(Number(b.dataset.z)));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('imgLightbox').classList.contains('hidden')) $('imgLightbox').classList.add('hidden');
  });
  $('btnSbGramHl').addEventListener('click', (e) => {
    state.sbGramHl = !state.sbGramHl;
    e.target.classList.toggle('active', state.sbGramHl);
    renderSbLessonView();
  });
  $('btnJumpLessonSpeaking').addEventListener('click', () => {
    const uNum = state.selectedUnitNum;
    state.speakingFilter = 'all';
    state.speakingLessonFilter = uNum || 'all';
    $('speakingLessonFilter').value = state.speakingLessonFilter;
    $('speakingFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.toggle('active', x.dataset.sf === 'all'));
    renderSpeakingTab();
    switchTab('speaking');
  });
  $('btnVocabHideKr').addEventListener('click', (e) => { $('sbVocabGrid').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnVocabHideAr').addEventListener('click', (e) => {
    state.vocabShowAllAr = !state.vocabShowAllAr;
    e.target.classList.toggle('active', state.vocabShowAllAr);
    e.target.textContent = state.vocabShowAllAr ? '🙈 إخفاء كل الترجمة' : '👁 إظهار كل الترجمة';
    renderSbLessonView();
  });
  $('btnSbHideKr').addEventListener('click', (e) => { $('sbTextsBox').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnSbHideAr').addEventListener('click', (e) => {
    state.sbShowAllAr = !state.sbShowAllAr;
    e.target.classList.toggle('active', state.sbShowAllAr);
    e.target.textContent = state.sbShowAllAr ? '🙈 إخفاء كل الترجمة' : '👁 إظهار كل الترجمة';
    renderSbLessonView();
  });
  $('btnSbOnlyHard').addEventListener('click', (e) => { $('sbTextsBox').classList.toggle('only-wrong'); e.target.classList.toggle('active'); });

  // Quick Inline Add Vocabulary inside every Student's Book Unit!
  const doQuickAddVocab = () => {
    const unitNum = state.selectedUnitNum;
    if (!unitNum) return;
    const kr = ($('quickVocabKr').value || '').trim();
    const ar = ($('quickVocabAr').value || '').trim();
    if (!kr) return showToast('اكتب الكلمة بالكوري الأول');
    if (!state.hub.customVocab) state.hub.customVocab = {};
    if (!state.hub.customVocab[unitNum]) state.hub.customVocab[unitNum] = [];
    state.hub.customVocab[unitNum].unshift({ id: 'cv_' + Date.now(), kr, ar });
    $('quickVocabKr').value = '';
    $('quickVocabAr').value = '';
    saveHubCloud(true);
    renderSbLessonView();
    renderSbDirectory();
    showToast(`✅ تمت إضافة «${kr}» لكلمات ${unitNum}단원 وحفظها على Drive!`);
  };
  $('btnQuickAddVocab').addEventListener('click', doQuickAddVocab);
  $('quickVocabAr').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doQuickAddVocab(); } });

  // Universal Add Modal triggers across ALL sections
  $('btnAddUnitVocab').addEventListener('click', () => openUniversalAdd('vocab', state.selectedUnitNum));
  $('btnAddUnitText').addEventListener('click', () => openUniversalAdd('text', state.selectedUnitNum));
  $('btnAddUnitGrammar').addEventListener('click', () => openUniversalAdd('grammar', state.selectedUnitNum));
  $('btnAddUnitWb').addEventListener('click', () => openUniversalAdd('workbook_ex', state.selectedUnitNum));
  $('btnAddWbExGlobal').addEventListener('click', () => openUniversalAdd('workbook_ex', $('wbLessonSelect').value || '10'));
  $('btnAddSpeakingGlobal').addEventListener('click', () => openUniversalAdd('speaking', state.speakingLessonFilter !== 'all' ? state.speakingLessonFilter : '10'));
  $('btnAddGrammarGlobal').addEventListener('click', () => openUniversalAdd('grammar', '10'));
  $('btnAddPhraseGlobal').addEventListener('click', () => openUniversalAdd('phrase', '10'));

  // Universal Add Modal controls
  $('btnCloseUAdd').addEventListener('click', closeUniversalAdd);
  $('uAddModal').addEventListener('click', (e) => { if (e.target === $('uAddModal')) closeUniversalAdd(); });
  $('uModeCamBtn').addEventListener('click', () => setUAddMode('cam'));
  $('uModeManBtn').addEventListener('click', () => setUAddMode('man'));
  $('btnUCamShoot').addEventListener('click', () => $('uCamCaptureInput').click());
  $('btnUCamGallery').addEventListener('click', () => $('uCamGalleryInput').click());
  $('uCamCaptureInput').addEventListener('change', (e) => handleUAddImagePick(e.target.files && e.target.files[0]));
  $('uCamGalleryInput').addEventListener('change', (e) => handleUAddImagePick(e.target.files && e.target.files[0]));
  $('btnURunOcr').addEventListener('click', runUAddCameraOcr);
  $('btnUSaveManual').addEventListener('click', saveUAddManual);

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
  $('wbRevSkillChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('wbRevSkillChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.wbRevSkill = c.dataset.rsk; renderWbListening();
    });
  });
  $('btnWbRevRevealAns').addEventListener('click', () => {
    state.wbRevRevealAns = !state.wbRevRevealAns;
    renderWbListening();
  });
  $('btnWbRevToggleScripts').addEventListener('click', () => {
    state.wbRevShowAllScripts = !state.wbRevShowAllScripts;
    renderWbListening();
  });
  $('btnWbListHideKr').addEventListener('click', (e) => { $('wbListeningBox').classList.toggle('hide-kr'); e.target.classList.toggle('active'); });
  $('btnWbListHideAr').addEventListener('click', (e) => {
    state.wbRevShowAllAr = !state.wbRevShowAllAr;
    e.target.classList.toggle('active', state.wbRevShowAllAr);
    e.target.textContent = state.wbRevShowAllAr ? '🙈 إخفاء كل الترجمة' : '👁 إظهار كل الترجمة';
    renderWbListening();
  });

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
  const handleWbImg = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const { dataUrl, base64 } = await compressImageToBase64(f);
    state.wbPickedBase64 = base64; $('wbPhotoPreview').src = dataUrl; $('wbPhotoPreview').classList.remove('hidden');
  };
  $('btnWbCamShoot').addEventListener('click', () => $('wbCamInput').click());
  $('wbPhotoDrop').addEventListener('click', () => $('wbPhotoInput').click());
  $('wbCamInput').addEventListener('change', handleWbImg);
  $('wbPhotoInput').addEventListener('change', handleWbImg);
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
  $('btnSpeakingShowAr').addEventListener('click', (e) => {
    state.speakingShowAllAr = !state.speakingShowAllAr;
    e.target.classList.toggle('active', state.speakingShowAllAr);
    e.target.textContent = state.speakingShowAllAr ? '🙈 إخفاء الترجمة' : '👁 إظهار الترجمة';
    renderSpeakingTab();
  });
  $('btnSpeakingHideAns').addEventListener('click', (e) => {
    state.speakingHideAns = !state.speakingHideAns;
    e.target.classList.toggle('active', state.speakingHideAns);
    $('speakingList').classList.toggle('hide-sp-ans', state.speakingHideAns);
  });

  // Grammar
  $('btnGrammarShowExAr').addEventListener('click', (e) => {
    state.grammarShowExAr = !state.grammarShowExAr;
    Object.keys(state.openAr).forEach((k) => { if (k.startsWith('gex::')) delete state.openAr[k]; });
    e.target.classList.toggle('active', state.grammarShowExAr);
    e.target.textContent = state.grammarShowExAr ? '🙈 إخفاء ترجمة الأمثلة' : '👁 إظهار ترجمة الأمثلة';
    renderGrammarTab();
  });
  $('grammarFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('grammarFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.grammarFilter = c.dataset.gf; renderGrammarTab();
    });
  });
  $('grammarSearch').addEventListener('input', renderGrammarTab);

  // Pronunciation Tab
  $('pronFilterChips').querySelectorAll('.filter-chip').forEach((c) => {
    c.addEventListener('click', () => {
      $('pronFilterChips').querySelectorAll('.filter-chip').forEach((x) => x.classList.remove('active'));
      c.classList.add('active'); state.pronFilter = c.dataset.pf; renderPronunciationTab();
    });
  });
  $('btnPronShowAr').addEventListener('click', (e) => {
    state.pronShowAllAr = !state.pronShowAllAr;
    e.target.classList.toggle('active', state.pronShowAllAr);
    e.target.textContent = state.pronShowAllAr ? '🙈 إخفاء الترجمة' : '👁 إظهار الترجمة';
    renderPronunciationTab();
  });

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
  $('audioFilePicker').addEventListener('change', (e) => handleAudioFilePicked(e.target.files && e.target.files[0]));
}

async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  checkMagicHash();
  initPhoneBackGuard();
  await audioDbLoadAllKeys();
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
