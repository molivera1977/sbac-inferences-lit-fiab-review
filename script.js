/* ═══════════════════════════════════════════════════════
   SBAC PRACTICE · MAKE AND SUPPORT INFERENCES (LITERARY) · Grade 4 FIAB · script.js
   Mr. O's own class, on his newest reading engine (12/13): SBAC Practice: Read Informational Texts — the roster sign-in,
   his class sheet, 📍 Right Now rows, spot-sync, the story screen and the story beside every question, the lesson cards,
   the Teacher screen, the paper test, the guest links. The story heads (genre line, note, footnote) and question 10's
   sentences to click come from this site's November version.
     Step 1  WARM UP   form W  2 takes (try 1 → take 1, try 2 → take 2, then they alternate); lesson cards before each
                               story on the first try; a 💡 reminder on every question, open and read by itself;
                               unlimited; 70% (12 of 16 points) opens the Practice
     Step 2  PRACTICE  form R  2 takes, the same way; "💡 Show the hint" on every question; unlimited; 70% opens Test A
     Step 3  TEST A    form A  one try, then locked
     Step 4  TEST B    form B  one try, after Test A
     A retake of a test needs the Teacher PIN: the SAME form again with a NEW session id; the sheet's form column says
     "Test A — Retake" / "Test B — Retake". Tests are taken at school only (school-clock.js).
   The questions: data/il2_w.js … il2_b.js, il2_skills.js, il2_cards.js, made from the approved drafts by the site's private
   build step (tools/, never published). 3 stories × their questions, the real FIAB's map: story 1 → 1–4, 2 → 5–7,
   3 → 8–10. (data/form_a.js, form_b.js, form_c.js and skills.js are September's: the Teacher Dashboard still reads them.
   This page never does.)
     type 'mc'       4 choices                                                       questions 1, 6, 7, 8
                     question 1's are 1–3 lines of the story (" / " = a new line, a pause for the voice);
                     question 7 shows the paragraph it asks about (box)
     type 'ebsr'     Part A + Part B on one screen, each part its own point           questions 2, 3, 4, 5, 9, 10
                     question 3's Part A shows the sentence it asks about (quote)
     hot: true       question 10: Part A's statements have no letters; Part B is 4 sentences to click INSIDE the story's
                     own paragraphs                                                   → 4 + 6 × 2 = 16 points
   FEEDBACK AFTER EVERY QUESTION: ✅ / ❌, the right choice marked, the Why for the choice picked, one short line at a
   time, read aloud by itself — in every part; on the tests too (TEST_FEEDBACK = 'why', his 11/21 call).
   Each student's own order, the same on any computer: the stories rotate and the choices are mixed by a fair shuffle
   worked out from the student's name and the set — never Math.random, never a sort. Question 10's sentences stay in the
   story's order (IN_ORDER). A pick is kept as the choice's place in the DATA (0, 1, 2 …), never the letter on the
   student's screen.
   Game keys ilw-warmup (Warm Up) / ilr-review (Practice) / ila-test (Test A) / ilb-test (Test B), storage prefix il2_,
   session ids IL-…
   PIN: 9377 (Teacher override)
═══════════════════════════════════════════════════════ */

/* ── CONFIG ─────────────────────────────────────────── */
// Each part opens on its own. false = students locked out of that part; Teacher Access and the guest links still open
// it. Set true to open.
const SHARE_MODE    = !!window.SHARE_MODE;   // set by share.js — a visitor's link, never a student's
// A refresh opens at the top of the page (Marcos 12/10, a picture of a refreshed cover cut off at the top: "when i refresh,
// why is it starting there … im referring to the spot on the page"; 12/11 "Yes, all 38"). Chrome otherwise puts a
// refreshed page back near where it was scrolled.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const WARM_UP_OPEN  = true;    // Step 1 · Warm Up — the lesson cards and the reminders read themselves aloud
const REVIEW_OPEN   = true;    // Step 2 · Practice — the hint is behind a button
const TEST_A_OPEN   = true;    // Step 3 · Test A — one try, a retake needs the PIN; at school only
const TEST_B_OPEN   = true;    // Step 4 · Test B — the same, after Test A
// THE GATES (70% = PASS_PCT of the points; the best try counts):
//   Warm Up, Practice   as many times as they like
//   Practice   opens after a Warm Up with 70% or better; a student who already passed the Practice keeps it open
//   Test A     opens after a Practice with 70% or better
//   Test B     opens after Test A is finished (any score)
// The Teacher PIN lets one student past a gate. ANY_ORDER true = no gates at all.
const ANY_ORDER     = false;
const PASS_PCT      = 70;
/* WHAT A TEST SHOWS AFTER EACH ANSWER — Mr. O 11/21: "Answer and Why" (so 'why'). The Warm Up and the Practice always show
   the whole feedback. On Test A and Test B:
     'why'   ✅ / ❌, the right answer marked and named, and the Why for the pick, read aloud — the same as the Warm Up
             and the Practice
     'mark'  ✅ / ❌ and the student's own pick marked, nothing more (no right answer, no Why)
     'none'  "Your answer is saved." — nothing marked, nothing read */
const TEST_FEEDBACK = 'why';
const FORMS = ['W', 'R', 'A', 'B'];   // Warm Up · Practice · Test A · Test B
const isWarmUp = form => form === 'W';
const isReview = form => form === 'R';
const isTest   = form => form === 'A' || form === 'B';
// 💡 The Warm Up's reminder is open and reads itself; the Practice has a hint behind a button; the tests have neither
const hintWord = form => (isWarmUp(form) ? 'Reminder' : isReview(form) ? 'Hint' : '');
const feedbackKind = form => (isTest(form) ? TEST_FEEDBACK : 'why');
const FORM_NAMES = { W: 'Warm Up', R: 'Practice', A: 'Test A', B: 'Test B' };
const testFlag = form => (form === 'A' ? TEST_A_OPEN : form === 'B' ? TEST_B_OPEN : false);
function formOpen(form) {
  return SHARE_MODE || (isWarmUp(form) ? WARM_UP_OPEN : isReview(form) ? REVIEW_OPEN : testFlag(form) && atSchoolNow());
}
const ANY_OPEN = WARM_UP_OPEN || REVIEW_OPEN || TEST_A_OPEN || TEST_B_OPEN;
/* Sheet / dashboard game key — one per part */
function gameKey(form) {
  return { W: 'ilw-warmup', R: 'ilr-review', A: 'ila-test', B: 'ilb-test' }[form];
}
// The site's name on every printout and the tab (his SBAC title rule, 11/14); the answer key's printed title
const SITE_TITLE = 'SBAC Practice: Make and Support Inferences (Literary)';
const KEY_TITLE  = 'SBAC Practice: Inferences (Literary) Answer Key';
/* The Teacher screen (see promptTeacherReview): the PIN holds in this tab; a Try-it link is ?share=…&teach=<part>.<take> */
const TEACHER_KEY      = 'il2_teacher';        // sessionStorage: '1' = the Teacher PIN was given in this tab
const TEACHER_PICK_KEY = 'il2_teacher_pick';   // sessionStorage: the last part and take picked
const TEACH = (() => {
  const m = /^([WRAB])\.(\d+)$/.exec(new URLSearchParams(location.search).get('teach') || '');
  return SHARE_MODE && m ? { form: m[1], version: Number(m[2]) } : null;
})();
function teacherUnlocked() { try { return sessionStorage.getItem(TEACHER_KEY) === '1'; } catch (e) { return false; } }
/* ── HOW IT WORKS = A SHORT VIDEO (Marcos 12/11: "Im thinking of getting rid of the directions page in exchange for a
   short video. The directions get ignored" → "i want different ones for my students and ones for guests" → "go with
   it"). howto/students.* and howto/guests.* (WebM, then MP4 for a browser without WebM) are this site's real screens in
   Ava. The first time on this device the video plays and "I'm Ready" opens when it ends (no skipping ahead); after that
   the page is skipped and ▶ Watch How It Works on the menu plays it again in a pop-up. A guest link starts fresh every
   visit (share.js), so a guest always sees the guest video first. */
const HOWTO_SEEN_KEY = 'il2_howto_seen_v1';
const HOWTO_FILES = SHARE_MODE ? 'howto/guests' : 'howto/students';
function howtoSeen() { try { return !!localStorage.getItem(HOWTO_SEEN_KEY); } catch (e) { return false; } }
function howtoSources(video) {
  if (!video || video.dataset.files === HOWTO_FILES) return;
  video.innerHTML = `<source src="${HOWTO_FILES}.webm?v=1" type="video/webm"><source src="${HOWTO_FILES}.mp4?v=1" type="video/mp4">`;
  video.dataset.files = HOWTO_FILES;
  video.load();
}
function howtoPlay(video) {
  try { video.currentTime = 0; } catch (e) { /* not loaded yet: it starts at 0 anyway */ }
  const p = video.play();
  if (p && p.catch) p.catch(() => {});   // a browser that will not start it by itself: the ▶ on the video does
}
// The guest note share.js puts on How It Works described the old written directions and read itself aloud over them;
// the guest video says what a guest needs, so the note comes off this page (taken off, it never reads itself).
document.querySelectorAll('#directions-screen .share-note').forEach(n => n.remove());
const PASSAGE_SECS  = 60;     // story screen lock — a 600-word story needs longer than a question
const READ_SECS     = 15;     // many of these choices are whole sentences
const NEXT_SECS     = 8;
const LINE_PAUSE_MS = 900;    // between the lines of a lesson card or the feedback (next-waits.js counts it as one reading)
const LISTEN_START_WAIT = 4000;   // no sound by then: this device has no voice
const STORAGE_KEY   = 'il2_session_v1';
const SCORES_KEY    = 'il2_scores_v1';
const SESSION_ID_KEY = 'il2_session_id_v1';
const newSessionId = () => 'IL-' + Math.random().toString(36).slice(2, 9).toUpperCase();
let SESSION_ID = (() => {
  let id = localStorage.getItem(SESSION_ID_KEY);
  if (!id) { id = newSessionId(); localStorage.setItem(SESSION_ID_KEY, id); }
  return id;
})();

/* THE TAKES: IL2_W_V / IL2_R_V hold the Warm Up's and the Practice's two takes (data/il2_w.js, il2_r.js); a test has one
   (IL2_A, IL2_B). takesOf(form) = the list; setOf(form, version) = one take ({ passages, items }). */
function takesOf(form) {
  const v = window['IL2_' + form + '_V'];
  return Array.isArray(v) && v.length ? v : (window['IL2_' + form] ? [window['IL2_' + form]] : []);
}
const versionCount = form => takesOf(form).length || 1;
function setOf(form, version) { const t = takesOf(form); return t[version || 0] || t[0] || { passages: [], items: [] }; }
// the drafts' name of each take (the build's): what each student's own order is worked out from, with the name
const SET_KEYS = { W: ['warmup', 'warmup-2'], R: ['review', 'review-2'], A: ['test-a'], B: ['test-b'] };
// question number + part: question 10's sentences stay where the story has them, as on the real test
const IN_ORDER = new Set(['10B']);
// choices that are the story's own words are set in the story's type
const isQuoted = (q, part) => part === 'B' || q.n === 1 || q.n === 6;
const setKeyOf = (form, version) => (SET_KEYS[form] || [])[version || 0] || `${form}${(version || 0) + 1}`;

/* A TRY SAVED BEFORE THE QUESTIONS OR STORIES CHANGED STARTS OVER (Marcos 11/18: "Yes, start over"). A save keeps its own
   copy of the questions, but the stories always come from the site, so an old try would show an old question beside a
   new story. Each take's fingerprint is taken once, as the page loads, and stamped on every save; checkResume drops a
   save with no stamp or a different one -- the same as the teacher's Discard, so the student just picks the part again. */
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

/* Which lesson cards come before a story. A card several stories need lists them, p: [0, 2], and shows once, before the one this
   student reads first — the stories rotate, and no one may reach a question before its card. */
function cardsBefore(bank, pIdx) {
  const order = (bank || []).map(q => q.p);
  const home = c => (Array.isArray(c.p) ? [...c.p].sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] : c.p);
  return (window.IL2_CARDS || []).map((c, i) => ({ ...c, i })).filter(c => home(c) === pIdx);
}

/* EACH STUDENT'S OWN ORDER, THE SAME ON ANY COMPUTER (asked 11/18: "rotate the order of the passages, keep the order for
   each set of passage questions, but rotate the answer choices per question"; worked out the way G3/G5 do it): from the
   student's name and the set, never from Math.random — so a student who signs in on another computer, or picks the part
   again, sees the same order, and nothing new has to be saved. The stories start at a different one per student
   (1-2-3, 2-3-1 or 3-1-2), each story's questions stay in the real test's order, and every question's choices are mixed
   by the engine's own Fisher–Yates shuffle (fair: every spot equally likely), fed by a seeded generator. */
const normName = name => String(name == null ? '' : name).toLowerCase().replace(/\s+/g, ' ').trim();
function hash32(s) {
  let h = 0x811c9dc5;
  for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/* A seeded generator (xorshift32): the same seed gives the same numbers in [0, 1) on every computer */
function seeded(seed) {
  let x = (seed >>> 0) || 0x9e3779b9;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const orderSeed = (name, form, version, what) => hash32(`${normName(name)}|${setKeyOf(form, version)}|${what}`);
/* One student's questions for one take: the stories rotated, each story's questions in the real order, every question's
   choices mixed (each part of a two-part question on its own) except IN_ORDER's. The same name and take give the same bank on any computer. */
function studentBank(name, form, version) {
  const data = setOf(form, version);
  const nP = data.passages.length;
  const first = nP ? hash32(`${normName(name)}|${setKeyOf(form, version)}`) % nP : 0;
  const mix = (q, part, list) => (IN_ORDER.has(q.n + part) ? [...list] : shuffledCopy(list, seeded(orderSeed(name, form, version, `${q.id}|${part}`))));
  const bank = [];
  for (let k = 0; k < nP; k += 1) {
    const p = (first + k) % nP;
    data.items.filter(q => q.p === p).forEach(q => bank.push(q.type === 'ebsr'
      ? { ...q, partA: { ...q.partA, choices: mix(q, 'A', q.partA.choices) }, partB: { ...q.partB, choices: mix(q, 'B', q.partB.choices) } }
      : { ...q, choices: mix(q, '', q.choices) }));
  }
  return bank;
}
/* A pick as it is kept: the choice's place in the DATA's list (0, 1, 2 …), never the letter on the student's screen */
function dataIndexOf(form, version, id, part, text) {
  const q = setOf(form, version).items.find(x => x.id === id);
  const d = q && (part ? q['part' + part] : q);
  return d ? d.choices.indexOf(text) : -1;
}

/* ── SHEET SUBMISSION ───────────────────────────────── */
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzv8CWv1yyi8NeH04now9UxVL4IZm5yMqqsEGMcgGdrcAOWVB-aSp5siTvSSJXIUpzFMA/exec';

let tabSwitchCount = 0;

/* One saved miss: "[ID] (Skill) question (picked: answer)". The dashboard reads the
   pick to show which wrong choice each student chose; " | " separates entries, so
   it is swapped out of the pick just in case. */
function missEntry(m) {
  // the pick's words; the same text on every student's sheet row, whatever letter it had on the screen
  const picked = m.yourAnswer == null || m.yourAnswer === '' ? '' :
    ` (picked: ${plainText(m.yourAnswer).replace(/\s*\|\s*/g, ' / ').replace(/\s+/g, ' ').trim()})`;
  return `[${m.id}] (${m.skill || 'Unsorted'}) ${plainText(m.q)}${picked}`;
}

/* What the sheet's "form" column says: Warm Up · Practice · Test A · Test B, and "— Retake" on a test taken again with the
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
      // where the student is now, for the dashboard's 📍 Right Now: the question of the student's own order (cards: true
      // while the lesson cards show); it rides at the end of this row's copy of the log only (never in app.events)
      events:         JSON.stringify([...(app.events || []), { e: 'on', q: app.currentIndex + 1, of: app.currentBank.length, ...(app.onCards ? { cards: true } : {}) }]),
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
   Everything from the data is escaped first, then its one mark is drawn: **bold** (the real test's cue words, a lesson
   card's word). The read-aloud takes the words off the page, so the voice never hears a mark. */
function rich(raw) { return esc(raw).replace(/\*\*([^*]+)\*\*/g, '<strong class="cue">$1</strong>'); }
/* A choice as the screen shows it. Question 1's are 1–3 lines of the story joined by " / " (the drafts' way of writing a new
   line): each on its own line. Every line ends with its own stop, so the voice pauses there and never says "slash". */
function choiceHTML(raw) { return String(raw).split(' / ').map(rich).join('<br>'); }
/* The words alone (the score sheet, a title in a menu): no marks */
function plainText(raw) { return String(raw == null ? '' : raw).replace(/\*\*/g, ''); }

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
    .replace(/([A-Za-z])’(?=[A-Za-z])/g, "$1'")
    .replace(/[“”‘’"*]/g, '')
    .replace(/…/g, ', ')
    .replace(/\s*[—–]\s*/g, ', ')
    // "Part A — Being confident…": the dash is not a word, so it never reaches here, and Ava said "Part A Being" as
    // "part a being" (11/16, Whisper twice); a comma keeps the letter a letter
    .replace(/\b(Part [AB]) (?!asks\b|and\b|is\b|answer\b)(?=[A-Za-z])/g, '$1, ')   // not "Part A asks…" / "Part A and Part B" / the Whys' "Part B is your Detail" · "your Part A answer"
    .replace(/ {2,}/g, ', ')
    .replace(/\s*,(\s*,)+/g, ',')   // pauses that meet are one pause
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
/* Fisher–Yates: every order equally likely. rnd = the numbers to shuffle with (a student's own seeded generator; left
   out, Math.random). Never [].sort(() => Math.random() - 0.5): its lean changes with the browser (11/20, Chrome 157:
   the first of 4 choices landed in spots 1–4 33% / 33% / 22% / 13% of the time). */
function shuffle(arr, rnd = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
// A shuffled copy (the fair-shuffle fix, live Literary site 734e919): the list given is never changed
function shuffledCopy(arr, rnd = Math.random) {
  const out = [...arr];
  shuffle(out, rnd);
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
let readRun = 0;                    // goes up at every stop, so a reading of several lines never goes on after it
let readAloudHushed = false;        // the student left (hushReadAloud): nothing reads itself until a reading is started again
function stopActiveSpeech() {
  readRun += 1;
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

/* The words of one element, each in its own span, that the voice says and the highlight lights (never an icon or a lone mark) */
function wordSpans(el) {
  if (!el.querySelector('.wrd')) el.innerHTML = wrapWords(el.innerHTML);
  return Array.from(el.querySelectorAll('.wrd')).filter(s => /[A-Za-z0-9]/.test(s.textContent));
}

/* A line about to be read is brought onto the screen when it is off it (a long card, a long feedback) */
function keepInView(el) {
  const r = el.getBoundingClientRect();
  if (!r.height || (r.top >= 90 && r.bottom <= window.innerHeight - 70)) return;   // under the pinned label, above the teacher's bar
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
}

/* One shared speak routine for anything that has words in it — a paragraph, a question, a choice: one element, one
   reading. Several elements (a lesson card, the feedback) are read one after another, each its own reading, so each line
   can have its own recording. on.voice = a sound started; on.done = the last line ended; on.stopped = stopped before that. */
function speakSpans(btn, el, rate) { speakLines(btn, el ? [el] : [], {}, rate); }
function speakLines(btn, els, on = {}, rate = READ_RATE) {
  if (activeSpeakBtn === btn) { stopActiveSpeech(); return; }
  stopActiveSpeech();
  readAloudHushed = false;
  const lines = Array.from(els, el => ({ el, spans: wordSpans(el) })).filter(l => l.spans.length);
  if (!lines.length) { if (on.done) on.done(); return; }

  const run = readRun;
  activeSpeakBtn = btn;
  btn.textContent = '⏹';

  const sayLine = k => {
    if (run !== readRun) { if (on.stopped) on.stopped(); return; }
    if (k >= lines.length) {
      if (activeSpeakBtn === btn) { btn.textContent = '🔊'; activeSpeakBtn = null; }
      if (on.done) on.done();
      return;
    }
    const { el, spans } = lines[k];
    if (lines.length > 1) keepInView(el);
    const u = new SpeechSynthesisUtterance(sayWords(spans));
    english(u); u.rate = rate;
    u.onstart = () => { if (on.voice) on.voice(); };
    u.onboundary = e => {
      if (e.name !== 'word' || run !== readRun) return;
      spans.forEach(s => s.classList.remove('hl'));
      lightAt(spans, u.text, e.charIndex);
    };
    u.onend = () => {
      spans.forEach(s => s.classList.remove('hl'));
      if (run === readRun && k + 1 < lines.length) setTimeout(() => sayLine(k + 1), LINE_PAUSE_MS);
      else sayLine(k + 1);
    };
    addHighlightFallback(u, spans);
    window.speechSynthesis.speak(u);
  };
  sayLine(0);
}
/* The words beside a 🔊, in the same row (onclick="speakNear(this)") */
function speakNear(btn) { speakLines(btn, btn.parentElement.querySelectorAll('.read-text')); }

/* ── ITEM-TYPE HELPERS ──────────────────────────────
   Points available in a bank. A two-part question is worth
   one point PER PART, scored and reported separately — that
   is what makes the wrong-answer report usable for
   reteaching, because the two halves fail for different
   reasons. */
function bankPoints(bank) {
  return (bank || []).reduce((t, q) => t + (q.type === 'ebsr' ? 2 : 1), 0);
}
/* The real test's way (shown on Test A and Test B only): a question is 1 point only when ALL of it is right, so a two-part
   question needs both parts. Counted from the picks and the misses (saved per part, "A05.B", and brought back on a
   resume); one the teacher skipped on a Try it is not right. */
function realTestScore(bank, picks, missed) {
  const whole = id => id.replace(/\.[AB]$/, '');
  const answered = new Set(Object.keys(picks || {}).map(whole)), lost = new Set((missed || []).map(m => whole(m.id)));
  return { right: bank.filter(q => answered.has(q.id) && !lost.has(q.id)).length, total: bank.length };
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
  const s = (window.IL2_SKILLS || {})[q.id];
  if (Array.isArray(s)) return s[partIdx] || s[0] || 'Unsorted';
  return s || 'Unsorted';
}

/* Every control a student can answer with — used by the
   read lock and by confirm to freeze the item. Question 10's
   sentences are words in a paragraph, not buttons, so they say
   aria-disabled too. */
function answerControls() {
  return document.querySelectorAll('#answers .answer-btn, #answers .ht-sent');
}

function lockControl(el, locked) {
  el.disabled = locked;
  el.classList.toggle('locked-choice', locked);
  if (el.classList.contains('ht-sent')) el.setAttribute('aria-disabled', String(locked));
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
   every time. The Warm Up and the Practice have no limit. */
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
/* Why the Practice is not open for this student yet ('' = it is open). A student who already passed the Practice keeps it. */
function reviewWait(name) {
  if (ANY_ORDER || SHARE_MODE || passed(name, 'R')) return '';
  const a = getFormAttempts(name);
  if (!a.W) return 'Finish the Warm Up first';
  if (!passed(name, 'W')) return `Get ${needFor('W')} of ${pointsOf('W')} on the Warm Up first`;
  return '';
}
/* Why Test A is not open for this student yet ('' = it is open): 70% on the Practice (best try counts) */
function testAWait(name) {
  if (ANY_ORDER || SHARE_MODE) return '';
  const a = getFormAttempts(name);
  if (a.R === 0) return 'Finish the Practice first';
  if (!passed(name, 'R')) return `Get ${needFor('R')} of ${pointsOf('R')} on the Practice first`;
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

const sizeOf = form => { const d = setOf(form, 0); return `${d.passages.length} stories · ${d.items.length} questions`; };
function applyFormLocks(name) {
  // Warm Up: no limit. After a try the button shows the best score and what opens the Practice.
  const bestW = bestScore(name, 'W');
  setFormButton('W', '🔥 Warm Up',
    !bestW ? `📘 ${(window.IL2_CARDS || []).length} lesson cards · ${sizeOf('W')}`
    : passed(name, 'W') ? `✅ Best: ${bestW.score} of ${bestW.total} · do it again any time`
    : `🔁 Best: ${bestW.score} of ${bestW.total} · get ${needFor('W')} to open the Practice`, '');
  // Practice: waits for 70% on the Warm Up; no limit. After a try the button shows the best score and what opens Test A.
  const bestR = bestScore(name, 'R');
  setFormButton('R', '🌱 Practice',
    !bestR ? `${sizeOf('R')} · 💡 a hint when you want it`
    : passed(name, 'R') ? `✅ Best: ${bestR.score} of ${bestR.total} · practice again any time`
    : `🔁 Best: ${bestR.score} of ${bestR.total} · get ${needFor('R')} to open Test A`,
    reviewWait(name));
  // The tests: one try each; a finished one shows its best score and waits for the Teacher PIN (then reads "Retake")
  ['A', 'B'].forEach(form => {
    const done = testDone(name, form);
    const best = bestScore(name, form);   // the tests too (Marcos 12/2)
    const again = done && retakeFor === form;
    const size = sizeOf(form) + (SHARE_MODE ? '' : ' · one try');
    setFormButton(form, again ? `🔁 Retake ${FORM_NAMES[form]}` : `📝 ${FORM_NAMES[form]}`,
      again ? `Unlocked by your teacher · ${size}` : size,
      done ? '' : waitFor(form, name),
      !done || again ? ''
      : best ? `✅ Best: ${best.score} of ${best.total}${best.real != null ? ` · real test ${best.real} of ${best.realTotal}` : ''} · a retake needs your teacher`
      : '✅ Finished · a retake needs your teacher');
  });
}

/* ── SPEAK A STORY PARAGRAPH (and the title, the note under it: each has its own 🔊) ── */
function speakParagraph(btn) {
  speakSpans(btn, btn.parentElement.querySelector('.para-text'), READ_RATE);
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
   Shared by the full-screen story and the side panel, so a paragraph is numbered the same in both places — a student
   who notes "paragraph 4" on the story screen finds paragraph 4 in the panel. */
const PARA_SPEAK = title => `<button class="speak-btn para-speak-btn" onclick="speakParagraph(this)" title="${title}" aria-label="${title}">🔊</button>`;
/* Story 3, as on the real test: an italic genre line under the title, then an italic note (its own 🔊) */
function storySubtitleHTML(story) {
  return story.subtitle ? `<p class="story-subtitle"><em>${rich(story.subtitle)}</em></p>` : '';
}
function storyNoteHTML(story) {
  return story.note ? `<p class="story-note">${PARA_SPEAK('Read the note aloud')}<em class="para-text">${rich(story.note)}</em></p>` : '';
}
/* Footnoted words (Mr. O 11/18, "go with all recommended fixes"; the proctor: the real test puts a small number on the word in
   the story that matches a numbered footnote). The number is drawn by CSS (.fn-at::after), so it is never part of the words the
   voice says. The mark wraps the whole word with the comma or period stuck to it, the way the read-aloud splits words. */
function footnoteMarks(story, i, html) {
  return (story.footnotes || []).reduce((out, f, k) => f.at !== i ? out
    : out.replace(new RegExp(`(^|\\s)(${f.word}[^\\sA-Za-z]*)(?=\\s|$)`, 'i'), `$1<span class="fn-at" data-fn="${k + 1}">$2</span>`), html);
}
/* a paragraph's words, its footnoted word marked — the same on the screen and on paper */
const paragraphHTML = (story, i) => footnoteMarks(story, i, rich(story.paragraphs[i]));
function storyParagraphsHTML(story) {
  return story.paragraphs.map((_, i) => `<p class="story-para">
       ${PARA_SPEAK(`Read paragraph ${i + 1} aloud`)}
       <span class="para-num" aria-label="Paragraph ${i + 1}">${i + 1}</span>
       <span class="para-text">${paragraphHTML(story, i)}</span>
     </p>`).join('');
}
/* the numbered footnotes, in a box under the story */
const footnoteHTML = (f, k) => `<span class="fn-num">${k + 1}</span> <span class="fn-word">${rich(f.word)}</span> — ${rich(f.meaning)}`;
function storyFootnotesHTML(story) {
  const notes = story.footnotes || [];
  return notes.length ? `<div class="story-footnotes">${notes.map((f, k) => `<div class="footnote">${footnoteHTML(f, k)}</div>`).join('')}</div>` : '';
}
/* "Written for this practice test." under every story: the honest credit line (the proctor, 11/20) */
function storyCreditHTML(story) {
  return story.credit ? `<p class="story-credit"><em>${esc(story.credit)}</em></p>` : '';
}

/* QUESTION 10, CLICK A SENTENCE (the proctor 11/20: the real test shows a few of the story's paragraphs again, and only 4 of
   their sentences can be clicked). The data keeps each paragraph as runs: a plain string, or [k] = sentence k
   (partB.choices[k]). mark(sentence, k) dresses the 4; the rest stays plain words. */
function hotParaHTML(runs, choices, mark) {
  return runs.map(r => (Array.isArray(r) ? mark(rich(choices[r[0]]), r[0]) : rich(r))).join(' ');
}

/* Side panel that rides along beside every question: the whole story, dressed the same */
function renderStoryPanel(story) {
  const panel = document.getElementById('quiz-story-panel');
  if (!story) { panel.innerHTML = ''; document.body.classList.remove('story-active'); return; }
  panel.innerHTML = `
    <div class="story-panel-header">
      <span>📖 ${rich(story.title)}</span>
    </div>
    <div class="story-scroll" tabindex="0" role="region" aria-label="The story">
      ${storySubtitleHTML(story)}
      ${storyNoteHTML(story)}
      ${storyParagraphsHTML(story)}
      ${storyFootnotesHTML(story)}
      ${storyCreditHTML(story)}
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
   (A05.A, A05.B, B06 …). The dashboard's 📍 Right Now draws one box from each. pick = the choice's place in the DATA, never
   the letter on this student's screen. */
function logAnswers(parts) {
  parts.forEach(p => logEvent('answer', { id: p.id, ok: p.right, pick: p.pick }));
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
const PART_LABEL = { W: ['🔥', 'Step 1 · Warm Up', 'orange'], R: ['🌱', 'Step 2 · Practice', 'blue'], A: ['📝', 'Step 3 · Test A', 'purple'], B: ['📝', 'Step 4 · Test B', 'green'] };
const retakeTag = form => (app.isRetake && isTest(form) ? ' — Retake' : '');
function partLabel(form) { const p = PART_LABEL[form]; return p ? `${p[0]} ${p[1]}${retakeTag(form)}` : ''; }
function syncFormLabel(screenId) {
  if (!window.FormLabel) return;
  const f = app.currentForm;
  if (!f || !PART_LABEL[f] || !['cards-screen', 'passage-screen', 'quiz-screen', 'end-screen'].includes(screenId)) return FormLabel.hide();
  FormLabel.show(partLabel(f), PART_LABEL[f][2]);
}

document.addEventListener('keydown', e => {
  const m = document.getElementById('howto-modal');
  if (e.key === 'Escape' && m && !m.classList.contains('hidden')) app.howtoClose();
});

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
  version:           0,       // the take (0 = take 1) of the Warm Up / Practice being answered
  isRetake:          false,   // a test taken again with the Teacher PIN
  selectedAnswer:    null,
  ebsrSelections:    null,
  cardsSeen:         [],      // the lesson cards gone past, by their place in IL2_CARDS
  onCards:           false,   // the lesson cards are on the screen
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
    ['start-screen','readaloud-screen','directions-screen','cards-screen','passage-screen','quiz-screen','end-screen','scoreboard-screen','teacher-screen','key-screen','test-screen']
      .forEach(s => document.getElementById(s).classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
    // a video on a screen that is going away stops (How It Works)
    document.querySelectorAll('video').forEach(v => { if (!document.getElementById(id).contains(v)) v.pause(); });
    syncFormLabel(id);
    window.scrollTo(0, 0);   // every new screen starts at the top
    if (id !== 'quiz-screen') document.body.classList.remove('story-active');
    if (id !== 'cards-screen') this.onCards = false;
    stopActiveSpeech();   // and no next line of a card or a feedback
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
        btn.style.cursor = 'pointer'; btn.textContent = howtoSeen() && !reviewMode ? "✅ Got It — Let's Go!" : "✅ Got It — Show Me How It Works!";
      }
    }, 1000);
  },

  /* ── DIRECTIONS ── */
  showDirections() {
    // How It Works was watched to the end on this device: straight to sign-in (▶ Watch How It Works is on the menu)
    if (!reviewMode && howtoSeen()) { this.showLogin(); return; }
    this.show('directions-screen');
    this.startInstructionsTimer();
  },

  /* ▶ Watch How It Works, again: the same video in a pop-up over the menu; ✕ (or Esc) closes it */
  howtoOpen() {
    stopActiveSpeech();
    const v = document.getElementById('howto-replay');
    howtoSources(v);
    document.getElementById('howto-modal').classList.remove('hidden');
    howtoPlay(v);
  },
  howtoClose() {
    const v = document.getElementById('howto-replay');
    if (v) v.pause();
    document.getElementById('howto-modal').classList.add('hidden');
  },

  showLogin() {
    if (this.instructInterval) { clearInterval(this.instructInterval); this.instructInterval = null; }
    window.speechSynthesis.cancel();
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
    document.querySelectorAll('.student-only').forEach(el => el.classList.add('hidden'));   // the gates are not a guest's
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
    // The gates: the Practice waits for 70% on the Warm Up; Test A waits for 70% on the Practice; Test B waits for a
    // finished Test A. The Teacher PIN lets this one student past.
    const why = waitFor(form, this.studentName);
    if (why) {
      this.showPinModal(
        '🔒 Not Yet',
        `${getFirstName(this.studentName)}: ${why.charAt(0).toLowerCase() + why.slice(1)}. ` +
        `Teachers: enter your PIN to let this student start ${form === 'R' ? 'the Practice' : FORM_NAMES[form]} now.`,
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
     Teacher Access → the Teacher PIN in the page → pick a part (and a take for the Warm Up and the Practice) →
     👀 Try it as a student, ✅ Answer key or 🖨️ Print the test. The PIN holds in this tab until ✕ Exit teacher. Nothing on the Teacher
     screen is saved or sent, and a student's saved place on this computer is never touched. The lesson
     cards: ◀ ▶ on a Warm Up's Try it steps to every one. */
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
     order and the choices mixed), every right answer marked ✅ and the Why of EVERY choice: the right one's and what each
     wrong one hears. Printed, its title is "SBAC Practice: Inferences (Literary) Answer Key — <part>". */
  teacherKey() {
    const t = this._teacherPick();
    const data = setOf(t.form, t.version - 1);
    const n = data.items.length;
    let k = 0;
    const label = this._teachLabel(t.form, t.version);
    this._keyLabel = label;
    document.getElementById('key-title').textContent = `✅ Answer key · ${label}`;
    document.getElementById('key-body').innerHTML =
      `<div class="key-print-head"><h1>${esc(KEY_TITLE)} — ${esc(label)}</h1>` +
      `<p>Smarter Balanced FIAB Practice · Reading · Mr. O's 4th Grade · ${data.passages.length} stories · ${n} questions · ${bankPoints(data.items)} points · the right answer is marked ✅</p></div>` +
      data.passages.map((P, p) => `<h2 class="key-story">📖 Story ${p + 1} of ${data.passages.length}: ${rich(P.title)}</h2>` +
        data.items.filter(q => q.p === p).map(q =>
          `<div class="key-q" data-id="${q.id}"><p class="key-where">Question ${++k} of ${n} · ${q.id}</p>${this._keyItemHTML(q)}</div>`).join('')).join('');
    this.show('key-screen');
  },

  _keyItemHTML(q) {
    // question 10 shows a student no letters, so its list has none here either
    const list = d => `<ul class="key-choices">${d.choices.map((c, i) => {
      const right = c === d.answer;
      return `<li class="${right ? 'key-right' : ''}">${q.hot ? '' : `<strong class="key-letter">${'ABCD'[i]}.</strong> `}${choiceHTML(c)}${right ? ' ✅' : ''}` +
        `${d.why && d.why[c] ? `<div class="key-why"><strong>Why:</strong> ${rich(d.why[c])}</div>` : ''}</li>`;
    }).join('')}</ul>`;
    const hint = q.hint ? `<p class="key-note key-hint">💡 ${hintWord(q.id.charAt(0))}: ${rich(q.hint)}</p>` : '';
    const ask = d => (d.lead ? `<p class="key-note">${rich(d.lead)}</p>` : '') + (d.box || d.quote ? `<blockquote class="key-excerpt">${rich(d.box || d.quote)}</blockquote>` : '') +
      `<p class="key-ask">${rich(d.q)}</p>`;
    if (q.type !== 'ebsr') return ask(q) + hint + list(q);
    const shown = q.hot ? `<blockquote class="key-excerpt">${q.partB.excerpt.map(r => `<p>${hotParaHTML(r, q.partB.choices, t => `<u>${t}</u>`)}</p>`).join('')}</blockquote>` +
      '<p class="key-note">The student clicks one of these 4 sentences:</p>' : '';
    return `<p class="key-note">${rich(q.intro)}</p>` +
      `<p class="key-part">Part A</p>${ask(q.partA)}${hint}${list(q.partA)}` +
      `<p class="key-part">Part B</p>${ask(q.partB)}${shown}${list(q.partB)}`;
  },

  // printed, the page's own title is the key's (the name a saved PDF gets), then back
  printKey() {
    const was = document.title;
    document.title = `${KEY_TITLE} — ${this._keyLabel || ''}`;
    document.body.classList.add('key-printing');
    window.print();
    document.body.classList.remove('key-printing');
    document.title = was;
  },

  /* 🖨️ Print the test (12/2): the picked part and take on paper with nothing marked, to hand out and go over afterward —
     the stories dressed as on the site, the questions with the Answer key's numbers and letters. Only what a student
     reads goes to test-print.js: never an answer, a Why, a reminder or a skill. Nothing is clicked on paper, so question 10
     says "Choose" and each thing to choose has an empty circle (its choices have no letters on the site either). */
  teacherTest() {
    const t = this._teacherPick();
    const data = setOf(t.form, t.version - 1);
    const label = this._teachLabel(t.form, t.version);
    const ask = d => [d.lead && rich(d.lead), (d.box || d.quote) && `<div class="tp-box">${rich(d.box || d.quote)}</div>`, rich(d.q).replace(/^Click (on )?the /, 'Choose the ')].filter(Boolean);
    const parts = q => {
      if (q.type !== 'ebsr') return [{ ask: ask(q), list: q.choices.map(choiceHTML) }];
      const A = { label: 'Part A', lead: [rich(q.intro)], ask: ask(q.partA), list: q.partA.choices.map(choiceHTML) };
      const B = { label: 'Part B', ask: ask(q.partB) };
      if (!q.hot) return [A, { ...B, list: q.partB.choices.map(choiceHTML) }];
      return [{ ...A, marks: ['', '', '', ''] }, { ...B,
        para: q.partB.excerpt.map(r => `<p>${hotParaHTML(r, q.partB.choices, t => `<span class="tp-mark"></span> <u>${t}</u>`)}</p>`).join('') }];
    };
    document.getElementById('test-title').textContent = `🖨️ Print the test · ${label}`;
    this.show('test-screen');
    TestPrint.show(document.getElementById('test-body'), {
      title: `${esc(SITE_TITLE)} — ${esc(label)}`,
      sub: `Grade 4 · Reading · ${data.passages.length} stories · ${data.items.length} questions`,
      noun: 'Story',
      passages: data.passages.map((P, p) => ({
        title: rich(P.title), by: P.subtitle ? `<em>${rich(P.subtitle)}</em>` : '',
        lines: [...(P.note ? [{ k: 'by', html: `<em>${rich(P.note)}</em>` }] : []), ...P.paragraphs.map((_, i) => ({ k: 'p', n: i + 1, html: paragraphHTML(P, i) }))],
        notes: (P.footnotes || []).map(footnoteHTML),
        credit: P.credit ? esc(P.credit) : '',
        items: data.items.filter(q => q.p === p).map(q => ({ n: q.n, parts: parts(q) }))
      }))
    });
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

  /* ⏩ Skip the wait: opens what a student is waiting on right now — a lesson card's Next, the story screen's lock, the read lock on the
     answers, the 8 s pause before Next, the score screen's lock. Stopping the voice also lets next-waits.js go. */
  teacherSkipWait() {
    if (this.onCards) this._openCardNext();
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
     a Warm Up story's lesson cards, each story's own screen, then its questions in the order this run asks them (with
     the ids of the answer key). A question skipped is not scored; the end screen counts only what was answered. */
  _teachList() {
    const bank = this.currentBank || [];
    const out = [];
    bank.forEach((q, i) => {
      if (!i || bank[i - 1].p !== q.p) {
        this._cardsFor(q.p).forEach((c, at) => out.push({ kind: 'card', p: q.p, at, label: `📘 Lesson card ${c.i + 1}: ${plainText(c.title)}` }));
        out.push({ kind: 'story', p: q.p, label: `📖 Story ${q.p + 1}: ${plainText(this.currentPassages[q.p].title)}` });
      }
      out.push({ kind: 'q', i, label: `❓ Question ${i + 1} of ${bank.length} · ${q.id}` });
    });
    return out;
  },

  _teachAt() {
    const onStory = !document.getElementById('passage-screen').classList.contains('hidden');
    return this._teachList().findIndex(it => (this.onCards ? it.kind === 'card' && it.p === this.pendingPassage && it.at === this._cardAt
      : onStory ? it.kind === 'story' && it.p === this.pendingPassage
        : it.kind === 'q' && it.i === this.currentIndex));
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
    this.questionLocked = false;
    if (it.kind === 'q') {
      this.currentIndex = it.i;
      this.shownPassage = this.currentBank[it.i].p;  // → the question, its story in the side panel
      this._enterQuestion();
      return;
    }
    this.currentIndex = this.currentBank.findIndex(q => q.p === it.p);
    this.shownPassage = -1;                         // → the card, or the story's own screen
    if (it.kind === 'card') this.showCards(it.p, it.at);
    else this.showPassage(it.p);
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
    (q.type === 'ebsr' ? [['A', q.partA], ['B', q.partB]] : [['', q]]).forEach(([part, d]) =>
      document.querySelectorAll(`#answers [data-answer]${part ? `[data-part="${part}"]` : ''}`).forEach(el => {
        if (el.dataset.answer === d.answer) el.click();
      }));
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
    localStorage.setItem(SESSION_ID_KEY, SESSION_ID);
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
    // Warm Up and the Practice have two takes (different stories, the same kinds of question at the same spots): try 1 →
    // take 1, try 2 → take 2, then they alternate. "Try" = this student's finished tries (they follow the student,
    // spot-sync.js). The take rides in the start event (v) and the save. The tests have one.
    const count = versionCount(form);
    this.version = count > 1 ? triesDone % count : 0;
    if (this._teachVersion) { this.version = Math.min(this._teachVersion, count) - 1; this._teachVersion = null; }   // 👀 Try it
    const formData = setOf(form, this.version);
    this.currentPassages = formData.passages;
    // The lesson cards teach on the first try of the Warm Up; after that they count as seen (the story screen has a button)
    this.cardsSeen = this.version === 0 && !triesDone ? [] : (window.IL2_CARDS || []).map((c, i) => i);

    // Each student's own order, the same on any computer (studentBank: from the name and the set). The whole bank is
    // saved with the student's place too (and spot-sync copies it to the sheet), so a resume brings back exactly it.
    this.currentBank = reviewMode ? formData.items.map(q => ({ ...q })) : studentBank(this.studentName, form, this.version);
    this.picks = {};

    const banner = document.getElementById('review-mode-banner');
    if (banner) {
      banner.classList.toggle('hidden', !reviewMode);
      const label = banner.querySelector('span');
      if (label) label.textContent = reviewAutoRun
        ? '🔍 Teacher mode — auto-run'
        : '🔍 Teacher mode — tap Next to advance';
    }

    logEvent('start', Object.assign({ v: this.version + 1 }, this.isRetake ? { retake: true } : {}));
    this.startTimer();
    this._enterQuestion();
  },

  /* ── STORY GATE ─────────────────────────────────────
     Every item knows which story it belongs to. Before
     the first item of a story, the whole story gets its
     own screen (on a first Warm Up its lesson cards come
     before that); after that the side panel carries it. */
  _enterQuestion() {
    const q = this.currentBank[this.currentIndex];
    if (!q) { this._finishSession(); return; }
    if (q.p !== this.shownPassage) {
      if (this._cardsLeft(q.p).length) this.showCards(q.p);
      else this.showPassage(q.p);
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
    document.getElementById('passage-progress').textContent = this._passageOf(pIdx);
    document.getElementById('passage-qcount').textContent =
      `${count} question${count === 1 ? '' : 's'} coming up`;
    document.getElementById('cards-again-btn').classList.toggle('hidden', !this._cardsFor(pIdx).length);

    document.getElementById('passage-body').innerHTML = `
      <div class="read-first"><button class="speak-btn para-speak-btn" onclick="speakNear(this)" title="Read this line aloud" aria-label="Read this line aloud">🔊</button><span class="read-text">Read the story and answer the questions.</span></div>
      <div class="passage-title-card">
        <div class="passage-title-row">${PARA_SPEAK('Read the title aloud')}<h2 class="passage-title para-text">${rich(passage.title)}</h2></div>
        ${storySubtitleHTML(passage)}
      </div>
      ${storyNoteHTML(passage)}
      <div class="passage-text">${storyParagraphsHTML(passage)}</div>
      ${storyFootnotesHTML(passage)}
      ${storyCreditHTML(passage)}`;

    this.startPassageTimer();
  },

  // "Story 1 of 3": its place in this student's order, not in the data's
  _passageOf(pIdx) {
    return `Story ${[...new Set(this.currentBank.map(it => it.p))].indexOf(pIdx) + 1} of ${this.currentPassages.length}`;
  },

  /* ── LESSON CARDS (the Warm Up) ──────────────────────
     Each story's cards (data/il2_cards.js) come before its screen on the first try, one card at a time. The card reads
     itself line by line, each word lighting up; every line has its own 🔊 too. Next opens when the voice reaches the end
     of the card — or, on a device with no voice, after a wait long enough to read it. Not scored. cardsSeen keeps the
     cards gone past, so a student who leaves comes back to the next one. On a later try they are skipped, and
     "📘 See the lesson cards" on the story screen opens them (again = true: 📖 Back to the story is always there). */
  _cardsFor(pIdx) {
    if (!isWarmUp(this.currentForm)) return [];
    return cardsBefore(this.currentBank, pIdx);
  },
  _cardsLeft(pIdx) { return this._cardsFor(pIdx).filter(c => !this.cardsSeen.includes(c.i)); },

  showCards(pIdx, at, again = false) {
    this.pendingPassage = pIdx;
    this._cards = this._cardsFor(pIdx);
    this._cardsAgain = again;
    this._cardAt = at != null ? at : this._cards.length - this._cardsLeft(pIdx).length;
    this.show('cards-screen');
    this.onCards = true;
    document.getElementById('cards-back-btn').classList.toggle('hidden', !again);
    this._renderCard();
    submitScorePartial();   // 📍 Right Now: on the lesson cards
  },
  // from the story screen's button; the story's wait goes on behind the cards
  cardsAgain() { this.showCards(this.pendingPassage, 0, true); },

  _leaveCards() {
    clearTimeout(this._cardUnlock);
    if (this._cardsAgain) { this.show('passage-screen'); if (TEACH) this._teachSync(); }
    else this.showPassage(this.pendingPassage);
    submitScorePartial();   // 📍 Right Now: past the cards
  },

  _cardBlockHTML(b) {
    const block = (cls, says, icon = '') => `<div class="lc-block ${cls}">
        <button class="speak-btn para-speak-btn" onclick="speakNear(this)" title="Read this aloud" aria-label="Read this aloud">🔊</button>${icon}
        <div class="lc-words">${says.map(h => `<p class="read-text">${h}</p>`).join('')}</div></div>`;
    const badge = t => `<span class="lc-badge" aria-hidden="true">${t}</span>`;
    if (b.term)  return block('lc-term', [`<strong>${rich(b.term)}</strong> means ${rich(b.means)}`]);
    if (b.steps) return b.steps.map((t, i) => block('lc-step', [rich(t)], badge(i + 1))).join('');
    if (b.ask)   return block('lc-ask', [rich(b.ask)]);
    if (b.good)  return block('lc-good', [`<strong>${rich(b.good)}</strong>`, rich(b.why)], badge('✔'));
    if (b.bad)   return block('lc-bad', [`<strong>${rich(b.bad)}</strong>`, rich(b.why)], badge('✘'));
    if (b.quote) return block('lc-quote', [].concat(b.quote).map(rich));   // one line or several
    return b.p ? block('lc-p', [rich(b.p)]) : '';
  },

  _renderCard() {
    stopActiveSpeech();
    clearTimeout(this._cardUnlock);
    const c = this._cards[this._cardAt];
    const box = document.getElementById('learn-card');
    document.getElementById('cards-progress').textContent = `📘 Lesson card ${this._cardAt + 1} of ${this._cards.length}`;
    document.getElementById('cards-then').textContent = `Then: ${this._passageOf(this.pendingPassage)}`;
    box.innerHTML = `
      <div class="lc-top">
        <button class="speak-btn" id="lc-speak" onclick="app.speakCard()" title="Hear this whole card" aria-label="Hear this whole card">🔊</button>
        <h2 class="lc-title read-text">${rich(c.title)}</h2>
      </div>
      ${c.blocks.map(b => this._cardBlockHTML(b)).join('')}
      <div class="lc-note" id="lc-note" aria-live="polite">Listen to the end of the card. Then the button opens.</div>
      <div class="lc-btns">
        ${this._cardAt > 0 ? '<button class="action-btn lc-back" onclick="app.prevCard()">⬅️ Card before this</button>' : ''}
        <button id="lc-next" class="action-btn" onclick="app.nextCard()" disabled>⏳ Listen first…</button>
      </div>`;
    window.scrollTo(0, 0);
    this.saveProgress();
    if (TEACH) this._teachSync();
    if (reviewMode || this.cardsSeen.includes(c.i)) this._openCardNext();   // heard before
    // Only a device with NO voice (nothing started within 4 s) gets Next after a wait long enough to read the card
    const words = Array.from(box.querySelectorAll('.read-text'), el => el.textContent).join(' ').split(/\s+/).length;
    this._cardHeard = false;
    this._cardUnlock = setTimeout(() => {
      if (!this._cardHeard) this._cardUnlock = setTimeout(() => this._openCardNext(), Math.min(40000, Math.max(10000, words * 450)) - LISTEN_START_WAIT);
    }, LISTEN_START_WAIT);
    const speaker = document.getElementById('lc-speak');
    setTimeout(() => { if (speaker.isConnected && this.onCards && !document.hidden && !activeSpeakBtn) this.speakCard(); }, 250);
  },

  /* Reads the whole card, one line at a time, lighting each word */
  speakCard() {
    const btn = document.getElementById('lc-speak');
    const note = document.getElementById('lc-note');
    if (activeSpeakBtn !== btn) {
      btn.classList.remove('lc-pulse');
      note.classList.remove('lc-stopped');
    }
    speakLines(btn, document.querySelectorAll('#learn-card .lc-title, #learn-card .lc-words .read-text'), {
      voice: () => { this._cardHeard = true; },
      done: () => this._openCardNext(),
      stopped: () => { if (btn.isConnected) this._cardStoppedEarly(btn, note); }
    });
  },

  _openCardNext() {
    clearTimeout(this._cardUnlock);
    const btn = document.getElementById('lc-next');
    if (!btn || !btn.disabled) return;
    btn.disabled = false;
    btn.textContent = this._cardAt + 1 < this._cards.length ? 'Next card ➡️' : this._cardsAgain ? '📖 Back to the story' : '📖 Go to the story ➡️';
    document.getElementById('lc-speak').classList.remove('lc-pulse');
    const note = document.getElementById('lc-note');
    note.classList.remove('lc-stopped');
    note.textContent = '✅ You can go on.';
  },

  /* Stopped before the end (⏹, or another 🔊): Next stays shut, the 🔊 at the top pulses, and the note says what to do — read
     aloud as soon as nothing else is reading, never after the student left (Marcos 10/30: "Yes, read it aloud") */
  _cardStoppedEarly(speaker, note) {
    if (!document.getElementById('lc-next').disabled) return;
    speaker.classList.add('lc-pulse');
    note.classList.add('lc-stopped');
    note.innerHTML = `<button class="speak-btn para-speak-btn" onclick="speakNear(this)" title="Read this aloud" aria-label="Read this aloud">🔊</button><span class="read-text">👆 Tap the 🔊 speaker at the top to hear the whole card. Then the button opens.</span>`;
    const say = tries => {
      if (!note.isConnected || !note.classList.contains('lc-stopped') || activeSpeakBtn === speaker) return;
      if (readAloudHushed || document.hidden || !note.getClientRects().length) return;
      if (activeSpeakBtn || window.speechSynthesis.speaking) { if (tries < 100) setTimeout(() => say(tries + 1), 300); return; }
      speakNear(note.querySelector('.speak-btn'));
    };
    setTimeout(() => say(0), 300);
  },

  nextCard() {
    const i = this._cards[this._cardAt].i;
    if (!this.cardsSeen.includes(i)) this.cardsSeen = [...this.cardsSeen, i];
    if (this._cardAt + 1 < this._cards.length) { this._cardAt += 1; this._renderCard(); return; }
    this.saveProgress();
    this._leaveCards();
  },

  prevCard() {
    if (this._cardAt <= 0) return;
    this._cardAt -= 1;
    this._renderCard();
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
          `${FORM_NAMES[data.currentForm]}${data.retake ? ' (Retake)' : ''} — ${this._savedPlace(data)}`;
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

  // "Question 5 of 10", or the lesson card a first Warm Up stopped at
  _savedPlace(data) {
    const at = Math.min(data.currentIndex, data.currentBank.length - 1), q = data.currentBank[at];
    const cards = data.currentForm === 'W' && data.shownPassage !== q.p ? cardsBefore(data.currentBank, q.p) : [];
    const next = cards.findIndex(c => !(data.cardsSeen || []).includes(c.i));
    return next >= 0 ? `📘 Lesson card ${next + 1} of ${cards.length}` : `Question ${at + 1} of ${data.currentBank.length}`;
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
    this.picks          = saved.picks || {};
    this.cardsSeen      = saved.cardsSeen || [];
    this.timerSeconds   = saved.timerSeconds || 0;
    this.currentAttemptNum = saved.currentAttemptNum || 1;
    this.events = saved.events || [];
    this.startedAt = saved.startedAt || new Date().toISOString();
    if (saved.sessionId) { SESSION_ID = saved.sessionId; localStorage.setItem(SESSION_ID_KEY, SESSION_ID); }   // the same try's rows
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
      picks:           this.picks || {},   // each answered part's pick: the choice's place in the DATA, never a letter
      cardsSeen:       this.cardsSeen || [],   // the lesson cards gone past (spot-sync.js counts them as progress too)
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

  /* ── HOW IT WORKS LOCK: "I'm Ready" opens when the video ends (was a 15 s wait over written directions) ── */
  startInstructionsTimer() {
    if (this.instructInterval) { clearInterval(this.instructInterval); this.instructInterval = null; }
    const btn   = document.getElementById('ready-btn');
    const video = document.getElementById('howto-video');
    const wait  = document.getElementById('howto-wait');
    if (!btn || !video) return;
    howtoSources(video);
    const open = () => {
      btn.disabled = false; btn.style.opacity = '1'; btn.style.cursor = 'pointer';
      btn.textContent = "✅ I'm Ready — Let's Begin!";
      if (wait) wait.classList.add('hidden');
    };
    if (reviewMode) { open(); return; }
    btn.disabled = true; btn.style.opacity = '0.45'; btn.style.cursor = 'not-allowed';
    btn.textContent = '⏳ Watch the video first…';
    if (wait) wait.classList.remove('hidden');
    // no skipping ahead the first time: a jump past what has played goes back to it
    let furthest = 0;
    video.ontimeupdate = () => { if (!video.seeking && video.currentTime > furthest) furthest = video.currentTime; };
    video.onseeking = () => { if (!howtoSeen() && video.currentTime > furthest + 1) video.currentTime = furthest; };
    video.onended = () => {
      try { localStorage.setItem(HOWTO_SEEN_KEY, '1'); } catch (e) { /* private mode: it just plays again next time */ }
      open();
    };
    howtoPlay(video);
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

    // question 7: "Read the paragraph." and the paragraph, set off above the question
    const leadEl = document.getElementById('question-lead');
    leadEl.innerHTML = this._leadHTML(q);
    leadEl.classList.toggle('hidden', !leadEl.innerHTML);

    // The question; on a two-part question, the real test's intro line (each part carries its own question in its block)
    document.getElementById('question-text').innerHTML = rich(q.type === 'ebsr' ? q.intro : q.q);

    // Reset feedback / buttons
    const fb = document.getElementById('feedback');
    fb.className = 'feedback-box';
    fb.style.display = 'none';
    fb.textContent = '';

    const confirmBtn = document.getElementById('confirm-btn');
    confirmBtn.classList.add('hidden');
    confirmBtn.textContent = "✅ That's My Answer!";
    document.getElementById('next-btn').classList.add('hidden');
    document.getElementById('next-timer-bar').classList.add('hidden');

    // Build the answer area for this kind of question
    this.selectedAnswer = null;
    this.ebsrSelections = null;
    this.questionLocked = false;
    const wrap = document.getElementById('answers');
    wrap.innerHTML = '';
    wrap.className = 'options-grid';
    wrap.setAttribute('role', q.type === 'mc' ? 'radiogroup' : 'group');
    const hintSlot = document.getElementById('hint-slot');
    hintSlot.innerHTML = '';

    let hint = null;
    if (q.type === 'ebsr') hint = this._renderEbsr(q, wrap);
    else {
      hint = this._hintEl(q);
      if (hint) hintSlot.appendChild(hint);
      this._renderList(q, wrap, q, '');
    }

    submitScorePartial();   // 📍 Right Now: a row at every question (Marcos 11/18), not every 5th
    this.saveProgress();
    this.startReadTimer();
    // 💡 THE REMINDER READS ITSELF (the Warm Up only): open on the screen and read aloud as the question appears
    if (hint && isWarmUp(this.currentForm)) { const btn = hint.querySelector('.speak-btn'); setTimeout(() => { if (btn.isConnected && activeSpeakBtn !== btn) speakSpans(btn, hint.querySelector('.hint-text'), READ_RATE); }, 300); }
  },

  /* "Read the paragraph." / "Read the sentence from the passage." on its own line, then the story's words set off below it
     (question 7's paragraph, question 3's sentence), each with its 🔊. d = the question, or its Part A */
  _leadHTML(d) {
    const row = (cls, title, html) => `<div class="${cls}"><button class="speak-btn para-speak-btn" onclick="speakNear(this)" title="${title}" aria-label="${title}">🔊</button><span class="read-text">${html}</span></div>`;
    return (d.lead ? row('q-lead', 'Read this line aloud', rich(d.lead)) : '') +
      (d.box ? row('q-box', 'Read the paragraph aloud', rich(d.box)) : '') +
      (d.quote ? row('q-box', 'Read the sentence aloud', rich(d.quote)) : '');
  },

  /* 💡 The Warm Up's reminder: a box with its own 🔊, open from the start. The Practice: "💡 Show the hint" opens the same
     box and reads it. The tests: neither. */
  _hintEl(q) {
    const word = hintWord(this.currentForm);
    if (!word || !q.hint) return null;
    const box = document.createElement('div');
    box.className = 'hint-box';
    box.innerHTML = `<button class="speak-btn" title="Read the ${word.toLowerCase()} aloud" aria-label="Read the ${word.toLowerCase()} aloud">🔊</button><span class="hint-text"><span aria-hidden="true">💡</span> ${word}: ${rich(q.hint)}</span>`;
    const speaker = box.querySelector('.speak-btn');
    speaker.onclick = () => speakSpans(speaker, box.querySelector('.hint-text'), READ_RATE);
    if (isWarmUp(this.currentForm)) return box;
    const ask = document.createElement('div');
    ask.innerHTML = '<button type="button" class="hint-btn">💡 Show the hint</button>';
    ask.firstChild.onclick = () => { ask.replaceChildren(box); speaker.onclick(); };
    return ask;
  },

  /* ── MULTIPLE CHOICE ────────────────────────────────
     d is the question, or one part of a two-part question;
     part is '' or 'A' / 'B', so the two blocks select on
     their own. A choice that is the story's own words is set
     in the story's type. Question 10's statements have no
     letters, as on the real test. Each button carries the
     choice's place in the DATA (data-idx), never its screen
     letter. */
  _renderList(q, wrap, d, part) {
    d.choices.forEach((text, i) => {
      const row = document.createElement('div');
      row.className = 'answer-row';

      const btn = document.createElement('button');
      btn.className = 'answer-btn' + (isQuoted(q, part) ? ' excerpt-choice' : '') + (q.hot ? ' ht-statement' : '');
      btn.dataset.answer = text;
      btn.dataset.idx = String(dataIndexOf(this.currentForm, this.version, q.id, part, text));
      if (part) btn.dataset.part = part;
      btn.innerHTML = `${q.hot ? '' : `<strong>${'ABCD'[i]}.</strong>&nbsp;`}<span class="choice-text">${choiceHTML(text)}</span>`;
      btn.onclick = () => (part ? this._selectPartChoice(part, text, btn) : this._selectChoice(text, btn));

      const speakBtn = document.createElement('button');
      speakBtn.className = 'choice-speak-btn';
      speakBtn.textContent = '🔊';
      speakBtn.title = 'Read this choice aloud';
      speakBtn.setAttribute('aria-label', q.hot ? 'Read this choice aloud' : `Read choice ${'ABCD'[i]} aloud`);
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

  /* ── QUESTION 10, PART B ─────────────────────────────
     The story's own paragraphs again, one 🔊 each, and only the 4
     sentences can be clicked (hotParaHTML). They are words inside
     a paragraph, so each is a span that acts like a radio button:
     a click, or Enter / Space with the keyboard. The words are
     split for the read-aloud here, once, so a 🔊 never re-draws a
     sentence a student already picked. */
  _renderHotText(q, wrap, d) {
    const box = document.createElement('div');
    box.className = 'excerpt-box';
    box.setAttribute('role', 'radiogroup');
    box.setAttribute('aria-label', 'Click one sentence');
    const sentence = (html, k) => `<span class="ht-sent" role="radio" aria-checked="false" tabindex="0" data-part="B" data-idx="${k}">${html}</span>`;
    box.innerHTML = '<div class="excerpt-label">📄 From the story · click one sentence</div>' + d.excerpt.map((runs, i) =>
      `<p class="excerpt-para">${PARA_SPEAK(`Read paragraph ${d.excerptAt + i + 1} aloud`)}<span class="para-text">${wrapWords(hotParaHTML(runs, d.choices, sentence))}</span></p>`).join('');
    box.querySelectorAll('.ht-sent').forEach(el => {
      el.dataset.answer = d.choices[Number(el.dataset.idx)];
      el.onclick = () => this._selectHotSentence(el);
      el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._selectHotSentence(el); } };
    });
    wrap.appendChild(box);
  },

  // One pick; a click on another sentence moves it. (A locked button ignores a click by itself; a span has to be told.)
  _selectHotSentence(el) {
    if (this.questionLocked || el.disabled) return;
    document.querySelectorAll('#answers .ht-sent').forEach(x => {
      x.classList.toggle('selected', x === el);
      x.setAttribute('aria-checked', String(x === el));
    });
    this.ebsrSelections.B = el.dataset.answer;
  },

  /* ── EBSR · PART A + PART B ──────────────────────────
     Both parts render on one screen, the way SBAC shows
     them, and both must be answered before confirm. Each
     part is scored and reported on its own, so a student
     who names the right inference but picks the wrong
     evidence still earns the point they earned (his choice).
     Question 3's Part A opens with the sentence it asks about.
     The 💡 reminder or hint sits under Part A's question.
     Part B's choices are the story's own words; question 10's
     are clicked inside its paragraphs. Returns the reminder. */
  _renderEbsr(q, wrap) {
    this.ebsrSelections = { A: null, B: null };
    wrap.classList.add('ebsr-item');
    let hint = null;

    [['A', q.partA], ['B', q.partB]].forEach(([part, data]) => {
      const block = document.createElement('div');
      block.className = 'ebsr-part';
      block.dataset.part = part;

      const label = document.createElement('div');
      label.className = 'ebsr-label part-' + part;
      label.textContent = 'Part ' + part;
      block.appendChild(label);

      const lead = this._leadHTML(data);
      if (lead) block.insertAdjacentHTML('beforeend', `<div class="ebsr-lead">${lead}</div>`);

      const qRow = document.createElement('div');
      qRow.className = 'ebsr-q-row';
      const qText = document.createElement('div');
      qText.className = 'ebsr-q';
      qText.innerHTML = rich(data.q);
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

      const choiceWrap = document.createElement('div');
      choiceWrap.className = 'ebsr-choices';
      if (q.hot && part === 'B') this._renderHotText(q, choiceWrap, data);
      else this._renderList(q, choiceWrap, data, part);
      block.appendChild(choiceWrap);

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
    el.setAttribute('role', 'status');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._warnTimer);
    this._warnTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  },

  /* The scored parts of the question on the screen with what the student picked: one, or Part A and Part B.
     null = something is still missing, and the student is told what. */
  _answered(q) {
    const part = (label, data, picked, idx) => ({ id: label ? `${q.id}.${label}` : q.id, label, data, picked, right: picked === data.answer,
      pick: dataIndexOf(this.currentForm, this.version, q.id, label, picked), skill: skillFor(q, idx) });
    if (q.type === 'ebsr') {
      const { A, B } = this.ebsrSelections;
      if (A && B) return [part('A', q.partA, A, 0), part('B', q.partB, B, 1)];
      // question 10's Part B has no list: say where its answer is
      this._warn(q.hot && A ? '⚠️ For Part B, click one sentence in the paragraphs.' : '⚠️ Answer both Part A and Part B before you confirm.');
      return null;
    }
    if (this.selectedAnswer) return [part('', q, this.selectedAnswer, 0)];
    this._warn('⚠️ Choose an answer first.');
    return null;
  },

  confirmAnswer() {
    const q = this.currentBank[this.currentIndex];
    if (this.questionLocked) return;
    const parts = this._answered(q);
    if (!parts) return;

    const misses = parts.filter(p => !p.right).map(p => ({
      id: p.id,
      q: p.data.q,
      skill: p.skill,
      yourAnswer: p.picked,
      pick: p.pick,
      correct: p.data.answer,
      explanation: p.data.why[p.picked]
    }));
    const points = parts.length - misses.length;
    const correct = !misses.length;

    this.questionLocked = true;
    this.score += points;
    this.missedQuestions.push(...misses);
    this.picks = Object.assign({}, this.picks, ...parts.map(p => ({ [p.id]: p.pick })));   // saved with the student's place (saveProgress)
    logAnswers(parts);   // 📍 Right Now: a box per scored part
    this.streak = correct ? this.streak + 1 : 0;

    const kind   = feedbackKind(this.currentForm);   // 'why' | 'mark' | 'none'
    const whyOn  = kind === 'why';
    const markOn = kind !== 'none';

    // Freeze the item and mark it up: the right choice green ('why'); the student's pick green or red ('why', 'mark')
    answerControls().forEach(el => { el.disabled = true; if (el.classList.contains('ht-sent')) el.setAttribute('aria-disabled', 'true'); });
    parts.forEach(p => document.querySelectorAll(`#answers [data-answer]${p.label ? `[data-part="${p.label}"]` : ''}`).forEach(el => {
      const isRight = el.dataset.answer === p.data.answer, isPicked = el.dataset.answer === p.picked;
      if (whyOn && isRight) el.classList.add('correct');
      else if (markOn && isPicked) el.classList.add(isRight ? 'correct' : 'incorrect');
    }));

    this._showFeedback(kind === 'none' ? 'saved' : correct ? 'correct' : points ? 'partial' : 'incorrect',
      this._feedbackHTML(parts, points, kind), kind !== 'none');
  },

  /* FEEDBACK AFTER EVERY QUESTION: ✅ or ❌, then one short line for each idea (.fb-line), each read by itself: the Why for
     the choice picked, and after a miss the right answer. A two-part question: Part A and Part B, each its own block. On the
     tests: TEST_FEEDBACK (see CONFIG). */
  _feedbackHTML(parts, points, kind) {
    const line = (html, cls = '') => `<div class="fb-line${cls ? ' ' + cls : ''}">${html}</div>`;
    if (kind === 'none') return line('✔️ <strong>Your answer is saved.</strong>', 'fb-head');
    const head = points === parts.length
      ? `✅ <strong>Correct!</strong>${parts.length > 1 ? ' You got both parts right.' : ''}`
      : points ? '⚠️ <strong>1 of 2 parts right.</strong> You earned 1 point.'
        : `❌ <strong>Not quite.</strong>${parts.length > 1 ? ' Neither part was right.' : ''}`;
    if (kind === 'mark' && parts.length === 1) return line(head, 'fb-head');
    const body = p => {
      const label = p.label ? `<strong class="fb-label">Part ${p.label}:</strong> ${p.right ? '✅' : '❌'} ` : '';
      if (kind === 'mark') return line(label + (p.right ? 'Right.' : 'Not quite.'));
      return line(`${label}<span class="fb-why">${rich(p.data.why[p.picked])}</span>`) +
        (p.right ? '' : line(`The right answer is: <strong>${choiceHTML(p.data.answer)}</strong>`, 'fb-right'));
    };
    return line(head, 'fb-head') + parts.map(p => `<div class="fb-part${p.right ? ' fb-ok' : ' fb-miss'}"${p.label ? ` data-part="${p.label}"` : ''}>${body(p)}</div>`).join('');
  },

  /* The feedback under the question, with its 🔊; it reads itself (next-waits.js holds Next until the voice is done) */
  _showFeedback(look, html, aloud) {
    const fb = document.getElementById('feedback');
    fb.className = 'feedback-box ' + look;
    fb.style.display = 'block';
    fb.innerHTML = (aloud ? '<button class="speak-btn" id="fb-speak-btn" title="Read this aloud" aria-label="Read this aloud">🔊</button>' : '') + `<div class="fb-body">${html}</div>`;
    document.getElementById('confirm-btn').classList.add('hidden');
    document.getElementById('score-text').textContent = `${getFirstName(this.studentName)} · ${this.score}`;
    this._renderStreak();
    this.saveProgress();
    this.startNextTimer();
    if (!aloud) return;
    const btn = document.getElementById('fb-speak-btn');
    btn.onclick = () => speakLines(btn, fb.querySelectorAll('.fb-line'));
    stopActiveSpeech();
    btn.onclick();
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
    const real  = isTest(this.currentForm) ? realTestScore(this.currentBank, this.picks, this.missedQuestions) : null;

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
        done:    true,
        ...(real ? { real: real.right, realTotal: real.total } : {})   // the real test's way, for the menu (tests only)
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
    this._showNextStep(pct, total);   // what opens next, and 📝 Go to Test A after a passed Practice
    const realEl = document.getElementById('final-real');
    realEl.textContent = real ? `On the real test: ${real.right} of ${real.total}` : '';
    realEl.classList.toggle('hidden', !real);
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
            <div style="margin:3px 0;"><strong>${rich(m.q)}</strong></div>
            <div>Your answer: <div class="mi-yours">${choiceHTML(m.yourAnswer)}</div></div>
            <div>✅ Correct: <div class="mi-right">${choiceHTML(m.correct)}</div></div>
            <div class="mi-why">💡 ${rich(m.explanation)}</div>
          </div>`
        ).join('');
    } else {
      missedSec.classList.add('hidden');
    }

    if (pct >= 70) startConfetti(pct);
  },

  /* WHAT OPENS NEXT (the gates): the Warm Up → the Practice → Test A, at 70% of the points. Both the 🔓 line and the button
     say only what is true for this student right now: the best try counts, as on the menu, and a finished test is not "open".
     📝 Go to Test A is Place Value's (12/1, Marcos, a student passed the Practice, then practiced again: "why did he not get
     pushed to the next review"): after the Practice, only when Test A is really open — passed, school hours, not taken yet,
     not a guest. */
  _showNextStep(pct, total) {
    const note = document.getElementById('final-next'), go = document.getElementById('end-next-btn');
    const [form, what] = { W: ['R', 'the Practice'], R: ['A', 'Test A'] }[this.currentForm] || [];
    const name = this.studentName;
    const best = form && !SHARE_MODE && !testDone(name, form) && bestScore(name, this.currentForm);
    const earned = best && passed(name, this.currentForm);
    const score = pct >= PASS_PCT ? score70(this.score, total) : best && `Your best is ${score70(best.score, best.total)}`;
    note.textContent = !best ? ''
      : !earned ? `Get ${needFor(this.currentForm)} of ${total} to open ${what}. You can try again.`
        : formOpen(form) ? `🔓 ${score} — ${what} is open!`
          : schoolOnly(form) ? `🔓 ${score} — you are ready for ${what}. You take it at school.`
            : `🔓 ${score} — you are ready for ${what}. Mr. O will open it.`;
    note.classList.toggle('hidden', !note.textContent);
    go.classList.toggle('hidden', !(earned && form === 'A' && formOpen('A')));
  },

  /* 📝 Go to Test A (the score screen) — the same way in as the menu's button */
  goToTestA() {
    stopConfetti();
    this.attemptStart('A');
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
      <p>Smarter Balanced FIAB Practice · Reading · Mr. O's 4th Grade · Printed: ${new Date().toLocaleString()}</p>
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
  readAloudHushed = true;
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
  note.textContent = "Mr. O will let you know when this is ready!";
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

/* ── PICK UP ON ANY COMPUTER (Marcos 11/12: "i want the kids to have the same experience that they have at home to be
   like they were logging on at school") — spot-sync.js (the same file on every site) keeps a copy of this site's save
   (STORAGE_KEY) on the sheet. At sign-in, checkResume waits for the sheet once (the menu held, "Looking for your saved
   work…") and the copy that is further along is the one "Welcome back! Resume Where I Left Off" shows. */
if (window.SpotSync) SpotSync.init({
  site: 'sbac-inferences-lit-fiab-review', key: STORAGE_KEY, url: SHEET_URL, app,
  who: () => loggedInName,
  skip: () => SHARE_MODE || reviewMode,
  // a save of these questions only: one from before the words changed is never brought back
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
   school waits for the next school day (its Resume button is shut, with a note). The Warm Up and the Practice stay open
   at home. A test already on the screen at 3:10 goes on. The guest view (?share=), Try it and Teacher Access are never shut. */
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

/* A GUEST'S END SCREEN (Marcos 12/11, "fix wording bugs"): a guest never signs in, so nothing about staying signed in and no
   🚪 Sign Out; 📋 Back to My Menu says what a guest's menu is */
if (SHARE_MODE) {
  document.querySelector('#end-screen .signout-row').classList.add('hidden');
  document.querySelector('#end-again-btn .form-btn-sub').textContent = 'Pick any part.';
}

/* the teacher/admin guest link (share.js, Marcos 11/13): its 🧑‍🏫 Teacher / admin guest button opens the Teacher screen, no PIN */
if (window.SHARE_TEACHER) window.SHARE_OPEN_TEACHER = () => app.openTeacher();
