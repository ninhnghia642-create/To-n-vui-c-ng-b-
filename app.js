// Trạng thái lưu trữ
let state = {
  grade: 'multiplication',
  mode: 'flashcard',
  stars: Number(localStorage.getItem('math_stars') || 0),
  streak: 0,
  sound: true
};

const gradeNames = {
  multiplication: '✖️ Bảng Nhân (2 - 9)',
  division: '➗ Bảng Chia (2 - 9)',
  plusminus: '➕➖ Bảng Cộng Trừ & Mẹo Bàn Tay',
  '1': 'Toán Lớp 1 (Đếm & Cộng Trừ cơ bản)',
  '2': 'Toán Lớp 2 (Cộng có nhớ & Tính nhẩm)',
  '3': 'Toán Lớp 3 (Đại lượng & Bảng tính)',
  '4': 'Toán Lớp 4 (Nhân chia & Mẹo nhanh)',
  '5': 'Toán Lớp 5 (Tỉ số & Thập phân)'
};

// Hiệu ứng âm thanh bằng Web Audio API
function playTone(freq, type = 'sine', duration = 0.15) {
  if (!state.sound) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.stop(ctx.currentTime + duration);
}

function playSuccess() { playTone(523, 'triangle', 0.12); setTimeout(() => playTone(659, 'triangle', 0.18), 110); }
function playError() { playTone(200, 'sawtooth', 0.25); }

function updateStatsUI() {
  document.getElementById('starCount').textContent = state.stars;
  document.getElementById('streakCount').textContent = state.streak;
  localStorage.setItem('math_stars', state.stars);
}

document.querySelectorAll('.grade-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.grade-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.grade = btn.dataset.grade;
    playTone(440, 'sine', 0.08);
  });
});

document.getElementById('soundToggle').addEventListener('click', (e) => {
  state.sound = !state.sound;
  e.target.textContent = state.sound ? '🔊' : '🔇';
});

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function goHome() {
  showScreen('homeScreen');
}

// --- MODAL BẢNG CỬU CHƯƠNG SẮC MÀU ---
const posterColors = ['#a7f3d0', '#fbcfe8', '#fed7aa', '#bae6fd', '#e9d5ff', '#fef08a', '#c7d2fe', '#f9a8d4'];

function openColorTableModal() {
  const modal = document.getElementById('colorTableModal');
  if (modal) {
    modal.style.display = 'flex';
    switchTableTab('mul');
    playTone(600, 'sine', 0.1);
  }
}

function closeColorTableModal() {
  const modal = document.getElementById('colorTableModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function switchTableTab(type) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  const grid = document.getElementById('colorPosterGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (type === 'mul') {
    for (let i = 2; i <= 9; i++) {
      const col = document.createElement('div');
      col.className = 'poster-column';
      col.style.background = posterColors[i - 2];
      col.innerHTML = `<h3>Bảng Nhân ${i}</h3>`;
      for (let j = 1; j <= 10; j++) {
        col.innerHTML += `<div class="poster-row"><span>${i} x ${j}</span> <span>= ${i * j}</span></div>`;
      }
      grid.appendChild(col);
    }
  } else if (type === 'div') {
    for (let i = 2; i <= 9; i++) {
      const col = document.createElement('div');
      col.className = 'poster-column';
      col.style.background = posterColors[i - 2];
      col.innerHTML = `<h3>Bảng Chia ${i}</h3>`;
      for (let j = 1; j <= 10; j++) {
        col.innerHTML += `<div class="poster-row"><span>${i * j} : ${i}</span> <span>= ${j}</span></div>`;
      }
      grid.appendChild(col);
    }
  } else {
    for (let i = 1; i <= 5; i++) {
      const col = document.createElement('div');
      col.className = 'poster-column';
      col.style.background = posterColors[i - 1];
      col.innerHTML = `<h3>Bảng Cộng ${i}</h3>`;
      for (let j = 1; j <= 10; j++) {
        col.innerHTML += `<div class="poster-row"><span>${i} + ${j}</span> <span>= ${i + j}</span></div>`;
      }
      grid.appendChild(col);
    }
  }
}

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const icons = ['🍎', '🍬', '⭐', '🎈', '🚗', '🐱', '🐟', '🌸', '🎁', '✏️'];

// --- BỘ SINH CÂU HỎI ---
function generateMathItem(grade, isStory = false) {
  if (isStory) return generateVisualStoryProblem(grade);

  if (grade === 'multiplication') {
    const a = rand(2, 9), b = rand(2, 9);
    const icon = icons[rand(0, icons.length - 1)];
    return {
      q: `${icon.repeat(Math.min(a, 4))} ${a} x ${b} = ?`,
      a: `${a * b}`,
      options: makeOptions(a * b)
    };
  }

  if (grade === 'division') {
    const a = rand(2, 9), b = rand(2, 9);
    const prod = a * b;
    return {
      q: `📦 Chia đều ${prod} cho ${a} phần: ${prod} : ${a} = ?`,
      a: `${b}`,
      options: makeOptions(b)
    };
  }

  if (grade === 'plusminus') {
    const isAdd = Math.random() > 0.4;
    if (isAdd) {
      const a = rand(1, 9), b = rand(1, 9);
      return { q: `🖐️ ${a} + ${b} = ?`, a: `${a + b}`, options: makeOptions(a + b) };
    } else {
      const a = rand(5, 18), b = rand(1, a);
      return { q: `🖐️ ${a} - ${b} = ?`, a: `${a - b}`, options: makeOptions(a - b) };
    }
  }

  if (grade === '1') {
    const icon = icons[rand(0, 4)];
    const isAdd = Math.random() > 0.5;
    if (isAdd) {
      const a = rand(3, 9), b = rand(1, 9);
      return { q: `${icon.repeat(a)} Thêm ${b} cái? (${a} + ${b})`, a: `${a + b}`, options: makeOptions(a + b) };
    } else {
      const a = rand(5, 10), b = rand(1, 4);
      return { q: `🎈 Có ${a}, bay ${b} quả? (${a} - ${b})`, a: `${a - b}`, options: makeOptions(a - b) };
    }
  }

  if (grade === '2') {
    const type = rand(1, 3);
    if (type === 1) {
      const a = rand(20, 60), b = rand(10, 30);
      return { q: `🌻 Nhẩm nhanh: ${a} + ${b} = ?`, a: `${a + b}`, options: makeOptions(a + b) };
    } else if (type === 2) {
      const a = rand(40, 90), b = rand(15, 35);
      return { q: `🚗 Nhẩm nhanh: ${a} - ${b} = ?`, a: `${a - b}`, options: makeOptions(a - b) };
    } else {
      const a = rand(2, 5), b = rand(5, 9);
      return { q: `Bảng nhân: ${a} x ${b} = ?`, a: `${a * b}`, options: makeOptions(a * b) };
    }
  }

  if (grade === '3') {
    const type = rand(1, 2);
    if (type === 1) {
      const a = rand(15, 45), b = rand(4, 8);
      return { q: `🎁 Tính nhẩm: ${a} x ${b} = ?`, a: `${a * b}`, options: makeOptions(a * b) };
    } else {
      const a = rand(150, 450), b = rand(120, 300);
      return { q: `📏 Tổng độ dài: ${a} + ${b} = ?`, a: `${a + b}`, options: makeOptions(a + b) };
    }
  }

  if (grade === '4') {
    const type = rand(1, 2);
    if (type === 1) {
      const a = rand(15, 35), b = rand(11, 25);
      return { q: `💡 Nhân nhẩm: ${a} x ${b} = ?`, a: `${a * b}`, options: makeOptions(a * b) };
    } else {
      const x = rand(12, 45), b = rand(15, 30);
      return { q: `⚖️ Tìm x: x + ${b} = ${x + b}`, a: `${x}`, options: makeOptions(x) };
    }
  }

  const pct = [10, 20, 25, 50][rand(0, 3)];
  const base = rand(4, 12) * 10;
  const ans = (pct / 100) * base;
  return { q: `🎯 ${pct}% của ${base} = ?`, a: `${ans}`, options: makeOptions(ans) };
}

function generateVisualStoryProblem(grade) {
  const stories = [
    { q: `🍎 An có 14 táo, thêm 9 quả. Tổng cộng?`, a: `23`, options: ['21', '22', '23', '25'] },
    { q: `🚗 Bãi có 45 xe, 18 xe đi. Còn lại?`, a: `27`, options: ['25', '26', '27', '29'] },
    { q: `🎁 32 kẹo chia đều 4 bạn. Mỗi bạn?`, a: `8`, options: ['6', '7', '8', '9'] }
  ];
  const item = stories[rand(0, stories.length - 1)];
  return { ...item, options: [...item.options].sort(() => Math.random() - 0.5) };
}

function makeOptions(correctNum) {
  const set = new Set([correctNum]);
  while (set.size < 4) {
    const offset = rand(-5, 5);
    const candidate = correctNum + offset;
    if (candidate >= 0 && candidate !== correctNum) set.add(candidate);
  }
  return Array.from(set).sort(() => Math.random() - 0.5).map(String);
}

// --- CHẾ ĐỘ FLASHCARD ĐIỀN KẾT QUẢ & THỐNG KÊ CHI TIẾT ---
let fcList = [], fcIndex = 0, fcResults = [];

function startFlashcard() {
  fcList = Array.from({ length: 10 }, () => generateMathItem(state.grade));
  fcIndex = 0; fcResults = [];
  document.getElementById('fcLevelLabel').textContent = gradeNames[state.grade];
  renderFlashcard();
  showScreen('flashcardScreen');
}

function renderFlashcard() {
  const item = fcList[fcIndex];
  document.getElementById('fcCounter').textContent = `Thẻ ${fcIndex + 1} / ${fcList.length}`;
  document.getElementById('fcQuestion').textContent = item.q;
  const inputEl = document.getElementById('fcUserAnswer');
  inputEl.value = '';
  document.getElementById('fcInstantFeedback').textContent = '';
  inputEl.focus();
}

// Cho phép bấm Enter để submit kết quả
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && document.getElementById('flashcardScreen').classList.contains('active')) {
    submitFlashcardAnswer();
  }
});

function submitFlashcardAnswer() {
  const inputEl = document.getElementById('fcUserAnswer');
  const userVal = inputEl.value.trim();
  if (!userVal) return; // Chưa nhập thì không cho qua

  const item = fcList[fcIndex];
  const isCorrect = userVal === item.a;

  // Lưu lịch sử trả lời để thống kê sau 10 câu
  fcResults.push({
    q: item.q,
    userAns: userVal,
    correctAns: item.a,
    correct: isCorrect
  });

  const feedbackEl = document.getElementById('fcInstantFeedback');
  if (isCorrect) {
    feedbackEl.textContent = '🎉 Chính xác! (+1⭐)';
    feedbackEl.style.color = '#166534';
    state.stars += 1;
    updateStatsUI();
    playSuccess();
  } else {
    feedbackEl.textContent = `😅 Sai rồi! Đáp án đúng là: ${item.a}`;
    feedbackEl.style.color = '#991b1b';
    playError();
  }

  // Tự động chuyển câu sau 1.2 giây dù đúng hay sai
  setTimeout(() => {
    fcIndex++;
    if (fcIndex >= fcList.length) {
      showFlashcardResultSummary();
    } else {
      renderFlashcard();
    }
  }, 1200);
}

function showFlashcardResultSummary() {
  const correctCount = fcResults.filter(r => r.correct).length;
  document.getElementById('resultTitle').textContent = `Hoàn thành 10 thẻ học!`;
  document.getElementById('resultSummary').textContent = `Bé trả lời đúng ${correctCount}/10 câu và nhận ${correctCount} ngôi sao ⭐.`;
  
  // Tạo bảng thống kê chi tiết từng câu
  const container = document.getElementById('detailedStatsContainer');
  container.innerHTML = '<h3 style="margin:0 0 10px 0; font-size:1rem; color:#334155;">📋 Bảng thống kê chi tiết:</h3>';
  
  fcResults.forEach((res, idx) => {
    const row = document.createElement('div');
    row.className = `stat-table-item ${res.correct ? 'correct-row' : 'wrong-row'}`;
    row.innerHTML = `
      <span><strong>C.${idx+1}:</strong> ${res.q.replace(' = ?','')} = <strong>${res.userAns}</strong></span>
      <span>${res.correct ? '✅ Đúng' : `❌ Sai (Đúng: ${res.correctAns})`}</span>
    `;
    container.appendChild(row);
  });

  showScreen('resultScreen');
}

// --- CÁC CHẾ ĐỘ CHƠI KHÁC ---
let quizList = [], quizIdx = 0, quizCorrect = 0, locked = false;

function startQuiz(isStory) {
  quizList = Array.from({ length: 10 }, () => generateMathItem(state.grade, isStory));
  quizIdx = 0; quizCorrect = 0;
  document.getElementById('quizLevelLabel').textContent = isStory ? 'Đố Vui Lời Văn' : gradeNames[state.grade];
  document.getElementById('hintBtn').style.display = isStory ? 'inline-block' : 'none';
  renderQuiz();
  showScreen('quizScreen');
}

function renderQuiz() {
  locked = false;
  const item = quizList[quizIdx];
  document.getElementById('quizProgress').textContent = `Câu ${quizIdx + 1} / 10`;
  document.getElementById('quizProgressBar').style.width = `${(quizIdx / 10) * 100}%`;
  document.getElementById('quizQuestion').textContent = item.q;
  document.getElementById('quizFeedback').textContent = '';
  const hintBox = document.getElementById('storyHintBox');
  hintBox.style.display = 'none';
  hintBox.textContent = `💡 Mẹo tính nhẩm nhanh.`;

  const grid = document.getElementById('optionsGrid');
  grid.innerHTML = '';
  item.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.textContent = opt;
    btn.onclick = () => checkQuizAnswer(btn, opt, item.a);
    grid.appendChild(btn);
  });
}

function toggleHint() {
  const box = document.getElementById('storyHintBox');
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function checkQuizAnswer(btn, chosen, correct) {
  if (locked) return;
  locked = true;
  if (chosen === correct) {
    btn.classList.add('correct');
    quizCorrect++;
    state.streak++;
    state.stars += 2;
    document.getElementById('quizFeedback').textContent = '🎉 Chính xác! (+2⭐)';
    playSuccess();
  } else {
    btn.classList.add('wrong');
    state.streak = 0;
    document.getElementById('quizFeedback').textContent = `😅 Đáp án là ${correct}`;
    document.querySelectorAll('.opt-btn').forEach(b => { if (b.textContent === correct) b.classList.add('correct'); });
    playError();
  }
  updateStatsUI();
  setTimeout(() => {
    quizIdx++;
    if (quizIdx >= 10) {
      document.getElementById('detailedStatsContainer').innerHTML = '';
      showResult(`Hoàn thành thử thách!`, `Bé trả lời đúng ${quizCorrect}/10 câu hỏi.`);
    } else {
      renderQuiz();
    }
  }, 1100);
}

let memCards = [], openCards = [], matchedCount = 0, memMoves = 0;

function startMemory() {
  const pairs = [];
  const usedQ = new Set();
  while (pairs.length < 6) {
    const item = generateMathItem(state.grade);
    const cleanQ = item.q.split(' = ')[0];
    if (!usedQ.has(cleanQ) && cleanQ.length < 22) {
      usedQ.add(cleanQ);
      pairs.push({ id: pairs.length, text: cleanQ });
      pairs.push({ id: pairs.length - 1, text: item.a });
    }
  }
  memCards = pairs.sort(() => Math.random() - 0.5);
  openCards = []; matchedCount = 0; memMoves = 0;
  document.getElementById('memMoves').textContent = '0';
  document.getElementById('memLevelLabel').textContent = gradeNames[state.grade];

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
    document.getElementById('memMoves').textContent = memMoves;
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
        setTimeout(() => {
          document.getElementById('detailedStatsContainer').innerHTML = '';
          showResult('Tuyệt vời!', `Ghép đúng trong ${memMoves} lượt lật (+5⭐).`);
        }, 600);
      }
    } else {
      setTimeout(() => {
        c1.el.classList.remove('open'); c1.el.textContent = '❓';
        c2.el.classList.remove('open'); c2.el.textContent = '❓';
        openCards = [];
      }, 750);
    }
  }
}

let duelRound = 1, p1Score = 0, p2Score = 0, activePlayer = null, currentDuelItem = null;

function startDuel() {
  duelRound = 1; p1Score = 0; p2Score = 0;
  document.getElementById('p1Score').textContent = '0';
  document.getElementById('p2Score').textContent = '0';
  nextDuelRound();
  showScreen('duelScreen');
}

function nextDuelRound() {
  activePlayer = null;
  currentDuelItem = generateMathItem(state.grade);
  document.getElementById('duelRound').textContent = `Vòng ${duelRound} / 7`;
  document.getElementById('duelQuestion').textContent = currentDuelItem.q;
  document.getElementById('duelStatus').textContent = 'Ai nhanh tay bấm chuông trước!';
  document.getElementById('buzzerRow').style.display = 'flex';
  document.getElementById('duelOptions').style.display = 'none';
}

function buzz(player) {
  if (activePlayer) return;
  activePlayer = player;
  playTone(player === 1 ? 580 : 420, 'triangle', 0.15);
  document.getElementById('buzzerRow').style.display = 'none';
  document.getElementById('duelStatus').textContent = player === 1 ? '🧒 Bé bấm trước!' : '🧑 Bố/Mẹ bấm trước!';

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
    if (activePlayer === 1) p1Score++; else p2Score++;
    playSuccess();
  } else {
    if (activePlayer === 1) p2Score++; else p1Score++;
    playError();
  }
  document.getElementById('p1Score').textContent = p1Score;
  document.getElementById('p2Score').textContent = p2Score;

  setTimeout(() => {
    duelRound++;
    if (duelRound > 7) {
      const winner = p1Score > p2Score ? '🧒 Bé chiến thắng!' : (p2Score > p1Score ? '🧑 Bố/Mẹ chiến thắng!' : '🤝 Hòa nhau!');
      state.stars += 5;
      updateStatsUI();
      document.getElementById('detailedStatsContainer').innerHTML = '';
      showResult(winner, `Tỉ số: Bé ${p1Score} - ${p2Score} Bố/Mẹ (+5⭐).`);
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

function startMode(mode) {
  state.mode = mode;
  if (mode === 'flashcard') startFlashcard();
  else if (mode === 'quiz') startQuiz(false);
  else if (mode === 'story') startQuiz(true);
  else if (mode === 'memory') startMemory();
  else if (mode === 'duel') startDuel();
}

function replayCurrent() {
  startMode(state.mode);
}

function showResult(title, summary) {
  document.getElementById('resultTitle').textContent = title;
  document.getElementById('resultSummary').textContent = summary;
  showScreen('resultScreen');
}

updateStatsUI();