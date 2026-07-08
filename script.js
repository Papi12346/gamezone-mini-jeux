// ============================================================
//  ÉTAT DU JEU — localStorage
// ============================================================
const STATE_KEY = 'gamezone_v1';
let state = loadState();

function defaultState() {
  return {
    score: 0, wins: 0, games: 0,
    ppc: { w: 0, d: 0, l: 0 },
    quizBest: 0,
    memBest: 999,
    badges: {},
    xp: 0
  };
}
function loadState() {
  try { return Object.assign(defaultState(), JSON.parse(localStorage.getItem(STATE_KEY)) || {}); }
  catch { return defaultState(); }
}
function saveState() {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

// ============================================================
//  NIVEAUX & XP
// ============================================================
const LEVELS = [
  { name: '🎮 DÉBUTANT',  xp: 0    },
  { name: '⚔️ APPRENTI', xp: 100  },
  { name: '🏆 CONFIRMÉ', xp: 250  },
  { name: '💎 EXPERT',   xp: 500  },
  { name: '👑 PRO',      xp: 1000 }
];

function getLevel(xp) {
  let l = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) l = i;
  return l;
}

function updateXP(gain) {
  const lvlBefore = getLevel(state.xp);
  state.xp += gain;
  const lvlAfter = getLevel(state.xp);
  if (lvlAfter > lvlBefore) {
    showToast(`🎉 NIVEAU SUPÉRIEUR ! ${LEVELS[lvlAfter].name}`);
  }
  renderXP();
}

function renderXP() {
  const l   = getLevel(state.xp);
  const cur = state.xp - LEVELS[l].xp;
  const max = l < LEVELS.length - 1 ? LEVELS[l + 1].xp - LEVELS[l].xp : 999;
  const pct = l < LEVELS.length - 1 ? Math.min(100, (cur / max) * 100) : 100;

  document.getElementById('xp-fill').style.width       = pct + '%';
  document.getElementById('xp-cur').textContent        = cur;
  document.getElementById('xp-max').textContent        = l < LEVELS.length - 1 ? max : '∞';
  document.getElementById('xp-level-name').textContent = LEVELS[l].name;
  document.getElementById('hdr-level').textContent     = LEVELS[l].name;

  for (let i = 0; i < 5; i++) {
    document.getElementById('tier-' + i).classList.toggle('active', i === l);
  }
}

// ============================================================
//  BADGES
// ============================================================
const BADGES = [
  { id: 'first_win',    icon: '🥇', name: '1ère Victoire',  desc: 'Gagne 1 partie',        check: s => s.wins >= 1 },
  { id: 'wins3',        icon: '🏆', name: 'Hat-trick',      desc: '3 victoires',           check: s => s.wins >= 3 },
  { id: 'wins10',       icon: '🌟', name: 'Vétéran',        desc: '10 victoires',          check: s => s.wins >= 10 },
  { id: 'score100',     icon: '💯', name: '100 Points',     desc: 'Atteins 100 pts',       check: s => s.score >= 100 },
  { id: 'score500',     icon: '💰', name: '500 Points',     desc: 'Atteins 500 pts',       check: s => s.score >= 500 },
  { id: 'ppc5w',        icon: '✊', name: 'Poing de fer',   desc: '5 victoires PPC',       check: s => s.ppc.w >= 5 },
  { id: 'quiz_perfect', icon: '🧠', name: 'Génie',          desc: 'Quiz parfait 10/10',    check: s => s.quizBest >= 10 },
  { id: 'mem_fast',     icon: '⚡', name: 'Flash',          desc: 'Memory en ≤20 coups',   check: s => s.memBest <= 20 },
  { id: 'games10',      icon: '🎮', name: 'Joueur assidu',  desc: '10 parties jouées',     check: s => s.games >= 10 },
  { id: 'pro_level',    icon: '👑', name: 'Légende',        desc: 'Atteins le niveau PRO', check: s => getLevel(s.xp) >= 4 },
];

function checkBadges() {
  BADGES.forEach(b => {
    if (!state.badges[b.id] && b.check(state)) {
      state.badges[b.id] = true;
      showToast(`🏅 Badge débloqué : ${b.icon} ${b.name}`);
    }
  });
  renderBadges();
}

function renderBadges() {
  const g = document.getElementById('badges-grid');
  g.innerHTML = '';
  BADGES.forEach(b => {
    const earned = !!state.badges[b.id];
    g.innerHTML += `<div class="badge ${earned ? 'earned' : ''}" title="${b.desc}">
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-req">${b.desc}</div>
    </div>`;
  });
  document.getElementById('stat-badges').textContent = Object.keys(state.badges).length;
}

// ============================================================
//  HUD & STATS
// ============================================================
function addScore(pts, x, y) {
  state.score += pts;
  state.games++;
  updateXP(pts);
  renderStats();
  saveState();
  checkBadges();

  if (pts > 0) {
    const el = document.createElement('div');
    el.className   = 'score-popup';
    el.textContent = '+' + pts;
    el.style.left  = (x || window.innerWidth / 2) + 'px';
    el.style.top   = (y || window.innerHeight / 2) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }
}

function renderStats() {
  document.getElementById('stat-score').textContent = state.score;
  document.getElementById('stat-wins').textContent  = state.wins;
  document.getElementById('stat-games').textContent = state.games;
  document.getElementById('hdr-score').textContent  = state.score;
}

// ============================================================
//  TOAST
// ============================================================
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

// ============================================================
//  PANELS
// ============================================================
function openGame(id) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + id).classList.add('active');
  document.getElementById('panel-' + id).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (id === 'quiz')   startQuiz();
  if (id === 'memory') initMemory();
}

function closeGame(id) {
  document.getElementById('panel-' + id).classList.remove('active');
}

// ============================================================
//  JEU 1 — PIERRE / PAPIER / CISEAUX
// ============================================================
const PPC_ICONS = { pierre: '✊', papier: '🤚', ciseaux: '✌️' };
const PPC_WIN   = { pierre: 'ciseaux', papier: 'pierre', ciseaux: 'papier' };

function playPPC(choice) {
  const opts = ['pierre', 'papier', 'ciseaux'];
  const ia   = opts[Math.floor(Math.random() * 3)];

  document.getElementById('ppc-player').textContent = PPC_ICONS[choice];
  document.getElementById('ppc-ia').textContent     = PPC_ICONS[ia];

  let res, msg, cls;
  if (choice === ia) {
    res = 'draw'; msg = 'ÉGALITÉ !'; cls = 'draw';
  } else if (PPC_WIN[choice] === ia) {
    res = 'win'; msg = 'VICTOIRE ! +10 pts'; cls = 'win';
  } else {
    res = 'lose'; msg = 'DÉFAITE…'; cls = 'lose';
  }

  const el = document.getElementById('ppc-result');
  el.textContent = msg;
  el.className   = 'ppc-result ' + cls;

  if (res === 'win')       { state.wins++; state.ppc.w++; addScore(10); }
  else if (res === 'draw') { state.ppc.d++; addScore(0); }
  else                     { state.ppc.l++; addScore(0); }

  document.getElementById('ppc-w').textContent = state.ppc.w;
  document.getElementById('ppc-d').textContent = state.ppc.d;
  document.getElementById('ppc-l').textContent = state.ppc.l;

  saveState();
  checkBadges();
}

// ============================================================
//  JEU 2 — QUIZ GAMING
// ============================================================
const QUESTIONS = [
  { q: "Quelle est la console de jeu la plus vendue de tous les temps ?",      opts: ["PlayStation 2", "Nintendo DS", "Game Boy", "Xbox 360"], a: 0 },
  { q: "Dans quel jeu incarne-t-on le personnage de Link ?",                    opts: ["Hyrule Warriors", "The Legend of Zelda", "Fire Emblem", "Metroid"], a: 1 },
  { q: "Quel studio a créé la saga 'Uncharted' ?",                             opts: ["Santa Monica Studio", "Naughty Dog", "Rockstar Games", "Insomniac"], a: 1 },
  { q: "Combien de vies par défaut dans Super Mario Bros original ?",           opts: ["2", "3", "5", "10"], a: 1 },
  { q: "Quel est le vrai nom de Lara Croft dans Tomb Raider ?",                opts: ["Lara Smith", "Lara Croft", "Lara Windsor", "Lara Drake"], a: 1 },
  { q: "Dans Minecraft, quel matériau est le plus résistant (naturellement) ?", opts: ["Or", "Diamant", "Obsidienne", "Bedrock"], a: 3 },
  { q: "GTA V a été développé par quel studio ?",                              opts: ["Ubisoft", "EA Games", "Rockstar Games", "Activision"], a: 2 },
  { q: "Quel personnage est la mascotte de Nintendo ?",                         opts: ["Kirby", "Donkey Kong", "Mario", "Link"], a: 2 },
  { q: "Dans Fortnite, combien de joueurs composent une partie Battle Royale ?",opts: ["50", "75", "100", "150"], a: 2 },
  { q: "Quel est le nom du dragon dans 'Spyro the Dragon' ?",                  opts: ["Sparx", "Cynder", "Spyro", "Gnasty"], a: 2 },
];

let qIndex = 0, qScore = 0, qAnswered = false;

function startQuiz() {
  qIndex = 0; qScore = 0; qAnswered = false;
  document.getElementById('quiz-content').style.display = '';
  document.getElementById('quiz-end').style.display     = 'none';
  showQuestion();
}

function showQuestion() {
  qAnswered = false;
  const q = QUESTIONS[qIndex];

  document.getElementById('quiz-prog').style.width     = ((qIndex / QUESTIONS.length) * 100) + '%';
  document.getElementById('quiz-qnum').textContent     = `Question ${qIndex + 1} / ${QUESTIONS.length}`;
  document.getElementById('quiz-question').textContent = q.q;
  document.getElementById('quiz-feedback').textContent = '';
  document.getElementById('quiz-feedback').className   = 'quiz-feedback';

  const letters = ['A', 'B', 'C', 'D'];
  document.getElementById('quiz-opts').innerHTML = q.opts.map((o, i) =>
    `<button class="quiz-opt" onclick="answerQuiz(${i})">
      <div class="quiz-opt-letter">${letters[i]}</div> ${o}
    </button>`
  ).join('');
}

function answerQuiz(idx) {
  if (qAnswered) return;
  qAnswered = true;
  const q    = QUESTIONS[qIndex];
  const btns = document.querySelectorAll('.quiz-opt');

  btns.forEach((b, i) => {
    if (i === q.a)                     b.classList.add('correct');
    else if (i === idx && idx !== q.a) b.classList.add('wrong');
    else                               b.classList.add('disabled');
  });

  const fb = document.getElementById('quiz-feedback');
  if (idx === q.a) {
    qScore++;
    fb.textContent = '✓ Bonne réponse ! +15 pts';
    fb.className   = 'quiz-feedback ok';
    state.wins++;
    addScore(15);
  } else {
    fb.textContent = '✗ Mauvaise réponse';
    fb.className   = 'quiz-feedback bad';
    addScore(0);
  }

  setTimeout(() => {
    qIndex++;
    if (qIndex < QUESTIONS.length) showQuestion();
    else endQuiz();
  }, 1400);
}

function endQuiz() {
  document.getElementById('quiz-content').style.display = 'none';
  document.getElementById('quiz-end').style.display     = '';
  document.getElementById('quiz-end-score').textContent = `${qScore} / ${QUESTIONS.length}`;

  const msgs = [
    'Pas mal pour commencer 💪',
    'Continuez, vous progressez !',
    'Bon travail 👍',
    'Très bien joué ! 🎉',
    'PARFAIT ! Génie du gaming 🧠'
  ];
  document.getElementById('quiz-end-msg').textContent =
    msgs[Math.min(Math.floor(qScore / 2), msgs.length - 1)];

  if (qScore > state.quizBest) state.quizBest = qScore;
  saveState();
  checkBadges();
}

// ============================================================
//  JEU 3 — MEMORY
// ============================================================
const MEM_EMOJIS = ['🎮', '🕹️', '🏆', '⚡', '🔥', '💎', '🎯', '🌟'];
let memCards = [], memFlipped = [], memMatched = 0, memMoves = 0, memLock = false;

function initMemory() {
  memMatched = 0; memMoves = 0; memFlipped = []; memLock = false;
  document.getElementById('mem-moves').textContent = 0;
  document.getElementById('mem-pairs').textContent = 0;
  document.getElementById('mem-end').style.display = 'none';

  const pairs = [...MEM_EMOJIS, ...MEM_EMOJIS].sort(() => Math.random() - .5);
  memCards = pairs;

  document.getElementById('mem-board').innerHTML = pairs.map((e, i) =>
    `<div class="mem-card" id="mc${i}" onclick="flipCard(${i})">
      <div class="mem-back">?</div>
      <div class="mem-face">${e}</div>
    </div>`
  ).join('');
}

function flipCard(i) {
  if (memLock) return;
  const el = document.getElementById('mc' + i);
  if (el.classList.contains('flipped') || el.classList.contains('matched')) return;

  el.classList.add('flipped');
  memFlipped.push(i);

  if (memFlipped.length === 2) {
    memLock = true;
    memMoves++;
    document.getElementById('mem-moves').textContent = memMoves;

    const [a, b] = memFlipped;
    if (memCards[a] === memCards[b]) {
      document.getElementById('mc' + a).classList.add('matched');
      document.getElementById('mc' + b).classList.add('matched');
      memMatched++;
      document.getElementById('mem-pairs').textContent = memMatched;
      state.wins++;
      addScore(5);
      memFlipped = []; memLock = false;
      if (memMatched === 8) endMemory();
    } else {
      setTimeout(() => {
        document.getElementById('mc' + a).classList.remove('flipped');
        document.getElementById('mc' + b).classList.remove('flipped');
        memFlipped = []; memLock = false;
      }, 900);
    }
  }
}

function endMemory() {
  const bonus = Math.max(0, 100 - memMoves * 3);
  addScore(bonus);
  if (memMoves < state.memBest) state.memBest = memMoves;
  saveState();
  checkBadges();
  document.getElementById('mem-end-txt').textContent =
    `🎉 Terminé en ${memMoves} coups ! +${bonus} pts bonus`;
  document.getElementById('mem-end').style.display = '';
}

// ============================================================
//  INITIALISATION
// ============================================================
renderStats();
renderBadges();
renderXP();