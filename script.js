/* ═══════════════════════════════════════════════════════
   SBAC PRACTICE · MAKE AND SUPPORT INFERENCES (LITERARY) · Grade 4 FIAB · script.js
   Mr. O's own class, on his class's reading engine (the 9/29 site: the roster sign-in, his class sheet, 📍 Right Now
   rows, spot-sync, Ava from kokoro/ with the device voice when a line has no recording, each student's own story order
   and choice order, the passage screen and the story beside every question, the Teacher screen, the guest links).
   THE REBUILD (11/20, the same way as SBAC Practice: Place Value): four parts, the approved drafts made into data by
   the site's private build step (data/form_w.js … form_b.js, data/skills.js):
     Step 1  WARM UP   form W  2 takes (try 1 → take 1, try 2 → take 2, then they alternate); a 💡 reminder on every
                               question, open and read by itself; unlimited; 70% (12 of 16 points) opens the Review
     Step 2  REVIEW    form R  2 takes, the same way; no reminders; unlimited; 70% opens Test A
     Step 3  TEST A    form A  one try, then locked
     Step 4  TEST B    form B  one try, opens once Test A is finished (any score)
     A retake of a test needs the Teacher PIN: the SAME form again with a NEW session id; the sheet's form column says
     "Test A — Retake" / "Test B — Retake". Tests are taken at school only (school-clock.js).
   FEEDBACK AFTER EVERY QUESTION, IN EVERY PART: ✅ / ❌, the right choice marked, and the Why for the choice the student
   picked (every choice in the drafts has one), read aloud by itself. A two-part question is checked as one.
   Each question: 3 stories × their questions (passage 1 → 1–4, 2 → 5–7, 3 → 8–10), the real FIAB's map. Kinds:
     type 'mc'   4 choices (question 1's choices are 1–3 lines from the story, " / " = a new line, read with a pause)
     type 'ebsr' Part A + Part B on one screen, the real intro line above them; each part one point
     hot: true  question 10: Part A's statements have no letters; Part B = 4 sentences to click INSIDE the re-shown
                paragraphs (only those 4 can be clicked; the rest of the paragraphs is plain text)
   The real test's look (the proctor, 11/20): only the cue words bold (**best**, **most likely**, **one**), question 3's
   sentence on its own line, question 7's paragraph shown.
   Game keys ilw-warmup (Warm Up) / ilr-review (Review) / ila-test (Test A) / ilb-test (Test B), storage prefix il2_,
   session ids IL-…
   PIN: 9377 (Teacher override)
═══════════════════════════════════════════════════════ */

/* ── CONFIG ─────────────────────────────────────────── */
// Each part opens on its own. false = students locked out of that part; Teacher Access still works. Set true to open.
const SHARE_MODE    = !!window.SHARE_MODE;   // set by share.js — a visitor's link, never a student's
const WARM_UP_OPEN  = true;    // Step 1 · Warm Up — the reminders read themselves aloud
const REVIEW_OPEN   = true;    // Step 2 · Review — no reminders
const TEST_A_OPEN   = true;    // Step 3 · Test A — one try (a retake needs the Teacher PIN)
const TEST_B_OPEN   = true;    // Step 4 · Test B — one try (a retake needs the Teacher PIN)
// THE GATES (70% = PASS_PCT of the points; the best try counts):
//   Warm Up, Review   as many times as they like
//   Review   opens after a Warm Up with 70% or better; a student who already passed the Review keeps it open
//   Test A   opens after a Review with 70% or better
//   Test B   opens after Test A is finished (any score)
// The Teacher PIN lets one student past a gate. ANY_ORDER true = no gates at all.
const ANY_ORDER     = false;
const PASS_PCT      = 70;
const FORMS = ['W', 'R', 'A', 'B'];   // Warm Up · Review · Test A · Test B
const isWarmUp = form => form === 'W';
const isReview = form => form === 'R';
const isTest   = form => form === 'A' || form === 'B';
// The 💡 reminder is a Warm Up support only: open and read by itself there; none anywhere else
const reminders = form => isWarmUp(form);
const FORM_NAMES = { W: 'Warm Up', R: 'Review', A: 'Test A', B: 'Test B' };
const testFlag = form => (form === 'A' ? TEST_A_OPEN : form === 'B' ? TEST_B_OPEN : false);
function formOpen(form) {
  return SHARE_MODE || (isWarmUp(form) ? WARM_UP_OPEN : isReview(form) ? REVIEW_OPEN : testFlag(form) && atSchoolNow());
}
const ANY_OPEN = WARM_UP_OPEN || REVIEW_OPEN || TEST_A_OPEN || TEST_B_OPEN;
/* Sheet / dashboard game key — one per part */
function gameKey(form) {
  return { W: 'ilw-warmup', R: 'ilr-review', A: 'ila-test', B: 'ilb-test' }[form];
}
// The site's name on every printout and the tab (his SBAC title rule, 11/14)
const SITE_TITLE = 'SBAC Practice: Make and Support Inferences (Literary)';
/* The Teacher screen (see promptTeacherReview): the PIN holds in this tab; a Try-it link is ?share=…&teach=<part>.<take> */
const TEACHER_KEY      = 'il2_teacher';        // sessionStorage: '1' = the Teacher PIN was given in this tab
const TEACHER_PICK_KEY = 'il2_teacher_pick';   // sessionStorage: the last part and take picked
const TEACH = (() => {
  const m = /^([WRAB])\.(\d+)$/.exec(new URLSearchParams(location.search).get('teach') || '');
  return SHARE_MODE && m ? { form: m[1], version: Number(m[2]) } : null;
})();
function teacherUnlocked() { try { return sessionStorage.getItem(TEACHER_KEY) === '1'; } catch (e) { return false; } }
const INSTRUCT_SECS = 15;
const PASSAGE_SECS  = 60;     // story screen lock — a 600-word story needs longer than a math item
const READ_SECS     = 15;     // 3s longer than the math FIAB: these choices are whole sentences
const NEXT_SECS     = 8;
const STORAGE_KEY   = 'il2_session_v1';
const SCORES_KEY    = 'il2_scores_v1';
const IL2_SESSION_ID_KEY = 'il2_session_id_v1';
const newSessionId = () => 'IL-' + Math.random().toString(36).slice(2, 9).toUpperCase();
let SESSION_ID = (() => {
  let id = localStorage.getItem(IL2_SESSION_ID_KEY);
  if (!id) { id = newSessionId(); localStorage.setItem(IL2_SESSION_ID_KEY, id); }
  return id;
})();

/* THE TAKES: FORM_W_V / FORM_R_V hold the Warm Up's and the Review's two takes (data/form_w.js, form_r.js); a test
   has one (FORM_A, FORM_B). takesOf(form) = the list; setOf(form, version) = one take ({ passages, items }). */
function takesOf(form) {
  const v = window['FORM_' + form + '_V'];
  return Array.isArray(v) && v.length ? v : (window['FORM_' + form] ? [window['FORM_' + form]] : []);
}
const versionCount = form => takesOf(form).length || 1;
function setOf(form, version) { const t = takesOf(form); return t[version || 0] || t[0] || { passages: [], items: [] }; }

/* A TRY SAVED BEFORE THE QUESTIONS OR STORIES CHANGED STARTS OVER (Marcos 11/18: "Yes, start over"). A save keeps its own
   copy of the questions, but the stories always come from the site, so an old try would show an old question beside a
   new story. Each take's fingerprint is taken once, as the page loads, and stamped on every save; checkResume drops a
   save with no stamp or a different one -- the same as the teacher's Discard, so the student just picks the part again.
   A save from the old site (Forms A–C, before the rebuild) has no matching stamp, so it starts over too. */
function formFingerprint(form, version) {
  const d = setOf(form, version);
  const s = JSON.stringify([d.passages, d.items]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16);
}
const FORM_SIGS = Object.fromEntries(FORMS.map(f => [f, takesOf(f).map((_, v) => formFingerprint(f, v))]));
const sigOf = (form, version) => (FORM_SIGS[form] || [])[version || 0] || '';
function saveIsCurrent(raw) {
  try {
    const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return !!(s && FORMS.includes(s.currentForm) && sigOf(s.currentForm, s.version) && s.dataSig === sigOf(s.currentForm, s.version));
  } catch (e) { return false; }
}

/* QUESTION 10, CLICK A SENTENCE (the proctor 11/20, A3: the real test re-shows a few paragraphs in a row and only 4 of their
   sentences can be clicked). The data keeps those paragraphs as runs: a plain string, or [k] = clickable sentence k
   (partB.choices[k]). Only the 4 are .ht-sent; the rest is plain text. */
function hotParaHTML(runs, choices) {
  return (runs || []).map(r => Array.isArray(r)
    ? `<span class="ht-sent" data-answer="${esc(choices[r[0]])}" role="radio" aria-checked="false" tabindex="0">${esc(choices[r[0]])}</span>`
    : `<span class="ht-plain">${esc(r)}</span>`).join(' ');
}

/* ── SHEET SUBMISSION ───────────────────────────────── */
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzv8CWv1yyi8NeH04now9UxVL4IZm5yMqqsEGMcgGdrcAOWVB-aSp5siTvSSJXIUpzFMA/exec';

let tabSwitchCount = 0;

/* One saved miss: "[ID] (Skill) question (picked: answer)". The dashboard reads the
   pick to show which wrong choice each student chose; " | " separates entries, so
   it is swapped out of the pick just in case. */
function missEntry(m) {
  const picked = m.yourAnswer == null || m.yourAnswer === '' ? '' :
    ` (picked: ${String(m.yourAnswer).replace(/\s*\|\s*/g, ' / ').replace(/\s+/g, ' ').trim()})`;
  return `[${m.id}] (${m.skill || 'Unsorted'}) ${plainCue(m.q)}${picked}`;
}

/* What the sheet's "form" column says: Warm Up · Review · Test A · Test B, and "— Retake" on a test taken again with the
   Teacher PIN */
function sheetFormName() {
  return FORM_NAMES[app.currentForm] + (app.isRetake && isTest(app.currentForm) ? ' — Retake' : '');
}

function submitScorePartial() {
  const pts = bankPoints(app.currentBank);
  const pct = pts ? Math.round((app.score / pts) * 100) : 0;
  fetch(SHEET_URL, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action:    'submit',
      game:      gameKey(app.currentForm),
      // the same id as the finished row, so the Apps Script overwrites this progress row instead of leaving a second one
      sessionId: SESSION_ID + '-' + (app.currentForm || 'x') + '-A' + (app.currentAttemptNum || 1),
      name:      app.studentName || 'Unknown',
      form:      sheetFormName(),
      score:     app.score,
      total:     pts,
      percent:   pct,
      status:    `In Progress (Q${app.currentIndex + 1}/${app.currentBank.length})`,
      done:           false,
      elapsed:        app.timerSeconds,
      tabSwitches:    tabSwitchCount,
      wrongQuestions: (app.missedQuestions||[]).map(missEntry).join(' | '),
      missedSkills:   skillTally(app.missedQuestions),
      startedAt:      app.startedAt || '',
      finishedAt:     app.finishedAt || '',
      // where the student is now, for the dashboard's 📍 Right Now: the question of the student's own order; it rides at
      // the end of this row's copy of the log only (never in app.events), as on Inference Practice
      events:         JSON.stringify([...(app.events || []), { e: 'on', q: app.currentIndex + 1, of: app.currentBank.length }]),
      timestamp:      new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })
    })
  }).catch(() => {});
}

function submitScoreFinal() {
  const pts = bankPoints(app.currentBank);
  const pct = pts ? Math.round((app.score / pts) * 100) : 0;
  fetch(SHEET_URL, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action:    'submit',
      game:      gameKey(app.currentForm),
      sessionId: SESSION_ID + '-' + (app.currentForm || 'x') + '-A' + (app.currentAttemptNum || 1),
      name:      app.studentName || 'Unknown',
      form:      sheetFormName(),
      attempt:   app.currentAttemptNum || 1,
      score:     app.score,
      total:     pts,
      percent:   pct,
      status:    'Complete',
      done:           true,
      elapsed:        app.timerSeconds,
      tabSwitches:    tabSwitchCount,
      wrongQuestions: (app.missedQuestions||[]).map(missEntry).join(' | '),
      missedSkills:   skillTally(app.missedQuestions),
      startedAt:      app.startedAt || '',
      finishedAt:     app.finishedAt || '',
      events:         JSON.stringify(app.events || []),
      timestamp:      new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })
    })
  }).catch(() => {});
}

/* ── ROSTER ─────────────────────────────────────────── */
const ROSTER = [
  { name: "Mr. O (Teacher)",           id: "9377" },
  { name: "Avery, Jo'Von",             id: "10053632" },
  { name: "Belasquez Bonilla, Eduin",  id: "10058674" },
  { name: "Castaneda, Kelvin",         id: "10053248" },
  { name: "Chicas-Santos, Allison",    id: "10066737" },
  { name: "Collado, Roniel",           id: "10060249" },
  { name: "Dejesus, Michael",          id: "10049434" },
  { name: "Dock, Fakeem",              id: "10059720" },
  { name: "Douglas, Isaac",            id: "10070979" },
  { name: "Douglas, Iyana",            id: "10070980" },
  { name: "Dumphrey, Christopher",     id: "10060696" },
  { name: "Flores, Kiara",             id: "10052834" },
  { name: "Garcia, Ariana",            id: "10045361" },
  { name: "Johnson, Destiny",          id: "10052926" },
  { name: "Jones, Tahji",              id: "10060315" },
  { name: "Lawrence, Eric",            id: "10057451" },
  { name: "Madero, Jovany",            id: "10076374" },
  { name: "Pettway, Lanaura",          id: "10060616" },
  { name: "Polanco Soriano, Thiara",   id: "10060503" },
  { name: "Rivera, Adrianna",          id: "10045661" },
  { name: "Roberts, Robyn",            id: "10060925" },
  { name: "Rodriguez-Jimenez, Marcos", id: "10048936" },
  { name: "Rojas, Alanie",             id: "10076388" },
  { name: "Sanchez Rodriguez, Johanelyz", id: "10076767" },
  { name: "Vega, Taishmara",           id: "10054043" },
  { name: "Watts, Autumn",             id: "10039032" },
  { name: "Zelaya-Osorto, Nazareth",   id: "10053626" }
];

const GUEST_SLOTS = {
  '937701': 'Guest 1', '937702': 'Guest 2', '937703': 'Guest 3',
  '937704': 'Guest 4', '937705': 'Guest 5', '937706': 'Guest 6',
  '937707': 'Guest 7', '937708': 'Guest 8', '937709': 'Guest 9',
  '937710': 'Guest 10'
};

/* ── BUILD DROPDOWN ─────────────────────────────────── */
(function buildRoster() {
  const sel = document.getElementById('name-select');
  ROSTER.forEach(s => {
    const o = document.createElement('option');
    o.value = s.name; o.textContent = s.name;
    sel.appendChild(o);
  });
  const div = document.createElement('option');
  div.disabled = true; div.textContent = '── Guest Slots ──';
  sel.appendChild(div);
  Object.entries(GUEST_SLOTS).forEach(([code, label]) => {
    const o = document.createElement('option');
    o.value = `GUEST:${code}`; o.textContent = `🙋 ${label}`;
    sel.appendChild(o);
  });
})();

/* ── STATE ──────────────────────────────────────────── */
let loggedInName    = '';
let unlockedForms   = new Set();
let retakeFor       = '';      // the test ('A' or 'B') the Teacher PIN unlocked a retake of; cleared on sign-in and Sign Out
let pinModalCallback = null;
let activeSpeakBtn  = null;
let reviewMode      = false;
let reviewAutoRun   = false;

/* ── TEXT HELPERS ───────────────────────────────────
   Passage text is literary, not mathematical, so where
   the Place Value FIAB ran formatMathText() this site
   escapes instead — every choice here is a real sentence
   out of a story and must render exactly as written. */
/* Question text as Smarter Balanced writes it (Mr. O 11/18, "go with all recommended fixes"; the proctor: cue words in
   lowercase and bold, never CAPITALS): escaped like everything else, then **best** in the data is shown in bold. The read-
   aloud takes the words off the page, so the voice says "best" the same either way. plainCue() is the same text for the
   score sheet (no stars). */
function cue(raw) { return esc(raw).replace(/\*\*([^*]+)\*\*/g, '<strong class="cue">$1</strong>'); }
function plainCue(raw) { return String(raw == null ? '' : raw).replace(/\*\*([^*]+)\*\*/g, '$1'); }
/* A choice as the screen shows it. Question 1's choices are 1–3 lines of the story joined by " / " (the drafts' way of
   writing a new line): each line on its own line (the proctor, 11/20). The read-aloud takes the words off the page, so
   the voice never says "slash": each line ends with its own stop, and the voice pauses there. */
function choiceHTML(raw) { return String(raw == null ? '' : raw).split(' / ').map(esc).join('<br>'); }

function esc(raw) {
  if (raw == null) return '';
  return String(raw)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* What the voice should say. Quotation marks and dashes
   make some voices stumble or read punctuation aloud, so
   they become pauses instead. */
function spoken(raw) {
  return String(raw == null ? '' : raw)
    .replace(/[“”‘’"]/g, '')
    .replace(/…/g, ', ')
    .replace(/\s*[—–]\s*/g, ', ')
    // "Part A — Being confident…": the dash is not a word, so it never reaches here, and Ava said "Part A Being" as
    // "part a being" (11/16, Whisper twice); a comma keeps the letter a letter
    .replace(/\b(Part [AB]) (?!asks\b|and\b|is\b|answer\b)(?=[A-Za-z])/g, '$1, ')   // not "Part A asks…" / "Part A and Part B" / the Whys' "Part B is your Detail" · "your Part A answer"
    .replace(/ {2,}/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* "12 of 16" — a score the way the start screen says it */
function score70(score, total) { return `${score} of ${total}`; }

/* ── LETTER GRADE ───────────────────────────────────── */
function letterGrade(pct) {
  if (pct >= 97) return 'A+';
  if (pct >= 93) return 'A';
  if (pct >= 90) return 'A-';
  if (pct >= 87) return 'B+';
  if (pct >= 83) return 'B';
  if (pct >= 80) return 'B-';
  if (pct >= 77) return 'C+';
  if (pct >= 73) return 'C';
  if (pct >= 70) return 'C-';
  if (pct >= 67) return 'D+';
  if (pct >= 63) return 'D';
  if (pct >= 60) return 'D-';
  return 'F';
}

/* ── HELPERS ────────────────────────────────────────── */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function getFirstName(name) {
  if (!name) return 'Student';
  if (name.includes(' - ')) return name.split(' - ').pop().trim();
  const parts = name.split(',');
  return parts.length > 1 ? parts[1].trim().split(' ')[0] : name.split(' ')[0];
}

let hlTimer = null;
const liveUtterances = new Set();   // speech in progress, held so its events still arrive
function stopActiveSpeech() {
  clearTimeout(hlTimer);
  window.speechSynthesis.cancel();
  document.querySelectorAll('.wrd.hl').forEach(e => e.classList.remove('hl'));
  if (activeSpeakBtn) { activeSpeakBtn.textContent = '🔊'; activeSpeakBtn = null; }
}

/* ── HIGHLIGHT FALLBACK ─────────────────────────────
   Some voices (and some browsers) never fire word-boundary
   events, so the highlight would never move. If no boundary
   arrives shortly after speaking starts, step through the
   words on a timer paced by word length and speech rate. */
function addHighlightFallback(u, spans) {
  let fired = false, i = 0, ended = false;
  const prevB = u.onboundary, prevE = u.onend;
  u.onboundary = e => { if (e.name === 'word' && !fired) { fired = true; clearTimeout(hlTimer); } if (prevB) prevB(e); };
  // The end of the speech always stops the highlight, however the voice reports it:
  // a normal end, an error or cancel, or (some Chromebook voices) no event at all,
  // which the watch below catches by seeing the voice go quiet AFTER it started.
  // A voice that never starts is left alone: the page's own no-sound wait handles that.
  const finish = e => {
    if (ended) return;
    ended = true;
    clearInterval(watch);
    clearTimeout(hlTimer);
    spans.forEach(s => s.classList.remove('hl'));
    liveUtterances.delete(u);
    if (prevE) prevE(e || {});
  };
  u.onend = finish;
  u.onerror = finish;
  // Chrome can drop an utterance's events if nothing else holds on to it.
  liveUtterances.add(u);
  let started = false, quietTicks = 0;
  const prevS = u.onstart;
  u.onstart = e => { started = true; if (prevS) prevS(e); };
  const watch = setInterval(() => {
    const voice = window.speechSynthesis;
    if (voice.speaking) { started = true; quietTicks = 0; return; }
    quietTicks = started && !voice.pending ? quietTicks + 1 : 0;
    if (quietTicks >= 2) finish();
  }, 400);
  const step = () => {
    if (fired || ended) return;
    spans.forEach(s => s.classList.remove('hl'));
    if (i >= spans.length) return;
    const w = spans[i++];
    w.classList.add('hl');
    const len = (w.textContent || '').replace(/[^A-Za-z0-9]/g, '').length;
    hlTimer = setTimeout(step, Math.max(280, len * 70 + 120) / (u.rate || 1));
  };
  clearTimeout(hlTimer);
  hlTimer = setTimeout(step, 500);
}

/* One shared speak routine for anything that has words in
   it — paragraph, question, choice, excerpt, feedback. */
function speakSpans(btn, el, rate) {
  if (activeSpeakBtn === btn) { stopActiveSpeech(); return; }
  stopActiveSpeech();
  if (!el) return;
  if (!el.querySelector('.wrd')) el.innerHTML = wrapWords(el.innerHTML);
  const spans = Array.from(el.querySelectorAll('.wrd')).filter(s => /[A-Za-z0-9]/.test(s.textContent));
  if (!spans.length) return;

  activeSpeakBtn = btn;
  btn.textContent = '⏹';

  const u = new SpeechSynthesisUtterance(sayWords(spans));
  english(u); u.rate = rate || READ_RATE;
  u.onboundary = e => {
    if (e.name !== 'word') return;
    spans.forEach(s => s.classList.remove('hl'));
    lightAt(spans, u.text, e.charIndex);
  };
  u.onend = () => {
    spans.forEach(s => s.classList.remove('hl'));
    if (activeSpeakBtn === btn) { btn.textContent = '🔊'; activeSpeakBtn = null; }
  };
  addHighlightFallback(u, spans);
  window.speechSynthesis.speak(u);
}

/* ── ITEM-TYPE HELPERS ──────────────────────────────
   Points available in a bank. An EBSR is worth one point
   PER PART, so Part A (the inference) and Part B (the
   evidence) are scored and reported separately — that is
   what makes the wrong-answer report usable for
   reteaching, because the two halves fail for different
   reasons. Same rule the Place Value FIAB uses for grid
   rows. */
function bankPoints(bank) {
  return (bank || []).reduce((t, q) => t + (q.type === 'ebsr' ? 2 : 1), 0);
}

/* Group missed elements by skill, most-missed first.
   Returns [{ skill, count }] — the reteaching list. */
function skillBreakdown(missed) {
  const counts = {};
  (missed || []).forEach(m => {
    const k = m.skill || 'Unsorted';
    counts[k] = (counts[k] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));
}

/* Flat "Theme x3, Supporting detail x1" for the Google
   Sheet, so the column is readable even without the
   dashboard. */
function skillTally(missed) {
  return skillBreakdown(missed).map(s => `${s.skill} x${s.count}`).join(', ');
}

/* Skill tag for a scored element. EBSRs carry one skill
   per part: index 0 = Part A, index 1 = Part B. */
function skillFor(q, partIdx) {
  const s = (window.SKILLS || {})[q.id];
  if (Array.isArray(s)) return s[partIdx] || s[0] || 'Unsorted';
  return s || 'Unsorted';
}

/* Every control a student can answer with — used by the
   read lock and by confirm to freeze the item. */
function answerControls() {
  return document.querySelectorAll('.answer-btn, #excerpt-box .ht-sent');
}

function lockControl(el, locked) {
  el.disabled = locked;
  el.classList.toggle('locked-choice', locked);
}

/* ── ATTEMPT TRACKING ───────────────────────────────── */
function getFormAttempts(name) {
  const scores = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
  const counts = { W: 0, R: 0, A: 0, B: 0 };
  scores.filter(s => s.name === name && s.done).forEach(s => {
    if (counts[s.form] !== undefined) counts[s.form]++;
  });
  return counts;
}

/* Each test is one try. Once Test A (or B) is finished its button reads "Finished"; a retake needs the Teacher PIN
   every time. The Warm Up and the Review have no limit. */
function testDone(name, form) {
  return isTest(form) && (getFormAttempts(name)[form] || 0) > 0;
}

/* ── THE GATES (see PASS_PCT) ── */
/* This student's best finished try at a part, or null */
function bestScore(name, form) {
  const scores = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
  return scores.filter(s => s.name === name && s.form === form && s.done && s.total > 0)
    .reduce((best, s) => (!best || s.score / s.total > best.score / best.total ? s : best), null);
}
function passed(name, form) {
  const best = bestScore(name, form);
  return !!best && best.score / best.total * 100 >= PASS_PCT;
}
/* The points a part is worth (a two-part question = 2) and how many it takes: 70% of 16 = 11.2 → 12, rounded up */
const pointsOf = form => bankPoints(setOf(form, 0).items);
function needFor(form) {
  return Math.ceil(PASS_PCT / 100 * pointsOf(form));
}
/* Why the Review is not open for this student yet ('' = it is open). A student who already passed the Review keeps it. */
function reviewWait(name) {
  if (ANY_ORDER || SHARE_MODE || passed(name, 'R')) return '';
  const a = getFormAttempts(name);
  if (!a.W) return 'Finish the Warm Up first';
  if (!passed(name, 'W')) return `Get ${needFor('W')} of ${pointsOf('W')} on the Warm Up first`;
  return '';
}
/* Why Test A is not open for this student yet ('' = it is open): 70% on the Review (best try counts) */
function testAWait(name) {
  if (ANY_ORDER || SHARE_MODE) return '';
  const a = getFormAttempts(name);
  if (a.R === 0) return 'Finish the Review first';
  if (!passed(name, 'R')) return `Get ${needFor('R')} of ${pointsOf('R')} on the Review first`;
  return '';
}
/* Why Test B is not open for this student yet ('' = it is open): Test A finished, any score */
function testBWait(name) {
  if (ANY_ORDER || SHARE_MODE) return '';
  return getFormAttempts(name).A === 0 ? 'Finish Test A first' : '';
}
function waitFor(form, name) {
  return form === 'R' ? reviewWait(name) : form === 'A' ? testAWait(name) : form === 'B' ? testBWait(name) : '';
}

/* A part that is not open shows a gray "Not open yet" (or "At school only") button. waiting = open but not earned yet:
   looks locked, still tappable so it can say why (the Teacher PIN lets the student past). done = a finished test:
   looks locked, still tappable so the teacher can give a retake. */
function setFormButton(form, label, sub, waiting, done) {
  const btn = document.getElementById('btn-form-' + form);
  if (!btn) return;
  const open = formOpen(form);
  btn.disabled = !open;
  btn.classList.toggle('locked', !open || !!waiting || !!done);
  const bare = label.replace(/^\S+\s/, '');
  btn.innerHTML = !open
    ? `🔒 ${esc(bare)}<span class="form-btn-sub">${schoolOnly(form) ? 'At school only' : 'Not open yet'}</span>`
    : waiting ? `🔒 ${esc(bare)}<span class="form-btn-sub">${esc(waiting)}</span>`
      : done ? `🔒 ${esc(bare)}<span class="form-btn-sub">${esc(done)}</span>`
        : `${esc(label)}<span class="form-btn-sub">${esc(sub)}</span>`;
}

/* The numbers the start screen and the directions say come from the data: <span data-points="W"></span> ·
   <span data-need="R"></span> */
function fillCounts() {
  document.querySelectorAll('[data-points]').forEach(el => { el.textContent = String(pointsOf(el.dataset.points)); });
  document.querySelectorAll('[data-need]').forEach(el => { el.textContent = String(needFor(el.dataset.need)); });
}

function applyFormLocks(name) {
  // Warm Up: no limit. After a try the button shows the best score and what opens the Review.
  const bestW = bestScore(name, 'W');
  setFormButton('W', '🔥 Warm Up',
    !bestW ? '3 stories · 10 questions · 💡 reminders read to you'
    : passed(name, 'W') ? `✅ Best: ${bestW.score} of ${bestW.total} · do it again any time`
    : `🔁 Best: ${bestW.score} of ${bestW.total} · get ${needFor('W')} to open the Review`, '');
  // Review: waits for 70% on the Warm Up; no limit. After a try the button shows the best score and what opens Test A.
  const bestR = bestScore(name, 'R');
  setFormButton('R', '📘 Review',
    !bestR ? '3 stories · 10 questions'
    : passed(name, 'R') ? `✅ Best: ${bestR.score} of ${bestR.total} · review again any time`
    : `🔁 Best: ${bestR.score} of ${bestR.total} · get ${needFor('R')} to open Test A`,
    reviewWait(name));
  // The tests: one try each; a finished one waits for the Teacher PIN (then reads "Retake")
  ['A', 'B'].forEach(form => {
    const done = testDone(name, form);
    const again = done && retakeFor === form;
    setFormButton(form, again ? `🔁 Retake ${FORM_NAMES[form]}` : `📝 ${FORM_NAMES[form]}`,
      again ? 'Unlocked by your teacher · 3 stories · 10 questions · one try' : '3 stories · 10 questions · one try',
      done ? '' : waitFor(form, name),
      done && !again ? '✅ Finished · a retake needs your teacher' : '');
  });
}

/* ── SPEAK DIRECTIONS ───────────────────────────────── */
function speakDir(btn) {
  const p = btn.closest('.dir-section').querySelector('.dir-text');
  speakSpans(btn, p, READ_RATE);
}

/* ── SPEAK A STORY PARAGRAPH ────────────────────────── */
function speakParagraph(btn) {
  const host = btn.closest('.story-para') || btn.closest('.excerpt-para');
  if (!host) return;
  speakSpans(btn, host.querySelector('.para-text'), READ_RATE);
}
/* the italic intro note of passage 3 has its own 🔊 */
function speakNote(btn) {
  const host = btn.closest('.story-note');
  if (host) speakSpans(btn, host.querySelector('.para-text'), READ_RATE);
}

/* ── READ-ALOUD INTRO SPEAKS ITSELF ─────────────────
   Marcos 10/6: the "Read Aloud is Available!" screen announces itself
   the moment it opens — no reading, no button. The click on "Let's Get
   Started!" is the user gesture the browser needs. The icons are said
   as words, and each word lights up as it is read. Leaving the screen
   (app.show) cancels the speech. */
const INTRO_SAY = { '🔊': 'the speaker button', '⏹': 'the stop button', '—': ',' };
const READ_RATE = 0.82;    // every read-aloud a student taps (Marcos 10/26: "I like the 0.82. It's clear and easy to listen to.")
/* THE SAME VOICE AS QPS (Marcos 10/28, on Parts of Speech HQ: "why can't this site talk like QPS" · "the reading
   speed also sounds different on QPS"; after the fix: "i like the sound and pacing of the read aloud"): every reading
   asks for English and uses the device's own default English voice, picked the way the QPS Literacy Hub picks it
   (qps-literacy-hub/readaloud.js). Asking only for "en-US" let the browser choose a different voice, which sounds
   different at the same 0.82. A device that lists no voices yet still gets English. */
let _enVoice = null;
function englishVoice() {
  if (_enVoice) return _enVoice;
  const all = (window.speechSynthesis && speechSynthesis.getVoices && speechSynthesis.getVoices()) || [];
  const isEn = v => /^en([-_]|$)/i.test((v && v.lang) || ''), us = v => /^en[-_]US$/i.test(v.lang || '');
  _enVoice = all.find(v => v.default && isEn(v)) || all.find(v => us(v) && v.localService) || all.find(us) || all.find(isEn) || null;
  return _enVoice;                         // null until the device lists its voices (Chrome lists them late): asked again next time
}
function english(u) {
  u.lang = 'en-US';
  const v = englishVoice();
  if (v) { try { u.voice = v; } catch (e) { /* a voice the browser won't take: en-US still asks for English */ } }
  return u;
}
const INTRO_RATE = 0.82;   // Marcos 10/6: 0.92 ran ahead of the highlight
let introToken = 0, introTimer = null;
let introMsPerChar = null, introMsPerWord = null;   // learned from this device's voice
function speakReadAloudIntro() {
  stopActiveSpeech();
  clearTimeout(introTimer);
  const screen = document.getElementById('readaloud-screen');
  const els = Array.from(screen.querySelectorAll('.ra-read'));
  els.forEach(el => { if (!el.querySelector('.wrd')) el.innerHTML = wrapWords(el.innerHTML); });
  // One piece per SENTENCE (Marcos 10/6: the end of a long sentence lost its
  // highlight). Each piece = the words to say + the on-screen word each one lights.
  const pieces = [];
  els.forEach(el => {
    let words = [], wordSpan = [];
    const flush = () => { if (words.length) pieces.push({ words, wordSpan }); words = []; wordSpan = []; };
    el.querySelectorAll('.wrd').forEach(sp => {
      const t = sp.textContent.replace(/\uFE0F/g, '').trim();
      const key = t.replace(/[.!?,]+$/, ''), punct = t.slice(key.length);   // "🔊." → icon + "."
      let say = INTRO_SAY[key] != null ? INTRO_SAY[key] + punct : (/[A-Za-z0-9]/.test(t) ? t : '');
      if (!say) return;
      if (say === ',') { if (words.length) words[words.length - 1] += ','; return; }
      if (/^the /.test(say) && /^(every|each)$/i.test(words[words.length - 1] || '')) say = say.slice(4);
      // past-tense "read" ("is read aloud") must sound like "red", not "reed" (Marcos 10/6)
      if (/^read[.!?,]?$/i.test(say) && /^(is|was|are|were|be|been|being)$/i.test(words[words.length - 1] || '')) say = say.replace(/^read/i, 'red');
      say.split(' ').forEach(w => { words.push(w); wordSpan.push(sp); });
      if (/[.!?]$/.test(say)) flush();
    });
    if (words.length && !/[.!?,]$/.test(words[words.length - 1])) words[words.length - 1] += '.';
    flush();
  });
  const factor = (typeof READ_SPEEDS !== 'undefined' && typeof readSpeed !== 'undefined' && READ_SPEEDS[readSpeed]) ? READ_SPEEDS[readSpeed].factor : 1;
  const rate = INTRO_RATE * factor;
  const token = ++introToken;
  const live = () => token === introToken && !screen.classList.contains('hidden');
  const sayPiece = k => {
    if (!live() || k >= pieces.length) return;
    const p = pieces[k];
    const text = p.words.join(' ');
    const starts = []; let pos = 0;
    p.words.forEach(w => { starts.push(pos); pos += w.length + 1; });
    const lit = new Set(p.wordSpan);
    let idx = -1, lastHeard = 0, startedAt = 0, viaVoice = false;
    const mark = j => {
      j = Math.max(0, Math.min(j, p.words.length - 1));
      if (j === idx) return;
      idx = j;
      lit.forEach(sp => sp.classList.remove('hl'));
      p.wordSpan[j].classList.add('hl');
    };
    // Watchdog: when the voice goes quiet about word positions (some voices
    // never report them, Chrome sometimes stops partway), step on at a
    // speaking pace — never past the last word, which stays lit until the end.
    // Pace comes from how long this voice really took on the sentences before
    // (first sentence: a guess), so the highlight keeps up on any voice.
    // (a hair quick on purpose: the last word stays lit until the voice ends, so early is safe, late is not)
    const wordMs = w => introMsPerChar ? 0.92 * (w.length + 1) * introMsPerChar : (120 + w.replace(/[^A-Za-z0-9]/g, '').length * 55) / rate;
    const tick = () => {
      if (!live()) return;
      // while the voice is reporting words it leads; step in only once it has gone quiet
      const base = wordMs(p.words[idx] || ''), quiet = Date.now() - lastHeard;
      const avg = Math.max(base, introMsPerWord || 0);   // a normal pause between reported words is never "quiet"
      if (idx >= 0 && viaVoice && quiet > avg * 1.8) {
        const n = Math.max(1, Math.floor(quiet / avg));   // catch up the words said while it was quiet
        viaVoice = false; mark(idx + n); lastHeard += n * avg;
      } else if (idx >= 0 && !viaVoice && quiet > base) {
        mark(idx + 1); lastHeard = Math.min(Date.now(), lastHeard + base);   // keep exact time between steps
      }
      introTimer = setTimeout(tick, 60);
    };
    const u = new SpeechSynthesisUtterance(text);
    english(u); u.rate = rate;
    u.onstart = () => { startedAt = lastHeard = Date.now(); mark(0); clearTimeout(introTimer); tick(); };
    u.onboundary = e => {
      if (e.name !== 'word') return;
      let j = 0;
      while (j + 1 < starts.length && starts[j + 1] <= e.charIndex) j++;
      mark(j); lastHeard = Date.now(); viaVoice = true;
    };
    u.onend = () => {
      clearTimeout(introTimer);
      const took = Date.now() - startedAt;
      if (startedAt && live() && took > 300) {   // learn the voice's real speed (skip cancelled/odd pieces)
        const perChar = took / (text.length + 1);
        introMsPerChar = introMsPerChar ? (introMsPerChar + perChar) / 2 : perChar;
        const perWord = took / p.words.length;
        introMsPerWord = introMsPerWord ? (introMsPerWord + perWord) / 2 : perWord;
      }
      lit.forEach(sp => sp.classList.remove('hl'));
      if (live()) introTimer = setTimeout(() => sayPiece(k + 1), 250);
    };
    window.speechSynthesis.speak(u);
  };
  sayPiece(0);
}

/* Light the word the voice is on. The voice says where it is in the text (charIndex); it does NOT signal every
   word — Samantha in Chrome gave no signal for "example:" after "For" (measured in Marcos's Chrome 10/28) — so
   moving one word per signal fell further behind with each skipped word ("the highlighting can't keep up").
   A text made by sayWords has its own list of where each word starts; any other spoken text has one token per
   span, joined by single spaces. Gives back the lit span. */
function lightAt(spans, text, charIndex) {
  const said = SAID_AT.get(spans);
  let j = 0, start = 0;
  if (said && said.text === text) said.starts.forEach((st, k) => { if (st <= charIndex) j = k; });
  else String(text).split(' ').forEach((tok, k) => { if (start <= charIndex) j = k; start += tok.length + 1; });
  spans.forEach(sp => sp && sp.classList.remove('hl'));
  if (spans[j]) spans[j].classList.add('hl');
  return spans[j];
}
/* What the voice is told for these spans. The words change on the way to the voice (quote marks are dropped,
   an en dash is said as a pause: "1–2" is said "1, 2"), so lightAt cannot count tokens in it: each word starts
   where the rest of the text, said from that word on, starts. That list is kept for lightAt. raw = the text as
   written; words = each span's word, as raw has it. */
const SAID_AT = new WeakMap();
function sayWords(spans, raw = spans.map(sp => sp.textContent).join(' '), words = spans.map(sp => sp.textContent)) {
  const text = spoken(raw);
  let from = 0;
  const starts = words.map(w => {
    const at = raw.indexOf(w, from);
    if (at < 0) return NaN;   // not in raw as written: never lit, the rest still line up
    from = at + w.length;
    return text.length - spoken(' ' + raw.slice(at)).length;
  });
  SAID_AT.set(spans, { text, starts });
  return text;
}
function wrapWords(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  let idx = 0;
  function walk(node) {
    if (node.nodeType === 3) {
      const text = node.textContent.replace(/—/g, ' — ').replace(/  +/g, ' ');
      const words = text.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      words.forEach(part => {
        if (/\S/.test(part)) {
          const sp = document.createElement('span');
          sp.className = 'wrd'; sp.dataset.wi = idx++; sp.textContent = part;
          frag.appendChild(sp);
        } else if (part) {
          frag.appendChild(document.createTextNode(part));
        }
      });
      node.parentNode.replaceChild(frag, node);
    } else {
      [...node.childNodes].forEach(walk);
    }
  }
  walk(tmp);
  return tmp.innerHTML;
}

/* ── STORY MARKUP ───────────────────────────────────
   Shared by the full-screen passage and the side panel,
   so a paragraph is numbered the same in both places —
   a student who notes "paragraph 4" on the story screen
   finds paragraph 4 in the panel. */
/* Footnoted words (Mr. O 11/18, "go with all recommended fixes"; the proctor: Smarter Balanced puts a small number on the
   word in the story that matches a numbered footnote). The first use of each footnote word gets the number, drawn by CSS
   (.fn-at::after) so it is never part of the words the voice says. The mark wraps the whole word as the read-aloud splits
   it (with a comma or period right after it), so the voice and its highlight are unchanged. */
function footnoteMarks(passage) {
  const marks = [];   // [paragraph index, word, number]
  (passage.footnotes || []).forEach((f, k) => {
    const re = new RegExp('(^|\\s)(' + String(f.word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=[^\\sA-Za-z]*(\\s|$))', 'i');
    // the paragraph the draft put the mark in (f.at); without one, the first paragraph that has the word
    const at = Number.isInteger(f.at) && re.test(passage.paragraphs[f.at] || '') ? f.at : passage.paragraphs.findIndex(t => re.test(t));
    if (at >= 0) marks.push([at, re, k + 1]);
  });
  return marks;
}
function storyParagraphsHTML(passage) {
  const marks = footnoteMarks(passage);
  return passage.paragraphs.map((t, i) => {
    let html = esc(t);
    marks.filter(m => m[0] === i).forEach(([, re, n]) => {
      html = html.replace(re, (all, lead, word) => all.replace(word, '\u0000' + n + '\u0001' + word + '\u0002'));
    });
    // the mark takes the word and the punctuation stuck to it, as one piece
    html = html.replace(/\u0000(\d+)\u0001([^\u0002]*)\u0002([^\s<]*)/g, '<span class="fn-at" data-fn="$1">$2$3</span>');
    return `<p class="story-para">
       <button class="speak-btn para-speak-btn" onclick="speakParagraph(this)" title="Read paragraph ${i + 1} aloud">🔊</button>
       <span class="para-num" aria-label="Paragraph ${i + 1}">${i + 1}</span>
       <span class="para-text">${html}</span>
     </p>`;
  }).join('');
}

/* Passage 3 (the real test's pourquoi tale): an italic genre line under the title, then an italic intro note */
function storySubtitleHTML(passage) {
  return passage.subtitle ? `<p class="story-subtitle"><em>${esc(passage.subtitle)}</em></p>` : '';
}
function storyNoteHTML(passage) {
  if (!passage.note) return '';
  return `<p class="story-note"><button class="speak-btn para-speak-btn" onclick="speakNote(this)" title="Read the note aloud">🔊</button><em class="para-text">${esc(passage.note)}</em></p>`;
}
/* "Written for this practice test." under every story: the honest credit line (the proctor, 11/20) */
function storyCreditHTML(passage) {
  return passage.credit ? `<p class="story-credit"><em>${esc(passage.credit)}</em></p>` : '';
}

function storyFootnotesHTML(passage) {
  if (!passage.footnotes || !passage.footnotes.length) return '';
  return `<div class="story-footnotes">
      ${passage.footnotes.map(f =>
        `<div class="footnote"><span class="fn-num">${passage.footnotes.indexOf(f) + 1}</span> <span class="fn-word">${esc(f.word)}</span> — ${esc(f.meaning)}</div>`
      ).join('')}
    </div>`;
}

/* Side panel that rides along beside every question. */
function renderStoryPanel(passage) {
  const panel = document.getElementById('quiz-story-panel');
  if (!passage) { panel.innerHTML = ''; document.body.classList.remove('story-active'); return; }
  panel.innerHTML = `
    <div class="story-panel-header">
      <span>📖 ${esc(passage.title)}</span>
    </div>
    <div class="story-scroll">
      ${storySubtitleHTML(passage)}
      ${storyNoteHTML(passage)}
      ${storyParagraphsHTML(passage)}
      ${storyFootnotesHTML(passage)}
      ${storyCreditHTML(passage)}
    </div>`;
  document.body.classList.add('story-active');
}

/* ══════════════════════════════════════════════════════
   APP OBJECT
══════════════════════════════════════════════════════ */
/* ── SESSION EVENT LOG ───────────────────────────────
   start · leave · return · resume · close · finish, each with the
   on-task clock. elapsed is time ON TASK: the timer pauses while the
   page is hidden and counts ticks, so a slept device cannot inflate it. */
/* 📍 RIGHT NOW (Marcos 11/18: "Labels + live updates"; asked earlier: "teacher should know kid is on question 5 of 17, with
   3 correct and 2 wrong"): each scored part is logged as answered, right or missed, under the number its miss uses
   (A02.A, A02.B, B06 …). The dashboard's 📍 Right Now draws one box from each; the written answer is scored by hand
   and gets none. */
function logAnswers(q, newMisses) {
  const missed = new Set(newMisses.map(m => m.id));
  const ids = q.type === 'ebsr' ? [`${q.id}.A`, `${q.id}.B`] : [q.id];
  ids.forEach(id => logEvent('answer', { id, ok: !missed.has(id) }));
}

function logEvent(kind, extra) {
  if (!app.events) app.events = [];
  app.events.push(Object.assign({
    at: new Date().toISOString(),
    e:  kind,
    q:  (app.currentIndex || 0) + 1,
    on: app.timerSeconds || 0
  }, extra || {}));
  if (app.events.length > 200) app.events.splice(0, app.events.length - 200);
}

/* ── PINNED FORM LABEL (form-label.js) ──────────────────
   A big colored label pinned to the top of the test screens naming
   the form or part this student is on, so Mr. O can read it from
   across the room (Marcos 10/20). show() calls syncFormLabel(). */
const PART_LABEL = { W: ['🔥', 'Step 1 · Warm Up', 'orange'], R: ['📘', 'Step 2 · Review', 'blue'], A: ['📝', 'Step 3 · Test A', 'purple'], B: ['📝', 'Step 4 · Test B', 'green'] };
const retakeTag = form => (app.isRetake && isTest(form) ? ' — Retake' : '');
function partLabel(form) { const p = PART_LABEL[form]; return p ? `${p[0]} ${p[1]}${retakeTag(form)}` : ''; }
function syncFormLabel(screenId) {
  if (!window.FormLabel) return;
  const f = app.currentForm;
  if (!f || !PART_LABEL[f] || !['passage-screen', 'quiz-screen', 'end-screen'].includes(screenId)) return FormLabel.hide();
  FormLabel.show(partLabel(f), PART_LABEL[f][2]);
}

const app = {

  /* ── state ── */
  studentName:       '',
  currentForm:       '',
  currentBank:       [],
  currentPassages:   [],
  currentIndex:      0,
  shownPassage:      -1,   // which passage screen the student has already read
  score:             0,
  streak:            0,
  missedQuestions:   [],
  currentAttemptNum: 1,
  version:           0,       // the take (0 = take 1) of the Warm Up / Review being answered
  isRetake:          false,   // a test taken again with the Teacher PIN
  selectedAnswer:    null,
  ebsrSelections:    null,
  questionLocked:    false,
  timerSeconds:      0,
  timerInterval:     null,
  timerOn:           false,
  instructInterval:  null,
  passageInterval:   null,
  readInterval:      null,
  nextInterval:      null,

  /* ── screens ── */
  show(id) {
    ['start-screen','readaloud-screen','directions-screen','passage-screen','quiz-screen','end-screen','scoreboard-screen','teacher-screen','key-screen']
      .forEach(s => document.getElementById(s).classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
    syncFormLabel(id);
    window.scrollTo(0, 0);   // every new screen starts at the top
    if (id !== 'quiz-screen') document.body.classList.remove('story-active');
    window.speechSynthesis.cancel();
  },

  /* ── INIT ── */
  init() {
    this.show('start-screen');
    document.getElementById('welcome-panel').classList.remove('hidden');
    document.getElementById('student-login-panel').classList.add('hidden');
  },

  /* ── READ ALOUD INTRO ── */
  showReadAloudIntro() {
    if (!ANY_OPEN && !SHARE_MODE) return;
    document.getElementById('welcome-panel').classList.add('hidden');
    this.show('readaloud-screen');
    introTimer = setTimeout(speakReadAloudIntro, 150);   // announces itself (show() just cancelled any speech; leaving first cancels this)
    const btn   = document.getElementById('readaloud-btn');
    const fill  = document.getElementById('readaloud-fill');
    const count = document.getElementById('readaloud-count');
    btn.disabled = true; btn.style.opacity = '0.45'; btn.style.cursor = 'not-allowed';
    count.textContent = 6;
    fill.style.transition = 'none';
    fill.style.width = '100%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fill.style.transition = 'width 6s linear';
      fill.style.width = '0%';
    }));
    let remaining = 6;
    const iv = setInterval(() => {
      remaining--;
      count.textContent = remaining;
      if (remaining <= 0) {
        clearInterval(iv);
        btn.disabled = false; btn.style.opacity = '1';
        btn.style.cursor = 'pointer'; btn.textContent = "✅ Got It — Show Me the Directions!";
      }
    }, 1000);
  },

  /* ── DIRECTIONS ── */
  showDirections() {
    this.show('directions-screen');
    this.startInstructionsTimer();
  },

  showLogin() {
    if (this.instructInterval) { clearInterval(this.instructInterval); this.instructInterval = null; }
    window.speechSynthesis.cancel();
    document.querySelectorAll('.dir-text .wrd.hl').forEach(e => e.classList.remove('hl'));
    this.studentName = '';
    loggedInName = '';
    document.getElementById('resume-container').classList.add('hidden');
    document.getElementById('form-select-section').classList.add('hidden');
    const loginCard = document.getElementById('login-step-card');
    if (loginCard) loginCard.classList.remove('hidden');
    this.show('start-screen');
    document.getElementById('welcome-panel').classList.add('hidden');
    document.getElementById('student-login-panel').classList.remove('hidden');
    if (SHARE_MODE) this._shareSignIn();
  },

  /* Shared preview: no roster, no student number — straight to the forms. */
  _shareSignIn() {
    loggedInName     = 'Guest';
    this.studentName = 'Guest';
    const loginCard = document.getElementById('login-step-card');
    if (loginCard) loginCard.classList.add('hidden');
    document.getElementById('form-select-section').classList.remove('hidden');
    retakeFor = '';
    applyFormLocks(this.studentName);
    this.checkResume();
  },

  /* ── NAME SELECT ── */
  onNameSelect() {
    const val = document.getElementById('name-select').value;
    const pinSec   = document.getElementById('pin-section');
    const guestSec = document.getElementById('guest-name-section');
    document.getElementById('login-error').textContent = '';
    if (!val) { pinSec.classList.add('hidden'); return; }
    pinSec.classList.remove('hidden');
    if (val.startsWith('GUEST:')) {
      guestSec.classList.remove('hidden');
      document.getElementById('pin-label').textContent = '🔒 Enter guest code:';
    } else {
      guestSec.classList.add('hidden');
      document.getElementById('pin-label').textContent = '🔒 Enter your student number:';
    }
    setTimeout(() => document.getElementById('student-pin').focus(), 80);
  },

  /* ── LOGIN ── */
  attemptLogin() {
    const selVal = document.getElementById('name-select').value;
    const pin    = document.getElementById('student-pin').value.trim();
    const errEl  = document.getElementById('login-error');
    errEl.textContent = ''; errEl.style.color = '#c0392b';

    if (!selVal) { errEl.textContent = '⚠️ Please select your name.'; return; }
    if (!pin)    { errEl.textContent = '⚠️ Please enter your student number.'; return; }

    let matched = false, displayName = '';

    if (selVal.startsWith('GUEST:')) {
      const code = selVal.replace('GUEST:', '');
      if (pin === code) {
        const firstName = (document.getElementById('guest-display-name').value || '').trim();
        if (!firstName) { errEl.textContent = '⚠️ Please enter your first name.'; return; }
        matched = true;
        displayName = firstName + ' (Guest)';
      } else {
        errEl.textContent = '❌ Incorrect guest code. Try again.'; return;
      }
    } else {
      const student = ROSTER.find(s => s.name === selVal);
      if (student && student.id === pin) {
        matched = true; displayName = selVal;
      } else {
        errEl.textContent = '❌ Incorrect student number. Try again.'; return;
      }
    }

    if (matched) {
      loggedInName     = displayName;
      this.studentName = displayName;
      document.getElementById('student-pin').value = '';
      document.getElementById('login-error').textContent = '';
      const loginCard = document.getElementById('login-step-card');
      if (loginCard) loginCard.classList.add('hidden');
      document.getElementById('form-select-section').classList.remove('hidden');
      retakeFor = '';           // a PIN unlock never carries over to the next student
      applyFormLocks(displayName);
      this.checkResume();
    }
  },

  /* ── ATTEMPT START ── */
  attemptStart(form) {
    if (!this.studentName || !FORMS.includes(form) || !formOpen(form)) return;
    // A test is one try — a finished one needs the Teacher PIN; the PIN unlocks ONE retake (the button then reads
    // "🔁 Retake …" and the student taps it to start: the same form, a new session id, "— Retake" on the sheet)
    if (isTest(form) && testDone(this.studentName, form)) {
      if (retakeFor === form) { retakeFor = ''; this.startSession(form, { retake: true }); return; }
      this.requestRetake(form);
      return;
    }
    // The gates: the Review waits for 70% on the Warm Up; Test A waits for 70% on the Review; Test B waits for a
    // finished Test A. The Teacher PIN lets this one student past.
    const why = waitFor(form, this.studentName);
    if (why) {
      this.showPinModal(
        '📘 Not Yet',
        `${getFirstName(this.studentName)}: ${why.charAt(0).toLowerCase() + why.slice(1)}. ` +
        `Teachers: enter your PIN to let this student start ${form === 'R' ? 'the Review' : FORM_NAMES[form]} now.`,
        () => this.startSession(form)
      );
      return;
    }
    this.startSession(form);
  },

  /* ── RETAKE (Teacher PIN) ── */
  requestRetake(form) {
    if (!this.studentName || !isTest(form)) return;
    this.showPinModal(
      '🔑 Allow a Retake',
      `${getFirstName(this.studentName)} has finished ${FORM_NAMES[form]}. Enter Teacher PIN to let ${getFirstName(this.studentName)} take it again.`,
      () => { retakeFor = form; applyFormLocks(this.studentName); }
    );
  },

  /* ── TEACHER SCREEN (Marcos 11/8: "update the sbac reviews" — the Teacher screen of 10/28) ──
     Teacher Access → the Teacher PIN in the page → pick a part (and a take for the Warm Up and the Review) →
     👀 Try it as a student or ✅ Answer key. The PIN holds in this tab until ✕ Exit teacher. Nothing on the Teacher
     screen is saved or sent, and a student's saved place on this computer is never touched. No Slide Mode: a review
     has no lesson to put on the board, only scored questions (Marcos 10/30: Slide Mode is the teaching only). */
  promptTeacherReview() {
    if (teacherUnlocked()) { this.openTeacher(); return; }
    this.showPinModal('🧑‍🏫 Teacher', 'Enter the Teacher PIN.', () => {
      try { sessionStorage.setItem(TEACHER_KEY, '1'); } catch (e) {}
      this.openTeacher();
    });
  },

  _teacherPick() {
    let p = null;
    try { p = JSON.parse(sessionStorage.getItem(TEACHER_PICK_KEY) || 'null'); } catch (e) {}
    const form = p && FORMS.includes(p.form) ? p.form : 'W';   // the Warm Up first
    const version = p && p.version >= 1 && p.version <= versionCount(form) ? p.version : 1;
    return { form, version };
  },

  openTeacher() {
    stopActiveSpeech();
    this._renderTeacher(this._teacherPick());
    this.show('teacher-screen');
  },

  /* A part, a take: one row of buttons each; the picked one is filled in. A new part keeps the take when it has one
     that high (a test has one). */
  teacherPick(change) {
    const t = Object.assign(this._teacherPick(), change);
    if (!(t.version >= 1 && t.version <= versionCount(t.form))) t.version = 1;
    this._renderTeacher(t);
  },

  _renderTeacher(t) {
    try { sessionStorage.setItem(TEACHER_PICK_KEY, JSON.stringify(t)); } catch (e) {}
    const btn = (on, label, change, id) =>
      `<button type="button" class="t-pick${on ? ' on' : ''}" data-id="${id}" aria-pressed="${on}" onclick='app.teacherPick(${JSON.stringify(change)})'>${label}</button>`;
    document.getElementById('t-forms').innerHTML = FORMS
      .map(f => btn(f === t.form, `${formOpen(f) ? '' : '🔒 '}${FORM_NAMES[f]}`, { form: f }, f)).join('');
    const count = versionCount(t.form);
    document.getElementById('t-version-row').classList.toggle('hidden', count < 2);
    document.getElementById('t-versions').innerHTML = Array.from({ length: count }, (_, i) => i + 1)
      .map(v => btn(v === t.version, `Take ${v}`, { version: v }, v)).join('');
    const data = setOf(t.form, t.version - 1);
    document.getElementById('t-picked').textContent =
      `${this._teachLabel(t.form, t.version)} · ${data.passages.length} stories · ${data.items.length} questions · ${formOpen(t.form) ? 'open to students' : '🔒 closed to students'}`;
  },

  _teachLabel(form, version) {
    return `${FORM_NAMES[form]}${versionCount(form) > 1 ? ' · Take ' + version : ''}`;
  },

  /* 👀 Try it as a student: the guest view (share.js — nothing reaches the sheet, its own storage), started on this part
     and take */
  teacherTry() {
    const t = this._teacherPick();
    location.href = `${location.pathname}${window.SHARE_LINK}&teach=${t.form}.${t.version}`;
  },

  /* ✅ Answer key: each story's title, then its questions in the data's order (a student gets the stories in their own
     order and the choices mixed), the right answer marked ✅ — Part A and Part B, the sentence to click — and the Why
     of EVERY choice: the right one's and what each wrong one hears */
  teacherKey() {
    const t = this._teacherPick();
    const data = setOf(t.form, t.version - 1);
    const n = data.items.length;
    let k = 0;
    const label = this._teachLabel(t.form, t.version);
    document.getElementById('key-title').textContent = `✅ Answer key · ${label}`;
    document.getElementById('key-body').innerHTML =
      `<div class="key-print-head"><h1>${esc(SITE_TITLE)} · Answer Key — ${esc(label)}</h1>` +
      `<p>Smarter Balanced FIAB Practice · RL.4.1 · Mr. O's 4th Grade · ${data.passages.length} stories · ${n} questions · ${bankPoints(data.items)} points · the right answer is marked ✅</p></div>` +
      data.passages.map((P, p) => `<h2 class="key-story">📖 Story ${p + 1} of ${data.passages.length}: ${esc(P.title)}</h2>` +
        data.items.filter(q => q.p === p).map(q =>
          `<div class="key-q"><p class="key-where">Question ${++k} of ${n} · ${q.id}</p>${this._keyItemHTML(q)}</div>`).join('')).join('');
    this.show('key-screen');
  },

  _keyItemHTML(q) {
    // every choice with its Why: the right one ✅ and why it is right; a wrong one and what the student hears
    const list = (part, letters) => `<ul class="key-choices">${part.choices.map((c, i) =>
      `<li class="${c === part.answer ? 'key-right' : ''}">${letters ? `<strong class="key-letter">${'ABCD'[i]}.</strong> ` : ''}${choiceHTML(c)}${c === part.answer ? ' ✅' : ''}` +
      `${part.why && part.why[c] ? `<div class="key-why"><strong>Why:</strong> ${esc(part.why[c])}</div>` : ''}</li>`).join('')}</ul>`;
    const hint = q.hint ? `<p class="key-note">💡 Reminder: ${esc(q.hint)}</p>` : '';
    if (q.type === 'ebsr') {
      const lead = d => (d.lead ? `<p class="key-ask">${esc(d.lead)}</p>` : '') + (d.quote ? `<blockquote class="key-excerpt"><p>${esc(d.quote)}</p></blockquote>` : '');
      const excerpt = q.hot ? `<blockquote class="key-excerpt">${q.partB.excerpt.map(r => `<p>${hotParaHTML(r, q.partB.choices)}</p>`).join('')}</blockquote>` : '';
      return `<p class="key-note">${esc(q.intro)}</p>` +
        `<p class="key-part">Part A</p>${lead(q.partA)}<p class="key-ask">${cue(q.partA.q)}</p>${hint}${list(q.partA, !q.hot)}` +
        `<p class="key-part">Part B</p><p class="key-ask">${cue(q.partB.q)}</p>${excerpt}${list(q.partB, !q.hot)}`;
    }
    const box = q.box ? `<blockquote class="key-excerpt"><p>${esc(q.box)}</p></blockquote>` : '';
    return `${q.lead ? `<p class="key-ask">${esc(q.lead)}</p>` : ''}${box}<p class="key-ask">${cue(q.q)}</p>${hint}${list(q, true)}`;
  },

  printKey() {
    document.body.classList.add('key-printing');
    window.print();
    document.body.classList.remove('key-printing');
  },

  backToTeacher() {
    if (TEACH) { location.href = `${location.pathname}${window.SHARE_TEACHER ? window.SHARE_LINK : ''}#teacher`; return; }   // a teacher/admin guest keeps the guest link
    this.openTeacher();
  },

  exitTeacher() {
    try { sessionStorage.removeItem(TEACHER_KEY); } catch (e) {}
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    this.exitReviewMode();
  },

  /* A Try-it link: signed in as the guest (the guest's form menu behind it), one tap to start (the tap also lets
     the device speak) */
  _teachReady() {
    if (!TEACH) return;
    this._shareSignIn();
    document.getElementById('teach-bar').classList.remove('hidden');
    document.body.classList.add('teach-on');
    document.getElementById('welcome-panel').classList.add('hidden');
    document.getElementById('student-login-panel').classList.add('hidden');
    document.getElementById('teach-what').textContent = `${this._teachLabel(TEACH.form, TEACH.version)} · ${SITE_TITLE}`;
    document.getElementById('teach-ready').classList.remove('hidden');
  },

  teachStart() {
    document.getElementById('teach-ready').classList.add('hidden');
    this._teachVersion = TEACH.version;
    this.startSession(TEACH.form);
  },

  /* ⏩ Skip the wait: opens what a student is waiting on right now — the story screen's lock, the read lock on the
     answers, the 8 s pause before Next, the score screen's lock. Stopping the voice also lets next-waits.js go. */
  teacherSkipWait() {
    stopActiveSpeech();
    if (this.passageInterval) {
      clearInterval(this.passageInterval);
      this.passageInterval = null;
      document.getElementById('passage-lock-bar').classList.add('hidden');
      const btn = document.getElementById('passage-btn');
      btn.disabled = false; btn.style.opacity = '1'; btn.style.cursor = 'pointer';
      btn.textContent = "✅ I've read the story — start the questions";
    }
    if (this.readInterval) {
      clearInterval(this.readInterval);
      this.readInterval = null;
      document.getElementById('reading-timer-bar').classList.add('hidden');
      answerControls().forEach(b => lockControl(b, false));
      if (!this.questionLocked) document.getElementById('confirm-btn').classList.remove('hidden');
    }
    if (this.nextInterval) {
      clearInterval(this.nextInterval);
      this.nextInterval = null;
      document.getElementById('next-timer-bar').classList.add('hidden');
      document.getElementById('next-btn').classList.remove('hidden');
    }
    if (this._scoreUnlock) this._scoreUnlock();
  },

  /* Go anywhere in the run (Marcos 10/28: "teacher mode should be able to go anywhere" · arrows beside the menu):
     each story's own screen, then its questions in the order this run asks them (with the ids of the answer key).
     A question skipped is not scored; the end screen counts only what was answered. */
  _teachList() {
    const bank = this.currentBank || [];
    const out = [];
    bank.forEach((q, i) => {
      if (!i || bank[i - 1].p !== q.p) out.push({ kind: 'story', p: q.p, label: `📖 Story ${q.p + 1}: ${this.currentPassages[q.p].title}` });
      out.push({ kind: 'q', i, label: `❓ Question ${i + 1} of ${bank.length} · ${q.id}` });
    });
    return out;
  },

  _teachAt() {
    const onStory = !document.getElementById('passage-screen').classList.contains('hidden');
    return this._teachList().findIndex(it => onStory
      ? it.kind === 'story' && it.p === this.pendingPassage
      : it.kind === 'q' && it.i === this.currentIndex);
  },

  _teachSync() {
    const list = this._teachList();
    const jump = document.getElementById('teach-jump');
    document.getElementById('teach-bar').classList.add('started');
    if (jump.options.length !== list.length) jump.innerHTML = list.map((it, k) => `<option value="${k}">${esc(it.label)}</option>`).join('');
    const at = this._teachAt();
    jump.value = String(at);
    document.getElementById('teach-prev').disabled = at <= 0;
    document.getElementById('teach-next').disabled = at < 0 || at >= list.length - 1;
  },

  teachGo(k) {
    const it = this._teachList()[k];
    if (!it) return;
    stopActiveSpeech();
    ['passageInterval', 'readInterval', 'nextInterval'].forEach(t => { if (this[t]) { clearInterval(this[t]); this[t] = null; } });
    if (it.kind === 'story') {
      this.currentIndex = this.currentBank.findIndex(q => q.p === it.p);
      this.shownPassage = -1;                       // → the story's own screen
    } else {
      this.currentIndex = it.i;
      this.shownPassage = this.currentBank[it.i].p;  // → the question, its story in the side panel
    }
    this._enterQuestion();
  },

  teachStep(d) {
    let at = this._teachAt();
    if (at < 0 && this.currentIndex >= (this.currentBank || []).length) at = this._teachList().length;   // the end screen: ◀ = the last question
    if (at >= 0) this.teachGo(at + d);
  },

  exitReviewMode() {
    reviewMode    = false;
    reviewAutoRun = false;
    this.stopTimerEngine();
    const banner = document.getElementById('review-mode-banner');
    if (banner) banner.classList.add('hidden');
    this.show('start-screen');
    document.getElementById('welcome-panel').classList.remove('hidden');
    document.getElementById('student-login-panel').classList.add('hidden');
  },

  _autoAnswer() {
    const q = this.currentBank[this.currentIndex];
    if (q.type === 'ebsr') {
      ['A', 'B'].forEach(part => {
        const key = part === 'A' ? 'partA' : 'partB';
        document.querySelectorAll(`.answer-btn[data-part="${part}"]`).forEach(btn => {
          if (btn.dataset.answer === q[key].answer) this._selectPartChoice(part, q[key].answer, btn);
        });
        if (q.hot && part === 'B') document.querySelectorAll('#excerpt-box .ht-sent').forEach(s => {
          if (s.dataset.answer === q.partB.answer) this._selectHotSentence(s);
        });
      });
    } else {
      document.querySelectorAll('.answer-btn').forEach(btn => {
        if (btn.dataset.answer === q.answer) this._selectChoice(q.answer, btn);
      });
    }
    setTimeout(() => this.confirmAnswer(), 600);
  },

  /* ── START SESSION ── opts.retake = a test taken again with the Teacher PIN: the same form, a new session id */
  startSession(form, opts = {}) {
    if (!FORMS.includes(form)) return;
    this.events = []; this.startedAt = new Date().toISOString();
    this.finishedAt = '';
    // Confetti from a previous perfect score keeps animating unless it is stopped here (a resume and "Back to My
    // Menu" do not go through Home or Try Again).
    stopConfetti();
    localStorage.removeItem(STORAGE_KEY);
    this.isRetake = !!opts.retake && isTest(form);
    // a retake gets a new session id: the first try's rows on the sheet keep theirs, the retake's never land on them
    if (this.isRetake) SESSION_ID = newSessionId();
    localStorage.setItem(IL2_SESSION_ID_KEY, SESSION_ID);
    tabSwitchCount = 0;
    const warnBanner = document.getElementById('tab-warning-banner');
    if (warnBanner) warnBanner.classList.add('hidden');
    this.currentForm   = form;
    this.score         = 0;
    this.streak        = 0;
    this.missedQuestions = [];
    this.currentIndex  = 0;
    this.questionLocked = false;   // a finished form leaves it set
    this.shownPassage  = -1;
    this.timerSeconds  = 0;
    const triesDone = (reviewMode || SHARE_MODE) ? 0 : (getFormAttempts(this.studentName)[form] || 0);
    // Fixed up front so the progress row and the final row share one sessionId
    this.currentAttemptNum = reviewMode ? 1 : triesDone + 1;

    // NEW STORIES ON A RETRY (Marcos 10/16: "I don't want kids passing just because they remember the answers"): the
    // Warm Up and the Review have two takes (different stories, the same kinds of question at the same spots): try 1 →
    // take 1, try 2 → take 2, then they alternate. "Try" = this student's finished tries (they follow the student,
    // spot-sync.js). The take rides in the start event (v) and the save. The tests have one.
    const count = versionCount(form);
    this.version = count > 1 ? triesDone % count : 0;
    if (this._teachVersion) { this.version = Math.min(this._teachVersion, count) - 1; this._teachVersion = null; }   // 👀 Try it
    const formData = setOf(form, this.version);
    this.currentPassages = formData.passages;

    // Each student's own order (asked 11/18: "rotate the order of the passages, keep the order for each set of
    // passage questions, but rotate the answer choices per question"): the stories rotate (1-2-3, 2-3-1 or
    // 3-1-2), each story's questions stay in the real test's order, and every question's choices are mixed — but
    // question 10's sentences to click stay where the story has them. Items never leave their own story, so the
    // story panel never flips between stories. The whole bank is saved with the student's place (and spot-sync
    // copies it to the sheet), so a resume, on any computer, brings back the same order.
    const mix = list => { const out = [...list]; shuffle(out); return out; };
    const shuffleChoices = q => {
      if (q.type === 'ebsr') {
        return { ...q,
          partA: { ...q.partA, choices: mix(q.partA.choices) },
          partB: q.hot ? { ...q.partB, choices: [...q.partB.choices] }   // click a sentence: the story's order
            : { ...q.partB, choices: mix(q.partB.choices) } };
      }
      return { ...q, choices: mix(q.choices) };
    };

    const nP = this.currentPassages.length;
    const first = reviewMode ? 0 : Math.floor(Math.random() * nP);
    const bank = [];
    for (let k = 0; k < nP; k += 1) {
      const pIdx = (first + k) % nP;
      bank.push(...formData.items.filter(it => it.p === pIdx).map(shuffleChoices));
    }
    this.currentBank = bank;

    const banner = document.getElementById('review-mode-banner');
    if (banner) {
      banner.classList.toggle('hidden', !reviewMode);
      const label = banner.querySelector('span');
      if (label) label.textContent = reviewAutoRun
        ? '🔍 Teacher Review Mode — auto-run'
        : '🔍 Teacher Review Mode — tap Next to advance';
    }

    logEvent('start', Object.assign({ v: this.version + 1 }, this.isRetake ? { retake: true } : {}));
    this.startTimer();
    this._enterQuestion();
  },

  /* ── PASSAGE GATE ───────────────────────────────────
     Every item knows which story it belongs to. Before
     the first item of a story, the whole story gets its
     own screen; after that the side panel carries it. */
  _enterQuestion() {
    const q = this.currentBank[this.currentIndex];
    if (!q) { this._finishSession(); return; }
    if (q.p !== this.shownPassage) {
      this.showPassage(q.p);
      return;
    }
    this.show('quiz-screen');
    renderStoryPanel(this.currentPassages[q.p]);
    this.renderQuestion();
  },

  showPassage(pIdx) {
    const passage = this.currentPassages[pIdx];
    this.pendingPassage = pIdx;
    this.show('passage-screen');
    if (TEACH) this._teachSync();

    const count = this.currentBank.filter(it => it.p === pIdx).length;
    document.getElementById('passage-progress').textContent =
      `Story ${[...new Set(this.currentBank.map(it => it.p))].indexOf(pIdx) + 1} of ${this.currentPassages.length}`;
    document.getElementById('passage-qcount').textContent =
      `${count} question${count === 1 ? '' : 's'} coming up`;

    document.getElementById('passage-body').innerHTML = `
      <div class="passage-title-card">
        <h2 class="passage-title">${esc(passage.title)}</h2>
        ${storySubtitleHTML(passage)}
      </div>
      ${storyNoteHTML(passage)}
      <div class="passage-text">${storyParagraphsHTML(passage)}</div>
      ${storyFootnotesHTML(passage)}
      ${storyCreditHTML(passage)}`;

    this.startPassageTimer();
  },

  startPassageTimer() {
    if (this.passageInterval) { clearInterval(this.passageInterval); this.passageInterval = null; }
    const btn   = document.getElementById('passage-btn');
    const bar   = document.getElementById('passage-lock-bar');
    const fill  = document.getElementById('passage-lock-fill');
    const count = document.getElementById('passage-lock-count');

    if (reviewMode) {
      bar.classList.add('hidden');
      btn.disabled = false; btn.style.opacity = '1'; btn.style.cursor = 'pointer';
      btn.textContent = "✅ I've read the story — start the questions";
      if (reviewAutoRun) setTimeout(() => this.startPassageQuestions(), 600);
      return;
    }

    bar.classList.remove('hidden');
    btn.disabled = true; btn.style.opacity = '0.45'; btn.style.cursor = 'not-allowed';
    btn.textContent = '⏳ Read the story first…';
    count.textContent = PASSAGE_SECS;
    fill.style.transition = 'none';
    fill.style.width = '100%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fill.style.transition = `width ${PASSAGE_SECS}s linear`;
      fill.style.width = '0%';
    }));

    let remaining = PASSAGE_SECS;
    this.passageInterval = setInterval(() => {
      remaining--;
      count.textContent = remaining;
      if (remaining <= 0) {
        clearInterval(this.passageInterval);
        this.passageInterval = null;
        bar.classList.add('hidden');
        btn.disabled = false; btn.style.opacity = '1'; btn.style.cursor = 'pointer';
        btn.textContent = "✅ I've read the story — start the questions";
      }
    }, 1000);
  },

  startPassageQuestions() {
    if (this.passageInterval) { clearInterval(this.passageInterval); this.passageInterval = null; }
    stopActiveSpeech();
    this.shownPassage = this.pendingPassage;
    this.saveProgress();
    this._enterQuestion();
  },

  /* ── RESUME ── */
  checkResume() {
    let saved = localStorage.getItem(STORAGE_KEY);
    // a try saved before the questions or stories changed starts over (Marcos 11/18) -- the teacher's Discard, done for him
    if (saved && !saveIsCurrent(saved)) { localStorage.removeItem(STORAGE_KEY); saved = null; }
    const rc = document.getElementById('resume-container');
    const formSelect = document.getElementById('form-select-section');
    if (saved && rc) {
      const data = JSON.parse(saved);
      if (this.studentName && data.studentName === this.studentName) {
        rc.classList.remove('hidden');
        document.getElementById('resume-detail').textContent =
          `${FORM_NAMES[data.currentForm]}${data.retake ? ' (Retake)' : ''} — Q${Math.min(data.currentIndex + 1, data.currentBank.length)} of ${data.currentBank.length}`;
        if (formSelect) formSelect.classList.add('hidden');
        markSchoolResume();   // a test outside the school day: Resume shut
      } else {
        rc.classList.add('hidden');
        if (formSelect && this.studentName) formSelect.classList.remove('hidden');
      }
    } else if (rc) {
      rc.classList.add('hidden');
      if (formSelect && this.studentName) formSelect.classList.remove('hidden');
    }
  },

  resumeSession() {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !saveIsCurrent(saved)) return;
    if (schoolOnly(saved.currentForm)) { markSchoolResume(); return; }   // a test started at school is finished at school
    this.studentName    = saved.studentName;
    this.currentForm    = saved.currentForm;
    this.version        = saved.version || 0;           // the saved questions are already that take's
    this.isRetake       = !!saved.retake && isTest(saved.currentForm);
    this.currentBank    = saved.currentBank;
    this.currentPassages = setOf(saved.currentForm, this.version).passages;
    this.currentIndex   = saved.currentIndex;
    this.questionLocked = false;
    // Re-show the story screen on resume — a student coming back cold needs the story again, and the gate makes that free.
    this.shownPassage   = -1;
    this.score          = saved.score;
    this.streak         = saved.streak || 0;
    this.missedQuestions = saved.missedQuestions || [];
    this.timerSeconds   = saved.timerSeconds || 0;
    this.currentAttemptNum = saved.currentAttemptNum || 1;
    this.events = saved.events || [];
    this.startedAt = saved.startedAt || new Date().toISOString();
    if (saved.sessionId) { SESSION_ID = saved.sessionId; localStorage.setItem(IL2_SESSION_ID_KEY, SESSION_ID); }   // the same try's rows
    logEvent('resume');
    this.startTimer();
    this._enterQuestion();
  },

  saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      studentName:     this.studentName,
      currentForm:     this.currentForm,
      currentBank:     this.currentBank,
      currentIndex:    this.questionLocked ? this.currentIndex + 1 : this.currentIndex, // answered → resume at the next one
      shownPassage:    this.shownPassage,
      score:           this.score,
      streak:          this.streak,
      missedQuestions: this.missedQuestions,
      timerSeconds:    this.timerSeconds,
      currentAttemptNum: this.currentAttemptNum,
      events: this.events,
      startedAt: this.startedAt,
      version:   this.version || 0,
      retake:    !!this.isRetake,
      sessionId: SESSION_ID,
      dataSig: sigOf(this.currentForm, this.version)   // the take's words when this try was saved (checkResume)
    }));
  },

  discardProgress() {
    this.showPinModal(
      '🗑️ Discard Progress',
      'Enter Teacher PIN to clear the current in-progress session. The student will start fresh.',
      () => {
        localStorage.removeItem(STORAGE_KEY);
        document.getElementById('resume-container').classList.add('hidden');
        applyFormLocks(this.studentName);
        this.checkResume();
      }
    );
  },

  /* ── OVERALL TIMER ── */
  startTimer() {
    this.stopTimerEngine();
    this.timerOn = true;
    this.timerInterval = setInterval(() => {
      this.timerSeconds++;
      this._tickTimer();
      if (this.timerSeconds % 30 === 0) this.saveProgress();
    }, 1000);
  },

  stopTimerEngine() {
    if (this.timerInterval) { clearInterval(this.timerInterval); this.timerInterval = null; }
    this.timerOn = false;
  },

  _tickTimer() {
    const m = String(Math.floor(this.timerSeconds / 60)).padStart(2, '0');
    const s = String(this.timerSeconds % 60).padStart(2, '0');
    const el = document.getElementById('timer-display');
    if (el) el.textContent = `${m}:${s}`;
  },

  /* ── INSTRUCTIONS LOCK (15s) ── */
  startInstructionsTimer() {
    if (this.instructInterval) { clearInterval(this.instructInterval); this.instructInterval = null; }
    const btn   = document.getElementById('ready-btn');
    const fill  = document.getElementById('instruct-fill');
    const count = document.getElementById('instruct-count');
    if (!btn) return;
    if (reviewMode) {
      btn.disabled = false; btn.style.opacity = '1'; btn.style.cursor = 'pointer';
      btn.textContent = "✅ Got It — Let's Begin!";
      return;
    }
    btn.disabled = true;
    btn.style.opacity = '0.45';
    btn.style.cursor  = 'not-allowed';
    if (count) count.textContent = INSTRUCT_SECS;
    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '100%';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        fill.style.transition = `width ${INSTRUCT_SECS}s linear`;
        fill.style.width = '0%';
      }));
    }
    let remaining = INSTRUCT_SECS;
    this.instructInterval = setInterval(() => {
      remaining--;
      if (count) count.textContent = remaining;
      if (remaining <= 0) {
        clearInterval(this.instructInterval);
        this.instructInterval = null;
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor  = 'pointer';
        btn.textContent   = "✅ Got It — Let's Begin!";
      }
    }, 1000);
  },

  /* ── READING LOCK TIMER (15s) ── */
  startReadTimer() {
    if (this.readInterval) { clearInterval(this.readInterval); this.readInterval = null; }
    const bar   = document.getElementById('reading-timer-bar');
    const fill  = document.getElementById('reading-fill');
    const count = document.getElementById('reading-count');

    if (reviewMode) {
      bar.classList.add('hidden');
      answerControls().forEach(b => lockControl(b, false));
      setTimeout(() => this._autoAnswer(), 300);
      return;
    }

    bar.classList.remove('hidden');
    count.textContent = READ_SECS;

    // Single CSS transition — truly smooth over full duration
    fill.style.transition = 'none';
    fill.style.width = '100%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fill.style.transition = `width ${READ_SECS}s linear`;
      fill.style.width = '0%';
    }));

    answerControls().forEach(b => lockControl(b, true));

    let remaining = READ_SECS;
    this.readInterval = setInterval(() => {
      remaining--;
      count.textContent = remaining;
      if (remaining <= 0) {
        clearInterval(this.readInterval);
        this.readInterval = null;
        bar.classList.add('hidden');
        answerControls().forEach(b => lockControl(b, false));
        document.getElementById('confirm-btn').classList.remove('hidden');
      }
    }, 1000);
  },

  /* ── NEXT SOAK TIMER (8s) ── */
  startNextTimer() {
    if (this.nextInterval) { clearInterval(this.nextInterval); this.nextInterval = null; }
    const bar   = document.getElementById('next-timer-bar');
    const fill  = document.getElementById('next-fill');
    const count = document.getElementById('next-count');

    if (reviewMode) {
      bar.classList.add('hidden');
      if (reviewAutoRun) {
        setTimeout(() => this.nextQuestion(), 800);
      } else {
        document.getElementById('next-btn').classList.remove('hidden');
      }
      return;
    }

    bar.classList.remove('hidden');
    count.textContent = NEXT_SECS;

    // Single CSS transition — truly smooth over full duration
    fill.style.transition = 'none';
    fill.style.width = '100%';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fill.style.transition = `width ${NEXT_SECS}s linear`;
      fill.style.width = '0%';
    }));

    let remaining = NEXT_SECS;
    this.nextInterval = setInterval(() => {
      remaining--;
      count.textContent = remaining;
      if (remaining <= 0) {
        clearInterval(this.nextInterval);
        this.nextInterval = null;
        bar.classList.add('hidden');
        document.getElementById('next-btn').classList.remove('hidden');
      }
    }, 1000);
  },

  /* ── RENDER QUESTION ── */
  renderQuestion() {
    const q     = this.currentBank[this.currentIndex];
    const total = this.currentBank.length;

    document.getElementById('progress-text').textContent = `Question ${this.currentIndex + 1} of ${total}`;
    document.getElementById('score-text').textContent    = `${getFirstName(this.studentName)} · ${this.score}`;
    document.getElementById('progress-fill').style.width = `${(this.currentIndex / total) * 100}%`;
    if (TEACH) this._teachSync();   // the teacher's ◀ menu ▶ on a Try-it run

    this._renderStreak();

    // Above the question: question 7's "Read the paragraph." and the paragraph (its own 🔊)
    const leadEl = document.getElementById('question-lead');
    leadEl.innerHTML = q.type !== 'ebsr' && (q.lead || q.box) ? this._leadHTML(q.lead, q.box, 'q-box') : '';
    leadEl.classList.toggle('hidden', !leadEl.innerHTML);

    // The question: the stem with its cue words bold; on a two-part question, the real test's intro line (each part
    // carries its own question in its block). Question 9 says "The following question has two parts." (the proctor, A1)
    const qtEl = document.getElementById('question-text');
    qtEl.innerHTML = q.type === 'ebsr' ? esc(q.intro || 'This question has two parts. First, answer part A. Then, answer part B.') : cue(q.q);

    // Reset feedback / buttons
    const fb = document.getElementById('feedback');
    fb.className = 'feedback-box';
    fb.style.display = 'none';
    fb.textContent = '';

    document.getElementById('confirm-btn').classList.add('hidden');
    document.getElementById('next-btn').classList.add('hidden');
    document.getElementById('next-timer-bar').classList.add('hidden');

    // Build the answer area — plain multiple choice or a two-part question
    this.selectedAnswer = null;
    this.ebsrSelections = null;
    this.questionLocked = false;
    const wrap = document.getElementById('answers');
    wrap.innerHTML = '';
    wrap.className = 'options-grid';
    const hintSlot = document.getElementById('hint-slot');
    hintSlot.innerHTML = '';

    let hint = null;
    if (q.type === 'ebsr') hint = this._renderEbsr(q, wrap);
    else {
      hint = this._hintEl(q);
      if (hint) hintSlot.appendChild(hint);
      this._renderChoices(q, wrap, q.choices, null, q.n === 1);
    }

    submitScorePartial();   // 📍 Right Now: a row at every question (Marcos 11/18), not every 5th
    this.saveProgress();
    this.startReadTimer();
    // 💡 THE REMINDER READS ITSELF (the Warm Up only): open on the screen and read aloud as the question appears
    if (hint) { const btn = hint.querySelector('.speak-btn'); setTimeout(() => { if (btn.isConnected && activeSpeakBtn !== btn) speakSpans(btn, hint.querySelector('.hint-text'), READ_RATE); }, 300); }
  },

  /* "Read the paragraph." / "Read the sentence from the passage." on its own line, then the story's words set off on their
     own (question 7's paragraph, question 3's sentence), with a 🔊 that reads them */
  _leadHTML(lead, words, cls) {
    return (lead ? `<p class="q-lead">${esc(lead)}</p>` : '') +
      (words ? `<div class="${cls}"><button class="speak-btn para-speak-btn" onclick="speakSpans(this, this.nextElementSibling, READ_RATE)" title="Read this aloud">🔊</button><span class="para-text">${esc(words)}</span></div>` : '');
  },

  /* 💡 Reminder (Warm Up only): a box with its own 🔊, open from the start (never behind a button) */
  _hintEl(q) {
    if (!reminders(this.currentForm) || !q.hint) return null;
    const box = document.createElement('div');
    box.className = 'hint-box';
    box.innerHTML = `<button class="speak-btn" title="Read the reminder aloud">🔊</button><span class="hint-text"><span aria-hidden="true">💡</span> Reminder: ${esc(q.hint)}</span>`;
    const btn = box.querySelector('.speak-btn');
    btn.onclick = () => speakSpans(btn, box.querySelector('.hint-text'), READ_RATE);
    return box;
  },

  /* ── MULTIPLE CHOICE ────────────────────────────────
     `part` is null for a plain item, or 'A' / 'B' inside
     an EBSR so the two blocks select independently. */
  _renderChoices(q, wrap, choices, part, longChoices, noLetters) {
    choices.forEach((text, i) => {
      const row = document.createElement('div');
      row.className = 'answer-row';

      const btn = document.createElement('button');
      btn.className = 'answer-btn' + (longChoices ? ' excerpt-choice' : '') + (noLetters ? ' ht-statement' : '');
      btn.dataset.answer = text;
      if (part) btn.dataset.part = part;
      btn.innerHTML = noLetters ? `<span class="choice-text">${choiceHTML(text)}</span>`   // a statement to click, no letter (question 10)
        : `<strong>${['A','B','C','D'][i]}.</strong>&nbsp;<span class="choice-text">${choiceHTML(text)}</span>`;
      btn.onclick = () => part ? this._selectPartChoice(part, text, btn) : this._selectChoice(text, btn);

      const speakBtn = document.createElement('button');
      speakBtn.className = 'choice-speak-btn';
      speakBtn.textContent = '🔊';
      speakBtn.title = 'Read this choice aloud';
      speakBtn.onclick = e => {
        e.stopPropagation();
        speakSpans(speakBtn, btn.querySelector('.choice-text'), READ_RATE);
      };

      // Speaker sits to the LEFT of the text it reads
      row.appendChild(speakBtn);
      row.appendChild(btn);
      wrap.appendChild(row);
    });
  },

  /* ── EBSR · PART A + PART B ──────────────────────────
     Both parts render on one screen, the way SBAC shows
     them, and both must be answered before confirm. Each
     part is scored and reported on its own, so a student
     who names the right inference but picks the wrong
     evidence still earns the point they earned.
     Question 3's Part A: "Read the sentence from the passage.", the sentence on its own line, then the question.
     Question 10: Part A's statements have no letters; Part B's question, then the re-shown paragraphs in which only
     the 4 sentences can be clicked. The 💡 reminder (Warm Up) sits under Part A's question. Returns it. */
  _renderEbsr(q, wrap) {
    this.ebsrSelections = { A: null, B: null };
    wrap.className = 'options-grid ebsr-item';
    let hint = null;

    [['A', q.partA], ['B', q.partB]].forEach(([part, data]) => {
      const block = document.createElement('div');
      block.className = 'ebsr-part';
      block.dataset.part = part;

      const label = document.createElement('div');
      label.className = 'ebsr-label part-' + part;
      label.textContent = 'Part ' + part;
      block.appendChild(label);

      if (data.lead || data.quote) {
        const lead = document.createElement('div');
        lead.className = 'ebsr-lead';
        lead.innerHTML = this._leadHTML(data.lead, data.quote, 'q-quote');
        block.appendChild(lead);
      }

      const qRow = document.createElement('div');
      qRow.className = 'ebsr-q-row';
      const qText = document.createElement('div');
      qText.className = 'ebsr-q';
      qText.innerHTML = cue(data.q);
      const qSpeak = document.createElement('button');
      qSpeak.className = 'speak-btn';
      qSpeak.textContent = '🔊';
      qSpeak.title = `Read Part ${part} aloud`;
      qSpeak.onclick = () => speakSpans(qSpeak, qText, READ_RATE);
      qRow.appendChild(qSpeak);
      qRow.appendChild(qText);
      block.appendChild(qRow);

      if (part === 'A') {
        hint = this._hintEl(q);
        if (hint) block.appendChild(hint);
      }

      if (q.hot && part === 'B') {
        const ex = document.createElement('div');
        ex.id = 'excerpt-box';
        ex.className = 'excerpt-box ht-excerpt';
        ex.innerHTML = `<div class="excerpt-label">📄 From the story · click one sentence</div>` +
          data.excerpt.map(runs =>
            `<p class="excerpt-para">
               <button class="speak-btn para-speak-btn" onclick="speakParagraph(this)" title="Read this paragraph aloud">🔊</button>
               <span class="para-text">${hotParaHTML(runs, data.choices)}</span>
             </p>`).join('');
        block.appendChild(ex);
      } else {
        const choiceWrap = document.createElement('div');
        choiceWrap.className = 'ebsr-choices';
        this._renderChoices(q, choiceWrap, data.choices, part, part === 'B', q.hot && part === 'A');
        block.appendChild(choiceWrap);
      }

      wrap.appendChild(block);
    });
    return hint;
  },

  _selectChoice(text, btn) {
    if (this.questionLocked) return;
    document.querySelectorAll('.answer-btn').forEach(b => b.classList.remove('selected'));
    this.selectedAnswer = text;
    btn.classList.add('selected');
  },

  _selectPartChoice(part, text, btn) {
    if (this.questionLocked) return;
    document.querySelectorAll(`.answer-btn[data-part="${part}"]`).forEach(b => b.classList.remove('selected'));
    this.ebsrSelections[part] = text;
    btn.classList.add('selected');
  },

  _selectHotSentence(el) {
    if (this.questionLocked || !this.ebsrSelections || el.classList.contains('locked-choice')) return;
    document.querySelectorAll('#excerpt-box .ht-sent').forEach(s => { s.classList.remove('selected'); s.setAttribute('aria-checked', 'false'); });
    el.classList.add('selected'); el.setAttribute('aria-checked', 'true');
    this.ebsrSelections.B = el.dataset.answer;
  },

  _renderStreak() {
    const el = document.getElementById('streak-bar');
    if (this.streak >= 3) {
      el.textContent = '🔥'.repeat(Math.min(this.streak, 8)) + ` ${this.streak} in a row!`;
    } else {
      el.textContent = '';
    }
  },

  /* ── CONFIRM ANSWER ── */
  _warn(msg) {
    let el = document.getElementById('answer-warning');
    if (!el) {
      el = document.createElement('div');
      el.id = 'answer-warning';
      el.className = 'answer-warning';
      document.getElementById('answers').appendChild(el);
    }
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._warnTimer);
    this._warnTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  },

  confirmAnswer() {
    const q = this.currentBank[this.currentIndex];
    if (this.questionLocked) return;
    const missBefore = this.missedQuestions.length;   // this question's misses come after (logAnswers)
    const whyOf = (data, pick) => (data.why && data.why[pick]) || '';

    let correct, pointsEarned = 0, partsRight = 0;

    if (q.type === 'ebsr') {
      if (!this.ebsrSelections || !this.ebsrSelections.A || !this.ebsrSelections.B) {
        // question 10: Part B has no list — say where its answer is
        this._warn(q.hot && this.ebsrSelections && this.ebsrSelections.A && !this.ebsrSelections.B
          ? '⚠️ For Part B, click one sentence in the paragraphs.'
          : '⚠️ Answer both Part A and Part B before you confirm.');
        return;
      }
      const rightA = this.ebsrSelections.A === q.partA.answer;
      const rightB = this.ebsrSelections.B === q.partB.answer;
      partsRight   = (rightA ? 1 : 0) + (rightB ? 1 : 0);
      pointsEarned = partsRight;
      correct      = partsRight === 2;

      [['A', q.partA, rightA, 0], ['B', q.partB, rightB, 1]].forEach(([part, data, right, idx]) => {
        if (right) return;
        this.missedQuestions.push({
          id: `${q.id}.${part}`,
          q: data.q,
          skill: skillFor(q, idx),
          yourAnswer: this.ebsrSelections[part],
          correct: data.answer,
          explanation: whyOf(data, this.ebsrSelections[part])
        });
      });
    } else {
      if (!this.selectedAnswer) return;
      correct = this.selectedAnswer === q.answer;
      pointsEarned = correct ? 1 : 0;
      if (!correct) {
        this.missedQuestions.push({
          id: q.id, q: q.q, skill: skillFor(q, 0),
          yourAnswer: this.selectedAnswer, correct: q.answer,
          explanation: whyOf(q, this.selectedAnswer)
        });
      }
    }

    this.questionLocked = true;
    this.score += pointsEarned;
    logAnswers(q, this.missedQuestions.slice(missBefore));   // 📍 Right Now: a box per scored part
    this.streak = correct ? this.streak + 1 : 0;

    // Freeze the item and mark it up: the right choice green; the student's wrong pick red
    answerControls().forEach(el => { el.disabled = true; });
    if (q.type === 'ebsr') {
      [['A', q.partA], ['B', q.partB]].forEach(([part, data]) => {
        document.querySelectorAll(`.answer-btn[data-part="${part}"]`).forEach(btn => {
          if (btn.dataset.answer === data.answer)                     btn.classList.add('correct');
          else if (btn.dataset.answer === this.ebsrSelections[part])   btn.classList.add('incorrect');
        });
      });
      // question 10: the key sentence green, a wrong clicked sentence red
      if (q.hot) document.querySelectorAll('#excerpt-box .ht-sent').forEach(sp => {
        sp.classList.add('locked-choice');
        if (sp.dataset.answer === q.partB.answer)               sp.classList.add('correct');
        else if (sp.dataset.answer === this.ebsrSelections.B)   sp.classList.add('incorrect');
      });
    } else {
      document.querySelectorAll('.answer-btn').forEach(btn => {
        if (btn.dataset.answer === q.answer)                 btn.classList.add('correct');
        else if (btn.dataset.answer === this.selectedAnswer) btn.classList.add('incorrect');
      });
    }

    /* FEEDBACK AFTER EVERY QUESTION, IN EVERY PART (the rebuild, 11/20): ✅ or ❌, the Why for the choice the student
       picked (the drafts give every choice one), and after a miss the right answer — then it reads itself aloud.
       A two-part question: Part A and Part B, each its own ✅ / ❌ and Why. */
    const partial = q.type === 'ebsr' && partsRight === 1;
    const fb = document.getElementById('feedback');
    fb.className = 'feedback-box ' + (correct ? 'correct' : partial ? 'partial' : 'incorrect');
    fb.style.display = 'block';
    const said = (data, pick, right, label) =>
      `<div class="fb-part${right ? ' fb-ok' : ' fb-miss'}"${label ? ` data-part="${label}"` : ''}>` +
      (label ? `<strong class="fb-label">Part ${label}:</strong> ${right ? '✅' : '❌'} ` : '') +
      `<span class="fb-why">${esc(whyOf(data, pick))}</span>` +
      (right ? '' : `<div class="fb-right">The right answer is: <strong>${choiceHTML(data.answer)}</strong></div>`) + `</div>`;
    let html;
    if (q.type === 'ebsr') {
      const head = correct
        ? `✅ <strong>Correct!</strong> You got both parts right.`
        : partial
          ? `⚠️ <strong>1 of 2 parts right.</strong> You earned 1 point.`
          : `❌ <strong>Not quite.</strong> Neither part was right.`;
      html = `<div class="fb-head">${head}</div>` +
        said(q.partA, this.ebsrSelections.A, this.ebsrSelections.A === q.partA.answer, 'A') +
        said(q.partB, this.ebsrSelections.B, this.ebsrSelections.B === q.partB.answer, 'B');
    } else {
      html = `<div class="fb-head">${correct ? '✅ <strong>Correct!</strong>' : '❌ <strong>Not quite.</strong>'}</div>` +
        said(q, this.selectedAnswer, correct, '');
    }

    // Feedback read-aloud button; the feedback reads itself (next-waits.js holds Next until the voice is done)
    const fbSpeakBtn = document.createElement('button');
    fbSpeakBtn.className = 'speak-btn';
    fbSpeakBtn.id = 'fb-speak-btn';
    fbSpeakBtn.style.cssText = 'float:left;margin:0 10px 4px 0;';
    fbSpeakBtn.textContent = '🔊';
    fbSpeakBtn.title = 'Read this aloud';
    const fbBody = document.createElement('div');
    fbBody.className = 'fb-body';
    fbBody.innerHTML = html;
    fb.innerHTML = '';
    fb.appendChild(fbSpeakBtn);
    fb.appendChild(fbBody);
    fbSpeakBtn.onclick = () => speakSpans(fbSpeakBtn, fbBody, READ_RATE);

    document.getElementById('confirm-btn').classList.add('hidden');
    document.getElementById('score-text').textContent = `${getFirstName(this.studentName)} · ${this.score}`;
    this._renderStreak();
    this.saveProgress();
    this.startNextTimer();
    stopActiveSpeech();
    speakSpans(fbSpeakBtn, fbBody, READ_RATE);
  },

  /* ── NEXT QUESTION ── */
  nextQuestion() {
    stopActiveSpeech();
    this.currentIndex++;
    // The answered item is behind us now. Left set, a save during the next
    // story screen (30-second tick, tab hidden, page closed) would record
    // currentIndex + 1 and the resume would skip that story's first item.
    this.questionLocked = false;
    if (this.currentIndex >= this.currentBank.length) {
      this._finishSession();
    } else {
      this._enterQuestion();
    }
  },

  /* ── FINISH SESSION ── */
  _finishSession() {
    this.finishedAt = new Date().toISOString(); logEvent('finish');
    this.stopTimerEngine();
    localStorage.removeItem(STORAGE_KEY);

    const total = bankPoints(this.currentBank);
    const pct   = Math.round((this.score / total) * 100);
    const date  = new Date();

    const scores   = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
    const attemptNum = this.currentAttemptNum || 1;

    if (!reviewMode && !SHARE_MODE) {   // a visitor's score is never saved, so no attempt lock ever starts
      scores.push({
        name:    this.studentName,
        form:    this.currentForm,
        version: (this.version || 0) + 1,
        retake:  !!this.isRetake,
        attempt: attemptNum,
        score:   this.score,
        total,
        pct,
        elapsed: this.timerSeconds,
        date:    date.toLocaleDateString(),
        time:    date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        done:    true
      });
      localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
    }

    submitScoreFinal();

    let letter = 'F', msg = "Let's practice more! 📚";
    if (pct === 100) { letter = 'A+'; msg = "⭐ PERFECT SCORE! ⭐"; }
    else if (pct >= 90) { letter = 'A'; msg = "Outstanding Work! 🌟"; }
    else if (pct >= 80) { letter = 'B'; msg = "Great Job! 👏"; }
    else if (pct >= 70) { letter = 'C'; msg = "Good Effort! 💪"; }
    else if (pct >= 60) { letter = 'D'; msg = "Keep Practicing! 🔄"; }

    this.show('end-screen');

    const partName = `${FORM_NAMES[this.currentForm]}${retakeTag(this.currentForm)}`;
    document.getElementById('end-title').textContent = `🎉 ${partName} Complete!`;
    document.getElementById('final-score-sub').textContent = SHARE_MODE
      ? `${partName} · Guest view — this score was not saved`
      : `${partName} · Try ${attemptNum} · ${this.studentName}`;
    // what opens next (the gates): the Warm Up → the Review → Test A, at 70% of the points
    const nextNote = document.getElementById('final-next');
    const opens = { W: 'the Review', R: 'Test A' }[this.currentForm];
    nextNote.textContent = SHARE_MODE || !opens ? '' : pct >= PASS_PCT
      ? `🔓 ${score70(this.score, total)} — ${opens} is open!`
      : `Get ${Math.ceil(PASS_PCT / 100 * total)} of ${total} to open ${opens}. You can try again.`;
    nextNote.classList.toggle('hidden', !nextNote.textContent);
    document.getElementById('final-msg').textContent = msg;

    const pctEl = document.getElementById('final-percent');
    pctEl.innerHTML = `${this.score}/${total}<br><small style="font-size:0.5em;color:${pct>=70?'var(--correct)':'var(--danger)'};">${pct}% · ${letter}</small>`;
    setTimeout(() => pctEl.classList.add('revealed'), 50);

    // ── Skills to reteach — grouped, most-missed first ──
    const skillSec = document.getElementById('skill-section');
    if (skillSec) {
      const breakdown = skillBreakdown(this.missedQuestions);
      if (breakdown.length) {
        const worst = breakdown[0].count;
        skillSec.classList.remove('hidden');
        document.getElementById('skill-items').innerHTML = breakdown.map(s => {
          const pctWidth = Math.round((s.count / worst) * 100);
          return `<div class="skill-row">
            <div class="skill-name">${esc(s.skill)}</div>
            <div class="skill-bar-wrap"><div class="skill-bar" style="width:${pctWidth}%"></div></div>
            <div class="skill-count">${s.count} missed</div>
          </div>`;
        }).join('');
      } else {
        skillSec.classList.add('hidden');
      }
    }

    const missedSec = document.getElementById('missed-section');
    if (this.missedQuestions.length) {
      missedSec.classList.remove('hidden');
      document.getElementById('missed-items').innerHTML =
        this.missedQuestions.map(m =>
          `<div class="missed-item">
            <div class="mi-label">${esc(m.id)}${m.skill ? ` · <span class="mi-skill">${esc(m.skill)}</span>` : ''}</div>
            <div style="margin:3px 0;">${cue(m.q)}</div>
            <div>Your answer: <span style="color:var(--danger);">${choiceHTML(m.yourAnswer)}</span></div>
            <div>✅ Correct: <strong style="color:var(--correct);">${choiceHTML(m.correct)}</strong></div>
            ${m.explanation ? `<div style="margin-top:5px;font-size:0.85rem;color:#555;font-style:italic;">💡 ${esc(m.explanation)}</div>` : ''}
          </div>`
        ).join('');
    } else {
      missedSec.classList.add('hidden');
    }

    if (pct >= 70) startConfetti(pct);
  },

  /* ── SPEAK QUESTION ── */
  speakQuestion() {
    const qBtn = document.getElementById('speak-q-btn');
    speakSpans(qBtn, document.getElementById('question-text'), READ_RATE);
  },

  /* ── SCORES ── */
  showScores(autoShow = false) {
    this.show('scoreboard-screen');
    const teacherBtns = document.getElementById('teacher-score-btns');
    if (teacherBtns) teacherBtns.style.display = this.studentName === 'Mr. O (Teacher)' ? 'flex' : 'none';
    if (!reviewMode) this._startScoreLock(autoShow ? 60 : 0);

    const all    = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
    const listEl = document.getElementById('score-list');
    const noEl   = document.getElementById('no-scores-msg');

    if (!all.length) {
      listEl.innerHTML = '';
      noEl.style.display = 'block';
      return;
    }
    noEl.style.display = 'none';

    const forms = FORMS;
    // a student sees their own tries; Mr. O sees everyone's on this computer
    const mine = this.studentName === 'Mr. O (Teacher)' ? all : all.filter(s => s.name === this.studentName);

    const summaryCards = forms.map(form => {
      const best = mine.filter(s => s.form === form && s.done)
        .reduce((b, r) => (!b || r.pct > b.pct) ? r : b, null);
      if (!best) {
        return `<div class="sb-summary-card">
          <div class="sb-summary-label">${FORM_NAMES[form]}</div>
          <div class="sb-summary-grade" style="color:#ccc;">—</div>
          <div class="sb-summary-score" style="color:#aaa;">Not yet completed</div>
        </div>`;
      }
      const grade = letterGrade(best.pct);
      const gc = best.pct>=90?'#27ae60':best.pct>=80?'#2980b9':best.pct>=70?'#f39c12':best.pct>=60?'#e67e22':'#e74c3c';
      return `<div class="sb-summary-card">
        <div class="sb-summary-label">${FORM_NAMES[form]}</div>
        <div class="sb-summary-grade" style="color:${gc};">${grade}</div>
        <div class="sb-summary-score">${best.score}/${best.total} · ${best.pct}%</div>
        <div class="sb-summary-attempt">Best of ${mine.filter(s=>s.form===form&&s.done).length} tr${mine.filter(s=>s.form===form&&s.done).length === 1 ? 'y' : 'ies'}</div>
      </div>`;
    }).join('');

    const details = forms.map(form => {
      const rows = mine.filter(s => s.form === form && s.done);
      if (!rows.length) return '';
      return `<h3 style="color:var(--primary);margin:22px 0 8px;border-bottom:2px solid #e0e0e0;padding-bottom:6px;">${FORM_NAMES[form]}</h3>
        <table class="scoreboard-table">
          <thead><tr><th>Try</th>${versionCount(form) > 1 ? '<th>Take</th>' : ''}<th>Score</th><th>%</th><th>Grade</th><th>Time</th><th>Date</th></tr></thead>
          <tbody>${rows.map(r => {
            const grade = letterGrade(r.pct);
            const cls   = r.pct>=90?'score-good':r.pct>=70?'score-ok':'score-bad';
            return `<tr>
              <td>${r.attempt || 1}${r.retake ? ' (Retake)' : ''}</td>
              ${versionCount(form) > 1 ? `<td>${r.version || 1}</td>` : ''}
              <td>${r.score}/${r.total}</td>
              <td class="${cls}">${r.pct}%</td>
              <td class="${cls}" style="font-weight:800;">${grade}</td>
              <td>${r.time||'—'}</td>
              <td>${r.date}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>`;
    }).join('');

    listEl.innerHTML = `
      <div style="margin-bottom:6px;font-size:0.8rem;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:1px;">Your Best Scores</div>
      <div class="sb-summary-row">${summaryCards}</div>
      <div style="margin-top:24px;">${details}</div>`;
  },

  _startScoreLock(secs) {
    const bar     = document.getElementById('sb-lock-bar');
    const fill    = document.getElementById('sb-lock-fill');
    const count   = document.getElementById('sb-lock-count');
    const buttons = document.querySelectorAll('#scoreboard-screen button:not(#sb-lock-bar button)');
    if (!secs || secs <= 0) { if (bar) bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    fill.style.width = '100%';
    count.textContent = secs;
    buttons.forEach(b => { b.disabled = true; b.style.opacity = '0.4'; });
    let remaining = secs;
    const iv = setInterval(() => {
      remaining--;
      count.textContent = remaining;
      fill.style.width = (remaining / secs * 100) + '%';
      if (remaining <= 0) unlock();
    }, 1000);
    const unlock = () => {   // the lock's end — and ⏩ Skip the wait on a Try-it run
      clearInterval(iv);
      if (this._scoreUnlock === unlock) this._scoreUnlock = null;
      bar.classList.add('hidden');
      buttons.forEach(b => { b.disabled = false; b.style.opacity = '1'; });
    };
    this._scoreUnlock = unlock;
  },

  clearScores() {
    const panel = document.getElementById('clear-confirm-panel');
    panel.classList.remove('hidden');
    document.getElementById('clear-pin-input').value = '';
    document.getElementById('clear-pin-error').textContent = '';
    setTimeout(() => document.getElementById('clear-pin-input').focus(), 80);
  },

  confirmClearScores() {
    const pin = document.getElementById('clear-pin-input').value.trim();
    if (pin === '9377') {
      localStorage.removeItem(SCORES_KEY);
      document.getElementById('clear-confirm-panel').classList.add('hidden');
      this.showScores();
    } else {
      document.getElementById('clear-pin-error').textContent = '❌ Incorrect PIN. Try again.';
      document.getElementById('clear-pin-input').value = '';
      document.getElementById('clear-pin-input').focus();
    }
  },

  cancelClearScores() {
    document.getElementById('clear-confirm-panel').classList.add('hidden');
  },

  printResults() {
    const all = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
    if (!all.length) { alert('No scores to print yet!'); return; }
    const rows = FORMS.flatMap(form =>
      all.filter(s => s.form === form).map(r => {
        const cc  = r.pct >= 80 ? 'good' : r.pct >= 60 ? 'ok' : 'bad';
        return `<tr>
          <td>${esc(r.name||'—')}</td>
          <td>${FORM_NAMES[form]}${r.retake ? ' — Retake' : ''}${versionCount(form) > 1 ? ' · Take ' + (r.version || 1) : ''}</td>
          <td>Try ${r.attempt || 1}</td>
          <td>${r.score}/${r.total}</td>
          <td class="${cc}">${r.pct}%</td>
          <td>${r.time||'—'}</td>
          <td>${r.date}</td>
        </tr>`;
      })
    ).join('');
    const html = `<html><head><title>${SITE_TITLE} · Score Report</title>
      <style>body{font-family:Arial;padding:20px;}h2{color:#6b21a8;}
      table{width:100%;border-collapse:collapse;margin-top:12px;}
      th,td{border:1px solid #ccc;padding:8px 12px;text-align:center;}
      th{background:#6b21a8;color:white;}
      .good{color:green;font-weight:bold;}.ok{color:orange;font-weight:bold;}.bad{color:red;font-weight:bold;}</style>
      </head><body>
      <h2>🔍 ${SITE_TITLE} · Score Report</h2>
      <p>Smarter Balanced FIAB Practice · RL.4.1 · Mr. O's 4th Grade · Printed: ${new Date().toLocaleString()}</p>
      <table><tr><th>Name</th><th>Part</th><th>Try</th><th>Score</th><th>%</th><th>Time</th><th>Date</th></tr>${rows}</table>
      </body></html>`;
    const w = window.open('', '_blank');
    w.document.write(html); w.document.close(); w.print();
  },

  /* ── END SCREEN ACTIONS ── */
  tryAgain() {
    stopConfetti();
    this.timerSeconds = 0;
    this.show('start-screen');
    document.getElementById('welcome-panel').classList.add('hidden');
    document.getElementById('student-login-panel').classList.remove('hidden');
    applyFormLocks(this.studentName);
    this.checkResume();
  },

  /* Marcos 10/14: "Back to …" keeps a signed-in student signed in; only Sign Out starts over. */
  backToMenu() {
    if (!this.studentName) { this.restart(); return; }
    this.tryAgain();
  },

  restart() {
    stopConfetti();
    this.stopTimerEngine();
    this.timerSeconds   = 0;
    this.studentName    = '';
    loggedInName        = '';
    unlockedForms       = new Set();
    retakeFor           = '';
    document.getElementById('name-select').value = '';
    document.getElementById('student-pin').value = '';
    document.getElementById('pin-section').classList.add('hidden');
    document.getElementById('form-select-section').classList.add('hidden');
    document.getElementById('resume-container').classList.add('hidden');
    document.getElementById('login-error').textContent = '';
    const loginCard = document.getElementById('login-step-card');
    if (loginCard) loginCard.classList.remove('hidden');
    this.show('start-screen');
    document.getElementById('welcome-panel').classList.remove('hidden');
    document.getElementById('student-login-panel').classList.add('hidden');
  },

  /* ── GLOBAL PIN MODAL ── */
  showPinModal(title, msg, onSuccess) {
    pinModalCallback = onSuccess;
    document.getElementById('pin-modal-title').textContent = title;
    document.getElementById('pin-modal-msg').textContent   = msg;
    document.getElementById('pin-modal-input').value       = '';
    document.getElementById('pin-modal-error').textContent = '';
    document.getElementById('pin-modal').classList.remove('hidden');
    setTimeout(() => document.getElementById('pin-modal-input').focus(), 80);
  },

  confirmPinModal() {
    const pin = document.getElementById('pin-modal-input').value.trim();
    if (pin === '9377') {
      document.getElementById('pin-modal').classList.add('hidden');
      const cb = pinModalCallback;
      pinModalCallback = null;
      if (cb) cb();
    } else {
      document.getElementById('pin-modal-error').textContent = '❌ Incorrect PIN. Try again.';
      document.getElementById('pin-modal-input').value = '';
      document.getElementById('pin-modal-input').focus();
    }
  },

  cancelPinModal() {
    document.getElementById('pin-modal').classList.add('hidden');
    pinModalCallback = null;
  }
};

/* ── LEAVING ENDS THE READ-ALOUD ──────────────────────
   Marcos 10/23 (the QPS hub): "if I leave I still hear the read aloud". Another tab or leaving the
   site ends everything being read — the Read Aloud screen, a question, a Listen — for good, not
   just the sentence being said (the Read Aloud screen used to go on to its next sentence). */
function hushReadAloud() {
  introToken++; clearTimeout(introTimer);
  stopActiveSpeech();
}
window.addEventListener('pagehide', hushReadAloud);
document.addEventListener('visibilitychange', () => { if (document.hidden) hushReadAloud(); });

/* ── VISIBILITY / UNLOAD ─────────────────────────────── */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!app.timerOn) return;
    tabSwitchCount++;
    logEvent('leave');
    app.stopTimerEngine();
    app.saveProgress();
    if (app.instructInterval) { clearInterval(app.instructInterval); }
    if (app.readInterval)     { clearInterval(app.readInterval); app.readInterval = null; app._readLockPaused = true; }
    app._wasTimerRunning = true;
  } else {
    if (!app._wasTimerRunning) return;
    app._wasTimerRunning = false;
    logEvent('return');
    const warnBanner = document.getElementById('tab-warning-banner');
    if (warnBanner) warnBanner.classList.remove('hidden');
    app.stopTimerEngine();
    app.timerInterval = setInterval(() => {
      app.timerSeconds++;
      app._tickTimer();
      if (app.timerSeconds % 30 === 0) app.saveProgress();
    }, 1000);
    app.timerOn = true;
    // The read lock stopped while the page was hidden; start it over so the
    // answers unlock again (left alone they stayed locked until a refresh).
    if (app._readLockPaused) { app._readLockPaused = false; app.startReadTimer(); }
  }
});

window.addEventListener('beforeunload', () => {
  if (app.timerOn) logEvent('close');
  if (app.timerOn) app.saveProgress();
});

/* ── CONFETTI ────────────────────────────────────────── */
const canvas = document.getElementById('confetti-canvas');
const ctx    = canvas.getContext('2d');
let particles = [], animId = null;

function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();

function startConfetti(pct) {
  particles = [];
  let count, cols;
  if (pct === 100) {
    count = 300;
    cols = ['#FFD700','#FFA500','#FFFACD','#f39c12','#ffffff','#FFD700'];
  } else if (pct >= 90) {
    count = 220;
    cols = ['#6b21a8','#9b59b6','#2ecc71','#3498db','#e67e22','#e74c3c','#FFD700'];
  } else if (pct >= 80) {
    count = 160;
    cols = ['#6b21a8','#9b59b6','#2ecc71','#3498db','#e74c3c','#f39c12'];
  } else {
    count = 80;
    cols = ['#6b21a8','#9b59b6','#7f8c8d','#95a5a6','#bdc3c7'];
  }
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      c: cols[~~(Math.random() * cols.length)],
      s: Math.random() * 5 + 3,
      d: Math.random() * 5 + 2,
      r: Math.random() * Math.PI * 2
    });
  }
  animateConfetti();
}

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r += 0.05);
    ctx.fillStyle = p.c; ctx.fillRect(-p.s/2, -p.s/2, p.s, p.s);
    ctx.restore();
    p.y += p.d; p.x += Math.sin(p.r) * 1.5;
    if (p.y > canvas.height) { p.y = -10; p.x = Math.random() * canvas.width; }
  });
  animId = requestAnimationFrame(animateConfetti);
}

function stopConfetti() {
  if (animId) cancelAnimationFrame(animId);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  animId = null;
}

/* ── BOOT ────────────────────────────────────────────── */
document.title = SITE_TITLE;
fillCounts();
app.init();
if (TEACH) app._teachReady();                                              // a Try-it link from the Teacher screen
else if (location.hash === '#teacher' && teacherUnlocked()) app.openTeacher();   // ← Teacher screen from a Try-it run

/* ── CLOSED-TO-STUDENTS LOCK ────────────────────────── */
(function applyReviewLock() {
  if (ANY_OPEN || SHARE_MODE) return;
  const btn = document.querySelector('.lgs-btn');
  if (!btn) return;
  btn.disabled = true;
  btn.classList.add('locked');
  btn.textContent = '🔒 Not Open Yet';
  const note = document.createElement('p');
  note.className = 'locked-note';
  note.textContent = "Mr. O will let you know when this review is ready!";
  btn.insertAdjacentElement('afterend', note);
})();

/* ── A KEY ON A HIDDEN BUTTON DOES NOTHING (10/27/2026) ──
   After a tap the keyboard stays on that button, even once it is hidden, so Enter or Space pressed it
   again: a right answer counted twice (13 of 12 on Vocab Practice) and Next skipped a question.
   Enter and Space on a button that is hidden or turned off are now ignored. */
['keydown', 'keyup'].forEach(type => document.addEventListener(type, e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = document.activeElement;
  if (el && el.tagName === 'BUTTON' && (el.disabled || !el.getClientRects().length)) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true));

/* Question 10's sentences (11/18): one listener for the page, since the paragraph speaker re-draws a paragraph's words. */
document.addEventListener('click', e => {
  const sp = e.target.closest && e.target.closest('#excerpt-box .ht-sent');
  if (sp) app._selectHotSentence(sp);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const sp = e.target.closest && e.target.closest('#excerpt-box .ht-sent');
  if (sp) { e.preventDefault(); app._selectHotSentence(sp); }
});

/* ── PICK UP ON ANY COMPUTER (Marcos 11/12: "i want the kids to have the same experience that they have at home to be
   like they were logging on at school") — spot-sync.js (the same file on every site) keeps a copy of this site's save
   (STORAGE_KEY) on the sheet. At sign-in, checkResume waits for the sheet once (the menu held, "Looking for your saved
   work…") and the copy that is further along is the one "Welcome back! Resume Where I Left Off" shows. */
if (window.SpotSync) SpotSync.init({
  site: 'sbac-inferences-lit-fiab-review', key: STORAGE_KEY, url: SHEET_URL, app,
  who: () => loggedInName,
  skip: () => SHARE_MODE || reviewMode,
  // a save of these questions only: an old site's save (Forms A–C) or one from before the words changed is never brought back
  usable: s => Array.isArray(s.currentBank) && s.currentBank.length > 0 && saveIsCurrent(s),
  // finished parts follow the student too (Marcos 11/12: "Make finished parts and unlocks follow kids across computers next?" → "Yes, build it")
  records: [{ key: SCORES_KEY }],
  refresh: name => applyFormLocks(name)
});

/* ── TESTS ARE TAKEN AT SCHOOL (Marcos 11/12/2026: "allow the kids to do the reviews only and make all of those [tests]
   off limits" at home → "I like your time idea") ──
   school-clock.js (the same file on every test site) says whether it is the school day: Monday–Friday, 8:40 AM–3:10 PM
   (12:50 PM on early-dismissal days), by the clock of the site's own address, not the computer's. Outside it
   Test A and Test B (and their retakes) are shut — each button reads "At school only" — and a test started at
   school waits for the next school day (its Resume button is shut, with a note). The Warm Up and the Review stay open at
   home. A test already on the screen at 3:10 goes on. The guest view (?share=), Try it and Teacher Access are never shut. */
const SCHOOL_NOTE = 'You finish the test at school. It opens on school days from 8:40 to 3:10.';
function atSchoolNow() { return !window.SchoolClock || SchoolClock.atSchool(); }
function schoolOnly(form) { return !SHARE_MODE && isTest(form) && testFlag(form) && !atSchoolNow(); }
// The "Welcome back" box: a saved TEST outside the school day — Resume shut, a note under it
function markSchoolResume() {
  const rc = document.getElementById('resume-container');
  const btn = rc && rc.querySelector('.resume-btn');
  if (!btn) return;
  let data = null;
  try { data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { data = null; }
  const shut = !!data && !rc.classList.contains('hidden') && schoolOnly(data.currentForm);
  btn.disabled = shut;
  btn.classList.toggle('locked', shut);
  let note = document.getElementById('resume-school-note');
  if (shut && !note) {
    note = document.createElement('p');
    note.id = 'resume-school-note';
    note.className = 'locked-note';
    note.textContent = '🏫 ' + SCHOOL_NOTE;
    btn.insertAdjacentElement('afterend', note);
  } else if (!shut && note) note.remove();
}
function applySchoolLock() {
  if (loggedInName && !SHARE_MODE) applyFormLocks(loggedInName);
  markSchoolResume();
}
if (window.SchoolClock) SchoolClock.whenKnown(applySchoolLock);
setInterval(applySchoolLock, 30000);

/* the teacher/admin guest link (share.js, Marcos 11/13): its 🧑‍🏫 Teacher / admin guest button opens the Teacher screen, no PIN */
if (window.SHARE_TEACHER) window.SHARE_OPEN_TEACHER = () => app.openTeacher();
