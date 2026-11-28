// =========================================================
// TOÁN VUI CÙNG BÉ - PHIÊN BẢN HOÀN CHỈNH (4 MỨC ĐỘ & LOGIC)
// =========================================================

const state = {
  grade: 'tables',
  difficulty: 'easy', // 'easy' | 'medium' | 'hard' | 'extreme'
  mode: 'flashcard',
  stars: parseInt(localStorage.getItem('math_stars') || '0', 10),
  streak: parseInt(localStorage.getItem('math_streak') || '0', 10),
  soundOn: true,
  questions: [],
  currentIndex: 0,
  history: [],
  usedSignatures: new Set(),
  vsScores: { p1: 0, p2: 0 },
  vsLocked: false
};

const GRADE_NAMES = {
  tables: 'Bảng Nhân Chia',
  multiplication: 'Bảng Nhân (2 - 9)',
  division: 'Bảng Chia (2 - 9)',
  plusminus: 'Bảng Cộng Trừ & Mẹo',
  '1': 'Lớp 1',
  '2': 'Lớp 2',
  '3': 'Lớp 3',
  '4': 'Lớp 4',
  '5': 'Lớp 5'
};

const DIFF_NAMES = {
  easy: '🌱 Dễ',
  medium: '🌿 Vừa',
  hard: '🔥 Khó',
  extreme: '👑 Cực kỳ khó'
};

const POSTER_COLORS = ['#fef08a', '#bae6fd', '#bbf7d0', '#fed7aa', '#fbcfe8', '#ddd6fe', '#fecaca', '#99f6e4'];

let audioCtx = null;

function playTone(type) {
  if (!state.soundOn) return;
  try {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(170, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch (_) {}
}

document.addEventListener('DOMContentLoaded', () => {
  updateStatsUI();
  syncDifficultyBanner();

  document.querySelectorAll('.grade-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.grade-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.grade = btn.dataset.grade || 'tables';
      state.usedSignatures.clear();
      playTone('click');
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.difficulty = btn.dataset.diff || 'easy';
      state.usedSignatures.clear();
      syncDifficultyBanner();
      playTone('click');
    });
  });

  const soundToggle = document.getElementById('soundToggle');
  if (soundToggle) {
    soundToggle.addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      soundToggle.textContent = state.soundOn ? '🔊' : '🔇';
    });
  }

  const fcInput = document.getElementById('fcAnswerInput');
  if (fcInput) {
    fcInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitFlashcard();
      }
    });
  }
});

function syncDifficultyBanner() {
  const banner = document.getElementById('extremeBadgeNote');
  if (!banner) return;
  banner.classList.toggle('hidden', state.difficulty !== 'extreme');
}

function updateStatsUI() {
  const starEl = document.getElementById('starCount');
  const streakEl = document.getElementById('streakCount');
  if (starEl) starEl.textContent = String(state.stars);
  if (streakEl) streakEl.textContent = String(state.streak);
  localStorage.setItem('math_stars', String(state.stars));
  localStorage.setItem('math_streak', String(state.streak));
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateOptions(correctAns, isDecimal = false) {
  const set = new Set([String(correctAns)]);
  const num = parseFloat(correctAns);
  let attempts = 0;

  while (set.size < 4 && attempts < 60) {
    attempts++;
    if (!Number.isNaN(num)) {
      const deltas = isDecimal
        ? [-1.5, -0.5, 0.5, 1.5, 2, -2, 10]
        : [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10, 12];
      const delta = deltas[randInt(0, deltas.length - 1)];
      const val = isDecimal ? +(num + delta).toFixed(2) : Math.round(num + delta);
      if (val >= 0 && String(val) !== String(correctAns)) {
        set.add(String(val));
      }
    } else {
      set.add(String(randInt(2, 50)));
    }
  }
  while (set.size < 4) set.add(String(randInt(1, 99)));
  return shuffle(Array.from(set));
}

// =========================================================
// KHO SINH ĐỀ THEO LỚP, 4 MỨC ĐỘ & TOÁN TƯ DUY LOGIC
// =========================================================

function buildSingleQuestion(grade, diff, forceWordOrLogic = false) {
  if (diff === 'extreme' && (forceWordOrLogic || Math.random() < 0.6)) {
    return generateExtremeLogicQuestion(grade);
  }
  if (forceWordOrLogic) {
    return generateWordProblem(grade, diff);
  }

  switch (grade) {
    case 'multiplication':
      return genMulOnlyQuestion(diff);
    case 'division':
      return genDivOnlyQuestion(diff);
    case 'tables':
      return genTablesQuestion(diff);
    case 'plusminus':
      return genPlusMinusQuestion(diff);
    case '1':
      return genGrade1Question(diff);
    case '2':
      return genGrade2Question(diff);
    case '3':
      return genGrade3Question(diff);
    case '4':
      return genGrade4Question(diff);
    case '5':
      return genGrade5Question(diff);
    default:
      return genTablesQuestion(diff);
  }
}

function genMulOnlyQuestion(diff) {
  const a = diff === 'easy' ? randInt(2, 5) : randInt(2, 9);
  const b = diff === 'easy' ? randInt(1, 10) : randInt(2, 10);
  const extra = diff === 'hard' ? randInt(2, 20) : 0;
  return {
    tag: `Bảng nhân (${DIFF_NAMES[diff]})`,
    visual: diff === 'easy' ? '🍎'.repeat(Math.min(a, 5)) : '',
    q: extra > 0 ? `${a} × ${b} + ${extra} = ?` : `${a} × ${b} = ?`,
    ans: String(a * b + extra),
    hint: extra > 0
      ? `Nhân trước: ${a} × ${b} = ${a * b}, cộng ${extra} = ${a * b + extra}.`
      : `Lấy ${a} nhân ${b} được ${a * b}.`
  };
}

function genDivOnlyQuestion(diff) {
  const a = diff === 'easy' ? randInt(2, 5) : randInt(2, 9);
  const b = diff === 'easy' ? randInt(2, 10) : randInt(2, 10);
  const prod = a * b;
  const bonus = diff === 'hard' ? randInt(2, 15) : 0;
  return {
    tag: `Bảng chia (${DIFF_NAMES[diff]})`,
    visual: '',
    q: bonus > 0 ? `${prod} : ${a} + ${bonus} = ?` : `${prod} : ${a} = ?`,
    ans: String(b + bonus),
    hint: `Chia trước: ${prod} : ${a} = ${b}${bonus > 0 ? `, cộng ${bonus} = ${b + bonus}` : ''}.`
  };
}

function genTablesQuestion(diff) {
  return Math.random() < 0.5 ? genMulOnlyQuestion(diff) : genDivOnlyQuestion(diff);
}

function genPlusMinusQuestion(diff) {
  if (diff === 'easy') {
    const a = randInt(4, 9);
    const b = randInt(2, 9);
    return {
      tag: 'Cộng qua 10 & Mẹo bàn tay',
      visual: '🖐️ + 🖐️',
      q: `${a} + ${b} = ?`,
      ans: String(a + b),
      hint: `Mẹo làm tròn 10: ${a} cần thêm ${10 - a} để tròn 10. Kết quả: ${a + b}.`
    };
  }
  if (diff === 'medium') {
    const a = randInt(35, 89);
    const b = randInt(16, 48);
    const isSub = Math.random() < 0.5;
    return {
      tag: isSub ? 'Trừ nhẩm nhanh' : 'Cộng nhẩm tròn chục',
      visual: '',
      q: isSub ? `${a} - ${b} = ?` : `${a} + ${b} = ?`,
      ans: String(isSub ? a - b : a + b),
      hint: isSub
        ? `Trừ hàng chục trước rồi trừ tiếp hàng đơn vị được ${a - b}.`
        : `Cộng chục trước, cộng đơn vị sau được ${a + b}.`
    };
  }
  const a = randInt(42, 78);
  const b = 100 - a;
  const c = randInt(25, 65);
  return {
    tag: 'Tính nhanh ghép cặp tròn 100',
    visual: '',
    q: `${a} + ${c} + ${b} = ?`,
    ans: String(100 + c),
    hint: `Ghép (${a} + ${b}) = 100, rồi cộng ${c} = ${100 + c}.`
  };
}

function genGrade1Question(diff) {
  if (diff === 'easy') {
    const a = randInt(2, 9);
    const b = randInt(1, 10 - a);
    return {
      tag: 'Toán Lớp 1 - Phạm vi 10',
      visual: '🍓'.repeat(a) + ' ➕ ' + '🍓'.repeat(b),
      q: `${a} + ${b} = ?`,
      ans: String(a + b),
      hint: `Đếm thêm từ ${a} lên ${b} đơn vị.`
    };
  }
  if (diff === 'medium') {
    const a = randInt(25, 79);
    const b = randInt(10, 99 - a);
    return {
      tag: 'Toán Lớp 1 - Phạm vi 100',
      visual: '',
      q: `${a} + ${b} = ?`,
      ans: String(a + b),
      hint: `Cộng đơn vị với đơn vị, chục với chục.`
    };
  }
  const a = randInt(15, 45);
  const res = randInt(55, 89);
  return {
    tag: 'Toán Lớp 1 - Điền số thích hợp',
    visual: '',
    q: `${a} + ... = ${res}`,
    ans: String(res - a),
    hint: `Lấy tổng trừ số đã biết: ${res} - ${a} = ${res - a}.`
  };
}

function genGrade2Question(diff) {
  if (diff === 'easy') {
    const a = randInt(25, 68);
    const b = randInt(14, 29);
    return {
      tag: 'Toán Lớp 2 - Cộng có nhớ',
      visual: '',
      q: `${a} + ${b} = ?`,
      ans: String(a + b),
      hint: `Cộng hàng đơn vị rồi nhớ 1 sang hàng chục nếu tổng ≥ 10.`
    };
  }
  if (diff === 'medium') {
    const dm = randInt(3, 9);
    const cm = randInt(2, 8);
    return {
      tag: 'Toán Lớp 2 - Đổi đơn vị đo',
      visual: '📏',
      q: `${dm} dm ${cm} cm = ... cm?`,
      ans: String(dm * 10 + cm),
      hint: `1 dm = 10 cm, nên ${dm} dm ${cm} cm = ${dm * 10 + cm} cm.`
    };
  }
  const a = randInt(2, 5);
  const b = randInt(6, 9);
  const sub = randInt(5, 15);
  return {
    tag: 'Toán Lớp 2 - Tính nhiều bước',
    visual: '',
    q: `${a} × ${b} - ${sub} = ?`,
    ans: String(a * b - sub),
    hint: `Tính phép nhân trước: ${a} × ${b} = ${a * b}, rồi trừ ${sub} = ${a * b - sub}.`
  };
}

function genGrade3Question(diff) {
  if (diff === 'easy') {
    const a = randInt(120, 450);
    const b = randInt(110, 420);
    return {
      tag: 'Toán Lớp 3 - Số có 3 chữ số',
      visual: '',
      q: `${a} + ${b} = ?`,
      ans: String(a + b),
      hint: `Cộng lần lượt từ phải sang trái: đơn vị -> chục -> trăm.`
    };
  }
  if (diff === 'medium') {
    const w = randInt(5, 12);
    const l = w + randInt(3, 8);
    return {
      tag: 'Toán Lớp 3 - Chu vi hình chữ nhật',
      visual: '▭',
      q: `Hình chữ nhật có chiều dài ${l}cm, chiều rộng ${w}cm. Chu vi là bao nhiêu cm?`,
      ans: String((l + w) * 2),
      hint: `Chu vi = (Dài + Rộng) × 2 = (${l} + ${w}) × 2 = ${(l + w) * 2} cm.`
    };
  }
  const div = randInt(4, 8);
  const q = randInt(12, 24);
  const rem = randInt(1, div - 1);
  const dividend = div * q + rem;
  return {
    tag: 'Toán Lớp 3 - Tìm số bị chia có dư',
    visual: '',
    q: `Tìm x biết: x : ${div} = ${q} (dư ${rem})`,
    ans: String(dividend),
    hint: `Số bị chia = Thương × Số chia + Số dư = ${q} × ${div} + ${rem} = ${dividend}.`
  };
}

function genGrade4Question(diff) {
  if (diff === 'easy') {
    const a = randInt(12, 35);
    return {
      tag: 'Toán Lớp 4 - Nhân nhẩm với 11',
      visual: '',
      q: `${a} × 11 = ?`,
      ans: String(a * 11),
      hint: `Nhân nhẩm với 11 ra ${a * 11}.`
    };
  }
  if (diff === 'medium') {
    const sum = randInt(40, 90);
    const diffVal = randInt(6, 20);
    const adjSum = sum % 2 === diffVal % 2 ? sum : sum + 1;
    const big = (adjSum + diffVal) / 2;
    return {
      tag: 'Toán Lớp 4 - Tìm 2 số biết Tổng và Hiệu',
      visual: '',
      q: `Tổng hai số là ${adjSum}, hiệu hai số là ${diffVal}. Tìm số lớn?`,
      ans: String(big),
      hint: `Số lớn = (Tổng + Hiệu) : 2 = (${adjSum} + ${diffVal}) : 2 = ${big}.`
    };
  }
  const a = randInt(24, 65);
  const b = randInt(35, 76);
  const m = randInt(12, 25);
  return {
    tag: 'Toán Lớp 4 - Tính bằng cách thuận tiện',
    visual: '',
    q: `${m} × ${a} + ${m} × ${b} = ?`,
    ans: String(m * (a + b)),
    hint: `Đặt thừa số chung ${m} ra ngoài: ${m} × (${a} + ${b}) = ${m * (a + b)}.`
  };
}

function genGrade5Question(diff) {
  if (diff === 'easy') {
    const a = randInt(2, 9);
    const b = randInt(1, 9);
    return {
      tag: 'Toán Lớp 5 - Số thập phân',
      visual: '',
      q: `${a},${b} × 10 = ?`,
      ans: String(a * 10 + b),
      hint: `Nhân số thập phân với 10, dịch dấu phẩy sang phải 1 chữ số.`
    };
  }
  if (diff === 'medium') {
    const pct = [10, 20, 25, 50][randInt(0, 3)];
    const base = randInt(2, 12) * 20;
    return {
      tag: 'Toán Lớp 5 - Tỉ số phần trăm',
      visual: '📊',
      q: `Tìm ${pct}% của ${base}?`,
      ans: String((base * pct) / 100),
      hint: `Lấy ${base} × ${pct} : 100 = ${(base * pct) / 100}.`
    };
  }
  const v = randInt(36, 54);
  const t = [1.5, 2, 2.5][randInt(0, 2)];
  return {
    tag: 'Toán Lớp 5 - Chuyển động đều',
    visual: '🚗',
    q: `Một ô tô đi với vận tốc ${v} km/giờ trong ${String(t).replace('.', ',')} giờ. Quãng đường đi được là bao nhiêu km?`,
    ans: String(v * t),
    hint: `Quãng đường S = v × t = ${v} × ${t} = ${v * t} km.`
  };
}

function generateExtremeLogicQuestion(grade) {
  const pool = [];

  if (['1', '2', 'tables', 'multiplication', 'division', 'plusminus'].includes(grade)) {
    const n1 = randInt(4, 9);
    const n2 = randInt(3, 8);
    pool.push({
      tag: '👑 Tư duy Logic - Xếp hàng',
      visual: '👧👦👧👦👧',
      q: `Trong một hàng dọc, bạn An đứng thứ ${n1} tính từ trên xuống và đứng thứ ${n2} tính từ dưới lên. Hỏi hàng đó có tất cả bao nhiêu bạn?`,
      ans: String(n1 + n2 - 1),
      hint: `Bạn An bị đếm 2 lần nên tổng số bạn = ${n1} + ${n2} - 1 = ${n1 + n2 - 1}.`
    });

    const step = randInt(3, 6);
    const start = randInt(2, 9);
    pool.push({
      tag: '👑 Tư duy Logic - Quy luật dãy số',
      visual: '🔢',
      q: `Tìm số tiếp theo của dãy số quy luật sau: ${start}; ${start + step}; ${start + step * 2}; ${start + step * 3}; ...?`,
      ans: String(start + step * 4),
      hint: `Mỗi số sau hơn số trước ${step} đơn vị -> ${start + step * 4}.`
    });

    const cat = randInt(3, 7);
    pool.push({
      tag: '👑 Tư duy Logic - Cân thăng bằng',
      visual: '⚖️ 🐱 🐶',
      q: `1 con Mèo nặng ${cat}kg. 1 con Chó nặng bằng 2 con Mèo cộng thêm 1kg. Hỏi cả Chó và Mèo nặng bao nhiêu kg?`,
      ans: String(cat + (cat * 2 + 1)),
      hint: `Chó nặng ${cat * 2 + 1}kg, tổng hai con nặng ${cat * 3 + 1}kg.`
    });

    const ageDiff = randInt(4, 8);
    const years = randInt(3, 7);
    pool.push({
      tag: '👑 Tư duy Logic - Bài toán tuổi',
      visual: '🎂',
      q: `Năm nay anh hơn em ${ageDiff} tuổi. Hỏi ${years} năm nữa anh hơn em bao nhiêu tuổi?`,
      ans: String(ageDiff),
      hint: `Hiệu số tuổi không thay đổi theo thời gian, vẫn là ${ageDiff} tuổi.`
    });
  }

  if (['3', '4', '5', 'tables', 'multiplication', 'division', 'plusminus'].includes(grade)) {
    const trees = randInt(6, 12);
    const dist = randInt(4, 8);
    pool.push({
      tag: '👑 Tư duy Logic - Toán trồng cây',
      visual: '🌳---🌳---🌳',
      q: `Người ta trồng ${trees} cây thẳng hàng dọc theo một con đường (hai đầu đường đều có cây), hai cây liên tiếp cách nhau ${dist}m. Hỏi đoạn đường đó dài bao nhiêu mét?`,
      ans: String((trees - 1) * dist),
      hint: `Số khoảng cách = ${trees} - 1 = ${trees - 1}, độ dài = ${trees - 1} × ${dist} = ${(trees - 1) * dist}m.`
    });

    const addVal = randInt(4, 9);
    const mulVal = randInt(2, 4);
    const xAns = randInt(6, 12);
    const exactFinal = xAns * mulVal - addVal;
    pool.push({
      tag: '👑 Tư duy Logic - Tính ngược từ cuối',
      visual: '🔄',
      q: `Một số bí mật đem nhân với ${mulVal}, được bao nhiêu trừ đi ${addVal} thì bằng ${exactFinal}. Tìm số bí mật đó?`,
      ans: String(xAns),
      hint: `Đi ngược: (${exactFinal} + ${addVal}) : ${mulVal} = ${xAns}.`
    });

    const chickens = randInt(4, 9);
    const dogs = randInt(3, 8);
    const heads = chickens + dogs;
    const legs = chickens * 2 + dogs * 4;
    pool.push({
      tag: '👑 Tư duy Logic - Giả thiết tạm (Gà & Chó)',
      visual: '🐔🐶',
      q: `Vừa gà vừa chó bó lại cho tròn, có tất cả ${heads} con và đếm được ${legs} chân. Hỏi có bao nhiêu con CHÓ?`,
      ans: String(dogs),
      hint: `Số chân hụt so với giả sử toàn gà là ${legs - heads * 2}, chia 2 được ${dogs} con chó.`
    });

    const f1 = 2, f2 = 3, f3 = 5, f4 = 8, f5 = 13;
    const mult = randInt(1, 3);
    pool.push({
      tag: '👑 Tư duy Logic - Dãy Fibonacci',
      visual: '🌀',
      q: `Tìm số còn thiếu trong dãy quy luật: ${f1 * mult}; ${f2 * mult}; ${f3 * mult}; ${f4 * mult}; ${f5 * mult}; ...?`,
      ans: String((f4 + f5) * mult),
      hint: `Mỗi số kể từ số thứ 3 bằng tổng 2 số liền trước: ${f4 * mult} + ${f5 * mult} = ${(f4 + f5) * mult}.`
    });
  }

  return pool[randInt(0, pool.length - 1)];
}

function generateWordProblem(grade, diff) {
  if (diff === 'extreme') return generateExtremeLogicQuestion(grade);

  const items = [
    { name: 'quả táo', icon: '🍎' },
    { name: 'chiếc kẹo', icon: '🍬' },
    { name: 'bông hoa', icon: '🌻' },
    { name: 'chiếc bánh', icon: '🧁' },
    { name: 'quyển vở', icon: '📘' }
  ];
  const it = items[randInt(0, items.length - 1)];

  if (grade === '1' || grade === 'plusminus') {
    const a = randInt(5, 14);
    const b = randInt(3, 9);
    return {
      tag: 'Toán đố lời văn',
      visual: it.icon.repeat(Math.min(a, 8)),
      q: `Lan có ${a} ${it.name}, mẹ cho Lan thêm ${b} ${it.name} nữa. Hỏi Lan có tất cả bao nhiêu ${it.name}?`,
      ans: String(a + b),
      hint: `Từ khóa "cho thêm" -> làm phép cộng: ${a} + ${b} = ${a + b}.`
    };
  }

  const groups = randInt(4, 9);
  const perGroup = randInt(3, 8);
  const extra = diff === 'hard' ? randInt(5, 15) : 0;
  return {
    tag: 'Toán đố lời văn',
    visual: it.icon.repeat(Math.min(perGroup, 6)),
    q: extra > 0
      ? `Có ${groups} giỏ, mỗi giỏ đựng ${perGroup} ${it.name} và bên ngoài còn dư ${extra} ${it.name}. Hỏi có tất cả bao nhiêu ${it.name}?`
      : `Có ${groups} giỏ, mỗi giỏ đựng ${perGroup} ${it.name}. Hỏi có tất cả bao nhiêu ${it.name}?`,
    ans: String(groups * perGroup + extra),
    hint: extra > 0
      ? `${groups} × ${perGroup} + ${extra} = ${groups * perGroup + extra}.`
      : `${perGroup} × ${groups} = ${groups * perGroup}.`
  };
}

function generateQuestionSet(count = 10, forceWordOrLogic = false) {
  const list = [];
  let guard = 0;

  while (list.length < count && guard < 300) {
    guard++;
    const item = buildSingleQuestion(state.grade, state.difficulty, forceWordOrLogic);
    const sig = `${state.grade}_${state.difficulty}_${item.q}`;
    if (!state.usedSignatures.has(sig) || guard > 220) {
      state.usedSignatures.add(sig);
      item.options = generateOptions(item.ans, item.ans.includes('.'));
      list.push(item);
    }
  }
  return list;
}

// =========================================================
// ĐIỀU HƯỚNG & LOGIC CÁC CHẾ ĐỘ CHƠI
// =========================================================

function switchScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const screen = document.getElementById(id);
  if (screen) screen.classList.add('active');
}

function goHome() {
  switchScreen('homeScreen');
}

function startGame(mode) {
  state.mode = mode;
  state.currentIndex = 0;
  state.history = [];

  const gBadge = document.getElementById('currentGradeBadge');
  const dBadge = document.getElementById('currentDiffBadge');
  if (gBadge) gBadge.textContent = GRADE_NAMES[state.grade] || 'Lớp 1';
  if (dBadge) dBadge.textContent = `Mức: ${DIFF_NAMES[state.difficulty] || 'Dễ'}`;

  ['flashcardMode', 'quizMode', 'memoryMode', 'versusMode', 'summaryScreen'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });

  switchScreen('gameScreen');

  if (mode === 'flashcard') {
    state.questions = generateQuestionSet(10, false);
    document.getElementById('flashcardMode').classList.remove('hidden');
    renderFlashcard();
  } else if (mode === 'quiz') {
    state.questions = generateQuestionSet(10, false);
    document.getElementById('quizMode').classList.remove('hidden');
    renderQuizQuestion();
  } else if (mode === 'word') {
    state.questions = generateQuestionSet(10, true);
    document.getElementById('quizMode').classList.remove('hidden');
    renderQuizQuestion();
  } else if (mode === 'memory') {
    document.getElementById('progressText').textContent = 'Ghép 6 cặp thẻ';
    document.getElementById('memoryMode').classList.remove('hidden');
    initMemoryGame();
  } else if (mode === 'versus') {
    state.questions = generateQuestionSet(10, false);
    state.vsScores = { p1: 0, p2: 0 };
    document.getElementById('p1Score').textContent = '0';
    document.getElementById('p2Score').textContent = '0';
    document.getElementById('versusMode').classList.remove('hidden');
    renderVersusQuestion();
  }
}

function replayCurrentMode() {
  startGame(state.mode);
}

// --- 1. Flashcard điền đáp án tự chuyển câu ---
function renderFlashcard() {
  const qObj = state.questions[state.currentIndex];
  document.getElementById('progressText').textContent = `Câu ${state.currentIndex + 1}/10`;
  document.getElementById('flashcardEl').classList.remove('flipped');
  document.getElementById('fcTag').textContent = qObj.tag;
  document.getElementById('fcVisual').textContent = qObj.visual || '';
  document.getElementById('fcQuestion').textContent = qObj.q;

  const input = document.getElementById('fcAnswerInput');
  input.value = '';
  input.disabled = false;
  document.getElementById('fcSubmitBtn').disabled = false;

  const hintBox = document.getElementById('fcHintBox');
  hintBox.textContent = qObj.hint;
  hintBox.classList.add('hidden');
  setTimeout(() => input.focus(), 100);
}

function toggleFcHint() {
  document.getElementById('fcHintBox').classList.toggle('hidden');
}

function submitFlashcard() {
  const input = document.getElementById('fcAnswerInput');
  if (!input || input.disabled) return;
  const userAns = input.value.trim().replace(',', '.');
  if (!userAns) {
    input.focus();
    return;
  }

  input.disabled = true;
  document.getElementById('fcSubmitBtn').disabled = true;

  const qObj = state.questions[state.currentIndex];
  const isCorrect = userAns === qObj.ans || (!Number.isNaN(Number(userAns)) && Number(userAns) === Number(qObj.ans));

  if (isCorrect) {
    playTone('correct');
    state.stars += state.difficulty === 'extreme' ? 3 : 1;
    state.streak += 1;
    document.getElementById('fcResultIcon').textContent = '🎉';
    document.getElementById('fcResultTitle').textContent = 'Chính xác tuyệt vời!';
  } else {
    playTone('wrong');
    state.streak = 0;
    document.getElementById('fcResultIcon').textContent = '💡';
    document.getElementById('fcResultTitle').textContent = `Bé trả lời: ${userAns}`;
  }
  updateStatsUI();

  document.getElementById('fcCorrectText').textContent = `Đáp án đúng: ${qObj.ans}`;
  document.getElementById('fcExplainText').textContent = qObj.hint;
  document.getElementById('flashcardEl').classList.add('flipped');

  state.history.push({
    num: state.currentIndex + 1,
    q: qObj.q,
    userAns,
    correctAns: qObj.ans,
    isCorrect
  });

  setTimeout(() => {
    state.currentIndex++;
    if (state.currentIndex < state.questions.length) {
      renderFlashcard();
    } else {
      showSummary();
    }
  }, 1500);
}

// --- 2. Đố nhanh & Toán đố tư duy ---
function renderQuizQuestion() {
  const qObj = state.questions[state.currentIndex];
  document.getElementById('progressText').textContent = `Câu ${state.currentIndex + 1}/10`;
  document.getElementById('quizTag').textContent = qObj.tag;
  document.getElementById('quizVisual').textContent = qObj.visual || '';
  document.getElementById('quizQuestion').textContent = qObj.q;

  const hintBox = document.getElementById('quizHintBox');
  hintBox.textContent = qObj.hint;
  hintBox.classList.add('hidden');

  const fb = document.getElementById('quizFeedback');
  fb.classList.add('hidden');

  const optContainer = document.getElementById('quizOptions');
  optContainer.innerHTML = '';

  qObj.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-btn';
    btn.textContent = opt;
    btn.onclick = () => handleQuizAnswer(btn, opt, qObj);
    optContainer.appendChild(btn);
  });
}

function toggleQuizHint() {
  document.getElementById('quizHintBox').classList.toggle('hidden');
}

function handleQuizAnswer(clickedBtn, chosen, qObj) {
  const allBtns = document.querySelectorAll('#quizOptions .opt-btn');
  allBtns.forEach(b => (b.disabled = true));

  const isCorrect = chosen === qObj.ans;
  const fb = document.getElementById('quizFeedback');
  fb.classList.remove('hidden', 'ok', 'err');

  if (isCorrect) {
    clickedBtn.classList.add('correct');
    playTone('correct');
    state.stars += state.difficulty === 'extreme' ? 3 : 1;
    state.streak += 1;
    fb.classList.add('ok');
    fb.textContent = `🌟 Giỏi quá! ${qObj.hint}`;
  } else {
    clickedBtn.classList.add('wrong');
    allBtns.forEach(b => {
      if (b.textContent === qObj.ans) b.classList.add('correct');
    });
    playTone('wrong');
    state.streak = 0;
    fb.classList.add('err');
    fb.textContent = `❌ Chưa đúng rồi! Đáp án là ${qObj.ans}. ${qObj.hint}`;
  }
  updateStatsUI();

  state.history.push({
    num: state.currentIndex + 1,
    q: qObj.q,
    userAns: chosen,
    correctAns: qObj.ans,
    isCorrect
  });

  setTimeout(() => {
    state.currentIndex++;
    if (state.currentIndex < state.questions.length) {
      renderQuizQuestion();
    } else {
      showSummary();
    }
  }, isCorrect ? 1400 : 2300);
}

// --- 3. Ghép cặp trí nhớ ---
let memCards = [];
let flippedCards = [];
let memMoves = 0;
let memMatched = 0;

function initMemoryGame() {
  const qs = generateQuestionSet(6, false);
  memCards = [];
  flippedCards = [];
  memMoves = 0;
  memMatched = 0;

  document.getElementById('memoryMoves').textContent = '0';
  document.getElementById('memoryPairs').textContent = '0/6';

  qs.forEach((item, idx) => {
    const cleanQ = item.q.replace(' = ?', '').replace('Tìm x biết: ', '');
    memCards.push({ id: idx, text: cleanQ, type: 'q' });
    memCards.push({ id: idx, text: item.ans, type: 'a' });
  });

  memCards = shuffle(memCards);
  const grid = document.getElementById('memoryGrid');
  grid.innerHTML = '';

  memCards.forEach((card, index) => {
    const el = document.createElement('div');
    el.className = 'mem-card';
    el.textContent = '❓';
    el.onclick = () => flipMemCard(el, index);
    grid.appendChild(el);
  });
}

function flipMemCard(el, index) {
  if (flippedCards.length >= 2 || el.classList.contains('revealed') || el.classList.contains('matched')) return;

  playTone('click');
  el.classList.add('revealed');
  el.textContent = memCards[index].text;
  flippedCards.push({ el, card: memCards[index] });

  if (flippedCards.length === 2) {
    memMoves++;
    document.getElementById('memoryMoves').textContent = memMoves;
    const [first, second] = flippedCards;

    if (first.card.id === second.card.id && first.card.type !== second.card.type) {
      playTone('correct');
      first.el.classList.add('matched');
      second.el.classList.add('matched');
      flippedCards = [];
      memMatched++;
      document.getElementById('memoryPairs').textContent = `${memMatched}/6`;
      if (memMatched === 6) {
        state.stars += 3;
        updateStatsUI();
        setTimeout(() => alert('🎉 Tuyệt vời! Bé đã ghép đúng toàn bộ 6 cặp thẻ (+3 ⭐)!'), 400);
      }
    } else {
      setTimeout(() => {
        first.el.classList.remove('revealed');
        second.el.classList.remove('revealed');
        first.el.textContent = '❓';
        second.el.textContent = '❓';
        flippedCards = [];
      }, 800);
    }
  }
}

// --- 4. Thi đua 2 người ---
function renderVersusQuestion() {
  state.vsLocked = false;
  const qObj = state.questions[state.currentIndex];
  document.getElementById('progressText').textContent = `Hiệp ${state.currentIndex + 1}/10`;
  document.getElementById('vsTag').textContent = qObj.tag;
  document.getElementById('vsQuestion').textContent = qObj.q;

  ['p1Options', 'p2Options'].forEach((containerId, pIdx) => {
    const box = document.getElementById(containerId);
    box.innerHTML = '';
    qObj.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn';
      btn.textContent = opt;
      btn.onclick = () => handleVersusPick(pIdx === 0 ? 'p1' : 'p2', opt, qObj);
      box.appendChild(btn);
    });
  });
}

function handleVersusPick(player, chosen, qObj) {
  if (state.vsLocked) return;
  if (chosen === qObj.ans) {
    state.vsLocked = true;
    playTone('correct');
    state.vsScores[player] += 1;
    document.getElementById('p1Score').textContent = String(state.vsScores.p1);
    document.getElementById('p2Score').textContent = String(state.vsScores.p2);

    setTimeout(() => {
      state.currentIndex++;
      if (state.currentIndex < state.questions.length) {
        renderVersusQuestion();
      } else {
        const winner = state.vsScores.p1 > state.vsScores.p2
          ? '🔵 Bé giành chiến thắng!'
          : state.vsScores.p2 > state.vsScores.p1
            ? '🔴 Bố/Mẹ giành chiến thắng!'
            : '🤝 Hai người hòa nhau thật xuất sắc!';
        alert(`🏆 KẾT THÚC THI ĐUA!\nBé: ${state.vsScores.p1} điểm - Bố/Mẹ: ${state.vsScores.p2} điểm\n${winner}`);
        goHome();
      }
    }, 650);
  } else {
    playTone('wrong');
  }
}

// --- Màn hình tổng kết & Bảng thống kê 10 câu ---
function showSummary() {
  ['flashcardMode', 'quizMode', 'memoryMode', 'versusMode'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
  document.getElementById('summaryScreen').classList.remove('hidden');

  const correctCount = state.history.filter(h => h.isCorrect).length;
  document.getElementById('summaryScoreText').textContent =
    `Bé trả lời đúng ${correctCount}/10 câu • Tổng sao hiện tại: ${state.stars} ⭐`;

  const tbody = document.getElementById('summaryTableBody');
  tbody.innerHTML = '';
  state.history.forEach(row => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${row.num}</strong></td>
      <td>${row.q}</td>
      <td>${row.userAns}</td>
      <td><strong>${row.correctAns}</strong></td>
      <td>${row.isCorrect ? '✅ Đúng' : '❌ Sai'}</td>
    `;
    tbody.appendChild(tr);
  });
}

// =========================================================
// BẢNG CỬU CHƯƠNG SẮC MÀU & MẸO BÀN TAY
// =========================================================

function openPoster() {
  switchScreen('posterScreen');
  renderPoster('mul', document.querySelector('.poster-tabs .tab-btn'));
}

function renderPoster(type, btnEl) {
  if (btnEl) {
    document.querySelectorAll('.poster-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }

  const container = document.getElementById('posterContent');
  if (!container) return;
  container.innerHTML = '';

  if (type === 'tips') {
    const tips = [
      {
        title: '🖐️ Mẹo Bàn Tay Bảng Nhân 9',
        lines: [
          'Xòe 10 ngón tay úp xuống bàn.',
          'Tính 9 × N: Gập ngón thứ N từ trái sang.',
          'Số ngón bên trái = Hàng chục, bên phải = Hàng đơn vị.'
        ]
      },
      {
        title: '🔟 Mẹo Cộng Tròn 10 (Lớp 1-2)',
        lines: [
          'Cặp bạn thân tổng bằng 10: 1+9, 2+8, 3+7, 4+6, 5+5.',
          'Tách số hạng thứ hai để gộp cho đủ 10 rồi cộng phần dư.'
        ]
      },
      {
        title: '⚡ Mẹo Nhân Nhẩm Với 11',
        lines: [
          'Số có 2 chữ số AB nhân 11: lấy A + B đặt giữa A và B.',
          'Nếu A + B ≥ 10 thì cộng nhớ 1 vào hàng trăm.'
        ]
      },
      {
        title: '🧠 Quy Tắc Toán Tư Duy Logic',
        lines: [
          'Trồng cây 2 đầu: Số khoảng = Số cây - 1.',
          'Xếp hàng: Tổng = Thứ tự trên + dưới - 1.',
          'Tính ngược từ cuối: Cộng ↔ Trừ, Nhân ↔ Chia.'
        ]
      }
    ];

    tips.forEach((t, i) => {
      const box = document.createElement('div');
      box.className = 'poster-box';
      box.style.background = POSTER_COLORS[i % POSTER_COLORS.length];
      box.innerHTML = `<h3>${t.title}</h3>` + t.lines.map(l => `<p style="margin:6px 0;font-size:0.92rem;">• ${l}</p>`).join('');
      container.appendChild(box);
    });
    return;
  }

  for (let n = 2; n <= 9; n++) {
    const box = document.createElement('div');
    box.className = 'poster-box';
    box.style.background = POSTER_COLORS[(n - 2) % POSTER_COLORS.length];

    let title = '';
    let rows = '';
    for (let i = 1; i <= 10; i++) {
      if (type === 'mul') {
        title = `Bảng Nhân ${n}`;
        rows += `<div class="poster-row">${n} × ${i} = ${n * i}</div>`;
      } else if (type === 'div') {
        title = `Bảng Chia ${n}`;
        rows += `<div class="poster-row">${n * i} : ${n} = ${i}</div>`;
      } else if (type === 'add') {
        title = `Bảng Cộng ${n}`;
        rows += `<div class="poster-row">${n} + ${i} = ${n + i}</div>`;
      } else if (type === 'sub') {
        title = `Bảng Trừ ${n + 10}`;
        rows += `<div class="poster-row">${n + 10} - ${i} = ${n + 10 - i}</div>`;
      }
    }
    box.innerHTML = `<h3>${title}</h3>${rows}`;
    container.appendChild(box);
  }
}