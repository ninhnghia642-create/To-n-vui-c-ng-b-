// =========================================================
// TOÁN VUI CÙNG BÉ - PHIÊN BẢN HOÀN CHỈNH (4 MỨC ĐỘ & LOGIC)
// =========================================================

const state = {
  grade: 'multiplication',
  difficulty: 'easy', // 'easy' | 'medium' | 'hard' | 'extreme'
  mode: 'flashcard',
  stars: Number(localStorage.getItem('math_stars') || 0),
  streak: 0,
  sound: true,
  seenKeys: new Set()
};

const gradeNames = {
  multiplication: 'Bảng Nhân (2 - 9)',
  division: 'Bảng Chia (2 - 9)',
  plusminus: 'Bảng Cộng Trừ & Mẹo Bàn Tay',
  '1': 'Toán Lớp 1',
  '2': 'Toán Lớp 2',
  '3': 'Toán Lớp 3',
  '4': 'Toán Lớp 4',
  '5': 'Toán Lớp 5'
};

const diffNames = {
  easy: 'Dễ',
  medium: 'Vừa',
  hard: 'Khó',
  extreme: 'Cực kỳ khó'
};

const icons = ['🍎', '🍬', '⭐', '🎈', '🚗', '🐱', '🐟', '🌸', '🎁', '✏️'];
const posterColors = ['#a7f3d0', '#fbcfe8', '#fed7aa', '#bae6fd', '#e9d5ff', '#fef08a', '#c7d2fe', '#f9a8d4'];

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rand(0, arr.length - 1)];
const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// =========================================================
// ÂM THANH & CẬP NHẬT TRẠNG THÁI
// =========================================================

let audioCtx = null;

function playTone(freq, type = 'sine', duration = 0.15) {
  if (!state.sound) return;
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch (_) {
    // Bỏ qua lỗi audio nếu trình duyệt chặn
  }
}

function playSuccess() {
  playTone(523, 'triangle', 0.12);
  setTimeout(() => playTone(659, 'triangle', 0.18), 110);
}

function playError() {
  playTone(200, 'sawtooth', 0.24);
}

function updateStatsUI() {
  const starEl = document.getElementById('starCount');
  const streakEl = document.getElementById('streakCount');
  if (starEl) starEl.textContent = state.stars;
  if (streakEl) streakEl.textContent = state.streak;
  localStorage.setItem('math_stars', String(state.stars));
}

function getStarReward() {
  const map = { easy: 1, medium: 2, hard: 3, extreme: 4 };
  return map[state.difficulty] || 1;
}

// =========================================================
// ĐIỀU HƯỚNG MÀN HÌNH & SỰ KIỆN GIAO DIỆN
// =========================================================

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
}

function goHome() {
  showScreen('homeScreen');
}

function syncDifficultyBanner() {
  const banner = document.getElementById('extremeBadgeNote');
  if (!banner) return;
  if (state.difficulty === 'extreme') {
    banner.classList.remove('hidden');
    banner.style.display = 'block';
  } else {
    banner.classList.add('hidden');
    banner.style.display = 'none';
  }
}

function bindEvents() {
  document.querySelectorAll('.grade-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.grade-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.grade = btn.dataset.grade || 'multiplication';
      state.seenKeys.clear();
      playTone(440, 'sine', 0.08);
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.difficulty = btn.dataset.diff || 'easy';
      state.seenKeys.clear();
      syncDifficultyBanner();
      playTone(500, 'sine', 0.08);
    });
  });

  const soundBtn = document.getElementById('soundToggle');
  if (soundBtn) {
    soundBtn.addEventListener('click', (e) => {
      state.sound = !state.sound;
      e.currentTarget.textContent = state.sound ? '🔊' : '🔇';
    });
  }

  const fcInput = document.getElementById('fcUserAnswer') || document.getElementById('fcAnswerInput');
  if (fcInput) {
    fcInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitFlashcardAnswer();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    const duelEl = document.getElementById('duelScreen');
    if (duelEl && duelEl.classList.contains('active')) {
      if (e.key.toLowerCase() === 'a') buzz(1);
      if (e.key.toLowerCase() === 'l') buzz(2);
    }
  });
}

// =========================================================
// TẠO LỰA CHỌN TRẮC NGHIỆM & SINH CÂU HỎI THEO 4 MỨC ĐỘ
// =========================================================

function makeOptions(correctVal) {
  const correctStr = String(correctVal);
  const set = new Set([correctStr]);
  const num = Number(correctStr);
  const isFloat = !Number.isNaN(num) && !Number.isInteger(num);

  let guard = 0;
  while (set.size < 4 && guard < 80) {
    guard++;
    let candidate;
    if (isFloat) {
      const delta = pick([-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
      candidate = Number((num + delta).toFixed(2));
      if (candidate >= 0) set.add(String(candidate));
    } else if (!Number.isNaN(num)) {
      const delta = pick([-10, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 10]);
      candidate = num + delta;
      if (candidate >= 0) set.add(String(candidate));
    } else {
      set.add(String(rand(1, 50)));
    }
  }

  while (set.size < 4) {
    set.add(String(rand(1, 99)));
  }

  return shuffle(Array.from(set));
}

function generateLogicAndAdvancedItem(grade) {
  const items = [];

  // 1. Quy luật dãy số cách đều
  const start = rand(2, 15);
  const step = rand(3, 9);
  items.push({
    tag: 'Tư duy Logic - Quy luật dãy số',
    q: `Số tiếp theo của dãy: ${start}, ${start + step}, ${start + step * 2}, ${start + step * 3}, ... là mấy?`,
    a: String(start + step * 4),
    tip: `Mỗi số sau hơn số trước ${step} đơn vị: ${start + step * 3} + ${step} = ${start + step * 4}.`
  });

  // 2. Toán trồng cây 2 đầu đường
  const trees = rand(6, 12);
  const gap = rand(4, 9);
  items.push({
    tag: 'Tư duy Logic - Toán trồng cây',
    q: `Trồng ${trees} cây thẳng hàng (có cây ở cả hai đầu), hai cây kế nhau cách ${gap}m. Đoạn đường dài bao nhiêu m?`,
    a: String((trees - 1) * gap),
    tip: `Số khoảng cách = ${trees} - 1 = ${trees - 1} khoảng. Độ dài = ${trees - 1} x ${gap} = ${(trees - 1) * gap}m.`
  });

  // 3. Toán xếp hàng đếm trùng
  const fromTop = rand(4, 9);
  const fromBot = rand(3, 8);
  items.push({
    tag: 'Tư duy Logic - Xếp hàng',
    q: `Trong hàng dọc, Lan đứng thứ ${fromTop} từ trên xuống và thứ ${fromBot} từ dưới lên. Hàng có bao nhiêu bạn?`,
    a: String(fromTop + fromBot - 1),
    tip: `Lan bị tính 2 lần nên lấy ${fromTop} + ${fromBot} - 1 = ${fromTop + fromBot - 1} bạn.`
  });

  // 4. Tính ngược từ cuối
  const mul = rand(2, 4);
  const sub = rand(3, 9);
  const secret = rand(6, 15);
  const endVal = secret * mul - sub;
  items.push({
    tag: 'Tư duy Logic - Tính ngược',
    q: `Lấy một số nhân ${mul} rồi trừ ${sub} được ${endVal}. Tìm số ban đầu?`,
    a: String(secret),
    tip: `Đi ngược: (${endVal} + ${sub}) : ${mul} = ${secret}.`
  });

  // 5. Hiệu số tuổi không đổi
  const diffAge = rand(4, 10);
  const laterYears = rand(3, 8);
  items.push({
    tag: 'Tư duy Logic - Bài toán tuổi',
    q: `Năm nay anh hơn em ${diffAge} tuổi. Hỏi ${laterYears} năm nữa anh hơn em bao nhiêu tuổi?`,
    a: String(diffAge),
    tip: `Hiệu số tuổi luôn không đổi theo thời gian, vẫn là ${diffAge} tuổi.`
  });

  // 6. Dãy Fibonacci
  const f1 = rand(1, 3);
  const f2 = rand(2, 5);
  const f3 = f1 + f2;
  const f4 = f2 + f3;
  items.push({
    tag: 'Tư duy Logic - Tổng 2 số trước',
    q: `Tìm số tiếp theo: ${f1}, ${f2}, ${f3}, ${f4}, ...`,
    a: String(f3 + f4),
    tip: `Từ số thứ 3 trở đi, mỗi số bằng tổng 2 số liền trước: ${f3} + ${f4} = ${f3 + f4}.`
  });

  // 7. Bài toán nâng cao SGK theo lớp
  if (grade === '4' || grade === '5') {
    const hieu = rand(8, 22);
    const tong = rand(36, 84) + (hieu % 2);
    const lon = (tong + hieu) / 2;
    items.push({
      tag: 'SGK Nâng cao - Tổng & Hiệu',
      q: `Tổng hai số là ${tong}, hiệu hai số là ${hieu}. Tìm số lớn?`,
      a: String(lon),
      tip: `Số lớn = (Tổng + Hiệu) : 2 = (${tong} + ${hieu}) : 2 = ${lon}.`
    });
  } else {
    const chich = rand(4, 8);
    const cho = rand(3, 7);
    const dau = chich + cho;
    const chan = chich * 2 + cho * 4;
    items.push({
      tag: 'Tư duy Logic - Gà và Chó',
      q: `Có ${dau} con gà và chó, đếm được ${chan} chân. Hỏi có bao nhiêu con chó?`,
      a: String(cho),
      tip: `Giả sử tất cả là gà có ${dau * 2} chân; hụt ${chan - dau * 2} chân nên có (${chan - dau * 2}) : 2 = ${cho} con chó.`
    });
  }

  const chosen = pick(items);
  return {
    ...chosen,
    options: makeOptions(chosen.a)
  };
}

function generateStoryProblem(grade, diff) {
  if (diff === 'extreme') return generateLogicAndAdvancedItem(grade);

  const icon = pick(icons);
  if (grade === '1' || grade === 'plusminus') {
    const a = diff === 'easy' ? rand(2, 7) : rand(6, 14);
    const b = diff === 'easy' ? rand(1, 5) : rand(3, 9);
    const isAdd = diff === 'easy' ? true : Math.random() > 0.45;
    if (isAdd) {
      return {
        tag: 'Toán đố lời văn',
        q: `${icon} Bé có ${a} món đồ, mẹ cho thêm ${b} món nữa. Tất cả có bao nhiêu món?`,
        a: String(a + b),
        tip: `Cho thêm -> phép cộng: ${a} + ${b} = ${a + b}.`,
        options: makeOptions(a + b)
      };
    }
    return {
      tag: 'Toán đố lời văn',
      q: `${icon} Có ${a + b} món đồ, đã dùng ${b} món. Còn lại bao nhiêu món?`,
      a: String(a),
      tip: `Dùng bớt -> phép trừ: ${a + b} - ${b} = ${a}.`,
      options: makeOptions(a)
    };
  }

  const groups = diff === 'easy' ? rand(2, 5) : rand(4, 9);
  const perGroup = diff === 'easy' ? rand(2, 6) : rand(4, 9);
  const extra = diff === 'hard' ? rand(3, 15) : 0;
  const total = groups * perGroup + extra;

  return {
    tag: 'Toán đố lời văn',
    q: extra > 0
      ? `${icon} Có ${groups} hộp, mỗi hộp ${perGroup} cái và thêm ${extra} cái ở ngoài. Tất cả có bao nhiêu cái?`
      : `${icon} Có ${groups} hộp, mỗi hộp ${perGroup} cái. Tất cả có bao nhiêu cái?`,
    a: String(total),
    tip: extra > 0
      ? `Lấy ${groups} x ${perGroup} + ${extra} = ${total}.`
      : `Lấy ${groups} x ${perGroup} = ${total}.`,
    options: makeOptions(total)
  };
}

function generateMathItem(grade, isStory = false) {
  const diff = state.difficulty;

  if (diff === 'extreme' && (isStory || Math.random() < 0.65)) {
    return generateLogicAndAdvancedItem(grade);
  }
  if (isStory) {
    return generateStoryProblem(grade, diff);
  }

  if (grade === 'multiplication') {
    const a = diff === 'easy' ? rand(2, 5) : rand(2, 9);
    const b = diff === 'easy' ? rand(1, 6) : rand(2, 10);
    const extra = diff === 'hard' ? rand(1, 20) : (diff === 'extreme' ? rand(5, 35) : 0);
    const ans = a * b + extra;
    const icon = pick(icons);
    return {
      tag: `Bảng nhân (${diffNames[diff]})`,
      q: extra > 0
        ? `${icon} Tính: ${a} x ${b} + ${extra} = ?`
        : `${icon} Tính: ${a} x ${b} = ?`,
      a: String(ans),
      tip: extra > 0
        ? `Nhân trước: ${a} x ${b} = ${a * b}, rồi cộng ${extra} = ${ans}.`
        : `Lấy ${a} cộng lặp lại ${b} lần được ${ans}.`,
      options: makeOptions(ans)
    };
  }

  if (grade === 'division') {
    const a = diff === 'easy' ? rand(2, 5) : rand(2, 9);
    const b = diff === 'easy' ? rand(2, 6) : rand(2, 10);
    const prod = a * b;
    const bonus = diff === 'hard' || diff === 'extreme' ? rand(2, 15) : 0;
    const ans = b + bonus;
    return {
      tag: `Bảng chia (${diffNames[diff]})`,
      q: bonus > 0
        ? `📦 Tính: ${prod} : ${a} + ${bonus} = ?`
        : `📦 Chia đều ${prod} cho ${a} phần: ${prod} : ${a} = ?`,
      a: String(ans),
      tip: `Chia trước: ${prod} : ${a} = ${b}${bonus > 0 ? `, sau đó cộng ${bonus} = ${ans}` : ''}.`,
      options: makeOptions(ans)
    };
  }

  if (grade === 'plusminus') {
    const isAdd = Math.random() > 0.45;
    if (diff === 'easy') {
      const a = rand(1, 9);
      const b = rand(1, 9);
      const ans = isAdd ? a + b : Math.max(a, b) - Math.min(a, b);
      const q = isAdd ? `🖐️ ${a} + ${b} = ?` : `🖐️ ${Math.max(a, b)} - ${Math.min(a, b)} = ?`;
      return {
        tag: 'Mẹo bàn tay & Cộng trừ cơ bản',
        q,
        a: String(ans),
        tip: 'Dùng ngón tay đếm thêm hoặc đếm lùi để tính nhẩm.'
      };
    }
    const maxN = diff === 'medium' ? 80 : 300;
    const a = rand(20, maxN);
    const b = rand(12, Math.min(99, a - 1));
    const ans = isAdd ? a + b : a - b;
    return {
      tag: `Tính nhẩm cộng trừ (${diffNames[diff]})`,
      q: isAdd ? `🧠 Nhẩm nhanh: ${a} + ${b} = ?` : `🧠 Nhẩm nhanh: ${a} - ${b} = ?`,
      a: String(ans),
      tip: 'Tách hàng chục và hàng đơn vị để cộng trừ từng phần.'
    };
  }

  if (grade === '1') {
    const icon = pick(icons.slice(0, 5));
    const isAdd = Math.random() > 0.45;
    if (diff === 'easy') {
      const a = rand(1, 7);
      const b = rand(1, 10 - a);
      const ans = isAdd ? a + b : a + b - b;
      return {
        tag: 'Toán Lớp 1 - Dễ',
        q: isAdd ? `${icon} ${a} + ${b} = ?` : `${icon} ${a + b} - ${b} = ?`,
        a: String(isAdd ? a + b : a),
        tip: 'Đếm thêm hoặc bớt trực tiếp trên số lượng đồ vật.'
      };
    }
    const a = rand(15, 65);
    const b = rand(5, 25);
    return {
      tag: `Toán Lớp 1 - ${diffNames[diff]}`,
      q: isAdd ? `${icon} ${a} + ${b} = ?` : `${icon} ${a + b} - ${b} = ?`,
      a: String(isAdd ? a + b : a),
      tip: 'Cộng/trừ đơn vị trước rồi mới tới hàng chục.'
    };
  }

  if (grade === '2') {
    const a = diff === 'easy' ? rand(15, 45) : rand(35, 180);
    const b = diff === 'easy' ? rand(5, 20) : rand(15, 75);
    const isAdd = Math.random() > 0.45;
    const ans = isAdd ? a + b : a - b;
    return {
      tag: `Toán Lớp 2 - ${diffNames[diff]}`,
      q: isAdd ? `🌻 ${a} + ${b} = ?` : `🚗 ${a} - ${b} = ?`,
      a: String(ans),
      tip: 'Nhớ cộng/trừ có nhớ thẳng hàng đơn vị, hàng chục.'
    };
  }

  if (grade === '3') {
    const a = diff === 'easy' ? rand(12, 35) : rand(25, 140);
    const b = diff === 'easy' ? rand(2, 6) : rand(4, 9);
    const ans = a * b;
    return {
      tag: `Toán Lớp 3 - ${diffNames[diff]}`,
      q: `🎁 Tính: ${a} x ${b} = ?`,
      a: String(ans),
      tip: `Nhân ${b} với từng chữ số của ${a} từ phải sang trái.`
    };
  }

  if (grade === '4') {
    if (diff === 'easy') {
      const a = rand(11, 29);
      return {
        tag: 'Toán Lớp 4 - Dễ',
        q: `💡 Nhân nhẩm: ${a} x 10 = ?`,
        a: String(a * 10),
        tip: `Nhân một số tự nhiên với 10 chỉ cần thêm 1 chữ số 0 vào bên phải.`
      };
    }
    const x = rand(15, 120);
    const b = rand(12, 60);
    return {
      tag: `Toán Lớp 4 - ${diffNames[diff]}`,
      q: `⚖️ Tìm x: x + ${b} = ${x + b}`,
      a: String(x),
      tip: `Muốn tìm số hạng chưa biết, lấy tổng trừ số hạng đã biết.`
    };
  }

  // Lớp 5
  const pctList = diff === 'easy' ? [10, 50] : [10, 20, 25, 50];
  const pct = pick(pctList);
  const base = rand(2, 15) * 20;
  const ans = (pct * base) / 100;
  return {
    tag: `Toán Lớp 5 - ${diffNames[diff]}`,
    q: `🎯 ${pct}% của ${base} là bao nhiêu?`,
    a: String(ans),
    tip: `Lấy ${base} x ${pct} : 100 = ${ans}.`
  };
}

function generateUniqueQuestions(count, isStory = false) {
  const list = [];
  let attempts = 0;
  while (list.length < count && attempts < 250) {
    attempts++;
    const item = generateMathItem(state.grade, isStory);
    const key = `${state.grade}|${state.difficulty}|${isStory}|${item.q}`;
    if (!state.seenKeys.has(key) || attempts > 200) {
      state.seenKeys.add(key);
      if (!item.options) item.options = makeOptions(item.a);
      list.push(item);
    }
  }
  return list;
}

// =========================================================
// CHẾ ĐỘ 1: FLASHCARD ĐIỀN ĐÁP ÁN & THỐNG KÊ CHI TIẾT
// =========================================================

let fcList = [];
let fcIndex = 0;
let fcResults = [];
let fcLocked = false;

function getFcInputEl() {
  return document.getElementById('fcUserAnswer') || document.getElementById('fcAnswerInput');
}

function startFlashcard() {
  fcList = generateUniqueQuestions(10, false);
  fcIndex = 0;
  fcResults = [];
  fcLocked = false;

  const lbl = document.getElementById('fcLevelLabel');
  if (lbl) lbl.textContent = `${gradeNames[state.grade]} • ${diffNames[state.difficulty]}`;

  renderFlashcard();
  showScreen('flashcardScreen');
}

function renderFlashcard() {
  fcLocked = false;
  const item = fcList[fcIndex];
  const cardEl = document.getElementById('flashcard');
  if (cardEl) cardEl.classList.remove('flipped');

  const counterEl = document.getElementById('fcCounter');
  if (counterEl) counterEl.textContent = `Thẻ ${fcIndex + 1} / ${fcList.length}`;

  const qEl = document.getElementById('fcQuestion');
  if (qEl) qEl.textContent = item.q;

  const ansEl = document.getElementById('fcAnswer');
  if (ansEl) ansEl.textContent = item.a;

  const tipEl = document.getElementById('fcTip');
  if (tipEl) tipEl.textContent = `💡 ${item.tip}`;

  const fbEl = document.getElementById('fcInstantFeedback');
  if (fbEl) fbEl.textContent = '';

  const inputEl = getFcInputEl();
  if (inputEl) {
    inputEl.value = '';
    inputEl.disabled = false;
    setTimeout(() => inputEl.focus(), 60);
  }
}

function flipCard() {
  const cardEl = document.getElementById('flashcard');
  if (cardEl) cardEl.classList.toggle('flipped');
  playTone(500, 'sine', 0.08);
}

function submitFlashcardAnswer() {
  if (fcLocked) return;
  const inputEl = getFcInputEl();
  if (!inputEl) return;

  const raw = inputEl.value.trim().replace(',', '.');
  if (!raw) return;

  fcLocked = true;
  inputEl.disabled = true;

  const item = fcList[fcIndex];
  const isCorrect = Number(raw) === Number(item.a) || raw === item.a;

  fcResults.push({
    q: item.q,
    userAns: inputEl.value.trim(),
    correctAns: item.a,
    correct: isCorrect
  });

  const fbEl = document.getElementById('fcInstantFeedback');
  if (isCorrect) {
    const reward = getStarReward();
    state.stars += reward;
    state.streak += 1;
    updateStatsUI();
    playSuccess();
    if (fbEl) {
      fbEl.textContent = `🎉 Chính xác! (+${reward}⭐)`;
      fbEl.style.color = '#166534';
    }
  } else {
    state.streak = 0;
    updateStatsUI();
    playError();
    if (fbEl) {
      fbEl.textContent = `😅 Sai rồi! Đáp án đúng là: ${item.a}`;
      fbEl.style.color = '#991b1b';
    }
  }

  setTimeout(() => {
    fcIndex++;
    if (fcIndex >= fcList.length) {
      showFlashcardResultSummary();
    } else {
      renderFlashcard();
    }
  }, 1200);
}

function nextFlashcard(mastered) {
  const item = fcList[fcIndex];
  if (mastered) {
    const reward = getStarReward();
    state.stars += reward;
    state.streak += 1;
    updateStatsUI();
    playSuccess();
  } else {
    state.streak = 0;
    updateStatsUI();
    playTone(320, 'sine', 0.1);
  }

  fcResults.push({
    q: item.q,
    userAns: mastered ? item.a : 'Chưa thuộc',
    correctAns: item.a,
    correct: Boolean(mastered)
  });

  fcIndex++;
  if (fcIndex >= fcList.length) {
    showFlashcardResultSummary();
  } else {
    renderFlashcard();
  }
}

function showFlashcardResultSummary() {
  const correctCount = fcResults.filter(r => r.correct).length;
  const titleEl = document.getElementById('resultTitle');
  const sumEl = document.getElementById('resultSummary');
  if (titleEl) titleEl.textContent = 'Hoàn thành 10 thẻ học!';
  if (sumEl) sumEl.textContent = `Bé trả lời đúng ${correctCount}/10 câu • Tổng sao: ${state.stars} ⭐`;

  const container = document.getElementById('detailedStatsContainer');
  if (container) {
    container.innerHTML = '<h3 style="margin:0 0 10px 0; font-size:1rem; color:#334155;">📋 Bảng thống kê chi tiết:</h3>';
    fcResults.forEach((res, idx) => {
      const row = document.createElement('div');
      row.className = `stat-table-item ${res.correct ? 'correct-row' : 'wrong-row'}`;
      row.innerHTML = `
        <span><strong>C.${idx + 1}:</strong> ${res.q.replace(' = ?', '')} = <strong>${res.userAns}</strong></span>
        <span>${res.correct ? '✅ Đúng' : `❌ Sai (Đúng: ${res.correctAns})`}</span>
      `;
      container.appendChild(row);
    });
  }

  showScreen('resultScreen');
}

// =========================================================
// CHẾ ĐỘ 2 & 4: ĐỐ NHANH & TOÁN ĐỐ LỜI VĂN / TƯ DUY
// =========================================================

let quizList = [];
let quizIdx = 0;
let quizCorrect = 0;
let quizLocked = false;

function startQuiz(isStory) {
  quizList = generateUniqueQuestions(10, isStory);
  quizIdx = 0;
  quizCorrect = 0;
  quizLocked = false;

  const lbl = document.getElementById('quizLevelLabel');
  if (lbl) {
    const modeLabel = isStory
      ? (state.difficulty === 'extreme' ? 'Toán Đố & Tư Duy Logic' : 'Đố Vui Lời Văn')
      : gradeNames[state.grade];
    lbl.textContent = `${modeLabel} • ${diffNames[state.difficulty]}`;
  }

  const hintBtn = document.getElementById('hintBtn');
  if (hintBtn) {
    hintBtn.style.display = (isStory || state.difficulty === 'extreme') ? 'inline-block' : 'none';
  }

  renderQuiz();
  showScreen('quizScreen');
}

function renderQuiz() {
  quizLocked = false;
  const item = quizList[quizIdx];

  const progText = document.getElementById('quizProgress');
  if (progText) progText.textContent = `Câu ${quizIdx + 1} / 10`;

  const progBar = document.getElementById('quizProgressBar');
  if (progBar) progBar.style.width = `${(quizIdx / 10) * 100}%`;

  const qEl = document.getElementById('quizQuestion');
  if (qEl) qEl.textContent = item.q;

  const fbEl = document.getElementById('quizFeedback');
  if (fbEl) fbEl.textContent = '';

  const hintBox = document.getElementById('storyHintBox');
  if (hintBox) {
    hintBox.style.display = 'none';
    hintBox.textContent = `💡 Gợi ý: ${item.tip}`;
  }

  const grid = document.getElementById('optionsGrid');
  if (grid) {
    grid.innerHTML = '';
    item.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'opt-btn';
      btn.textContent = opt;
      btn.onclick = () => checkQuizAnswer(btn, opt, item.a);
      grid.appendChild(btn);
    });
  }
}

function toggleHint() {
  const box = document.getElementById('storyHintBox');
  if (!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function checkQuizAnswer(btn, chosen, correct) {
  if (quizLocked) return;
  quizLocked = true;

  const fbEl = document.getElementById('quizFeedback');
  if (chosen === correct) {
    btn.classList.add('correct');
    quizCorrect++;
    state.streak++;
    const reward = getStarReward() + 1;
    state.stars += reward;
    if (fbEl) fbEl.textContent = `🎉 Chính xác! Bé giỏi quá (+${reward}⭐)`;
    playSuccess();
  } else {
    btn.classList.add('wrong');
    state.streak = 0;
    if (fbEl) fbEl.textContent = `😅 Chưa đúng rồi! Đáp án là ${correct}`;
    document.querySelectorAll('#optionsGrid .opt-btn').forEach(b => {
      if (b.textContent === correct) b.classList.add('correct');
    });
    playError();
  }

  updateStatsUI();

  setTimeout(() => {
    quizIdx++;
    if (quizIdx >= 10) {
      const detailEl = document.getElementById('detailedStatsContainer');
      if (detailEl) detailEl.innerHTML = '';
      showResult('Hoàn thành bài luyện tập!', `Bé trả lời đúng ${quizCorrect}/10 câu hỏi.`);
    } else {
      renderQuiz();
    }
  }, 1150);
}

// =========================================================
// CHẾ ĐỘ 3: GHÉP CẶP TRÍ NHỚ
// =========================================================

let memCards = [];
let openCards = [];
let matchedCount = 0;
let memMoves = 0;

function startMemory() {
  const pairs = [];
  const usedQ = new Set();
  let guard = 0;

  while (pairs.length < 12 && guard < 150) {
    guard++;
    const item = generateMathItem(state.grade, false);
    const cleanQ = item.q.replace(/^[^\w\d-]+/, '').split(' = ')[0].trim();
    if (!usedQ.has(cleanQ) && cleanQ.length > 0 && cleanQ.length <= 16) {
      usedQ.add(cleanQ);
      const pairId = pairs.length / 2;
      pairs.push({ id: pairId, text: cleanQ });
      pairs.push({ id: pairId, text: item.a });
    }
  }

  memCards = shuffle(pairs);
  openCards = [];
  matchedCount = 0;
  memMoves = 0;

  const movesEl = document.getElementById('memMoves');
  if (movesEl) movesEl.textContent = '0';

  const lblEl = document.getElementById('memLevelLabel');
  if (lblEl) lblEl.textContent = `${gradeNames[state.grade]} • ${diffNames[state.difficulty]}`;

  const grid = document.getElementById('memoryGrid');
  if (grid) {
    grid.innerHTML = '';
    memCards.forEach((card) => {
      const el = document.createElement('div');
      el.className = 'mem-card';
      el.textContent = '❓';
      el.onclick = () => flipMemCard(el, card);
      grid.appendChild(el);
    });
  }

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
    const movesEl = document.getElementById('memMoves');
    if (movesEl) movesEl.textContent = String(memMoves);

    const [c1, c2] = openCards;
    if (c1.card.id === c2.card.id && c1.el !== c2.el) {
      c1.el.classList.add('matched');
      c2.el.classList.add('matched');
      openCards = [];
      matchedCount++;
      playSuccess();

      const totalPairs = Math.floor(memCards.length / 2);
      if (matchedCount >= totalPairs) {
        const reward = getStarReward() + 2;
        state.stars += reward;
        updateStatsUI();
        setTimeout(() => {
          const detailEl = document.getElementById('detailedStatsContainer');
          if (detailEl) detailEl.innerHTML = '';
          showResult('Tuyệt vời! Bé đã ghép đúng tất cả!', `Hoàn thành trong ${memMoves} lượt lật (+${reward}⭐).`);
        }, 600);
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
// CHẾ ĐỘ 5: THI ĐUA 2 NGƯỜI
// =========================================================

let duelRound = 1;
let p1Score = 0;
let p2Score = 0;
let activePlayer = null;
let currentDuelItem = null;

function startDuel() {
  duelRound = 1;
  p1Score = 0;
  p2Score = 0;
  const s1 = document.getElementById('p1Score');
  const s2 = document.getElementById('p2Score');
  if (s1) s1.textContent = '0';
  if (s2) s2.textContent = '0';
  nextDuelRound();
  showScreen('duelScreen');
}

function nextDuelRound() {
  activePlayer = null;
  currentDuelItem = generateMathItem(state.grade, false);
  if (!currentDuelItem.options) currentDuelItem.options = makeOptions(currentDuelItem.a);

  const roundEl = document.getElementById('duelRound');
  if (roundEl) roundEl.textContent = `Vòng ${duelRound} / 7 (${diffNames[state.difficulty]})`;

  const qEl = document.getElementById('duelQuestion');
  if (qEl) qEl.textContent = currentDuelItem.q;

  const statusEl = document.getElementById('duelStatus');
  if (statusEl) statusEl.textContent = 'Ai biết đáp án hãy bấm nút giành quyền bên dưới!';

  const buzzRow = document.getElementById('buzzerRow');
  if (buzzRow) buzzRow.style.display = 'flex';

  const optGrid = document.getElementById('duelOptions');
  if (optGrid) optGrid.style.display = 'none';
}

function buzz(player) {
  if (activePlayer) return;
  activePlayer = player;
  playTone(player === 1 ? 580 : 420, 'triangle', 0.15);

  const buzzRow = document.getElementById('buzzerRow');
  if (buzzRow) buzzRow.style.display = 'none';

  const statusEl = document.getElementById('duelStatus');
  if (statusEl) {
    statusEl.textContent = player === 1 ? '🧒 Bé giành quyền trả lời!' : '🧑 Bố/Mẹ giành quyền trả lời!';
  }

  const grid = document.getElementById('duelOptions');
  if (grid) {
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
}

function resolveDuel(chosen) {
  const isRight = chosen === currentDuelItem.a;
  const statusEl = document.getElementById('duelStatus');

  if (isRight) {
    if (activePlayer === 1) p1Score++;
    else p2Score++;
    playSuccess();
    if (statusEl) {
      statusEl.textContent = `🎉 Chính xác! +1 điểm cho ${activePlayer === 1 ? 'Bé' : 'Bố/Mẹ'}!`;
    }
  } else {
    if (activePlayer === 1) p2Score++;
    else p1Score++;
    playError();
    if (statusEl) {
      statusEl.textContent = `😅 Sai rồi! Điểm thuộc về đối thủ (Đáp án: ${currentDuelItem.a})`;
    }
  }

  const s1 = document.getElementById('p1Score');
  const s2 = document.getElementById('p2Score');
  if (s1) s1.textContent = String(p1Score);
  if (s2) s2.textContent = String(p2Score);

  setTimeout(() => {
    duelRound++;
    if (duelRound > 7) {
      const winner = p1Score > p2Score
        ? '🧒 Bé chiến thắng!'
        : (p2Score > p1Score ? '🧑 Bố/Mẹ chiến thắng!' : '🤝 Hai bên hòa nhau!');
      const reward = getStarReward() + 2;
      state.stars += reward;
      updateStatsUI();
      showResult(winner, `Tỉ số chung cuộc: Bé ${p1Score} - ${p2Score} Bố/Mẹ (+${reward}⭐).`);
    } else {
      nextDuelRound();
    }
  }, 1200);
}

// =========================================================
// MODAL BẢNG CỬU CHƯƠNG SẮC MÀU
// =========================================================

function openColorTableModal() {
  const modal = document.getElementById('colorTableModal');
  if (modal) {
    modal.style.display = 'flex';
    const firstTab = document.querySelector('#colorTableModal .tab-btn');
    switchTableTab('mul', firstTab);
    playTone(600, 'sine', 0.1);
  }
}

function closeColorTableModal() {
  const modal = document.getElementById('colorTableModal');
  if (modal) modal.style.display = 'none';
}

function switchTableTab(type, btnEl = null) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  const targetBtn = btnEl || (typeof event !== 'undefined' && event.target ? event.target.closest('.tab-btn') : null);
  if (targetBtn) targetBtn.classList.add('active');

  const grid = document.getElementById('colorPosterGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (type === 'mul') {
    for (let i = 2; i <= 9; i++) {
      const col = document.createElement('div');
      col.className = 'poster-column';
      col.style.background = posterColors[(i - 2) % posterColors.length];
      let html = `<h3>Bảng Nhân ${i}</h3>`;
      for (let j = 1; j <= 10; j++) {
        html += `<div class="poster-row"><span>${i} x ${j}</span> <span>= ${i * j}</span></div>`;
      }
      col.innerHTML = html;
      grid.appendChild(col);
    }
  } else if (type === 'div') {
    for (let i = 2; i <= 9; i++) {
      const col = document.createElement('div');
      col.className = 'poster-column';
      col.style.background = posterColors[(i - 2) % posterColors.length];
      let html = `<h3>Bảng Chia ${i}</h3>`;
      for (let j = 1; j <= 10; j++) {
        html += `<div class="poster-row"><span>${i * j} : ${i}</span> <span>= ${j}</span></div>`;
      }
      col.innerHTML = html;
      grid.appendChild(col);
    }
  } else {
    for (let i = 1; i <= 5; i++) {
      const col = document.createElement('div');
      col.className = 'poster-column';
      col.style.background = posterColors[(i - 1) % posterColors.length];
      let html = `<h3>Bảng Cộng ${i}</h3>`;
      for (let j = 1; j <= 10; j++) {
        html += `<div class="poster-row"><span>${i} + ${j}</span> <span>= ${i + j}</span></div>`;
      }
      col.innerHTML = html;
      grid.appendChild(col);
    }
  }
}

// =========================================================
// ĐIỀU HƯỚNG CHUNG & KHỞI TẠO
// =========================================================

function startMode(mode) {
  state.mode = mode;
  if (mode === 'flashcard') startFlashcard();
  else if (mode === 'quiz') startQuiz(false);
  else if (mode === 'story' || mode === 'word') startQuiz(true);
  else if (mode === 'memory') startMemory();
  else if (mode === 'duel' || mode === 'versus') startDuel();
}

function replayCurrent() {
  startMode(state.mode);
}

function showResult(title, summary) {
  const titleEl = document.getElementById('resultTitle');
  const sumEl = document.getElementById('resultSummary');
  if (titleEl) titleEl.textContent = title;
  if (sumEl) sumEl.textContent = summary;
  showScreen('resultScreen');
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  syncDifficultyBanner();
  updateStatsUI();
});