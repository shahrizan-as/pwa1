/* ===========================================================
   ENGLISH DAY · WORD CUP 2026  —  app logic (vanilla JS)
   Mandatory linear flow:  Read → Vocab → Shootout → Match → Final
   =========================================================== */
'use strict';

const $  = (id) => document.getElementById(id);
const shuffle = (a) => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

/* ---------- Progress / gate ---------- */
const ORDER = ['reading', 'vocab', 'match'];
const done = { reading: false, vocab: false, match: false };

// which stages are unlocked right now
function unlocked(stage) {
  const i = ORDER.indexOf(stage);
  if (i <= 0) return true;                 // reading always open
  return done[ORDER[i - 1]];               // need previous stage finished
}
function resetAll() {
  ORDER.forEach(s => done[s] = false);
  tournamentActive = false;
  paintHome();
}

/* ---------- Navigation (gated) ---------- */
const SCREENS = ['home', 'reading', 'vocab', 'match', 'roundend', 'result'];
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
  if (id === 'home')     { tournamentActive = false; paintHome(); }
  if (id === 'reading')  buildReading();
  if (id === 'vocab')    startVocab();
  if (id === 'match' && !tournamentActive) startTournament();
  stopSpeak();
  if (!fromHash && id !== 'result' && id !== 'roundend') {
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
$('vocabNext').onclick = () => { if (seen.size === WORDS.length) { done.vocab = true; go('match'); } };

/* =========================================================
   KNOCKOUT TOURNAMENT  —  Quarter-Final → Semi-Final → Final
   Each round is a penalty shootout that mixes spelling & meaning.
   The student's chosen team must beat 3 rivals to lift the cup.
   ========================================================= */
const TOURN = [
  { key: 'quarter', name: 'Quarter-Final', emoji: '⚽', kicks: 4 },
  { key: 'semi',    name: 'Semi-Final',    emoji: '🔥', kicks: 4 },
  { key: 'final',   name: 'Final',         emoji: '🏆', kicks: 4 }
];
let tournamentActive = false;
let tRounds = [];        // [[kick,...], [kick,...], [kick,...]]
let opps = [];          // opponent team for each round
let roundIdx = 0, kickPos = 0, roundGoals = 0, totalGoals = 0, mLocked = false;

function renderTrack(id, total, hits) {
  $(id).innerHTML = Array.from({ length: total },
    (_, i) => `<span class="${i < hits ? 'hit' : ''}">⚽</span>`).join('');
}

function startTournament() {
  tournamentActive = true;
  const words = shuffle([...WORDS]);                 // 12 words, one per kick
  tRounds = []; let wi = 0;
  TOURN.forEach(r => {
    const kicks = [];
    for (let i = 0; i < r.kicks; i++) {
      kicks.push({ w: words[wi % words.length], type: i % 2 === 0 ? 'spell' : 'meaning' });
      wi++;
    }
    tRounds.push(kicks);
  });
  opps = shuffle(SEMIS.filter(s => s.key !== team().key)).slice(0, TOURN.length);
  roundIdx = 0; totalGoals = 0;
  startRound();
}

function startRound() {
  roundGoals = 0; kickPos = 0;
  const r = TOURN[roundIdx], opp = opps[roundIdx], me = team();
  $('mTitle').textContent = `${r.emoji} ${r.name}`;
  $('mMyFlag').src = me.img; $('mMyName').textContent = me.name;
  $('mOppFlag').src = opp.img; $('mOppName').textContent = opp.name;
  $('mMyScore').textContent = '0'; $('mOppScore').textContent = '0';
  renderTrack('mTrack', r.kicks, 0);
  toast(`${r.emoji} ${r.name}: ${me.name} vs ${opp.name}`);
  loadKick();
}

function loadKick() {
  mLocked = false;
  const kick = tRounds[roundIdx][kickPos];
  const me = team();
  $('mTaker').innerHTML = `<img class="fl-img" src="${me.img}" alt=""> <b>${me.name}</b> · kick ${kickPos + 1} of ${TOURN[roundIdx].kicks}`;
  $('mFeedback').textContent = ''; $('mFeedback').className = 'feedback';
  resetPenalty('m');
  if (kick.type === 'spell') {
    $('mSpell').style.display = 'block';
    $('mMeaning').style.display = 'none';
    $('mSpellAction').style.display = 'flex';
    $('mHint').textContent = '_ '.repeat(kick.w.word.length).trim();
    $('mInput').value = ''; $('mInput').className = 'spell-input';
    setTimeout(() => { say(kick.w.word, 0.8); $('mInput').focus(); }, 250);
  } else {
    $('mSpell').style.display = 'none';
    $('mMeaning').style.display = 'block';
    $('mSpellAction').style.display = 'none';
    $('mWord').textContent = kick.w.word;
    const wrong = shuffle(WORDS.filter(x => x.word !== kick.w.word)).slice(0, 3);
    const opts = shuffle([kick.w, ...wrong]);
    $('mOpts').innerHTML = opts.map(o =>
      `<button class="opt" data-correct="${o.word === kick.w.word}">${o.meaning}</button>`).join('');
    $('mOpts').querySelectorAll('.opt').forEach(b => b.onclick = () => resolveKick(b.dataset.correct === 'true', b));
    setTimeout(() => say(kick.w.word, 0.85), 150);
  }
}

function currentWord() { return tRounds[roundIdx][kickPos].w; }
$('mPlay').onclick  = () => say(currentWord().word, 0.75);
$('mPlay2').onclick = () => say(currentWord().word, 0.8);

function submitSpell() {
  if (mLocked) return;
  const kick = tRounds[roundIdx][kickPos];
  const scored = $('mInput').value.trim().toLowerCase() === kick.w.word.toLowerCase();
  $('mInput').classList.add(scored ? 'ok' : 'bad');
  if (!scored) spellOut(kick.w.word);
  resolveKick(scored, null);
}
$('mSubmit').onclick = submitSpell;
$('mInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitSpell(); });

function resolveKick(scored, btn) {
  if (mLocked) return;
  mLocked = true;
  const kick = tRounds[roundIdx][kickPos];
  playPenalty('m', scored);
  if (btn) {   // meaning mode: reveal answers
    $('mOpts').querySelectorAll('.opt').forEach(b => {
      b.disabled = true;
      if (b.dataset.correct === 'true') b.classList.add('correct');
    });
    if (!scored) btn.classList.add('wrong');
  }
  if (scored) {
    roundGoals++; totalGoals++;
    $('mFeedback').textContent = '⚽ GOAL! Betul!';
    $('mFeedback').className = 'feedback good';
    playSfx(SFX.goal); burst();
  } else {
    $('mFeedback').innerHTML = kick.type === 'spell'
      ? `🧤 Saved! Correct: <b>${kick.w.word}</b>`
      : '🧤 Saved! See the highlighted answer.';
    $('mFeedback').className = 'feedback miss';
  }
  $('mMyScore').textContent = roundGoals;
  renderTrack('mTrack', TOURN[roundIdx].kicks, roundGoals);
  setTimeout(() => {
    kickPos++;
    if (kickPos >= TOURN[roundIdx].kicks) endRound();
    else loadKick();
  }, kick.type === 'spell' ? 1600 : 1400);
}

function endRound() {
  const me = team(), opp = opps[roundIdx];
  const oppG = roundGoals === 0 ? 0 : roundGoals - 1;   // student always edges through
  $('mOppScore').textContent = oppG;
  const isFinal = roundIdx === TOURN.length - 1;
  if (isFinal) { done.match = true; showChampion(oppG); return; }

  const next = TOURN[roundIdx + 1];
  $('reEmoji').textContent = '✅';
  $('reTitle').textContent = `Through to the ${next.name}!`;
  $('reScore').innerHTML =
    `<img class="fl-img" src="${me.img}" alt=""> <b>${me.name} ${roundGoals}</b>` +
    ` <span class="dash">–</span> ` +
    `<b>${oppG} ${opp.name}</b> <img class="fl-img" src="${opp.img}" alt="">`;
  $('reMsg').textContent = `Next up: ${me.name} vs ${opps[roundIdx + 1].name}. Keep scoring!`;
  $('reNext').textContent = `Play the ${next.name} →`;
  go('roundend');
  playSfx(SFX.goal);
  say(`${me.name} win ${roundGoals} to ${oppG}! Through to the ${next.name}!`, 0.95);
}
$('reNext').onclick = () => { roundIdx++; go('match'); startRound(); };

/* =========================================================
   CHAMPIONS — lift the World Cup
   ========================================================= */
function showChampion(oppG) {
  tournamentActive = false;
  const me = team();
  const total = TOURN.reduce((s, r) => s + r.kicks, 0);   // 12
  const pct = totalGoals / total;
  const stars = pct >= 0.8 ? '★★★' : pct >= 0.5 ? '★★☆' : pct > 0 ? '★☆☆' : '☆☆☆';
  $('resEmoji').textContent = '🏆';
  $('resTitle').textContent = `${me.name} are World Champions!`;
  $('resStars').textContent = stars;
  $('resBreak').innerHTML =
    `<div class="brow team-row"><span><img class="fl-img" src="${me.img}" alt=""> Champions: ${me.name}</span><b>🏆</b></div>` +
    `<div class="brow"><span>${TOURN[0].emoji} Quarter-Final</span><b>WON</b></div>` +
    `<div class="brow"><span>${TOURN[1].emoji} Semi-Final</span><b>WON</b></div>` +
    `<div class="brow"><span>${TOURN[2].emoji} Final</span><b>WON</b></div>` +
    `<div class="brow total"><span>⚽ TOTAL GOALS</span><b>${totalGoals} / ${total}</b></div>`;
  $('resMsg').textContent = pct >= 0.8
    ? 'Flawless run — a true Word Cup legend! 🌟'
    : 'Champions of the world! Play again to beat your goals.';
  go('result');
  partyConfetti(); playSfx(SFX.start);
  setTimeout(() => say(`Champions! ${me.name} lift the World Cup with ${totalGoals} goals!`, 0.95), 700);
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
