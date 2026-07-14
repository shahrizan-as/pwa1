/* ===========================================================
   ENGLISH DAY · WORD CUP 2026  —  app logic (vanilla JS)
   Mandatory linear flow:  Read → Vocab → Shootout → Match → Final
   =========================================================== */
'use strict';

const $  = (id) => document.getElementById(id);
const shuffle = (a) => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

// Penalty games use this many kicks each (kept short for a 15-min class slot)
const ROUNDS = 6;

/* ---------- Progress / gate ---------- */
const ORDER = ['reading', 'vocab', 'shootout', 'quiz'];
const done = { reading: false, vocab: false, shootout: false, quiz: false };
let scoreShoot = 0, scoreQuiz = 0;

// which stages are unlocked right now
function unlocked(stage) {
  const i = ORDER.indexOf(stage);
  if (i <= 0) return true;                 // reading always open
  return done[ORDER[i - 1]];               // need previous stage finished
}
function resetAll() {
  ORDER.forEach(s => done[s] = false);
  scoreShoot = scoreQuiz = 0;
  paintHome();
}

/* ---------- Navigation (gated) ---------- */
const SCREENS = ['home', 'reading', 'vocab', 'shootout', 'quiz', 'result'];
function go(id, fromHash) {
  if (!SCREENS.includes(id)) id = 'home';
  // gate: block jumping into a locked stage
  if (ORDER.includes(id) && !unlocked(id)) {
    toast('🔒 Habiskan peringkat sebelumnya dahulu!');
    id = 'home';
  }
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (id === 'home')     paintHome();
  if (id === 'reading')  buildReading();
  if (id === 'vocab')    startVocab();
  if (id === 'shootout') startShootout();
  if (id === 'quiz')     startQuiz();
  stopSpeak();
  if (!fromHash && id !== 'result') {
    if (location.hash !== '#' + id) location.hash = id === 'home' ? ' ' : id;
  }
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go]');
  if (!t) return;
  if (t.id === 'startBtn' && !myTeam) {
    toast('👕 Pick your team first!');
    const tp = document.querySelector('.team-pick');
    if (tp) { tp.classList.remove('flash'); void tp.offsetWidth; tp.classList.add('flash'); }
    return;
  }
  go(t.dataset.go);
});
window.addEventListener('hashchange', () => {
  const id = (location.hash || '').replace('#', '').trim();
  go(id || 'home', true);
});

/* ---------- Penalty shootout animation ---------- */
function resetPenalty(pfx) {
  const ball = $(pfx + 'Ball'), keeper = $(pfx + 'Keeper'), shout = $(pfx + 'Shout');
  if (!ball) return;
  ball.className = 'pk-ball'; keeper.className = 'pk-keeper';
  shout.className = 'pk-shout'; shout.textContent = '';
}
function playPenalty(pfx, scored) {
  const ball = $(pfx + 'Ball'), keeper = $(pfx + 'Keeper'), shout = $(pfx + 'Shout');
  if (!ball) return;
  resetPenalty(pfx);
  void ball.offsetWidth;                    // force reflow so animation restarts
  if (scored) {
    const side = Math.random() < 0.5 ? 'l' : 'r';
    ball.classList.add(side === 'l' ? 'goal-l' : 'goal-r');
    keeper.classList.add(side === 'l' ? 'dive-r' : 'dive-l');   // keeper dives the wrong way
    shout.textContent = 'GOAL!'; shout.classList.add('goal', 'show');
  } else {
    ball.classList.add('saved');
    keeper.classList.add('save');
    shout.textContent = 'SAVED!'; shout.classList.add('miss', 'show');
  }
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- Team selection ---------- */
let myTeam = null;
try { myTeam = localStorage.getItem('myTeam'); } catch (e) {}
function team() { return SEMIS.find(s => s.key === myTeam) || SEMIS[0]; }
function paintTeam() {
  document.querySelectorAll('.tp-btn').forEach(b =>
    b.classList.toggle('sel', b.dataset.team === myTeam));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.tp-btn');
  if (!b) return;
  myTeam = b.dataset.team;
  try { localStorage.setItem('myTeam', myTeam); } catch (err) {}
  paintTeam();
  const t = team();
  toast(`${t.flag} You are playing for ${t.name}!`);
});

/* ---------- Home / match schedule paint ---------- */
function paintHome() {
  // line-up strip reflects progress
  document.querySelectorAll('#lineup span').forEach(el => {
    const st = el.dataset.s;
    el.classList.toggle('done', done[st]);
    el.classList.toggle('on', unlocked(st) && !done[st]);
  });
  // start button always points to the first unfinished stage
  const next = ORDER.find(s => !done[s]) || 'reading';
  const sb = $('startBtn');
  if (sb) {
    sb.dataset.go = next;
    sb.textContent = next === 'reading' ? '▶ KICK OFF' : '▶ CONTINUE MATCH';
  }
}

/* ---------- Sound effects (MP3) ---------- */
const SFX = {
  start: new Audio('audio/start-cheer.mp3'),   // stomps · claps · cheering (kick-off)
  goal:  new Audio('audio/goal-shot.mp3')      // commentator: "what an amazing shot!"
};
SFX.start.preload = 'auto';
SFX.goal.preload  = 'auto';
SFX.goal.volume   = 1.0;
SFX.start.volume  = 0.9;
function playSfx(a) {
  try { a.pause(); a.currentTime = 0; a.play().catch(() => {}); } catch (e) {}
}
function stopSfx(a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }

// Play the kick-off cheer the moment the student lands on the page.
// Browsers block autoplay before a gesture, so fall back to the first tap/key.
let startPlayed = false;
function armStartCheer() {
  if (startPlayed) return;
  const fireOnGesture = () => {
    if (startPlayed) return;
    startPlayed = true;
    playSfx(SFX.start);
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(ev =>
      window.removeEventListener(ev, fireOnGesture, true));
  };
  // 1) try immediate autoplay (works on desktop / installed app)
  SFX.start.play().then(() => { startPlayed = true; }).catch(() => {
    // 2) blocked — wait for the student's very first interaction
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(ev =>
      window.addEventListener(ev, fireOnGesture, true));
  });
}

/* ---------- Speech (Text-to-Speech) ---------- */
let voice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  voice = vs.find(v => /en-GB/i.test(v.lang) && /female|zira|hazel|libby|sonia/i.test(v.name))
       || vs.find(v => /en-GB/i.test(v.lang))
       || vs.find(v => /en-US/i.test(v.lang))
       || vs.find(v => /^en/i.test(v.lang))
       || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function stopSpeak() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function say(text, rate = 0.9) {
  if (!('speechSynthesis' in window)) return;
  stopSpeak();
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = voice ? voice.lang : 'en-GB';
  u.rate = rate; u.pitch = 1;
  speechSynthesis.speak(u);
}
function spellOut(word) {
  if (!('speechSynthesis' in window)) return;
  stopSpeak();
  word.toUpperCase().split('').forEach(ch => {
    const u = new SpeechSynthesisUtterance(ch);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-GB'; u.rate = 0.8;
    speechSynthesis.speak(u);
  });
  const w = new SpeechSynthesisUtterance(word);
  if (voice) w.voice = voice; w.rate = 0.85;
  speechSynthesis.speak(w);
}

/* =========================================================
   1 · READING
   ========================================================= */
function buildReading() {
  $('rTitle').textContent = PASSAGE.title;
  $('rMeta').textContent  = PASSAGE.date + '  ·  ' + PASSAGE.author;
  const wordList = WORDS.map(w => w.word).concat(['committed', 'commitments', 'improvement']);
  const rx = new RegExp('\\b(' + [...new Set(wordList)].join('|') + ')\\b', 'gi');
  $('rBody').innerHTML = PASSAGE.paragraphs
    .map(p => '<p>' + p.replace(rx, '<b>$1</b>') + '</p>').join('');
}
$('readAloud').onclick = () => { stopSfx(SFX.start); say(PASSAGE.paragraphs.join(' '), 0.9); $('readStop').style.display = 'inline-flex'; };
$('readStop').onclick = () => { stopSpeak(); $('readStop').style.display = 'none'; };
$('readNext').onclick = () => { done.reading = true; go('vocab'); };

/* =========================================================
   2 · VOCAB SQUAD (must view every card)
   ========================================================= */
let vIdx = 0;
const seen = new Set();
function startVocab() { vIdx = 0; seen.clear(); renderCard(); }
function renderCard() {
  const w = WORDS[vIdx];
  seen.add(vIdx);
  $('flashcard').classList.remove('flipped');
  $('deckCount').textContent = `Player ${vIdx + 1} / ${WORDS.length}`;
  $('fJersey').textContent = `PLAYER #${vIdx + 1}`;
  $('fWord').textContent = w.word;
  $('fPhon').textContent = w.phonetic;
  $('fPos').textContent  = w.pos;
  $('fMean').textContent = w.meaning;
  $('fEx').textContent   = '“' + w.example + '”';
  $('dots').innerHTML = WORDS.map((_, i) =>
    `<span class="dot${i === vIdx ? ' on' : ''}${seen.has(i) ? ' seen' : ''}"></span>`).join('');
  const left = WORDS.length - seen.size;
  const btn = $('vocabNext');
  if (left === 0) { btn.disabled = false; btn.textContent = 'Next: Spelling Shootout →'; }
  else { btn.disabled = true; btn.textContent = `See all cards to continue (${left} left)`; }
}
$('flashcard').onclick = () => {
  const c = $('flashcard');
  c.classList.toggle('flipped');
  if (c.classList.contains('flipped')) say(WORDS[vIdx].word, 0.85);
};
$('cardSpeak').onclick = (e) => { e.stopPropagation(); say(WORDS[vIdx].word, 0.8); };
$('nextCard').onclick = () => { vIdx = (vIdx + 1) % WORDS.length; renderCard(); };
$('prevCard').onclick = () => { vIdx = (vIdx - 1 + WORDS.length) % WORDS.length; renderCard(); };
$('vocabNext').onclick = () => { if (seen.size === WORDS.length) { done.vocab = true; go('shootout'); } };

/* =========================================================
   3 · SPELLING SHOOTOUT
   ========================================================= */
let shList = [], shPos = 0, shGoals = 0, shLocked = false;
function startShootout() {
  shList = shuffle([...WORDS]).slice(0, ROUNDS); shPos = 0; shGoals = 0; shLocked = false;
  $('shTotal').textContent = shList.length;
  renderTrack('shTrack', shList.length, shGoals);
  loadShoot();
}
function renderTrack(id, total, hits) {
  $(id).innerHTML = Array.from({ length: total },
    (_, i) => `<span class="${i < hits ? 'hit' : ''}">⚽</span>`).join('');
}
function loadShoot() {
  shLocked = false;
  const w = shList[shPos];
  $('shGoals').textContent = shGoals;
  $('shRound').textContent = shPos + 1;
  $('shHint').textContent = '_ '.repeat(w.word.length).trim();
  $('shInput').value = '';
  $('shInput').className = 'spell-input';
  $('shFeedback').textContent = '';
  $('shFeedback').className = 'feedback';
  const c = team();
  $('shTaker').innerHTML = `<img class="fl-img" src="${c.img}" alt=""> <b>${c.name}</b> steps up to the spot!`;
  resetPenalty('sh');
  setTimeout(() => { say(w.word, 0.8); $('shInput').focus(); }, 250);
}
$('shPlay').onclick = () => say(shList[shPos].word, 0.75);
function submitShoot() {
  if (shLocked) return;
  const w = shList[shPos];
  const val = $('shInput').value.trim().toLowerCase();
  shLocked = true;
  const scored = val === w.word.toLowerCase();
  playPenalty('sh', scored);
  if (scored) {
    shGoals++;
    $('shInput').classList.add('ok');
    $('shFeedback').textContent = '⚽ GOAL! Perfect spelling!';
    $('shFeedback').className = 'feedback good';
    playSfx(SFX.goal); burst();
  } else {
    $('shInput').classList.add('bad');
    $('shFeedback').innerHTML = `🧤 Saved! Correct: <b>${w.word}</b>`;
    $('shFeedback').className = 'feedback miss';
    spellOut(w.word);
  }
  renderTrack('shTrack', shList.length, shGoals);
  $('shGoals').textContent = shGoals;
  setTimeout(() => {
    shPos++;
    if (shPos >= shList.length) {
      scoreShoot = shGoals; done.shootout = true;
      toast('✅ Spelling done! Next: Meaning Match');
      setTimeout(() => go('quiz'), 900);
    } else loadShoot();
  }, 1600);
}
$('shSubmit').onclick = submitShoot;
$('shInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitShoot(); });

/* =========================================================
   4 · MEANING MATCH (quiz)
   ========================================================= */
let qzList = [], qzPos = 0, qzGoals = 0, qzLocked = false;
function startQuiz() {
  qzList = shuffle([...WORDS]).slice(0, ROUNDS); qzPos = 0; qzGoals = 0; qzLocked = false;
  $('qzTotal').textContent = qzList.length;
  renderTrack('qzTrack', qzList.length, qzGoals);
  loadQuiz();
}
function loadQuiz() {
  qzLocked = false;
  const w = qzList[qzPos];
  $('qzGoals').textContent = qzGoals;
  $('qzRound').textContent = qzPos + 1;
  $('qzWord').textContent = w.word;
  $('qzFeedback').textContent = '';
  $('qzFeedback').className = 'feedback';
  const c = team();
  $('qzTaker').innerHTML = `<img class="fl-img" src="${c.img}" alt=""> <b>${c.name}</b> takes the shot!`;
  resetPenalty('qz');
  const wrong = shuffle(WORDS.filter(x => x.word !== w.word)).slice(0, 3);
  const opts = shuffle([w, ...wrong]);
  $('qzOpts').innerHTML = opts.map(o =>
    `<button class="opt" data-correct="${o.word === w.word}">${o.meaning}</button>`).join('');
  $('qzOpts').querySelectorAll('.opt').forEach(b => b.onclick = () => answerQuiz(b));
  setTimeout(() => say(w.word, 0.85), 150);
}
$('qzPlay').onclick = () => say(qzList[qzPos].word, 0.8);
function answerQuiz(btn) {
  if (qzLocked) return;
  qzLocked = true;
  const correct = btn.dataset.correct === 'true';
  playPenalty('qz', correct);
  $('qzOpts').querySelectorAll('.opt').forEach(b => {
    b.disabled = true;
    if (b.dataset.correct === 'true') b.classList.add('correct');
  });
  if (correct) {
    qzGoals++;
    btn.classList.add('correct');
    $('qzFeedback').textContent = '⚽ GOAL! Betul!';
    $('qzFeedback').className = 'feedback good';
    playSfx(SFX.goal); burst();
  } else {
    btn.classList.add('wrong');
    $('qzFeedback').textContent = '🧤 Saved! See the highlighted answer.';
    $('qzFeedback').className = 'feedback miss';
  }
  renderTrack('qzTrack', qzList.length, qzGoals);
  $('qzGoals').textContent = qzGoals;
  setTimeout(() => {
    qzPos++;
    if (qzPos >= qzList.length) { scoreQuiz = qzGoals; done.quiz = true; showFinal(); }
    else loadQuiz();
  }, 1500);
}

/* =========================================================
   FINAL WHISTLE — overall score across all stages
   ========================================================= */
function showFinal() {
  const total = ROUNDS * 2;                     // spelling + meaning
  const goals = scoreShoot + scoreQuiz;
  const pct = goals / total;
  const band = [...FULLTIME].reverse().find(b => pct >= b.min) || FULLTIME[0];
  const stars = pct >= 0.8 ? '★★★' : pct >= 0.5 ? '★★☆' : pct > 0 ? '★☆☆' : '☆☆☆';
  $('resEmoji').textContent = band.emoji;
  $('resTitle').textContent = band.title;
  $('resStars').textContent = stars;
  const t = team();
  $('resBreak').innerHTML =
    `<div class="brow team-row"><span><img class="fl-img" src="${t.img}" alt=""> Playing for ${t.name}</span><b></b></div>` +
    `<div class="brow"><span>🥅 Spelling Shootout</span><b>${scoreShoot} / ${ROUNDS}</b></div>` +
    `<div class="brow"><span>🧠 Meaning Match</span><b>${scoreQuiz} / ${ROUNDS}</b></div>` +
    `<div class="brow total"><span>🏆 FULL-TIME SCORE</span><b>${goals} / ${total}</b></div>`;
  $('resMsg').textContent = band.msg;
  go('result');
  if (pct >= 0.5) { partyConfetti(); playSfx(SFX.start); }
  setTimeout(() => say('Full time! You scored ' + goals + ' out of ' + total, 0.95), 700);
}
$('resAgain').onclick = () => { resetAll(); go('reading'); };

/* =========================================================
   CONFETTI
   ========================================================= */
function burst() { for (let i = 0; i < 14; i++) spawnConfetti(1200); }
function partyConfetti() { for (let i = 0; i < 90; i++) setTimeout(() => spawnConfetti(2600), i * 18); }
function spawnConfetti(life) {
  const colors = ['#facc15', '#16a34a', '#ffffff', '#38bdf8', '#e11d48'];
  const c = document.createElement('div');
  c.className = 'confetti';
  c.style.left = Math.random() * 100 + 'vw';
  c.style.background = colors[Math.floor(Math.random() * colors.length)];
  c.style.animation = `fall ${1 + Math.random() * 1.5}s linear forwards`;
  document.body.appendChild(c);
  setTimeout(() => c.remove(), life);
}

/* =========================================================
   PWA install + service worker
   ========================================================= */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredPrompt = e; $('installBar').style.display = 'flex';
});
$('installBtn').onclick = async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt(); await deferredPrompt.userChoice;
  deferredPrompt = null; $('installBar').style.display = 'none';
};
window.addEventListener('appinstalled', () => { $('installBar').style.display = 'none'; });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  paintTeam();
  paintHome();
  armStartCheer();                       // kick-off cheer on arrival (or first tap)
  const id = (location.hash || '').replace('#', '').trim();
  if (id && SCREENS.includes(id)) go(id, true);
});
