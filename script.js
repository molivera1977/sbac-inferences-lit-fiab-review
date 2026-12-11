/* ═══════════════════════════════════════════════════════
   SBAC FIAB REVIEW · Make and Support Inferences (Literary)
   script.js — engine copied from the SBAC Place Value FIAB
   Review (forms, attempt locks, resume, read lock, soak
   timer, teacher review mode, skill report, sheet submit),
   with the passage layer copied from R.A.D. Online Quiz 1
   (per-paragraph read-aloud side panel), plus two things
   neither site had:
     • a PASSAGE SCREEN — the whole story before its items
     • type:"ebsr"  — Part A + Part B on one screen, each
                      part scored and tagged on its own,
                      exactly the way grid rows score on
                      the Place Value FIAB
   (no type) = 4-choice multiple choice, unchanged
   PIN: 9377 (Teacher override)
═══════════════════════════════════════════════════════ */

/* ── CONFIG ─────────────────────────────────────────── */
const REVIEW_OPEN   = true;   // false = students locked out; only Teacher Access works. Set true to open.
const SHARE_MODE    = !!window.SHARE_MODE;   // set by share.js — a visitor's link, never a student's
// A refresh opens at the top of the page (Marcos 12/10, a picture of a refreshed cover cut off at the top: "when i refresh,
// why is it starting there … im referring to the spot on the page"; 12/11 "Yes, all 38"). Chrome otherwise puts a
// refreshed page back near where it was scrolled.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
/* The Teacher screen (see promptTeacherReview): the PIN holds in this tab; a Try-it link is ?share=…&teach=<form> */
const TEACHER_KEY      = 'ilfiab_teacher';        // sessionStorage: '1' = the Teacher PIN was given in this tab
const TEACHER_PICK_KEY = 'ilfiab_teacher_pick';   // sessionStorage: the last form picked
const TEACH_FORMS      = ['A', 'B', 'C'];
const TEACH = (() => {
  const f = new URLSearchParams(location.search).get('teach') || '';
  return SHARE_MODE && TEACH_FORMS.includes(f) ? f : null;
})();
function teacherUnlocked() { try { return sessionStorage.getItem(TEACHER_KEY) === '1'; } catch (e) { return false; } }
function formLabel(form) { return 'Form ' + (form || '?'); }   // a form's name (the Teacher screen and its answer key)
const INSTRUCT_SECS = 15;
const PASSAGE_SECS  = 60;     // story screen lock — a 600-word story needs longer than a math item
const READ_SECS     = 15;     // 3s longer than the math FIAB: these choices are whole sentences
const NEXT_SECS     = 8;
const STORAGE_KEY   = 'ilfiab_session_v1';
const SCORES_KEY    = 'ilfiab_scores_v1';
const ILFIAB_SESSION_ID_KEY = 'ilfiab_session_id_v1';
let SESSION_ID = (() => {   // `let`: a resumed try takes back its own number (12/1)
  let id = localStorage.getItem(ILFIAB_SESSION_ID_KEY);
  if (!id) { id = 'IL-' + Math.random().toString(36).slice(2, 9).toUpperCase(); localStorage.setItem(ILFIAB_SESSION_ID_KEY, id); }
  return id;
})();

/* A TRY SAVED BEFORE THE QUESTIONS OR STORIES CHANGED STARTS OVER (Marcos 11/18: "Yes, start over"). A save keeps its own
   copy of the questions, but the stories always come from the site, so an old try would show an old question beside a
   new story (an old name in the question, a new name in the story). Each form's fingerprint is taken once, as the page
   loads, and stamped on every save; checkResume drops a save with no stamp or a different one -- the same as the
   teacher's Discard, so the student just picks the form again. Saved scores and the sheet's rows are not touched. */
/* QUESTION 10, TAP A SENTENCE (Mr. O 11/18, "go with all recommended fixes"; the real FIAB's item 10 is a hot-text
   two-part question: Part A a list of statements with no letters, Part B "click the sentence" inside the re-shown
   paragraphs). The data keeps those paragraphs' sentences (partB.paras); every sentence is a choice, in story order.
   Made once, before anything reads the forms (the fingerprint below, the bank). */
Object.keys(window).filter(k => /^FORM_[A-Z]$/.test(k)).forEach(k => (window[k].items || []).forEach(it => {
  if (it.hot && it.partB && Array.isArray(it.partB.paras) && !it.partB.choices) it.partB.choices = it.partB.paras.flat();
}));
function hotParaHTML(sentences) {
  return (sentences || []).map(t =>
    `<span class="ht-sent" data-answer="${esc(t)}" role="radio" aria-checked="false" tabindex="0">${esc(t)}</span>`).join(' ');
}

function formFingerprint(form) {
  const d = window['FORM_' + form];
  if (!d) return '';
  const s = JSON.stringify([d.passages, d.items]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16);
}
const FORM_SIGS = Object.fromEntries(Object.keys(window).filter(k => /^FORM_[A-Z]$/.test(k))
  .map(k => [k.slice(5), formFingerprint(k.slice(5))]));
function saveIsCurrent(raw) {
  try { const s = JSON.parse(raw); return !!(s && FORM_SIGS[s.currentForm] && s.dataSig === FORM_SIGS[s.currentForm]); }
  catch (e) { return false; }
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

function submitScorePartial() {
  const pts = bankPoints(app.currentBank);
  const pct = pts ? Math.round((app.score / pts) * 100) : 0;
  fetch(SHEET_URL, {
    method: 'POST', mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action:    'submit',
      game:      'ilfiab' + (app.currentForm || '?').toLowerCase() + '-review',
      sessionId: SESSION_ID + '-' + (app.currentForm || 'x') + '-A' + (app.currentAttemptNum || 1),
      name:      app.studentName || 'Unknown',
      form:      'Form ' + (app.currentForm || '?'),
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
      game:      'ilfiab' + (app.currentForm || '?').toLowerCase() + '-review',
      sessionId: SESSION_ID + '-' + (app.currentForm || 'x') + '-A' + (app.currentAttemptNum || 1),
      name:      app.studentName || 'Unknown',
      form:      'Form ' + (app.currentForm || '?'),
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
function cue(raw) { return esc(raw).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'); }
function plainCue(raw) { return String(raw == null ? '' : raw).replace(/\*\*([^*]+)\*\*/g, '$1'); }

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
    .replace(/\b(Part [AB]) (?!asks\b|and\b)(?=[A-Za-z])/g, '$1, ')   // not "Part A asks…" / "Part A and Part B"
    .replace(/ {2,}/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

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

// A shuffled copy (11/20). [].sort(() => Math.random() - 0.5) is not fair, and the spots it favors change with the
// browser version: in Chrome 157 the first of 4 choices landed in spots 1-4 33% / 33% / 22% / 13% of the time.
// The Fisher-Yates shuffle() above gives every spot 25%.
function shuffledCopy(arr) {
  const out = [...arr];
  shuffle(out);
  return out;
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
  const counts = { A: 0, B: 0, C: 0 };
  scores.filter(s => s.name === name && s.done).forEach(s => {
    if (counts[s.form] !== undefined) counts[s.form]++;
  });
  return counts;
}

/* This student's best finished try at a form on this device, or null (the menu shows it: Marcos 12/3) */
function bestScore(name, form) {
  const scores = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
  return scores.filter(s => s.name === name && s.form === form && s.done && s.total > 0)
    .reduce((best, s) => (!best || s.score / s.total > best.score / best.total ? s : best), null);
}

function allFormsCompletedOnce(name) {
  const a = getFormAttempts(name);
  return a.A >= 1 && a.B >= 1 && a.C >= 1;
}

function applyFormLocks(name) {
  const attempts = getFormAttempts(name);
  const allDone1 = allFormsCompletedOnce(name);

  ['A', 'B', 'C'].forEach(form => {
    const btn = document.getElementById(`btn-form-${form}`);
    if (!btn) return;
    const done = attempts[form];
    const sub  = btn.querySelector('.form-btn-sub');
    const best = bestScore(name, form);
    const got  = best ? `Best: ${best.score} of ${best.total}` : '';

    if (done === 0) {
      btn.classList.remove('locked');
      sub.textContent = '3 stories · 10 questions';
    } else if (done === 1 && !allDone1) {
      btn.classList.add('locked');
      sub.textContent = `✅ ${got || 'Done'} · finish other forms to retry`;
    } else if (done === 1 && allDone1) {
      btn.classList.remove('locked');
      sub.textContent = got ? `🔁 ${got} · Attempt 2 available` : '🔁 Attempt 2 available';
    } else {
      btn.classList.add('locked');
      sub.textContent = `🔒 ${got ? got + ' · ' : ''}2/2 attempts used`;
    }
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
    const at = passage.paragraphs.findIndex(t => re.test(t));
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

function storyNoteHTML(passage) {
  if (!passage.note) return '';
  return `<p class="story-note"><em>${esc(passage.note)}</em></p>`;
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
      ${storyNoteHTML(passage)}
      ${storyParagraphsHTML(passage)}
      ${storyFootnotesHTML(passage)}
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
const FORM_LABEL_COLORS = { A: 'blue', B: 'purple', C: 'green' };
function syncFormLabel(screenId) {
  if (!window.FormLabel) return;
  const f = app.currentForm;
  if (!f || !['passage-screen', 'quiz-screen', 'end-screen'].includes(screenId)) return FormLabel.hide();
  FormLabel.show('📖 Form ' + f, FORM_LABEL_COLORS[f] || 'slate');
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
    if (!REVIEW_OPEN && !SHARE_MODE) return;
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
      applyFormLocks(displayName);
      this.checkResume();
    }
  },

  /* ── ATTEMPT START ── */
  attemptStart(form) {
    if (!this.studentName) return;
    const attempts = getFormAttempts(this.studentName);
    const done     = attempts[form];
    const allDone1 = allFormsCompletedOnce(this.studentName);
    const name1    = getFirstName(this.studentName);

    if (done === 0) {
      this.startSession(form);
    } else if (done === 1 && !allDone1) {
      alert(`⚠️ ${name1}, you need to finish all three forms before you can retry Form ${form}. Complete the remaining forms first!`);
    } else if (done === 1 && allDone1) {
      this.startSession(form);
    } else if (done >= 2 && !unlockedForms.has(form)) {
      this.showPinModal(
        `🔓 Unlock Form ${form}`,
        `${name1} has already used both attempts for Form ${form}. Enter Teacher PIN to allow an extra retry.`,
        () => { unlockedForms.add(form); this.startSession(form); }
      );
    } else {
      this.startSession(form);
    }
  },

  /* ── TEACHER SCREEN (Marcos 11/8: "update the sbac reviews" — the Teacher screen of 10/28) ──
     Teacher Access → the Teacher PIN in the page → pick a form → 👀 Try it as a student or ✅ Answer key.
     The PIN holds in this tab until ✕ Exit teacher. Nothing on the Teacher screen is saved or sent, and a
     student's saved place on this computer is never touched (the old Teacher Access erased it). No Slide Mode:
     a review has no lesson to put on the board, only scored questions (Marcos 10/30: Slide Mode is the teaching only). */
  promptTeacherReview() {
    if (teacherUnlocked()) { this.openTeacher(); return; }
    this.showPinModal('🧑‍🏫 Teacher', 'Enter the Teacher PIN.', () => {
      try { sessionStorage.setItem(TEACHER_KEY, '1'); } catch (e) {}
      this.openTeacher();
    });
  },

  _teacherPick() {
    let p = null;
    try { p = sessionStorage.getItem(TEACHER_PICK_KEY); } catch (e) {}
    return TEACH_FORMS.includes(p) ? p : TEACH_FORMS[0];
  },

  openTeacher() {
    stopActiveSpeech();
    this._renderTeacher(this._teacherPick());
    this.show('teacher-screen');
  },

  teacherPick(form) { this._renderTeacher(form); },

  _renderTeacher(form) {
    try { sessionStorage.setItem(TEACHER_PICK_KEY, form); } catch (e) {}
    document.getElementById('t-forms').innerHTML = TEACH_FORMS.map(f =>
      `<button type="button" class="t-pick${f === form ? ' on' : ''}" aria-pressed="${f === form}" data-id="${f}" onclick="app.teacherPick('${f}')">${formLabel(f)}</button>`).join('');
    const data = window['FORM_' + form];
    document.getElementById('t-picked').textContent = `${formLabel(form)} · ${data.passages.length} stories · ${data.items.length} questions`;
  },

  /* 👀 Try it as a student: the guest view (share.js — nothing reaches the sheet, its own storage), started on this form */
  teacherTry() {
    location.href = `${location.pathname}${window.SHARE_LINK}&teach=${this._teacherPick()}`;
  },

  /* ✅ Answer key: each story's title, then its questions in the form's own order (a student gets them mixed inside
     the story), the right answer marked ✅ — Part A and Part B, every one of a choose-two, the sentences to click —
     and why */
  teacherKey() {
    const form = this._teacherPick();
    const data = window['FORM_' + form];
    const n = data.items.length;
    let k = 0;
    document.getElementById('key-title').textContent = `✅ Answer key · ${formLabel(form)}`;
    document.getElementById('key-body').innerHTML =
      `<div class="key-print-head"><h1>SBAC Practice: Inferences (Literary) Answer Key — ${formLabel(form)}</h1>` +
      `<p>${data.passages.length} stories · ${n} questions · the right answer is marked ✅</p></div>` +
      data.passages.map((P, p) => `<h2 class="key-story">📖 Story ${p + 1} of ${data.passages.length}: ${esc(P.title)}</h2>` +
        data.items.filter(q => q.p === p).map(q =>
          `<div class="key-q"><p class="key-where">${q.id} · Question ${++k} of ${n}</p>${this._keyItemHTML(q)}</div>`).join('')).join('');
    this.show('key-screen');
  },

  _keyItemHTML(q) {
    const why = t => t ? `<div class="key-why"><strong>Why:</strong> ${esc(t)}</div>` : '';
    const list = (choices, right) => `<ul class="key-choices">${choices.map(c =>
      `<li class="${right.includes(c) ? 'key-right' : ''}">${esc(c)}${right.includes(c) ? ' ✅' : ''}</li>`).join('')}</ul>`;
    if (q.type === 'ebsr') {
      return `<p class="key-ask">${cue(q.partA.q)}</p>${list(q.partA.choices, [q.partA.answer])}${why(q.partA.explanation)}` +
        `<p class="key-ask">${cue(q.partB.q)}</p>${list(q.partB.choices, [q.partB.answer])}${why(q.partB.explanation)}`;
    }
    if (q.type === 'cr') {   // the written answer: the teacher grades it — the tip the student sees, a strong answer, the checklist
      return `<p class="key-ask">${cue(q.q)}</p><p class="key-note">${esc(q.guidance)}</p>` +
        `<div class="key-why"><strong>A strong answer:</strong> ${esc(q.model)}</div>` +
        (q.checklist ? `<ul class="key-check">${q.checklist.map(c => `<li>☐ ${esc(c)}</li>`).join('')}</ul>` : '');
    }
    const excerpt = q.excerpt ? `<blockquote class="key-excerpt">${q.excerpt.map(t => `<p>${esc(t)}</p>`).join('')}</blockquote>` : '';
    return `<p class="key-ask">${cue(q.q)}</p>${excerpt}${list(q.choices, q.answers || [q.answer])}${why(q.explanation)}`;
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
    document.getElementById('teach-what').textContent = `${formLabel(TEACH)} · SBAC Practice: Inferences (Literary)`;
    document.getElementById('teach-ready').classList.remove('hidden');
  },

  teachStart() {
    document.getElementById('teach-ready').classList.add('hidden');
    this.startSession(TEACH);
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

  /* ── START SESSION ── */
  startSession(form) {
    this.events = []; this.startedAt = new Date().toISOString();
    this.finishedAt = '';
    // Confetti from a previous perfect score keeps animating unless it is
    // stopped here. Home and Try Again both stop it, but "Review Another
    // Form" and a resume do not go through either, so a 0% end screen can
    // end up under someone else's confetti.
    stopConfetti();
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ILFIAB_SESSION_ID_KEY);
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
    // Fixed up front so the progress row and the final row share one
    // sessionId — the Apps Script then overwrites the progress row
    // instead of leaving it behind as a second row.
    this.currentAttemptNum = reviewMode ? 1 :
      JSON.parse(localStorage.getItem(SCORES_KEY) || '[]')
        .filter(s => s.name === this.studentName && s.form === form && s.done).length + 1;

    const formData = window['FORM_' + form];
    this.currentPassages = formData.passages;

    // Each student's own order (asked 11/18: "rotate the order of the passages, keep the order for each set of
    // passage questions, but rotate the answer choices per question"): the stories rotate (1-2-3, 2-3-1 or
    // 3-1-2), each story's questions stay in the real test's order, and every question's choices are mixed.
    // Items never leave their own story, so the story panel never flips between stories. The whole bank is
    // saved with the student's place (and spot-sync copies it to the sheet), so a resume, on any computer,
    // brings back the same order. Teacher Review Mode keeps the book order.
    const shuffleChoices = q => {
      if (q.type === 'ebsr') {
        return { ...q,
          partA: { ...q.partA, choices: shuffledCopy(q.partA.choices) },
          partB: q.hot ? { ...q.partB, choices: [...q.partB.choices] }   // tap-a-sentence: the story's order
            : { ...q.partB, choices: shuffledCopy(q.partB.choices) } };
      }
      return { ...q, choices: shuffledCopy(q.choices) };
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

    logEvent('start');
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
        <p class="passage-source">${esc(passage.source)}${passage.genre ? ' · ' + esc(passage.genre) : ''}</p>
      </div>
      ${storyNoteHTML(passage)}
      <div class="passage-text">${storyParagraphsHTML(passage)}</div>
      ${storyFootnotesHTML(passage)}`;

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
          `Form ${data.currentForm} — Q${data.currentIndex + 1} of ${data.currentBank.length}`;
        if (formSelect) formSelect.classList.add('hidden');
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
    if (!saved) return;
    this.studentName    = saved.studentName;
    this.currentForm    = saved.currentForm;
    this.currentBank    = saved.currentBank;
    this.currentPassages = window['FORM_' + saved.currentForm].passages;
    this.currentIndex   = saved.currentIndex;
    this.questionLocked = false;
    // Re-show the story screen on resume — a student coming back
    // cold needs the story again, and the gate makes that free.
    this.shownPassage   = -1;
    this.score          = saved.score;
    this.streak         = saved.streak || 0;
    this.missedQuestions = saved.missedQuestions || [];
    this.timerSeconds   = saved.timerSeconds || 0;
    this.currentAttemptNum = saved.currentAttemptNum || 1;
    this.events = saved.events || [];
    this.startedAt = saved.startedAt || new Date().toISOString();
    // 12/1 (Marcos: a try listed twice, both "still going" → "fix the 10 sites"): the page forgets the try's
    // number when a part starts, so a reopened page made a new one and the resumed try's saves landed on a NEW
    // sheet row. Take the try's own number back (and keep it, so a reload in the middle still knows it).
    if (saved.sessionId) { SESSION_ID = saved.sessionId; localStorage.setItem(ILFIAB_SESSION_ID_KEY, SESSION_ID); }
    logEvent('resume');
    this.startTimer();
    this._enterQuestion();
  },

  saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      sessionId:       SESSION_ID,   // 12/1: the try's own number, so a resume keeps it (one row on the sheet)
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
      dataSig: FORM_SIGS[this.currentForm] || ''   // the form's words when this try was saved (checkResume)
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

    // Question text — for an EBSR this is the two-part instruction,
    // because each part carries its own question inside its block.
    const qtEl = document.getElementById('question-text');
    qtEl.innerHTML = q.type === 'ebsr'
      ? 'This question has two parts. Answer <strong>Part A</strong> and <strong>Part B</strong>.'
      : cue(q.q);

    // Re-shown excerpt, when the item has one
    const exEl = document.getElementById('excerpt-box');
    if (q.excerpt && q.excerpt.length) {
      exEl.classList.remove('hidden');
      exEl.innerHTML = `
        <div class="excerpt-label">📄 From the story</div>
        ${q.excerpt.map((t, i) =>
          `<p class="excerpt-para">
             <button class="speak-btn para-speak-btn" onclick="speakParagraph(this)" title="Read this part aloud">🔊</button>
             <span class="para-text">${q.hot ? hotParaHTML(q.partB.paras[i]) : esc(t)}</span>
           </p>`
        ).join('')}`;
      exEl.classList.toggle('ht-excerpt', !!q.hot);
    } else {
      exEl.classList.remove('ht-excerpt');
      exEl.classList.add('hidden');
      exEl.innerHTML = '';
    }

    // Reset feedback / buttons
    const fb = document.getElementById('feedback');
    fb.className = 'feedback-box';
    fb.style.display = 'none';
    fb.textContent = '';

    document.getElementById('confirm-btn').classList.add('hidden');
    document.getElementById('next-btn').classList.add('hidden');
    document.getElementById('next-timer-bar').classList.add('hidden');

    // Build the answer area — plain MC or a two-part EBSR
    this.selectedAnswer = null;
    this.ebsrSelections = null;
    this.questionLocked = false;
    const wrap = document.getElementById('answers');
    wrap.innerHTML = '';
    wrap.className = 'options-grid';

    if (q.type === 'ebsr') this._renderEbsr(q, wrap);
    else                   this._renderChoices(q, wrap, q.choices, null, q.longChoices);

    submitScorePartial();   // 📍 Right Now: a row at every question (Marcos 11/18), not every 5th
    this.saveProgress();
    this.startReadTimer();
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
      btn.innerHTML = noLetters ? `<span class="choice-text">${esc(text)}</span>`   // a statement to click, no letter (question 10)
        : `<strong>${['A','B','C','D'][i]}.</strong>&nbsp;<span class="choice-text">${esc(text)}</span>`;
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
     evidence still earns the point they earned. */
  _renderEbsr(q, wrap) {
    this.ebsrSelections = { A: null, B: null };
    wrap.className = 'options-grid ebsr-item';

    [['A', q.partA], ['B', q.partB]].forEach(([part, data]) => {
      const block = document.createElement('div');
      block.className = 'ebsr-part';

      const label = document.createElement('div');
      label.className = 'ebsr-label part-' + part;
      label.textContent = 'Part ' + part;
      block.appendChild(label);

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

      const choiceWrap = document.createElement('div');
      choiceWrap.className = 'ebsr-choices';
      if (!(q.hot && part === 'B')) this._renderChoices(q, choiceWrap, data.choices, part, data.longChoices, q.hot && part === 'A');
      block.appendChild(choiceWrap);

      wrap.appendChild(block);
    });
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

    let correct, correctAnswerStr;
    let pointsEarned = 0, partsRight = 0, partsTotal = 1;

    if (q.type === 'ebsr') {
      if (!this.ebsrSelections || !this.ebsrSelections.A || !this.ebsrSelections.B) {
        // question 10 (11/18): Part B has no list — say where its answer is
        this._warn(q.hot && this.ebsrSelections && this.ebsrSelections.A && !this.ebsrSelections.B
          ? '⚠️ For Part B, tap one sentence in the paragraphs above.'
          : '⚠️ Answer both Part A and Part B before you confirm.');
        return;
      }
      partsTotal = 2;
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
          explanation: data.explanation || ''
        });
      });
      correctAnswerStr = `Part A — ${q.partA.answer}  ·  Part B — ${q.partB.answer}`;
    } else {
      if (!this.selectedAnswer) return;
      correct = this.selectedAnswer === q.answer;
      correctAnswerStr = q.answer;
      pointsEarned = correct ? 1 : 0;
      if (!correct) {
        this.missedQuestions.push({
          id: q.id, q: q.q, skill: skillFor(q, 0),
          yourAnswer: this.selectedAnswer, correct: correctAnswerStr,
          explanation: q.explanation || ''
        });
      }
    }

    this.questionLocked = true;
    this.score += pointsEarned;
    logAnswers(q, this.missedQuestions.slice(missBefore));   // 📍 Right Now: a box per scored part
    this.streak = correct ? this.streak + 1 : 0;

    // Freeze the item and mark it up
    answerControls().forEach(el => { el.disabled = true; });

    if (q.type === 'ebsr') {
      [['A', q.partA], ['B', q.partB]].forEach(([part, data]) => {
        document.querySelectorAll(`.answer-btn[data-part="${part}"]`).forEach(btn => {
          if (btn.dataset.answer === data.answer)                     btn.classList.add('correct');
          else if (btn.dataset.answer === this.ebsrSelections[part])   btn.classList.add('incorrect');
        });
      });
      // question 10: the key sentence green, a wrong tapped sentence red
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

    const partial = q.type === 'ebsr' && partsRight === 1;
    const fb = document.getElementById('feedback');
    fb.className = 'feedback-box ' + (correct ? 'correct' : partial ? 'partial' : 'incorrect');
    fb.style.display = 'block';

    if (q.type === 'ebsr') {
      const head = correct
        ? `✅ <strong>Correct!</strong> You got both parts right.`
        : partial
          ? `⚠️ <strong>1 of 2 parts right.</strong> You earned 1 point. Check the part marked in red.`
          : `❌ <strong>Not quite.</strong> Neither part was right.`;
      fb.innerHTML = `${head}<br>
        <strong>Part A</strong> — ${esc(q.partA.answer)}<br>${esc(q.partA.explanation)}<br><br>
        <strong>Part B</strong> — ${esc(q.partB.answer)}<br>${esc(q.partB.explanation)}`;
    } else if (correct) {
      fb.innerHTML = `✅ <strong>Correct!</strong><br>${esc(q.explanation)}`;
    } else {
      fb.innerHTML = `❌ <strong>Not quite.</strong> The correct answer is:<br><strong>${esc(correctAnswerStr)}</strong><br>${esc(q.explanation)}`;
    }

    // Feedback read-aloud button
    const fbSpeakBtn = document.createElement('button');
    fbSpeakBtn.className = 'speak-btn';
    fbSpeakBtn.style.cssText = 'float:left;margin:0 10px 4px 0;';
    fbSpeakBtn.textContent = '🔊';
    const fbBody = document.createElement('div');
    fbBody.className = 'fb-body';
    fbBody.innerHTML = fb.innerHTML;
    fb.innerHTML = '';
    fb.appendChild(fbSpeakBtn);
    fb.appendChild(fbBody);
    fbSpeakBtn.onclick = () => speakSpans(fbSpeakBtn, fbBody, READ_RATE);

    document.getElementById('confirm-btn').classList.add('hidden');
    document.getElementById('score-text').textContent = `${getFirstName(this.studentName)} · ${this.score}`;
    this._renderStreak();
    this.saveProgress();
    this.startNextTimer();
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
    localStorage.removeItem(ILFIAB_SESSION_ID_KEY);

    const total = bankPoints(this.currentBank);
    const pct   = Math.round((this.score / total) * 100);
    const date  = new Date();

    const scores   = JSON.parse(localStorage.getItem(SCORES_KEY) || '[]');
    const attemptNum = this.currentAttemptNum || 1;

    if (!reviewMode && !SHARE_MODE) {   // a visitor's score is never saved, so no attempt lock ever starts
      scores.push({
        name:    this.studentName,
        form:    this.currentForm,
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

    document.getElementById('final-score-sub').textContent = SHARE_MODE
      ? `Form ${this.currentForm} · Guest view — this score was not saved`
      : `Form ${this.currentForm} · Attempt ${attemptNum} · ${this.studentName}`;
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
            <div>Your answer: <span style="color:var(--danger);">${esc(m.yourAnswer)}</span></div>
            <div>✅ Correct: <strong style="color:var(--correct);">${esc(m.correct)}</strong></div>
            ${m.explanation ? `<div style="margin-top:5px;font-size:0.85rem;color:#555;font-style:italic;">💡 ${esc(m.explanation)}</div>` : ''}
          </div>`
        ).join('');
    } else {
      missedSec.classList.add('hidden');
    }

    if (pct >= 70) startConfetti(pct);

    if (!reviewMode && !SHARE_MODE && allFormsCompletedOnce(this.studentName)) {
      setTimeout(() => this.showScores(true), 3000);
    }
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

    const forms = ['A', 'B', 'C'];

    const summaryCards = forms.map(form => {
      const best = all.filter(s => s.form === form && s.done)
        .reduce((b, r) => (!b || r.pct > b.pct) ? r : b, null);
      if (!best) {
        return `<div class="sb-summary-card">
          <div class="sb-summary-label">Form ${form}</div>
          <div class="sb-summary-grade" style="color:#ccc;">—</div>
          <div class="sb-summary-score" style="color:#aaa;">Not yet completed</div>
        </div>`;
      }
      const grade = letterGrade(best.pct);
      const gc = best.pct>=90?'#27ae60':best.pct>=80?'#2980b9':best.pct>=70?'#f39c12':best.pct>=60?'#e67e22':'#e74c3c';
      return `<div class="sb-summary-card">
        <div class="sb-summary-label">Form ${form}</div>
        <div class="sb-summary-grade" style="color:${gc};">${grade}</div>
        <div class="sb-summary-score">${best.score}/${best.total} · ${best.pct}%</div>
        <div class="sb-summary-attempt">Best of ${all.filter(s=>s.form===form&&s.done).length} attempt(s)</div>
      </div>`;
    }).join('');

    const details = forms.map(form => {
      const rows = all.filter(s => s.form === form && s.done);
      if (!rows.length) return '';
      const att1 = rows.filter(r => (r.attempt||1) === 1);
      const att2 = rows.filter(r => (r.attempt||1) >= 2);

      const buildTable = (attempts, label, headerColor) => {
        if (!attempts.length) return '';
        return `<div style="margin-bottom:14px;">
          <div style="display:inline-block;background:${headerColor};color:white;
                      font-size:0.72rem;font-weight:bold;letter-spacing:1px;
                      text-transform:uppercase;border-radius:6px;padding:3px 10px;
                      margin-bottom:6px;">${label}</div>
          <table class="scoreboard-table">
            <thead><tr><th>Score</th><th>%</th><th>Grade</th><th>Time</th><th>Date</th></tr></thead>
            <tbody>${attempts.map(r => {
              const grade = letterGrade(r.pct);
              const cls   = r.pct>=90?'score-good':r.pct>=70?'score-ok':'score-bad';
              return `<tr>
                <td>${r.score}/${r.total}</td>
                <td class="${cls}">${r.pct}%</td>
                <td class="${cls}" style="font-weight:800;">${grade}</td>
                <td>${r.time||'—'}</td>
                <td>${r.date}</td>
              </tr>`;
            }).join('')}</tbody>
          </table>
        </div>`;
      };

      return `<h3 style="color:var(--primary);margin:22px 0 8px;border-bottom:2px solid #e0e0e0;padding-bottom:6px;">Form ${form}</h3>
        ${buildTable(att1,'Attempt 1','#d35400')}
        ${buildTable(att2,'Attempt 2','#f39c12')}`;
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
    const rows = ['A','B','C'].flatMap(form =>
      all.filter(s => s.form === form).map(r => {
        const cc  = r.pct >= 80 ? 'good' : r.pct >= 60 ? 'ok' : 'bad';
        const att = r.attempt || 1;
        const attStyle = att === 1
          ? 'background:#d35400;color:white;padding:2px 7px;border-radius:4px;font-size:0.8em;'
          : 'background:#f39c12;color:#5a3000;padding:2px 7px;border-radius:4px;font-size:0.8em;';
        return `<tr>
          <td>${r.name||'—'}</td>
          <td>Form ${r.form}</td>
          <td><span style="${attStyle}">Attempt ${att}</span></td>
          <td>${r.score}/${r.total}</td>
          <td class="${cc}">${r.pct}%</td>
          <td>${r.time||'—'}</td>
          <td>${r.date}</td>
        </tr>`;
      })
    ).join('');
    const html = `<html><head><title>Inferences (Literary) FIAB Review Scores</title>
      <style>body{font-family:Arial;padding:20px;}h2{color:#6b21a8;}
      table{width:100%;border-collapse:collapse;margin-top:12px;}
      th,td{border:1px solid #ccc;padding:8px 12px;text-align:center;}
      th{background:#6b21a8;color:white;}
      .good{color:green;font-weight:bold;}.ok{color:orange;font-weight:bold;}.bad{color:red;font-weight:bold;}</style>
      </head><body>
      <h2>🔍 SBAC Practice — Make &amp; Support Inferences (Literary) — Score Report</h2>
      <p>Printed: ${new Date().toLocaleString()}</p>
      <table><tr><th>Name</th><th>Form</th><th>Attempt</th><th>Score</th><th>%</th><th>Time</th><th>Date</th></tr>${rows}</table>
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
app.init();
if (TEACH) app._teachReady();                                              // a Try-it link from the Teacher screen
else if (location.hash === '#teacher' && teacherUnlocked()) app.openTeacher();   // ← Teacher screen from a Try-it run

/* ── CLOSED-TO-STUDENTS LOCK ────────────────────────── */
(function applyReviewLock() {
  if (REVIEW_OPEN || SHARE_MODE) return;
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
  usable: s => Array.isArray(s.currentBank) && s.currentBank.length > 0,
  // finished parts follow the student too (Marcos 11/12: "Make finished parts and unlocks follow kids across computers next?" → "Yes, build it")
  records: [{ key: SCORES_KEY }],
  refresh: name => applyFormLocks(name)
});

/* the teacher/admin guest link (share.js, Marcos 11/13): its 🧑‍🏫 Teacher / admin guest button opens the Teacher screen, no PIN */
if (window.SHARE_TEACHER) window.SHARE_OPEN_TEACHER = () => app.openTeacher();
