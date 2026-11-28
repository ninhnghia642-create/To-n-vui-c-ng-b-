// =========================================================
// TOÁN VUI CÙNG BÉ - BẢN HOÀN CHỈNH (4 MỨC ĐỘ, MẸO & LOGIC)
// =========================================================

const state = {
  grade: 'multiplication',
  difficulty: 'easy', // 'easy' | 'medium' | 'hard' | 'extreme'
  mode: 'flashcard',
  stars: Number(localStorage.getItem('math_stars') || 0),
  streak: Number(localStorage.getItem('math_streak') || 0),
  sound: true,
  usedSignatures: new Set(),
  history: []
};

const gradeNames = {
  multiplication: '✖️ Bảng Nhân (2 - 9)',
  division: '➗ Bảng Chia (2 - 9)',
  plusminus: '➕➖ Bảng Cộng Trừ & Mẹo Bàn Tay',
  '1': '🌱 Toán Lớp 1',
  '2': '🌿 Toán Lớp 2',
  '3': '🌳 Toán Lớp 3',
  '4': '🚀 Toán Lớp 4',
  '5': '🏆 Toán Lớp 5'
};

const diffNames = {
  easy: '🌱 Dễ',
  medium: '🌿 Vừa',
  hard: '🔥 Khó',
  extreme: '👑 Cực kỳ khó'
};

const POSTER_COLORS = ['#fef08a', '#bae6fd', '#bbf7d0', '#fed7aa', '#fbcfe8', '#ddd6fe', '#fecaca', '#99f6e4'];
const icons = ['🍎', '🍬', '⭐', '🎈', '🚗', '🐱', '🐟', '🌸', '🎁', '✏️'];

let audioCtx = null;

function playTone(freq, type = 'sine', duration = 0.15) {
  if (!state.sound) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.16, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (_) {}
}

function playSuccess() {
  playTone(523.25, 'triangle', 0.12);
  setTimeout(() => playTone(659.25, 'triangle', 0.18), 110);
}

function playError() {
  playTone(210, 'sawtooth', 0.24);
}

function updateStatsUI() {
  const sEl = document.getElementById('starCount');
  const stEl = document.getElementById('streakCount');
  if (sEl) sEl.textContent = String(state.stars);
  if (stEl) stEl.textContent = String(state.streak);
  localStorage.setItem('math_stars', String(state.stars));
  localStorage.setItem('math_streak', String(state.streak));
}

function syncExtremeNote() {
  const note = document.getElementById('extremeBadgeNote');
  if (!note) return;
  note.classList.toggle('hidden', state.difficulty !== 'extreme');
}

document.addEventListener('DOMContentLoaded', () => {
  updateStatsUI();
  syncExtremeNote();

  document.querySelectorAll('.grade-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.grade-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.grade = btn.dataset.grade || 'multiplication';
      state.usedSignatures.clear();
      playTone(440, 'sine', 0.08);
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.difficulty = btn.dataset.diff || 'easy';
      state.usedSignatures.clear();
      syncExtremeNote();
      playTone(500, 'sine', 0.08);
    });
  });

  const soundBtn = document.getElementById('soundToggle');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      state.sound = !state.sound;
      soundBtn.textContent = state.sound ? '🔊' : '🔇';
    });
  }

  const fcInput = document.getElementById('fcUserAnswer');
  if (fcInput) {
    fcInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitFlashcardAnswer();
      }
    });
  }
});

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeOptions(correctVal) {
  const set = new Set([String(correctVal)]);
  const num = Number(correctVal);
  const isDecimal = String(correctVal).includes('.');
  let guard = 0;

  while (set.size < 4 && guard < 60) {
    guard++;
    if (!Number.isNaN(num)) {
      const deltas = isDecimal ? [-1.5, -0.5, 0.5, 1.5, 2, -2] : [-8, -5, -3, -2, -1, 1, 2, 3, 5, 8, 10];
      const delta = deltas[rand(0, deltas.length - 1)];
      const cand = isDecimal ? +(num + delta).toFixed(2) : Math.round(num + delta);
      if (cand >= 0 && String(cand) !== String(correctVal)) {
        set.add(String(cand));
      }
    } else {
      set.add(String(rand(1, 50)));
    }
  }
  while (set.size < 4) set.add(String(rand(1, 99)));
  return shuffle(Array.from(set));
}

// =========================================================
// KHO SINH ĐỀ: 4 MỨC ĐỘ, MẸO BÀN TAY & TƯ DUY LOGIC
// =========================================================

function generateExtremeLogicItem(grade) {
  const pool = [];

  if (['1', '2', 'plusminus', 'multiplication', 'division'].includes(grade)) {
    const up = rand(4, 9);
    const down = rand(3, 8);
    pool.push({
      tag: '👑 Cực kỳ khó • Tư duy xếp hàng',
      q: `Trong hàng dọc, bé đứng thứ ${up} từ trên xuống và thứ ${down} từ dưới lên. Hàng có bao nhiêu bạn?`,
      a: String(up + down - 1),
      tip: `Bạn đó được đếm 2 lần nên tổng = ${up} + ${down} - 1 = ${up + down - 1}.`
    });

    const start = rand(2, 9);
    const step = rand(3, 6);
    pool.push({
      tag: '👑 Cực kỳ khó • Quy luật dãy số',
      q: `Số tiếp theo của dãy: ${start}; ${start + step}; ${start + step * 2}; ${start + step * 3}; ... là mấy?`,
      a: String(start + step * 4),
      tip: `Mỗi số tăng thêm ${step} đơn vị -> ${start + step * 3} + ${step} = ${start + step * 4}.`
    });

    const cat = rand(3, 7);
    pool.push({
      tag: '👑 Cực kỳ khó • Cân thăng bằng',
      q: `🐱 Mèo nặng ${cat}kg. 🐶 Chó nặng gấp 2 lần Mèo cộng thêm 2kg. Cả Chó và Mèo nặng mấy kg?`,
      a: String(cat + (cat * 2 + 2)),
      tip: `Chó nặng ${cat} × 2 + 2 = ${cat * 2 + 2}kg. Tổng hai con = ${cat + (cat * 2 + 2)}kg.`
    });

    const diffAge = rand(3, 7);
    const later = rand(4, 10);
    pool.push({
      tag: '👑 Cực kỳ khó • Bài toán tuổi',
      q: `Năm nay anh hơn em ${diffAge} tuổi. Hỏi ${later} năm nữa anh hơn em bao nhiêu tuổi?`,
      a: String(diffAge),
      tip: `Hiệu số tuổi không đổi theo thời gian, vẫn là ${diffAge} tuổi.`
    });
  }

  if (['3', '4', '5', 'plusminus', 'multiplication', 'division'].includes(grade)) {
    const trees = rand(6, 12);
    const gap = rand(4, 8);
    pool.push({
      tag: '👑 Cực kỳ khó • Toán trồng cây',
      q: `🌳 Trồng ${trees} cây thẳng hàng (có cây ở 2 đầu), mỗi cây cách nhau ${gap}m. Đoạn đường dài mấy mét?`,
      a: String((trees - 1) * gap),
      tip: `Số khoảng cách = ${trees} - 1 = ${trees - 1}. Độ dài = ${trees - 1} × ${gap} = ${(trees - 1) * gap}m.`
    });

    const mul = rand(2, 4);
    const add = rand(3, 9);
    const secret = rand(5, 12);
    const target = secret * mul + add;
    pool.push({
      tag: '👑 Cực kỳ khó • Tính ngược từ cuối',
      q: `🔄 Lấy một số nhân với ${mul} rồi cộng ${add} thì được ${target}. Tìm số đó?`,
      a: String(secret),
      tip: `Đi ngược: (${target} - ${add}) : ${mul} = ${secret}.`
    });

    const hens = rand(4, 8);
    const dogs = rand(3, 7);
    const heads = hens + dogs;
    const legs = hens * 2 + dogs * 4;
    pool.push({
      tag: '👑 Cực kỳ khó • Giả thiết tạm (Gà & Chó)',
      q: `🐔🐶 Vừa gà vừa chó có ${heads} con và ${legs} chân. Hỏi có bao nhiêu con CHÓ?`,
      a: String(dogs),
      tip: `Giả sử cả ${heads} con đều là gà thì có ${heads * 2} chân, hụt ${legs - heads * 2} chân -> ${dogs} con chó.`
    });
  }

  return pool[rand(0, pool.length - 1)];
}

function generateStoryProblem(grade, diff) {
  if (diff === 'extreme') return generateExtremeLogicItem(grade);

  const stories = [
    {
      tag: '📖 Toán đố lời văn',
      q: `🍎 Lan có 14 quả táo, mẹ cho thêm 9 quả. Hỏi Lan có tổng cộng bao nhiêu quả táo?`,
      a: `23`,
      tip: `Mẹo cộng qua 10: 14 + 6 = 20, thêm 3 = 23.`
    },
    {
      tag: '📖 Toán đố lời văn',
      q: `🚗 Bãi đỗ xe có 45 ô tô, có 18 xe rời đi. Hỏi còn lại bao nhiêu ô tô?`,
      a: `27`,
      tip: `Mẹo trừ nhẩm: 45 - 20 = 25, trừ dư 2 nên cộng lại 2 = 27.`
    },
    {
      tag: '📖 Toán đố lời văn',
      q: `🎁 Chia đều 36 chiếc kẹo cho 4 bạn. Mỗi bạn được mấy chiếc kẹo?`,
      a: `9`,
      tip: `Nhẩm ngược bảng nhân 4: 4 × 9 = 36.`
    },
    {
      tag: '📖 Toán đố lời văn',
      q: `🍕 Bánh pizza cắt thành 8 miếng đều nhau. Bé ăn 2 miếng, anh ăn 3 miếng. Còn lại mấy miếng?`,
      a: `3`,
      tip: `Đã ăn 2 + 3 = 5 miếng, còn lại 8 - 5 = 3 miếng.`
    }
  ];
  return stories[rand(0, stories.length - 1)];
}

function generateMathItem(grade, isStory = false) {
  const diff = state.difficulty;
  if (diff === 'extreme' && (isStory || Math.random() < 0.6)) {
    return generateExtremeLogicItem(grade);
  }
  if (isStory) {
    return generateStoryProblem(grade, diff);
  }

  if (grade === 'multiplication') {
    const a = diff === 'easy' ? rand(2, 5) : rand(2, 9);
    const b = diff === 'easy' ? rand(1, 10) : rand(2, 10);
    const extra = diff === 'hard' ? rand(2, 15) : 0;
    const icon = icons[rand(0, icons.length - 1)];
    return {
      tag: `✖️ Bảng Nhân (${diffNames[diff]})`,
      q: extra > 0
        ? `${a} × ${b} + ${extra} = ?`
        : `${icon.repeat(Math.min(a, 5))} ${a} × ${b} = ?`,
      a: String(a * b + extra),
      tip: extra > 0
        ? `Nhân trước: ${a} × ${b} = ${a * b}, cộng ${extra} = ${a * b + extra}.`
        : a === 9
          ? `Mẹo ngón tay nhân 9: gập ngón thứ ${b}, bên trái ${b - 1} ngón, bên phải ${10 - b} ngón -> ${a * b}.`
          : `Nhẩm ${a} nhân ${b} = ${a * b}.`
    };
  }

  if (grade === 'division') {
    const a = diff === 'easy' ? rand(2, 5) : rand(2, 9);
    const b = diff === 'easy' ? rand(2, 10) : rand(2, 10);
    const prod = a * b;
    const extra = diff === 'hard' ? rand(1, 10) : 0;
    return {
      tag: `➗ Bảng Chia (${diffNames[diff]})`,
      q: extra > 0 ? `${prod} : ${a} + ${extra} = ?` : `${prod} : ${a} = ?`,
      a: String(b + extra),
      tip: `Nhẩm ngược: ${a} × ${b} = ${prod}${extra > 0 ? `, cộng ${extra} = ${b + extra}` : ''}.`
    };
  }

  if (grade === 'plusminus') {
    const isAdd = Math.random() > 0.45;
    if (isAdd) {
      const a = diff === 'easy' ? rand(2, 9) : rand(15, 65);
      const b = diff === 'easy' ? rand(1, 9) : rand(12, 34);
      return {
        tag: `➕ Bảng Cộng & Mẹo (${diffNames[diff]})`,
        q: `🖐️ ${a} + ${b} = ?`,
        a: String(a + b),
        tip: a + b > 10 && a <= 9 && b <= 9
          ? `Mẹo làm tròn 10: ${a} cần thêm ${10 - a} để đủ 10, cộng phần còn lại ${b - (10 - a)} = ${a + b}.`
          : `Mẹo cộng nhẩm: cộng hàng chục trước, hàng đơn vị sau được ${a + b}.`
      };
    } else {
      const a = diff === 'easy' ? rand(6, 10) : rand(35, 95);
      const b = diff === 'easy' ? rand(1, a - 1) : rand(12, 30);
      return {
        tag: `➖ Bảng Trừ & Mẹo (${diffNames[diff]})`,
        q: `🖐️ ${a} - ${b} = ?`,
        a: String(a - b),
        tip: `Mẹo lùi số/tách số: từ ${a} bớt ${b} được ${a - b}.`
      };
    }
  }

  if (grade === '1') {
    const ic = icons[rand(0, 4)];
    const a = diff === 'easy' ? rand(2, 6) : rand(12, 45);
    const b = diff === 'easy' ? rand(1, 4) : rand(10, 35);
    return {
      tag: `🌱 Lớp 1 (${diffNames[diff]})`,
      q: `${ic.repeat(Math.min(a, 6))} ${a} + ${b} = ?`,
      a: String(a + b),
      tip: `Đếm thêm từ ${a} lên ${b} bước được ${a + b}.`
    };
  }

  if (grade === '2') {
    const a = diff === 'easy' ? rand(18, 45) : rand(35, 85);
    const b = diff === 'easy' ? rand(10, 25) : rand(15, 45);
    return {
      tag: `🌿 Lớp 2 (${diffNames[diff]})`,
      q: `🌻 ${a} + ${b} = ?`,
      a: String(a + b),
      tip: `Cộng đơn vị với đơn vị, chục với chục được ${a + b}.`
    };
  }

  if (grade === '3') {
    const a = diff === 'easy' ? rand(12, 30) : rand(24, 65);
    const b = diff === 'easy' ? rand(3, 6) : rand(4, 9);
    return {
      tag: `🌳 Lớp 3 (${diffNames[diff]})`,
      q: `🎁 ${a} × ${b} = ?`,
      a: String(a * b),
      tip: `Tách ${a} = ${Math.floor(a / 10) * 10} + ${a % 10}, nhân từng phần rồi cộng lại = ${a * b}.`
    };
  }

  if (grade === '4') {
    const a = rand(12, 35);
    const m = diff === 'easy' ? 10 : rand(11, 22);
    return {
      tag: `🚀 Lớp 4 (${diffNames[diff]})`,
      q: `🏫 ${a} × ${m} = ?`,
      a: String(a * m),
      tip: `Nhân nhẩm: ${a} × ${m} = ${a * m}.`
    };
  }

  // Lớp 5
  const pct = [10, 20, 25, 50][rand(0, 3)];
  const base = rand(2, 12) * 20;
  return {
    tag: `🏆 Lớp 5 (${diffNames[diff]})`,
    q: `🎯 ${pct}% của ${base} = ?`,
    a: String((base * pct) / 100),
    tip: `Lấy ${base} × ${pct} : 100 = ${(base * pct) / 100}.`
  };
}

function buildUniqueQuestionSet(count = 10, isStory = false) {
  const list = [];
  let guard = 0;
  while (list.length < count && guard < 300) {
    guard++;
    const item = generateMathItem(state.grade, isStory);
    const sig = `${state.grade}_${state.difficulty}_${item.q}`;
    if (!state.usedSignatures.has(sig) || guard > 220) {
      state.usedSignatures.add(sig);
      item.options = makeOptions(item.a);
      list.push(item);
    }
  }
  return list;
}

// =========================================================
// ĐIỀU HƯỚNG MÀN HÌNH
// =========================================================

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function goHome() {
  showScreen('homeScreen');
}

function startMode(mode) {
  state.mode = mode;
  state.history = [];
  if (mode === 'flashcard') startFlashcard();
  else if (mode === 'quiz') startQuiz(false);
  else if (mode === 'story') startQuiz(true);
  else if (mode === 'memory') startMemory();
  else if (mode === 'duel') startDuel();
}

function replayCurrent() {
  startMode(state.mode);
}

// =========================================================
// 1. FLASHCARD ĐIỀN KẾT QUẢ - TỰ CHUYỂN CÂU & THỐNG KÊ 10 CÂU
// =========================================================

let fcList = [];
let fcIndex = 0;
let fcLocked = false;

function startFlashcard() {
  fcList = buildUniqueQuestionSet(10, false);
  fcIndex = 0;
  state.history = [];
  const lvl = document.getElementById('fcLevelLabel');
  if (lvl) lvl.textContent = `${gradeNames[state.grade]} • ${diffNames[state.difficulty]}`;
  renderFlashcard();
  showScreen('flashcardScreen');
}

function renderFlashcard() {
  fcLocked = false;
  const item = fcList[fcIndex];
  document.getElementById('fcCounter').textContent = `Câu ${fcIndex + 1} / ${fcList.length}`;
  document.getElementById('fcTag').textContent = item.tag;
  document.getElementById('fcQuestion').textContent = item.q;
  document.getElementById('fcInstantFeedback').textContent = '';

  const input = document.getElementById('fcUserAnswer');
  const btn = document.getElementById('fcCheckBtn');
  input.value = '';
  input.disabled = false;
  btn.disabled = false;
  setTimeout(() => input.focus(), 80);
}

function submitFlashcardAnswer() {
  if (fcLocked) return;
  const input = document.getElementById('fcUserAnswer');
  const raw = input.value.trim().replace(',', '.');
  if (raw === '') {
    input.focus();
    return;
  }

  fcLocked = true;
  input.disabled = true;
  document.getElementById('fcCheckBtn').disabled = true;

  const item = fcList[fcIndex];
  const isCorrect = raw === item.a || (!Number.isNaN(Number(raw)) && Number(raw) === Number(item.a));
  const fb = document.getElementById('fcInstantFeedback');

  if (isCorrect) {
    const bonus = state.difficulty === 'extreme' ? 3 : 1;
    state.stars += bonus;
    state.streak += 1;
    fb.style.color = '#15803d';
    fb.textContent = `✅ Chính xác! (+${bonus} ⭐) • ${item.tip}`;
    playSuccess();
  } else {
    state.streak = 0;
    fb.style.color = '#b91c1c';
    fb.textContent = `❌ Bé trả lời ${raw} • Đáp án đúng: ${item.a} (${item.tip})`;
    playError();
  }
  updateStatsUI();

  state.history.push({
    num: fcIndex + 1,
    q: item.q,
    userAns: raw,
    correctAns: item.a,
    isCorrect
  });

  setTimeout(() => {
    fcIndex++;
    if (fcIndex >= fcList.length) {
      const correctCount = state.history.filter(h => h.isCorrect).length;
      showResult(
        `Tổng kết Flashcard (${correctCount}/10 đúng)`,
        `Bé trả lời đúng ${correctCount}/10 câu • Tổng sao hiện tại: ${state.stars} ⭐`,
        true
      );
    } else {
      renderFlashcard();
    }
  }, 1300);
}

// =========================================================
// 2. ĐỐ NHANH & ĐỐ VUI LỜI VĂN / TƯ DUY
// =========================================================

let quizList = [];
let quizIdx = 0;
let quizCorrect = 0;
let quizLocked = false;

function startQuiz(isStory) {
  quizList = buildUniqueQuestionSet(10, isStory);
  quizIdx = 0;
  quizCorrect = 0;
  state.history = [];
  document.getElementById('quizLevelLabel').textContent = isStory
    ? `Đố Vui & Tư Duy (${diffNames[state.difficulty]})`
    : `${gradeNames[state.grade]} • ${diffNames[state.difficulty]}`;
  renderQuiz();
  showScreen('quizScreen');
}

function renderQuiz() {
  quizLocked = false;
  const item = quizList[quizIdx];
  document.getElementById('quizProgress').textContent = `Câu ${quizIdx + 1} / 10`;
  document.getElementById('quizProgressBar').style.width = `${(quizIdx / 10) * 100}%`;
  document.getElementById('quizTag').textContent = item.tag;
  document.getElementById('quizQuestion').textContent = item.q;
  document.getElementById('quizFeedback').textContent = '';

  const hintBox = document.getElementById('storyHintBox');
  hintBox.style.display = 'none';
  hintBox.textContent = `💡 Mẹo: ${item.tip}`;

  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = '';
  item.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.textContent = opt;
    btn.onclick = () => checkQuizAnswer(btn, opt, item);
    grid.appendChild(btn);
  });
}

function toggleHint() {
  const box = document.getElementById('storyHintBox');
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function checkQuizAnswer(btn, chosen, item) {
  if (quizLocked) return;
  quizLocked = true;
  document.querySelectorAll('#optionsGrid .opt-btn').forEach(b => (b.disabled = true));

  const isCorrect = chosen === item.a;
  if (isCorrect) {
    const bonus = state.difficulty === 'extreme' ? 3 : 2;
    btn.classList.add('correct');
    quizCorrect++;
    state.streak++;
    state.stars += bonus;
    document.getElementById('quizFeedback').textContent = `🎉 Chính xác! (+${bonus}⭐) ${item.tip}`;
    playSuccess();
  } else {
    btn.classList.add('wrong');
    state.streak = 0;
    document.querySelectorAll('#optionsGrid .opt-btn').forEach(b => {
      if (b.textContent === item.a) b.classList.add('correct');
    });
    document.getElementById('quizFeedback').textContent = `😅 Chưa đúng! Đáp án là ${item.a}. ${item.tip}`;
    playError();
  }
  updateStatsUI();

  state.history.push({
    num: quizIdx + 1,
    q: item.q,
    userAns: chosen,
    correctAns: item.a,
    isCorrect
  });

  setTimeout(() => {
    quizIdx++;
    if (quizIdx >= 10) {
      showResult(
        `Hoàn thành bài luyện tập!`,
        `Bé trả lời đúng ${quizCorrect}/10 câu hỏi • Tổng sao: ${state.stars} ⭐`,
        true
      );
    } else {
      renderQuiz();
    }
  }, 1250);
}

// =========================================================
// 3. GHÉP CẶP TRÍ NHỚ
// =========================================================

let memCards = [];
let openCards = [];
let matchedCount = 0;
let memMoves = 0;

function startMemory() {
  const qs = buildUniqueQuestionSet(6, false);
  const pairs = [];
  qs.forEach((item, idx) => {
    const cleanQ = item.q.replace(/^[^\w\d\-\+×:]+/, '').replace(/\s*=\s*\?$/, '');
    pairs.push({ id: idx, text: cleanQ });
    pairs.push({ id: idx, text: item.a });
  });

  memCards = shuffle(pairs);
  openCards = [];
  matchedCount = 0;
  memMoves = 0;
  document.getElementById('memMoves').textContent = '0';
  document.getElementById('memLevelLabel').textContent = `${gradeNames[state.grade]} • ${diffNames[state.difficulty]}`;

  const grid = document.getElementById('memoryGrid');
  grid.innerHTML = '';
  memCards.forEach((card, idx) => {
    const el = document.createElement('div');
    el.className = 'mem-card';
    el.textContent = '❓';
    el.onclick = () => flipMemCard(el, card, idx);
    grid.appendChild(el);
  });
  showScreen('memoryScreen');
}

function flipMemCard(el, card) {
  if (el.classList.contains('open') || el.classList.contains('matched') || openCards.length === 2) return;
  el.classList.add('open');
  el.textContent = card.text;
  openCards.push({ el, card });
  playTone(460, 'sine', 0.08);

  if (openCards.length === 2) {
    memMoves++;
    document.getElementById('memMoves').textContent = String(memMoves);
    const [c1, c2] = openCards;
    if (c1.card.id === c2.card.id) {
      c1.el.classList.add('matched');
      c2.el.classList.add('matched');
      openCards = [];
      matchedCount++;
      playSuccess();
      if (matchedCount === 6) {
        state.stars += 5;
        updateStatsUI();
        setTimeout(() => showResult('Tuyệt vời! Bé đã ghép đúng hết!', `Hoàn thành trong ${memMoves} lượt lật (+5⭐).`, false), 550);
      }
    } else {
      setTimeout(() => {
        c1.el.classList.remove('open');
        c1.el.textContent = '❓';
        c2.el.classList.remove('open');
        c2.el.textContent = '❓';
        openCards = [];
      }, 750);
    }
  }
}

// =========================================================
// 4. THI ĐUA 2 NGƯỜI
// =========================================================

let duelList = [];
let duelRound = 1;
let p1Score = 0;
let p2Score = 0;
let activePlayer = null;
let currentDuelItem = null;

function startDuel() {
  duelList = buildUniqueQuestionSet(7, false);
  duelRound = 1;
  p1Score = 0;
  p2Score = 0;
  document.getElementById('p1Score').textContent = '0';
  document.getElementById('p2Score').textContent = '0';
  nextDuelRound();
  showScreen('duelScreen');
}

function nextDuelRound() {
  activePlayer = null;
  currentDuelItem = duelList[duelRound - 1];
  document.getElementById('duelRound').textContent = `Vòng ${duelRound} / 7`;
  document.getElementById('duelQuestion').textContent = currentDuelItem.q;
  document.getElementById('duelStatus').textContent = 'Ai nhanh tay bấm chuông trước sẽ được trả lời!';
  document.getElementById('buzzerRow').style.display = 'flex';
  document.getElementById('duelOptions').style.display = 'none';
}

function buzz(player) {
  if (activePlayer) return;
  activePlayer = player;
  playTone(player === 1 ? 580 : 420, 'triangle', 0.15);
  document.getElementById('buzzerRow').style.display = 'none';
  document.getElementById('duelStatus').textContent = player === 1 ? '🧒 Bé đã bấm chuông!' : '🧑 Bố/Mẹ đã bấm chuông!';

  const grid = document.getElementById('duelOptions');
  grid.style.display = 'grid';
  grid.innerHTML = '';
  currentDuelItem.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.textContent = opt;
    btn.onclick = () => resolveDuel(opt);
    grid.appendChild(btn);
  });
}

function resolveDuel(chosen) {
  const isRight = chosen === currentDuelItem.a;
  if (isRight) {
    if (activePlayer === 1) p1Score++;
    else p2Score++;
    playSuccess();
    document.getElementById('duelStatus').textContent = `🎉 Chính xác! +1 điểm cho ${activePlayer === 1 ? 'Bé' : 'Bố/Mẹ'}!`;
  } else {
    if (activePlayer === 1) p2Score++;
    else p1Score++;
    playError();
    document.getElementById('duelStatus').textContent = `😅 Sai rồi! Điểm thuộc về đối thủ (Đáp án: ${currentDuelItem.a})`;
  }
  document.getElementById('p1Score').textContent = String(p1Score);
  document.getElementById('p2Score').textContent = String(p2Score);

  setTimeout(() => {
    duelRound++;
    if (duelRound > 7) {
      const winner = p1Score > p2Score
        ? '🧒 Bé chiến thắng!'
        : (p2Score > p1Score ? '🧑 Bố/Mẹ chiến thắng!' : '🤝 Hai bên hòa nhau!');
      state.stars += 5;
      updateStatsUI();
      showResult(winner, `Tỉ số: Bé ${p1Score} - ${p2Score} Bố/Mẹ (+5⭐).`, false);
    } else {
      nextDuelRound();
    }
  }, 1200);
}

document.addEventListener('keydown', (e) => {
  if (!document.getElementById('duelScreen').classList.contains('active')) return;
  if (e.key.toLowerCase() === 'a') buzz(1);
  if (e.key.toLowerCase() === 'l') buzz(2);
});

// =========================================================
// MÀN HÌNH TỔNG KẾT & BẢNG THỐNG KÊ CHI TIẾT
// =========================================================

function showResult(title, summary, showTable = true) {
  document.getElementById('resultTitle').textContent = title;
  document.getElementById('resultSummary').textContent = summary;

  const box = document.getElementById('detailedStatsContainer');
  if (showTable && state.history.length > 0) {
    const rows = state.history.map(item => `
      <tr>
        <td><strong>${item.num}</strong></td>
        <td>${item.q}</td>
        <td>${item.userAns}</td>
        <td><strong>${item.correctAns}</strong></td>
        <td>${item.isCorrect ? '✅ Đúng' : '❌ Sai'}</td>
      </tr>
    `).join('');
    box.innerHTML = `
      <table class="stats-table">
        <thead>
          <tr>
            <th>Câu</th>
            <th>Câu hỏi</th>
            <th>Bé trả lời</th>
            <th>Đáp án đúng</th>
            <th>Kết quả</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  } else {
    box.innerHTML = '';
  }

  showScreen('resultScreen');
}

// =========================================================
// BẢNG CỬU CHƯƠNG SẮC MÀU & MẸO BÀN TAY
// =========================================================

function openColorTableModal() {
  const modal = document.getElementById('colorTableModal');
  if (modal) modal.classList.add('active');
  switchTableTab('mul', document.querySelector('#colorTableModal .tab-btn'));
}

function closeColorTableModal() {
  const modal = document.getElementById('colorTableModal');
  if (modal) modal.classList.remove('active');
}

function switchTableTab(tab, btnEl) {
  if (btnEl) {
    document.querySelectorAll('#colorTableModal .tab-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }

  const grid = document.getElementById('colorPosterGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (tab === 'pm') {
    const tips = [
      {
        title: '🖐️ Mẹo Bàn Tay Nhân 9',
        lines: ['Gập ngón thứ N từ trái sang.', 'Trái = Chục, Phải = Đơn vị.', 'Ví dụ 9 × 4 = 36.']
      },
      {
        title: '🔟 Mẹo Cộng Tròn 10',
        lines: ['Cặp bạn thân tổng 10: 1+9, 2+8, 3+7, 4+6, 5+5.', 'Gộp đủ 10 trước rồi cộng phần dư.']
      },
      {
        title: '🧠 Mẹo Tư Duy Logic',
        lines: ['Trồng cây 2 đầu: Khoảng = Cây - 1.', 'Xếp hàng: Tổng = Trên + Dưới - 1.', 'Tính ngược: + ↔ -, × ↔ :.']
      }
    ];
    tips.forEach((t, i) => {
      const box = document.createElement('div');
      box.className = 'poster-box';
      box.style.background = POSTER_COLORS[i % POSTER_COLORS.length];
      box.innerHTML = `<h3>${t.title}</h3>` + t.lines.map(l => `<div class="poster-row">• ${l}</div>`).join('');
      grid.appendChild(box);
    });

    for (let n = 2; n <= 6; n++) {
      const box = document.createElement('div');
      box.className = 'poster-box';
      box.style.background = POSTER_COLORS[(n + 2) % POSTER_COLORS.length];
      let html = `<h3>Bảng Cộng ${n} & Trừ ${n + 10}</h3>`;
      for (let i = 1; i <= 5; i++) {
        html += `<div class="poster-row">${n} + ${i} = ${n + i} | ${n + 10} - ${i} = ${n + 10 - i}</div>`;
      }
      box.innerHTML = html;
      grid.appendChild(box);
    }
    return;
  }

  for (let n = 2; n <= 9; n++) {
    const box = document.createElement('div');
    box.className = 'poster-box';
    box.style.background = POSTER_COLORS[(n - 2) % POSTER_COLORS.length];
    let rows = '';
    for (let i = 1; i <= 10; i++) {
      rows += tab === 'mul'
        ? `<div class="poster-row">${n} × ${i} = ${n * i}</div>`
        : `<div class="poster-row">${n * i} : ${n} = ${i}</div>`;
    }
    box.innerHTML = `<h3>${tab === 'mul' ? `Bảng Nhân ${n}` : `Bảng Chia ${n}`}</h3>${rows}`;
    grid.appendChild(box);
  }
}