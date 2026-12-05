/* Basketball Training PWA — без сборки, данные в localStorage */

// ---------- Вкладки ----------
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === btn));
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
const EXERCISES = [
  { cat: 'Бросок', name: 'Броски со средней дистанции (catch & shoot)', detail: '5 точек × 10 бросков, считать попадания' },
  { cat: 'Бросок', name: 'Трёхочковые с дриблинга', detail: '6 угловых/дуговых позиций, 3 попытки с каждой' },
  { cat: 'Бросок', name: 'Штрафные серии', detail: '5 серий по 10 бросков, записывать %' },
  { cat: 'Дриблинг', name: 'Дриблинг «восьмёркой» вокруг ног', detail: '5×30 сек, обе руки' },
  { cat: 'Дриблинг', name: 'Перевод мяча за спиной / между ногами в движении', detail: '3 подхода по длине площадки' },
  { cat: 'Дриблинг', name: 'Змейка с конусами', detail: '8 конусов, на скорость, ведущая + дальняя рука' },
  { cat: 'Защита', name: 'Защитные скольжения (defensive slides)', detail: '4×45 сек, низкая стойка' },
  { cat: 'Защита', name: 'Выбивание мяча в паре', detail: '4×30 сек, смена ролей' },
  { cat: 'Физика', name: 'Прыжки на скакалке', detail: '10×1 мин, отдых 30 сек' },
  { cat: 'Физика', name: 'Спринты на площадке', detail: '17-метровые отрезки, 10× с полным восстановлением' },
  { cat: 'Физика', name: 'Плиометрика: запрыгивания на тумбу', detail: '5×6, контроль приземления' },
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

function renderExercises() {
  const my = loadMy();
  filtersEl.innerHTML = cats.map(c => `<button class="chip${c === activeCat ? ' active' : ''}" data-cat="${c}">${c}</button>`).join('');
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
        <button class="add-ex${added ? ' added' : ''}" data-idx="${e.idx}" title="${added ? 'Уже в тренировке' : 'В мою тренировку'}">${added ? '✓' : '+'}</button>
      </li>`;
    }).join('');
}

listEl.addEventListener('click', e => {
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
    return `
    <li style="--i:${i}" class="check-item${checked.includes(e.id) ? ' checked' : ''}" data-id="${e.id}">
      <div class="check-row">
        <span class="checkbox"><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg></span>
        <div class="check-body">
          <div class="cat">${e.cat || 'Своё'}</div>
          <strong class="check-name">${escapeHtml(e.name)}</strong><br>
          <small>${escapeHtml(e.detail || '')}</small>
        </div>
        <button class="remove-ex" data-id="${e.id}" title="Убрать">✕</button>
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
  if (e.target.closest('.ex-input') || e.target.closest('.ex-data')) return; // клики по инпутам не переключают галочку
  const rm = e.target.closest('.remove-ex');
  if (rm) {
    saveMy(loadMy().filter(m => m.id !== rm.dataset.id));
    saveChecks(loadChecks().filter(id => id !== rm.dataset.id));
    renderWorkout(); renderExercises();
    return;
  }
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
