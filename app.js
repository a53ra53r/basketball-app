/* Basketball Training PWA — без сборки, данные в localStorage */

// ---------- Вкладки ----------
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
  });
});

// ---------- Статус сети ----------
const net = document.getElementById('net-status');
function renderNet() {
  net.textContent = navigator.onLine ? '' : 'офлайн — данные сохраняются локально';
  net.classList.toggle('offline', !navigator.onLine);
}
window.addEventListener('online', renderNet);
window.addEventListener('offline', renderNet);
renderNet();

// ---------- Шапка: дата и имя ----------
(function header() {
  const now = new Date();
  document.getElementById('header-weekday').textContent = now.toLocaleDateString('ru', { weekday: 'long' });
  const day = now.getDate();
  const mon = now.toLocaleDateString('ru', { month: 'short' }).replace('.', '').toUpperCase();
  document.getElementById('header-date').innerHTML = `<span class="day">${day}</span> ${mon}’${String(now.getFullYear()).slice(2)}`;
  const nameEl = document.getElementById('user-name');
  nameEl.textContent = localStorage.getItem('bball_name') || 'Атлет';
  nameEl.addEventListener('click', () => {
    const n = prompt('Как тебя зовут?', nameEl.textContent);
    if (n && n.trim()) { nameEl.textContent = n.trim(); localStorage.setItem('bball_name', n.trim()); }
  });
})();

// ---------- Аватар профиля ----------
(function profileAvatar() {
  const key = 'bball_avatar';
  const button = document.getElementById('avatar-button');
  const portrait = document.getElementById('profile-avatar');
  const dialog = document.getElementById('avatar-dialog');
  const options = [...dialog.querySelectorAll('[data-avatar]')];
  function render(choice) {
    const selected = options.find(option => option.dataset.avatar === choice) || options[0];
    portrait.src = selected.querySelector('img').getAttribute('src');
    options.forEach(option => option.setAttribute('aria-pressed', String(option === selected)));
  }
  render(localStorage.getItem(key));
  button.addEventListener('click', () => dialog.showModal());
  options.forEach(option => option.addEventListener('click', () => {
    localStorage.setItem(key, option.dataset.avatar);
    render(option.dataset.avatar);
    dialog.close();
  }));
})();

// ---------- Таймер ----------
const clockEl = document.getElementById('clock');
const phaseEl = document.getElementById('phase-label');
const roundEl = document.getElementById('round-label');
const workInput = document.getElementById('work-sec');
const restInput = document.getElementById('rest-sec');
const roundsInput = document.getElementById('rounds');

let timer = null, phase = 'work', round = 1, remaining = +workInput.value, totalRounds = +roundsInput.value;

function fmt(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
const ringEl = document.getElementById('ring-progress');
const RING_LEN = 2 * Math.PI * 86;
function renderTimer() {
  clockEl.textContent = fmt(remaining);
  phaseEl.textContent = phase === 'work' ? 'Работа' : 'Отдых';
  roundEl.textContent = `Раунд ${round} / ${totalRounds}`;
  const total = phase === 'work' ? +workInput.value : +restInput.value;
  ringEl.style.strokeDashoffset = String(RING_LEN * (1 - remaining / total));
}
function beep(freq = 880) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    o.start(); o.stop(ctx.currentTime + 0.4);
  } catch (e) { /* звук недоступен — не страшно */ }
}
function tick() {
  remaining--;
  clockEl.classList.remove('tick'); void clockEl.offsetWidth; clockEl.classList.add('tick');
  if (remaining < 0) {
    if (phase === 'work') { phase = 'rest'; remaining = +restInput.value; beep(660); }
    else {
      if (round >= totalRounds) { clearInterval(timer); timer = null; document.body.classList.remove('timer-running'); phase = 'work'; round = 1; remaining = +workInput.value; renderTimer(); beep(1200); return; }
      round++; phase = 'work'; remaining = +workInput.value; beep(880);
    }
  }
  renderTimer();
}
document.getElementById('btn-start').addEventListener('click', () => {
  if (timer) return;
  totalRounds = +roundsInput.value;
  timer = setInterval(tick, 1000);
  document.body.classList.add('timer-running');
});
document.getElementById('btn-pause').addEventListener('click', () => { clearInterval(timer); timer = null; document.body.classList.remove('timer-running'); });
document.getElementById('btn-reset').addEventListener('click', () => {
  clearInterval(timer); timer = null; document.body.classList.remove('timer-running');
  phase = 'work'; round = 1; totalRounds = +roundsInput.value; remaining = +workInput.value; renderTimer();
});
[workInput, restInput, roundsInput].forEach(el => el.addEventListener('change', () => {
  if (!timer) { phase = 'work'; round = 1; totalRounds = +roundsInput.value; remaining = +workInput.value; renderTimer(); }
}));
renderTimer();

// ---------- Данные ----------
const SOURCES = {
  psb: ['Pro Skills Basketball — техника броска', 'https://proskillsbasketball.com/how-to-shoot-a-basketball/#drills'],
  pullup: ['Basketball For Coaches — Off the Dribble Form Shooting', 'https://www.basketballforcoaches.com/basketball-shooting-drills/'],
  locke: ['Basketball For Coaches — Tates Locke Box Drills', 'https://www.basketballforcoaches.com/basketball-footwork-drills/'],
};
const LOCKE_START = 'Начни у нижней отметки сбоку от кольца, спиной к лицевой линии. Подкрути мяч перед собой к ближайшему углу штрафной и поймай его с одновременной остановкой на две ноги.';
const LOCKE_TIP = 'При повороте держи опорную стопу на месте. Если начинаешь ведение, выпусти мяч до отрыва опорной ноги.';
// Старые упражнения нельзя переставлять: их индексы входят в сохранённые ID чеклиста.
const EXERCISES = [
  { cat: 'Бросок', name: 'Броски со средней дистанции (catch & shoot)', detail: '5 точек × 10 бросков, считать попадания', source: 'psb',
    steps: ['Выбери пять удобных точек. Попроси партнёра подавать мяч на выходе; если ты один, подкрути мяч вперёд и выходи под отскок.', 'Подготовь руки и слегка согни колени до ловли. Собери ноги шагом «раз-два» или небольшим подскоком на обе стопы.', 'Из сбалансированной стойки брось одним плавным движением, без лишней паузы.'], tip: 'Считай попадания по точкам отдельно. Если приходится спешить и терять баланс, сначала замедли выход.' },
  { cat: 'Бросок', name: 'Трёхочковые с дриблинга', detail: '6 позиций, по 3 попытки с каждой',
    steps: ['Начинай чуть дальше выбранной точки. Сделай одно-два ведения, чтобы выйти на бросок.', 'Затормози короткими шагами или небольшим подскоком. Собери мяч и брось, когда обе стопы под контролем.'], tip: 'Если с дуги приходится толкать мяч от груди или падать вперёд, отрабатывай то же движение ближе к кольцу.' },
  { cat: 'Бросок', name: 'Штрафные серии', detail: '5 серий по 10 бросков, записывать %', source: 'psb',
    steps: ['Поставь ноги у линии и выбери один ориентир на кольце.', 'Повторяй одну и ту же последовательность: например, два удара мячом, вдох, бросок и задержка кисти.', 'Записывай попадания в каждой серии. Можно разбить серию на пары, как в матче.'], tip: 'После промаха не меняй ритуал: следующий бросок начни так же.' },
  { cat: 'Дриблинг', name: 'Дриблинг «восьмёркой» вокруг ног', detail: '5×30 сек, обе руки',
    steps: ['Поставь ноги шире плеч и слегка присядь.', 'Низко веди мяч вокруг одной ноги, переведи между стопами в другую руку и обведи вторую ногу.', 'Когда движение станет ровным, поменяй направление восьмёрки.'], tip: 'Веди подушечками пальцев и периодически поднимай взгляд. Скорость добавляй после контроля.' },
  { cat: 'Дриблинг', name: 'Перевод мяча за спиной / между ногами в движении', detail: '3 подхода по длине площадки',
    steps: ['Начни на шаге. Для перевода между ногами выставь одну стопу вперёд и направь отскок под бедром в другую руку.', 'Для перевода за спиной направь мяч диагонально за бёдрами так, чтобы его приняла дальняя рука сбоку.', 'После перевода сделай пару шагов в новом направлении. Повтори с другой руки.'], tip: 'Сначала отработай каждый перевод отдельно. Держи мяч достаточно близко, чтобы не тянуться за ним.' },
  { cat: 'Дриблинг', name: 'Змейка с конусами', detail: '8 конусов, ускоряйся после смены направления',
    steps: ['Расставь конусы в линию с таким расстоянием, чтобы успевать менять направление без потери мяча.', 'Подходя к конусу, снизь стойку и переведи мяч в руку, дальнюю от конуса.', 'После смены направления сделай короткое ускорение. Начинай проходы попеременно с правой и левой руки.'], tip: 'Сначала пройди чисто в медленном темпе. Смотри на следующий конус, а не на мяч.' },
  { cat: 'Защита', name: 'Защитные скольжения (defensive slides)', detail: '4×45 сек, низкая стойка',
    steps: ['Согни колени, опусти таз и держи грудь поднятой.', 'Двигаясь вправо, оттолкнись левой ногой и сделай шаг правой. Подтяни левую, сохраняя ширину стойки. Влево — зеркально.', 'У линии или по сигналу партнёра затормози и поменяй направление.'], tip: 'Не своди и не скрещивай стопы, не подпрыгивай между шагами. Сократи интервал, если перестаёшь держать стойку.' },
  { cat: 'Защита', name: 'Выбивание мяча в паре', detail: '4×30 сек, смена ролей',
    steps: ['Нападающий ведёт мяч между двумя метками и прикрывает его корпусом. Защитник движется рядом в стойке.', 'Когда мяч открыт и отскакивает, попробуй коротким движением свободной руки выбить его в сторону.', 'Начните в медленном темпе и меняйтесь ролями после каждого интервала.'], tip: 'Играй по мячу, не бей по рукам и не толкай партнёра. Если мяч закрыт, лучше сохранить позицию.' },
  { cat: 'Физика', name: 'Прыжки на скакалке', detail: 'До 10×1 мин, отдых 30 сек',
    steps: ['Прижми локти к корпусу и вращай скакалку в основном кистями.', 'Делай невысокие прыжки на двух ногах и приземляйся мягко, с чуть согнутыми коленями.'], tip: 'Если начинаешь, сократи интервалы до 20–30 секунд. Не ускоряйся, пока не держишь ровный ритм.' },
  { cat: 'Физика', name: 'Спринты на площадке', detail: 'До 10 отрезков по 17 м с полным восстановлением',
    steps: ['Разомнись и отметь дистанцию. Оставь за финишем свободное место для плавного торможения.', 'Стартуй из устойчивой стойки, разгоняйся короткими первыми шагами и помогай себе руками.', 'За финишем постепенно сбавь темп, обратно вернись шагом. Следующий старт — после восстановления.'], tip: 'Не беги на максимум с первого повторения. Остановись, если теряешь контроль при торможении.' },
  { cat: 'Физика', name: 'Плиометрика: запрыгивания на тумбу', detail: 'До 5×6, контроль приземления',
    steps: ['Поставь невысокую устойчивую тумбу на нескользкий пол.', 'Слегка присядь, взмахни руками и оттолкнись двумя ногами.', 'Приземлись мягко на обе стопы полностью, выпрямись и сойди шагом, не спрыгивая.'], tip: 'Начни с меньшего объёма. Не повышай тумбу, если колени заваливаются внутрь или приземление становится громким.' },
  { cat: 'Бросок', name: 'Бросок одной рукой у кольца', detail: '3 точки: слева, по центру, справа', source: 'psb',
    steps: ['Встань примерно в метре от кольца. Держи мяч только бросающей рукой: пальцы расставлены, локоть под мячом.', 'Слегка согни колени и плавно выпрямись. Направь мяч вверх, закончи с высокой рукой и расслабленной кистью вниз.', 'Начни с пяти попаданий из каждой точки. Когда выпуск станет стабильным, попробуй по десять.'], tip: 'Если мяч уходит вбок или не долетает без толчка, подойди ближе.' },
  { cat: 'Бросок', name: 'Бросок по методу BEEF', detail: '10 бросков с 1,5 м; 7/10 — шаг назад', source: 'psb',
    steps: ['Balance — встань устойчиво и слегка согни колени. Eyes — смотри на кольцо.', 'Elbow — держи локоть под мячом, вторая рука лишь поддерживает его сбоку.', 'Follow-through — выпрямись одним движением, отпусти мяч вверх и задержи кисть после выпуска.'], tip: 'Исправляй одну деталь за серию. Отходи дальше только если не теряешь форму.' },
  { cat: 'Бросок', name: 'Бросок после ведения: 1–2 и подскок', detail: 'На каждый вариант: два финта, затем бросок', source: 'pullup',
    steps: ['Для правши, вариант 1–2: ударь мяч одновременно с первым шагом правой. Подбери мяч на левую, приставь правую и поднимись на бросок. Для левши — зеркально.', 'Для подскока: сделай один удар, оттолкнись после шага, собери мяч в воздухе и мягко поставь обе стопы одновременно.', 'Сначала отработай в медленном темпе: два повторения закончить финтом без отрыва стоп, третье — броском.'], tip: 'Затормози до подъёма на бросок: если летишь вперёд, начни ближе и медленнее.' },
  { cat: 'Работа ног', name: 'Tates Locke: drop step и подкладка', detail: 'По 5 повторений с каждой стороны', source: 'locke',
    steps: [LOCKE_START, 'Сделай наружной ногой шаг назад-вбок к кольцу, разворачивая корпус и прикрывая мяч от воображаемого защитника.', 'Сделай один удар мячом и закончи подкладкой.'], tip: LOCKE_TIP },
  { cat: 'Работа ног', name: 'Tates Locke: внутренний поворот и бросок', detail: 'По 5 бросков с каждой стороны', source: 'locke',
    steps: [LOCKE_START, 'Покажи шаг назад к кольцу, затем развернись вперёд на внутренней стопе — той, что ближе к центру площадки.', 'Поставь свободную стопу в бросковую стойку и брось со средней дистанции.'], tip: 'Сохраняй колени согнутыми во время поворота. ' + LOCKE_TIP },
  { cat: 'Работа ног', name: 'Tates Locke: поворот, финт и проход', detail: 'По 5 повторений с каждой стороны', source: 'locke',
    steps: [LOCKE_START, 'Покажи шаг назад и развернись вперёд на внутренней стопе лицом к кольцу.', 'Подними мяч как на бросок, но не отрывай стопы. Свободной ногой шагни поперёк корпуса мимо воображаемого защитника.', 'Сделай один удар в пол и закончи подкладкой.'], tip: 'Делай первый шаг к кольцу, а не просто вбок. ' + LOCKE_TIP },
  { cat: 'Работа ног', name: 'Tates Locke: обратный поворот, бросок или проход', detail: 'По 5 повторений каждого варианта с каждой стороны', source: 'locke',
    steps: [LOCKE_START, 'Развернись через спину на наружной стопе — той, что ближе к боковой линии — лицом к кольцу.', 'Вариант А: собери стойку и брось. Вариант Б: быстро пронеси мяч низко перед собой наружу, сделай одно ведение и подкладку.'], tip: 'Переноси мяч близко к телу, без широкого замаха. ' + LOCKE_TIP },
  { cat: 'Дриблинг', name: 'Ведение в движении со сменой направления', detail: 'По 2 прохода на каждое движение',
    steps: ['Пройди к центру площадки с ведением правой рукой и вернись левой.', 'Выбери линию для смены направления. Попробуй по очереди обычный перевод перед собой, между ногами и за спиной.', 'После перевода оттолкнись наружной ногой, поменяй направление и коротко ускорься.'], tip: 'Веди достаточно близко к телу и держи взгляд вперёд. Ускоряйся только после уверенного приёма мяча.' },
  { cat: 'Дриблинг', name: 'Ведение в ограниченном пространстве', detail: '4×45 сек, с партнёрами или конусами',
    steps: ['Выберите зону, например пространство внутри дуги. Каждый ведёт свой мяч и ищет свободное место, не задевая остальных.', 'Меняй руку, скорость и направление, поднимая взгляд. Задача — избегать столкновений, а не выбивать чужой мяч.', 'Если ты один, расставь 5–6 конусов и меняй маршрут на каждом круге.'], tip: 'Если в зоне тесно, снизь темп или увеличь расстояние между участниками.' },
];
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

const TODAY = new Date().toISOString().slice(0, 10);
const MY_KEY = 'bball_myworkout_v1';
const CHECK_KEY = 'bball_checks_' + TODAY;
const DRAFT_KEY = 'bball_draft_' + TODAY;
const LOG_KEY = 'bball_log_v1';

const loadMy = () => { try { return JSON.parse(localStorage.getItem(MY_KEY)) || []; } catch { return []; } };
const saveMy = arr => localStorage.setItem(MY_KEY, JSON.stringify(arr));
const loadChecks = () => { try { return JSON.parse(localStorage.getItem(CHECK_KEY)) || []; } catch { return []; } };
const saveChecks = arr => localStorage.setItem(CHECK_KEY, JSON.stringify(arr));
const loadDraft = () => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY)) || {}; } catch { return {}; } };
const saveDraft = obj => localStorage.setItem(DRAFT_KEY, JSON.stringify(obj));
const loadLog = () => { try { return JSON.parse(localStorage.getItem(LOG_KEY)) || []; } catch { return []; } };
const saveLog = entries => localStorage.setItem(LOG_KEY, JSON.stringify(entries));

// ---------- Библиотека ----------
const cats = ['Все', ...new Set(EXERCISES.map(e => e.cat))];
const filtersEl = document.getElementById('filters');
const listEl = document.getElementById('exercise-list');
const workoutEl = document.getElementById('workout-list');
let activeCat = 'Все';

const helpDialog = document.getElementById('exercise-help');
const helpTitle = document.getElementById('exercise-help-title');
const helpVolume = document.getElementById('exercise-help-volume');
const helpSteps = document.getElementById('exercise-help-steps');
const helpTip = document.getElementById('exercise-help-tip');
const helpSource = document.getElementById('exercise-help-source');

function helpButton(idx, name) {
  return `<button type="button" class="exercise-help-btn" data-help="${idx}" aria-haspopup="dialog" aria-label="Как выполнять: ${escapeHtml(name)}" title="Как выполнять"><span aria-hidden="true">?</span></button>`;
}

function handleHelpClick(event) {
  const btn = event.target.closest('.exercise-help-btn');
  if (!btn) return false;
  const exercise = EXERCISES[Number(btn.dataset.help)];
  if (!exercise || helpDialog.open) return true;
  helpTitle.textContent = exercise.name;
  helpVolume.textContent = 'Объём: ' + exercise.detail;
  helpSteps.replaceChildren(...exercise.steps.map(step => {
    const item = document.createElement('li');
    item.textContent = step;
    return item;
  }));
  helpTip.textContent = exercise.tip;
  const source = SOURCES[exercise.source];
  helpSource.hidden = !source;
  if (source) {
    helpSource.textContent = 'Источник: ' + source[0];
    helpSource.href = source[1];
  } else {
    helpSource.textContent = '';
    helpSource.removeAttribute('href');
  }
  helpDialog.showModal();
  helpDialog.scrollTop = 0;
  return true;
}

filtersEl.addEventListener('click', e => {
  const btn = e.target.closest('.chip');
  if (!btn || !cats.includes(btn.dataset.cat) || activeCat === btn.dataset.cat) return;
  activeCat = btn.dataset.cat;
  renderExercises();
  [...filtersEl.querySelectorAll('.chip')].find(chip => chip.dataset.cat === activeCat)?.focus();
});

function renderExercises() {
  const my = loadMy();
  filtersEl.innerHTML = cats.map(c => `<button class="chip${c === activeCat ? ' active' : ''}" data-cat="${c}" aria-pressed="${c === activeCat}">${c}</button>`).join('');
  listEl.innerHTML = EXERCISES.map((e, idx) => ({ ...e, idx }))
    .filter(e => activeCat === 'Все' || e.cat === activeCat)
    .map((e, i) => {
      const added = my.some(m => m.id === 'lib' + e.idx);
      return `
      <li style="--i:${i}" class="lib-item">
        <div class="check-body">
          <div class="cat">${e.cat}</div>
          <strong>${e.name}</strong><br>
          <small>${e.detail}</small>
        </div>
        <div class="exercise-actions">
          <button class="add-ex${added ? ' added' : ''}" data-idx="${e.idx}" title="${added ? 'Уже в тренировке' : 'В мою тренировку'}">${added ? '✓' : '+'}</button>
          ${helpButton(e.idx, e.name)}
        </div>
      </li>`;
    }).join('');
}

listEl.addEventListener('click', e => {
  if (handleHelpClick(e)) return;
  const btn = e.target.closest('.add-ex'); if (!btn) return;
  const idx = +btn.dataset.idx;
  const my = loadMy();
  if (my.some(m => m.id === 'lib' + idx)) return;
  const ex = EXERCISES[idx];
  my.push({ id: 'lib' + idx, cat: ex.cat, name: ex.name, detail: ex.detail });
  saveMy(my);
  btn.classList.add('added'); btn.textContent = '✓';
  renderWorkout();
});

// ---------- Моя тренировка ----------
function renderCheckProgress() {
  const total = loadMy().length;
  const done = loadChecks().length;
  const pct = total ? Math.round(done / total * 100) : 0;
  document.getElementById('check-count').textContent = `${done} / ${total}`;
  document.getElementById('check-fill').style.width = pct + '%';
  const msg = document.getElementById('check-msg');
  msg.textContent = !total ? 'Добавь упражнения из библиотеки или свои' :
    pct === 100 ? '🔥 Всё выполнено! Жми «Завершить тренировку»' :
    pct >= 50 ? `Чеклист на сегодня — ${pct}%, продолжай!` : 'Чеклист на сегодня';
  msg.classList.toggle('done', pct === 100 && total > 0);
}

function renderWorkout() {
  const my = loadMy();
  const checked = loadChecks();
  const draft = loadDraft();
  workoutEl.innerHTML = my.map((e, i) => {
    const d = draft[e.id] || {};
    const libraryId = /^lib(\d+)$/.exec(e.id);
    const idx = libraryId ? Number(libraryId[1]) : -1;
    const libraryExercise = EXERCISES[idx];
    return `
    <li style="--i:${i}" class="check-item${checked.includes(e.id) ? ' checked' : ''}" data-id="${e.id}">
      <div class="check-row">
        <span class="checkbox"><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg></span>
        <div class="check-body">
          <div class="cat">${e.cat || 'Своё'}</div>
          <strong class="check-name">${escapeHtml(e.name)}</strong><br>
          <small>${escapeHtml(libraryExercise?.detail ?? e.detail ?? '')}</small>
        </div>
        <div class="exercise-actions">
          <button class="remove-ex" data-id="${e.id}" title="Убрать">✕</button>
          ${libraryExercise ? helpButton(idx, libraryExercise.name) : ''}
        </div>
      </div>
      <div class="ex-data">
        <label>мин<input type="number" class="ex-input" data-id="${e.id}" data-field="minutes" value="${d.minutes ?? ''}" min="0" max="600" placeholder="0" /></label>
        <label>броски<input type="number" class="ex-input" data-id="${e.id}" data-field="shots" value="${d.shots ?? ''}" min="0" placeholder="—" /></label>
        <label>попал<input type="number" class="ex-input" data-id="${e.id}" data-field="made" value="${d.made ?? ''}" min="0" placeholder="—" /></label>
      </div>
    </li>`;
  }).join('') || '<li class="empty-hint"><small>Пока пусто. Загляни во вкладку «Упражнения» и нажми «+», или добавь своё выше.</small></li>';
  renderCheckProgress();
}

workoutEl.addEventListener('click', e => {
  if (handleHelpClick(e)) return;
  if (e.target.closest('.ex-input') || e.target.closest('.ex-data')) return; // клики по инпутам не переключают галочку
  const rm = e.target.closest('.remove-ex');
  if (rm) {
    saveMy(loadMy().filter(m => m.id !== rm.dataset.id));
    saveChecks(loadChecks().filter(id => id !== rm.dataset.id));
    renderWorkout(); renderExercises();
    return;
  }
  if (e.target.closest('.exercise-actions')) return;
  const row = e.target.closest('.check-row'); if (!row) return;
  const item = row.closest('.check-item');
  const id = item.dataset.id;
  let checked = loadChecks();
  if (checked.includes(id)) { checked = checked.filter(x => x !== id); item.classList.remove('checked'); }
  else { checked.push(id); item.classList.add('checked'); }
  saveChecks(checked);
  renderCheckProgress();
});

// ввод данных по упражнению
workoutEl.addEventListener('input', e => {
  const inp = e.target.closest('.ex-input'); if (!inp) return;
  const draft = loadDraft();
  draft[inp.dataset.id] = draft[inp.dataset.id] || {};
  draft[inp.dataset.id][inp.dataset.field] = inp.value === '' ? null : +inp.value;
  saveDraft(draft);
});

document.getElementById('custom-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('custom-name').value.trim();
  if (!name) return;
  const my = loadMy();
  my.push({ id: 'c' + Date.now(), cat: 'Своё', name, detail: '' });
  saveMy(my);
  e.target.reset();
  renderWorkout();
});

document.getElementById('check-reset').addEventListener('click', () => {
  saveChecks([]);
  document.querySelectorAll('.check-item.checked').forEach(el => el.classList.remove('checked'));
  renderCheckProgress();
});

// ---------- Завершить тренировку → статистика ----------
document.getElementById('finish-workout').addEventListener('click', () => {
  const my = loadMy();
  const checked = loadChecks();
  const draft = loadDraft();
  const doneItems = my.filter(m => checked.includes(m.id));
  if (!doneItems.length) {
    document.getElementById('check-msg').textContent = 'Сначала отметь выполненные упражнения ✅';
    return;
  }
  let minutes = 0, shots = 0, made = 0, hasShots = false;
  doneItems.forEach(m => {
    const d = draft[m.id] || {};
    minutes += d.minutes || 0;
    if (d.shots) { shots += d.shots; made += d.made || 0; hasShots = true; }
  });
  const entries = loadLog();
  entries.push({
    id: Date.now(),
    date: TODAY,
    type: 'Тренировка',
    minutes,
    shots: hasShots ? shots : null,
    made: hasShots ? made : null,
    notes: doneItems.map(m => m.name).join(', '),
    exercises: doneItems.map(m => ({ name: m.name, ...(draft[m.id] || {}) })),
  });
  saveLog(entries);
  renderStats();
  beep(1200);
  // переключаемся на статистику, чеклист и введённые данные остаются как есть
  document.querySelector('.tab[data-tab="stats"]').click();
});

// ---------- Статистика ----------
function animateNumber(el, target, suffix = '') {
  const start = performance.now(), dur = 600;
  const from = 0;
  function step(t) {
    const p = Math.min((t - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (target - from) * eased) + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = target + suffix; return; }
  requestAnimationFrame(step);
}

function renderStats() {
  const entries = loadLog();
  animateNumber(document.getElementById('st-sessions'), entries.length);
  animateNumber(document.getElementById('st-minutes'), entries.reduce((s, e) => s + (e.minutes || 0), 0));
  const shots = entries.reduce((s, e) => s + (e.shots || 0), 0);
  const made = entries.reduce((s, e) => s + (e.made || 0), 0);
  document.getElementById('st-shooting').textContent = shots ? Math.round(made / shots * 100) + '%' : '—';
  // стрик по дням
  const days = new Set(entries.map(e => e.date));
  let streak = 0; const d = new Date();
  if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1); }
  animateNumber(document.getElementById('st-streak'), streak);
  // карточки в шапке
  const today = new Date().toISOString().slice(0, 10);
  const todayMin = entries.filter(e => e.date === today).reduce((s, e) => s + (e.minutes || 0), 0);
  document.getElementById('today-minutes').innerHTML = `<span id="today-min-num">${todayMin}</span><span class="thin"> мин</span>`;
  animateNumber(document.getElementById('today-min-num'), todayMin);
  const last = entries.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  document.getElementById('last-type').textContent = last ? last.type : '—';
  // график 7 дней
  const chart = document.getElementById('week-chart');
  const days7 = [...Array(7)].map((_, i) => { const t = new Date(); t.setDate(t.getDate() - (6 - i)); return t; });
  const byDay = days7.map(t => {
    const key = t.toISOString().slice(0, 10);
    return entries.filter(e => e.date === key).reduce((s, e) => s + (e.minutes || 0), 0);
  });
  const max = Math.max(...byDay, 1);
  chart.innerHTML = days7.map((t, i) =>
    `<div class="bar-wrap"><div class="bar" style="--i:${i};height:${Math.round(byDay[i] / max * 100)}px"></div>${t.toLocaleDateString('ru', { weekday: 'short' })}<br>${byDay[i] || ''}</div>`
  ).join('');
  renderProgressChart(entries);
}

// ---------- График прогресса (% попаданий по дням) ----------
function renderProgressChart(entries) {
  const box = document.getElementById('progress-chart');
  const byDay = {};
  entries.forEach(e => {
    if (!e.shots) return;
    byDay[e.date] = byDay[e.date] || { shots: 0, made: 0 };
    byDay[e.date].shots += e.shots;
    byDay[e.date].made += e.made || 0;
  });
  const days = Object.keys(byDay).sort().slice(-14);
  if (days.length < 2) {
    box.innerHTML = '<small class="chart-hint">Вноси броски и попадания в чеклисте и завершай тренировку — после двух дней с данными здесь появится график прогресса.</small>';
    return;
  }
  const W = 340, H = 150, padX = 26, padTop = 16, padBottom = 26;
  const pts = days.map((d, i) => {
    const pct = Math.round(byDay[d].made / byDay[d].shots * 100);
    return {
      x: padX + i * (W - padX * 2) / (days.length - 1),
      y: padTop + (1 - pct / 100) * (H - padTop - padBottom),
      pct, date: d,
    };
  });
  const line = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${padX},${H - padBottom} ${line} ${W - padX},${H - padBottom}`;
  const grid = [0, 50, 100].map(v => {
    const y = padTop + (1 - v / 100) * (H - padTop - padBottom);
    return `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" class="grid-line"/><text x="${padX - 6}" y="${y + 3}" class="grid-label" text-anchor="end">${v}</text>`;
  }).join('');
  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="progress-svg">
      <defs>
        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff3d2e"/><stop offset="100%" stop-color="#ffb01c"/>
        </linearGradient>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgba(255,110,40,.35)"/><stop offset="100%" stop-color="rgba(255,110,40,0)"/>
        </linearGradient>
      </defs>
      ${grid}
      <polygon points="${area}" fill="url(#areaGrad)"/>
      <polyline points="${line}" class="progress-line"/>
      ${pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="4" class="progress-dot" style="--i:${i}"><title>${p.date}: ${p.pct}%</title></circle>`).join('')}
      <text x="${padX}" y="${H - 6}" class="grid-label">${days[0].slice(5).split('-').reverse().join('.')}</text>
      <text x="${W - padX}" y="${H - 6}" class="grid-label" text-anchor="end">${days[days.length - 1].slice(5).split('-').reverse().join('.')}</text>
    </svg>`;
}

renderExercises();
renderWorkout();
renderStats();

// ---------- Service worker ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js');
