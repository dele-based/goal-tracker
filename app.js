const STORAGE_KEY = 'goal-tracker-v1';

const CATEGORIES = {
  career:       { label: 'Career',       emoji: '💼', color: '#3B82F6' },
  relationship: { label: 'Relationship', emoji: '❤️',  color: '#F43F5E' },
  money:        { label: 'Money',        emoji: '💰', color: '#10B981' },
};

const HORIZONS = {
  '6months': { label: '6 Months',  months: 6  },
  '1year':   { label: '1 Year',    months: 12 },
  '3years':  { label: '3 Years',   months: 36 },
};

// ── State ───────────────────────────────────────────────────────────────────

let state = {
  view: 'today',
  horizon: '6months',
  data: loadData(),
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    goals: {
      career:       { '6months': [], '1year': [], '3years': [] },
      relationship: { '6months': [], '1year': [], '3years': [] },
      money:        { '6months': [], '1year': [], '3years': [] },
    },
    todos: {},
  };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ── Date helpers ─────────────────────────────────────────────────────────────

const TODAY = new Date().toISOString().slice(0, 10);

function horizonDate(key) {
  const d = new Date();
  d.setMonth(d.getMonth() + HORIZONS[key].months);
  return d;
}

function fmtLong(dateStr) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

function fmtShort(date) {
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function esc(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Render ───────────────────────────────────────────────────────────────────

function render() {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === state.view);
  });

  const main = document.getElementById('main');
  if (state.view === 'today') {
    main.style.setProperty('--accent-color', '#6366F1');
    main.innerHTML = renderToday();
  } else {
    const cat = CATEGORIES[state.view];
    main.style.setProperty('--accent-color', cat.color);
    main.innerHTML = renderGoals(state.view);
  }
  attachListeners();
}

function renderToday() {
  const todos = state.data.todos[TODAY] || [];
  const done  = todos.filter(t => t.completed).length;

  return `
    <div class="view-header">
      <div>
        <h1>Today</h1>
        <p class="subtitle">${fmtLong(TODAY)}</p>
      </div>
      ${todos.length > 0 ? `<div class="progress-pill">${done} / ${todos.length} done</div>` : ''}
    </div>

    <div class="add-form">
      <input id="add-input" type="text" placeholder="What do you want to get done today?" autocomplete="off">
      <button id="add-btn">Add</button>
    </div>

    ${todos.length > 0 ? progressBar(done, todos.length, '#6366F1') : ''}

    <div class="item-list" id="item-list">
      ${todos.length === 0
        ? emptyState('📋', "Nothing here yet — add your first task above!")
        : todos.map(t => todoItemHTML(t, '#6366F1')).join('')
      }
    </div>
  `;
}

function renderGoals(category) {
  const cat    = CATEGORIES[category];
  const goals  = state.data.goals[category][state.horizon];
  const done   = goals.filter(g => g.completed).length;

  const tabsHTML = Object.entries(HORIZONS).map(([key, h]) => {
    const active = key === state.horizon ? 'active' : '';
    return `
      <button class="horizon-tab ${active}" data-horizon="${key}"
              style="--accent-color: ${cat.color}">
        <span class="tab-label">${h.label}</span>
        <span class="tab-date">by ${fmtShort(horizonDate(key))}</span>
      </button>`;
  }).join('');

  return `
    <div class="view-header">
      <div>
        <h1>${cat.emoji} ${cat.label} Goals</h1>
        <p class="subtitle">Your ${HORIZONS[state.horizon].label.toLowerCase()} target — ${fmtShort(horizonDate(state.horizon))}</p>
      </div>
      ${goals.length > 0 ? `<div class="progress-pill">${done} / ${goals.length} achieved</div>` : ''}
    </div>

    <div class="horizon-tabs">${tabsHTML}</div>

    <div class="add-form" style="--accent-color: ${cat.color}">
      <input id="add-input" type="text" placeholder="Add a ${cat.label.toLowerCase()} goal…" autocomplete="off">
      <button id="add-btn" style="background: ${cat.color}">Add</button>
    </div>

    ${goals.length > 0 ? progressBar(done, goals.length, cat.color) : ''}

    <div class="item-list" id="item-list">
      ${goals.length === 0
        ? emptyState('🎯', `No ${cat.label.toLowerCase()} goals set yet. Where do you want to be in ${HORIZONS[state.horizon].label.toLowerCase()}?`)
        : goals.map(g => todoItemHTML(g, cat.color)).join('')
      }
    </div>
  `;
}

function todoItemHTML(item, color) {
  return `
    <div class="todo-item ${item.completed ? 'completed' : ''}"
         data-id="${item.id}" style="--accent-color: ${color}">
      <button class="check-btn toggle-btn" data-id="${item.id}">
        ${item.completed ? '✓' : ''}
      </button>
      <span class="todo-text">${esc(item.text)}</span>
      <button class="delete-btn remove-btn" data-id="${item.id}">×</button>
    </div>`;
}

function progressBar(done, total, color) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `
    <div class="progress-section">
      <div class="progress-label">${pct}% complete</div>
      <div class="progress-bar-bg">
        <div class="progress-bar-fill" style="width:${pct}%; background:${color}"></div>
      </div>
    </div>`;
}

function emptyState(icon, msg) {
  return `
    <div class="empty-state">
      <span class="empty-icon">${icon}</span>
      ${esc(msg)}
    </div>`;
}

// ── Listeners ────────────────────────────────────────────────────────────────

function attachListeners() {
  const addInput = document.getElementById('add-input');
  const addBtn   = document.getElementById('add-btn');

  if (addBtn)   addBtn.addEventListener('click', handleAdd);
  if (addInput) addInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleAdd(); });

  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => handleToggle(btn.dataset.id));
  });

  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => handleDelete(btn.dataset.id));
  });

  document.querySelectorAll('.horizon-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.horizon = btn.dataset.horizon;
      render();
    });
  });
}

function handleAdd() {
  const input = document.getElementById('add-input');
  const text  = input.value.trim();
  if (!text) return;

  const item = { id: uid(), text, completed: false };

  if (state.view === 'today') {
    if (!state.data.todos[TODAY]) state.data.todos[TODAY] = [];
    state.data.todos[TODAY].push(item);
  } else {
    state.data.goals[state.view][state.horizon].push(item);
  }

  save();
  render();
  // Re-focus input after render
  const newInput = document.getElementById('add-input');
  if (newInput) newInput.focus();
}

function handleToggle(id) {
  const list = getList();
  const item = list.find(i => i.id === id);
  if (item) item.completed = !item.completed;
  save();
  render();
}

function handleDelete(id) {
  if (state.view === 'today') {
    state.data.todos[TODAY] = (state.data.todos[TODAY] || []).filter(i => i.id !== id);
  } else {
    state.data.goals[state.view][state.horizon] =
      state.data.goals[state.view][state.horizon].filter(i => i.id !== id);
  }
  save();
  render();
}

function getList() {
  return state.view === 'today'
    ? (state.data.todos[TODAY] || [])
    : state.data.goals[state.view][state.horizon];
}

// ── Nav ──────────────────────────────────────────────────────────────────────

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    render();
  });
});

// ── Boot ─────────────────────────────────────────────────────────────────────

render();
