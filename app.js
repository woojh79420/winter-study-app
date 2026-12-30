// 저장 키 및 기본 구조 (업데이트 시 이 키는 유지하세요!)
const STORAGE_KEY = 'winterStudyProgress';
const DEFAULT_PROGRESS = {
  schemaVersion: 1,
  stars: 0,
  stamps: [],     // ['2027-01-02', ...]
  stickers: [],   // ['🦄', '🐰', ...]
  completedToday: { date: '', korean: false, math: false }
};

const ALL_STICKERS = ['🦄', '🐰', '🐱', '🐶', '🐼', '🦋', '🌸', '🍓', '👑', '🎀', '🌈', '🧁'];

// 예비 초1 국어·수학 문제은행 (추후 여기에 자유롭게 추가 가능)
const QUESTION_BANK = {
  korean: [
    { visual: '🍎', text: '그림의 알맞은 이름은 무엇일까요?', options: ['사과', '사구', '사고', '수박'], answer: '사과', hint: '빨갛고 아삭한 과일이에요!' },
    { visual: '🐰', text: '빈칸에 들어갈 알맞은 받침은? 토ㄲ_', options: ['이', '기', '끼', '치'], answer: '이', hint: '토끼!' },
    { visual: '⭐', text: '밤하늘에 반짝이는 이것의 이름은?', options: ['벌', '별', '발', '불'], answer: '별', hint: 'ㅂ + ㅕ + ㄹ' },
    { visual: '🐻', text: '그림을 보고 알맞은 단어를 골라볼까?', options: ['곰', '공', '감', '김'], answer: '곰', hint: 'ㅁ 받침이 들어가요.' },
    { visual: '🥛', text: '아침에 마시는 하얀 음료의 이름은?', options: ['오이', '우유', '아이', '여우'], answer: '우유', hint: 'ㅇ + ㅜ, ㅇ + ㅠ' }
  ],
  math: [
    { visual: '🍓🍓 + 🍓🍓🍓', text: '딸기가 모두 몇 개일까요?', options: ['3', '4', '5', '6'], answer: '5', hint: '손가락으로 하나씩 세어 볼까요?' },
    { visual: '🍪 5개 = 2개 + ?개', text: '5를 2와 몇으로 가를 수 있을까요?', options: ['2', '3', '4', '5'], answer: '3', hint: '2에서 3을 더하면 5가 돼요.' },
    { visual: '🐥 1, 2, [ ? ], 4', text: '빈칸에 들어갈 알맞은 숫자는?', options: ['2', '3', '5', '6'], answer: '3', hint: '2 다음에 오는 숫자예요.' },
    { visual: '🍎🍎🍎🍎 🍎🍎', text: '사과 6개를 4와 몇으로 가를 수 있을까요?', options: ['1', '2', '3', '4'], answer: '2', hint: '4개 옆에 몇 개가 더 있나요?' },
    { visual: '🔺 ⭕ 🔺 ⭕ [ ? ]', text: '규칙을 찾아 다음에 올 모양을 골라요!', options: ['🔺', '⭕', '🟥', '⭐'], answer: '🔺', hint: '세모, 동그라미, 세모, 동그라미!' }
  ]
};

let currentSubject = 'korean';
let currentQuestions = [];
let currentIndex = 0;

// 오늘 날짜 문자열 반환 (YYYY-MM-DD)
function getTodayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// 기존 데이터 안전하게 불러오기 (새 필드가 생겨도 기본값으로 병합)
function loadProgress() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const saved = raw ? JSON.parse(raw) : {};
  const merged = {
    ...DEFAULT_PROGRESS,
    ...saved,
    completedToday: {
      ...DEFAULT_PROGRESS.completedToday,
      ...(saved.completedToday || {})
    }
  };
  if (merged.completedToday.date !== getTodayStr()) {
    merged.completedToday = { date: getTodayStr(), korean: false, math: false };
  }
  return merged;
}

function saveProgress(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  updateHeaderUI();
}

// 음성 읽어주기 (Web Speech API)
function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ko-KR';
  utter.rate = 0.88;
  utter.pitch = 1.1;
  window.speechSynthesis.speak(utter);
}

function readCurrentQuestion() {
  const q = currentQuestions[currentIndex];
  if (q) speakText(q.text);
}

// 화면 전환
function openScreen(screenId) {
  document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
  if (screenId === 'sticker-screen') renderStickers();
  if (screenId === 'stamp-screen') renderStamps();
  updateHeaderUI();
}

function updateHeaderUI() {
  const p = loadProgress();
  document.getElementById('star-count').textContent = p.stars;
  document.getElementById('stamp-count').textContent = p.stamps.length;
  const shopStars = document.getElementById('shop-stars');
  if (shopStars) shopStars.textContent = p.stars;

  const statusEl = document.getElementById('daily-status');
  if (p.completedToday.korean && p.completedToday.math) {
    statusEl.textContent = '오늘 미션 완료! 정말 멋져요 🎉';
  } else if (p.completedToday.korean) {
    statusEl.textContent = '국어 완료! 이제 수학 놀이도 해볼까?';
  } else if (p.completedToday.math) {
    statusEl.textContent = '수학 완료! 이제 국어 놀이도 해볼까?';
  } else {
    statusEl.textContent = '국어와 수학을 하나씩 풀고 도장을 쾅 찍어볼까?';
  }
}

// 퀴즈 시작
function startQuiz(subject) {
  currentSubject = subject;
  currentQuestions = [...QUESTION_BANK[subject]];
  currentIndex = 0;
  document.getElementById('quiz-title').textContent = subject === 'korean' ? '국어 놀이' : '수학 놀이';
  openScreen('quiz-screen');
  renderQuestion();
}

function renderQuestion() {
  const q = currentQuestions[currentIndex];
  document.getElementById('quiz-progress').textContent = `${currentIndex + 1} / ${currentQuestions.length}`;
  document.getElementById('question-visual').textContent = q.visual;
  document.getElementById('question-text').textContent = q.text;
  document.getElementById('feedback-box').classList.add('hidden');

  const grid = document.getElementById('options-grid');
  grid.innerHTML = '';
  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt;
    btn.onclick = () => checkAnswer(btn, opt, q);
    grid.appendChild(btn);
  });

  speakText(q.text);
}

function checkAnswer(btn, selected, q) {
  const feedback = document.getElementById('feedback-box');
  feedback.classList.remove('hidden');

  if (selected === q.answer) {
    btn.classList.add('correct');
    feedback.textContent = '정답이에요! 정말 잘했어요! ⭐';
    speakText('정답이에요! 정말 잘했어요!');
    document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);

    setTimeout(() => {
      currentIndex++;
      if (currentIndex < currentQuestions.length) {
        renderQuestion();
      } else {
        finishQuiz();
      }
    }, 900);
  } else {
    btn.classList.add('wrong');
    feedback.textContent = `아쉽다! 힌트: ${q.hint}`;
    speakText(`아쉽다! 다시 한 번 생각해 볼까? ${q.hint}`);
  }
}

function finishQuiz() {
  const p = loadProgress();
  p.stars += 10;
  p.completedToday[currentSubject] = true;

  const today = getTodayStr();
  let gotStamp = false;
  if (!p.stamps.includes(today)) {
    p.stamps.push(today);
    gotStamp = true;
  }
  saveProgress(p);

  document.getElementById('modal-title').textContent = '미션 성공! 🎉';
  document.getElementById('modal-desc').textContent = gotStamp
    ? '별 10개와 오늘의 출석 도장을 받았어요!'
    : '별 10개를 더 모았어요! 최고예요!';
  document.getElementById('celebration-modal').classList.remove('hidden');
  speakText('미션 성공! 별 열 개를 받았어요!');
}

function closeModal() {
  document.getElementById('celebration-modal').classList.add('hidden');
  openScreen('home-screen');
}

// 스티커북
function renderStickers() {
  const p = loadProgress();
  const grid = document.getElementById('sticker-grid');
  grid.innerHTML = '';
  ALL_STICKERS.forEach(emoji => {
    const owned = p.stickers.includes(emoji);
    const div = document.createElement('div');
    div.className = `sticker-item ${owned ? '' : 'locked'}`;
    div.textContent = owned ? emoji : '❓';
    grid.appendChild(div);
  });
}

function buyRandomSticker() {
  const p = loadProgress();
  if (p.stars < 30) {
    speakText('별이 조금 더 필요해요! 퀴즈를 풀어볼까?');
    alert('별이 30개 필요해요! 국어·수학 놀이를 더 해볼까요?');
    return;
  }
  const locked = ALL_STICKERS.filter(s => !p.stickers.includes(s));
  if (locked.length === 0) {
    alert('우와! 모든 스티커를 다 모았어요!');
    return;
  }
  const newSticker = locked[Math.floor(Math.random() * locked.length)];
  p.stars -= 30;
  p.stickers.push(newSticker);
  saveProgress(p);
  renderStickers();
  speakText('새 스티커를 얻었어요! 정말 예쁘다!');
  alert(`🎉 새 스티커 [ ${newSticker} ] 을(를) 얻었어요!`);
}

// 20일 출석 도장판
function renderStamps() {
  const p = loadProgress();
  const grid = document.getElementById('stamp-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= 20; i++) {
    const done = i <= p.stamps.length;
    const cell = document.createElement('div');
    cell.className = `stamp-cell ${done ? 'done' : ''}`;
    cell.innerHTML = `<span class="mark">${done ? '💮' : '⚪'}</span>${i}일차`;
    grid.appendChild(cell);
  }
}

// 초기 실행
updateHeaderUI();
