import { createBackend } from './backend.js';
import { createAcademy } from './academy.js';
import { baseExercises, GROUPS, TOOLS, TECH, BLOCK_TECHS, LEGACY_IDS, presetWorkouts, stretches, trophyDefaults } from './data.js';

/* ============================================================
   ESTADO
   ============================================================ */
const STORAGE_KEY = 'ritmo-state'; // mantido para não perder dados de quem já usa
const emptyState = () => ({
  workouts: [], logs: [], weeklyGoal: 4,
  trophies: trophyDefaults.map(t => ({ ...t })),
  cardioStart: null, cardioLogs: [],
  customExercises: [],   // exercícios criados na Gestão
  overrides: {},         // edições em exercícios da base (ex.: adicionar GIF)
  activeSession: null,
  settings: { gymName: '', autoRest: true }
});
function normalizeState(raw) {
  const base = emptyState();
  const s = { ...base, ...(raw || {}) };
  s.settings = { ...base.settings, ...(raw?.settings || {}) };
  s.overrides = s.overrides || {};
  s.customExercises = s.customExercises || [];
  return s;
}
function loadLocal() {
  try { return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')); }
  catch { return emptyState(); }
}

let state = loadLocal();
let catalog = { gymName: '', exercises: [], overrides: {}, workouts: [] }; // catalog.json da academia (somente leitura)
let view = 'inicio', exerciseSearch = '', exerciseFilter = 'Todos', equipmentFilter = 'Todos os equipamentos', levelFilter = 'Todos os níveis';
let manageSearch = '', manageNoGif = false, lastRenderedView = '';
let sessionPhase = '', standaloneStretch = false, stretchReturnView = 'inicio', activeWorkout = null;
let timerInterval = null, toastTimer = null, remoteTimer = null, draft = null;
let backend = null, currentUser = null, pendingName = '';
let academy = null; // criado no fim do arquivo, quando as funções auxiliares já existem

/* ============================================================
   UTILITÁRIOS
   ============================================================ */
const $ = sel => document.querySelector(sel);
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Só aceita links HTTPS ou imagens embutidas (data:), evitando javascript: e similares.
const safeUrl = u => (/^https:\/\//i.test(u || '') || /^data:image\/(jpeg|png|webp|gif);base64,/i.test(u || '')) ? u : '';
function toast(text) { const el = $('#toast'); el.textContent = text; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }
function setSync(text) { const el = $('#sync-status'); if (el) el.textContent = text; }
const pad = n => String(n).padStart(2, '0');
function localDate(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function trophyVisual(value) { const raw = String(value || '🏆'); return /^https:\/\//i.test(raw) ? `<img class="trophy-photo" src="${esc(raw)}" alt="" loading="lazy">` : esc(raw); }

function imageFromFile(file, max = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Imagem inválida'));
    img.src = url;
  });
}
function download(filename, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ============================================================
   PERSISTÊNCIA (local imediata, Firebase com atraso para economizar gravações)
   ============================================================ */
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { toast('Sem espaço no aparelho. Use fotos menores.'); }
  scheduleRemote();
}
const statePath = () => `users/${currentUser.uid}/data/state`;
function scheduleRemote() {
  if (!currentUser || !backend) return;
  setSync('Sincronizando…'); clearTimeout(remoteTimer);
  remoteTimer = setTimeout(pushRemote, 1500);
}
async function pushRemote() {
  clearTimeout(remoteTimer); remoteTimer = null;
  if (!currentUser || !backend) return;
  try { await backend.set(statePath(), state); setSync('Sincronizado'); }
  catch { setSync('Erro ao sincronizar (limite de tamanho ou rede)'); }
}
const flushRemote = async () => { if (remoteTimer) await pushRemote(); };

/* ============================================================
   EXERCÍCIOS (base + catálogo da academia + criados + edições)
   ============================================================ */
let exCache = null;
const invalidateExercises = () => { exCache = null; };
function exList() {
  if (exCache) return exCache;
  const remote = academy?.exercises() || [], remoteById = Object.fromEntries(remote.map(e => [e.id, e]));
  const baseIds = new Set(baseExercises.map(e => e.id)), extra = remote.filter(e => e.custom && !baseIds.has(e.id));
  const apply = e => ({ ...e, ...(catalog.overrides[e.id] || {}), ...(state.overrides[e.id] || {}), ...(remoteById[e.id] || {}) });
  exCache = [...baseExercises, ...catalog.exercises, ...state.customExercises, ...extra].map(apply);
  return exCache;
}
const byId = id => exList().find(e => e.id === (LEGACY_IDS[id] || id));
const visibleEx = () => exList().filter(e => !e.hidden);
// Um exercício aparece no grupo principal e nos grupos secundários (ex.: Paralelas: Peito e Tríceps).
const inGroup = (e, g) => e.group === g || (e.also || []).includes(g);
const exName = it => byId(it.id)?.name || 'Exercício removido';
const isCustom = id => state.customExercises.some(e => e.id === id) || Boolean(academy?.isRemoteCustom(id));
const hasOverride = id => (backend ? Boolean(academy?.hasRemote(id)) : Boolean(state.overrides[id]));
const groupsInUse = () => [...new Set([...GROUPS, ...visibleEx().map(e => e.group)])];

/* ============================================================
   TREINOS E TÉCNICAS (bi-set, tri-set, super-set, drop-set...)
   ============================================================ */
const techOf = it => (TECH[it.tech] ? it.tech : 'normal');
// Agrupa itens ligados ("link") em blocos executados em sequência, sem descanso entre eles.
function toBlocks(items) {
  const out = [];
  items.forEach((it, i) => { if (it.link && out.length) out[out.length - 1].push(i); else out.push([i]); });
  return out;
}
// Garante coerência: bloco de 2 = bi-set/super-set, bloco de 3 = tri-set, séries iguais dentro do bloco.
function normalizeItems(items) {
  const list = items.map(i => ({ tech: 'normal', rest: 60, link: false, ...i, id: LEGACY_IDS[i.id] || i.id }));
  if (list[0]) list[0].link = false;
  toBlocks(list).forEach(b => {
    const head = list[b[0]];
    if (b.length > 1) {
      if (!BLOCK_TECHS.includes(head.tech)) head.tech = b.length > 2 ? 'triset' : 'biset';
      if (b.length > 2 && head.tech === 'biset') head.tech = 'triset';
      if (b.length === 2 && head.tech === 'triset') head.tech = 'biset';
      b.slice(1).forEach(k => { list[k].sets = head.sets; list[k].tech = 'normal'; });
    } else if (BLOCK_TECHS.includes(head.tech)) head.tech = 'normal';
  });
  list.forEach(it => { if (Array.isArray(it.weights)) { const n = Number(it.sets) || 3; it.weights = Array.from({ length: n }, (_, i) => Number(it.weights[i]) || 0); } });
  return list;
}
function workoutMinutes(items) {
  const total = toBlocks(items).reduce((acc, b) => {
    const head = items[b[0]], last = items[b[b.length - 1]];
    return acc + (Number(head.sets) || 3) * ((b.length * 45 + (Number(last.rest) || 60)) / 60);
  }, 0);
  return Math.max(10, Math.round(total + 5));
}
const allWorkouts = () => [...presetWorkouts, ...catalog.workouts, ...state.workouts, ...(academy?.assigned() || [])];
const resolveWorkout = id => {
  const w = JSON.parse(JSON.stringify(allWorkouts().find(x => x.id === id) || presetWorkouts[0]));
  w.items = normalizeItems(w.items.map(i => Array.isArray(i) ? { id: i[0], sets: i[1], reps: i[2] } : i));
  w.assigned = (academy?.assigned() || []).some(x => x.id === id); // estrutura travada: o aluno só ajusta cargas
  return w;
};
const guessStretch = w => (/perna|inferior|gl[uú]teo|quadr|posterior|panturrilha/i.test(w?.focus || '') ? 'inferiores' : 'superiores');
function suggestNext() {
  const seq = ['abc-a', 'abc-b', 'abc-c'], last = state.logs[state.logs.length - 1], i = seq.indexOf(last?.workoutId);
  if (i >= 0) return allWorkouts().find(w => w.id === seq[(i + 1) % 3]);
  return state.workouts[0] || presetWorkouts[0];
}
function lastLoad(exId) {
  for (let i = state.logs.length - 1; i >= 0; i--) {
    const d = state.logs[i].details?.find(x => x.id === exId);
    const max = d ? Math.max(0, ...d.sets.map(s => s.w || 0)) : 0;
    if (max > 0) return max;
  }
  return 0;
}

/* ============================================================
   METAS E SEQUÊNCIA
   ============================================================ */
function streak() {
  const dates = [...new Set(state.logs.map(x => x.date))].sort().reverse();
  if (!dates.length) return 0;
  const today = localDate(), yesterday = localDate(new Date(Date.now() - 86400000));
  if (dates[0] !== today && dates[0] !== yesterday) return 0;
  let n = 1;
  for (let i = 1; i < dates.length; i++) {
    const a = new Date(`${dates[i - 1]}T12:00:00`), b = new Date(`${dates[i]}T12:00:00`);
    if ((a - b) / 86400000 === 1) n++; else break;
  }
  return n;
}
function weekDates() {
  const now = new Date(), day = (now.getDay() + 6) % 7, monday = new Date(now);
  monday.setDate(now.getDate() - day); monday.setHours(12, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return { date: localDate(d), label: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'][i] }; });
}
const currentWeekCount = () => { const dates = weekDates().map(x => x.date); return state.logs.filter(l => dates.includes(l.date)).length; };
function cardioTarget() {
  if (!state.cardioStart) return 10;
  const started = new Date(`${state.cardioStart}T12:00:00`), now = new Date(`${localDate()}T12:00:00`);
  return Math.min(60, 10 + Math.max(0, Math.floor((now - started) / 86400000 / 7)) * 5);
}

/* ============================================================
   TELAS
   ============================================================ */
const TITLES = { inicio: 'Bora treinar', treinos: 'Meus treinos', exercicios: 'Biblioteca', metas: 'Seu progresso', gestao: 'Gestão', run: 'Treino em andamento' };
function gymName() { return academy?.gymName() || catalog.gymName || state.settings.gymName || ''; }
function applyRoleUI() {
  const info = !backend ? { visible: true, label: 'Gestão', badge: 0 } : academy.tabInfo();
  document.querySelectorAll('.nav-link[data-view="gestao"]').forEach(b => {
    b.hidden = !info.visible; b.querySelector('.nav-badge')?.remove();
    const small = b.querySelector('small'); if (small) small.textContent = info.label; else b.lastChild.textContent = info.label;
    if (info.badge) b.insertAdjacentHTML('beforeend', `<i class="nav-badge">${info.badge}</i>`);
  });
  TITLES.gestao = info.label;
  const p = academy?.active() ? academy.profileInfo() : null;
  $('#profile-name').textContent = p ? p.name : 'Meu espaço'; $('#avatar').textContent = (p?.name || 'V')[0].toUpperCase(); $('#avatar-top').textContent = $('#avatar').textContent; $('#account-top').classList.toggle('signed', Boolean(p));
}
function header() {
  applyRoleUI();
  $('#streak-count').textContent = streak();
  $('#date-label').textContent = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toUpperCase();
  $('#page-title').innerHTML = `${TITLES[view]}<span class="title-period">.</span>`;
  const sub = $('#brand-sub'); if (sub) sub.textContent = (gymName() || 'SEU TREINO, SEU RITMO').toUpperCase();
}
function render() {
  if (view === 'gestao' && backend && !academy.tabInfo().visible) view = 'inicio';
  header();
  document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  const root = $('#view-container'); root.className = 'view-content';
  const chipX = $('.chip-row')?.scrollLeft || 0; // mantém a posição da lista de grupos ao redesenhar
  const views = { inicio: renderHome, treinos: renderWorkouts, exercicios: renderExercises, run: renderRun, gestao: () => (backend ? academy.render() : renderManage()), metas: renderGoals };
  root.innerHTML = (views[view] || renderGoals)();
  const row = $('.chip-row'); if (row && chipX && lastRenderedView === view) row.scrollLeft = chipX;
  lastRenderedView = view;
}
function renderCurrent() { if (view === 'run') { header(); $('#view-container').innerHTML = renderRun(); } }

function renderHome() {
  const days = weekDates(), done = new Set(state.logs.map(l => l.date)), count = currentWeekCount(), next = suggestNext() || presetWorkouts[0];
  const mins = state.logs.reduce((a, l) => a + (l.minutes || 0), 0);
  return `<section class="hero-card"><div><span class="section-label">UM DIA DE CADA VEZ</span><h2>Seu próximo treino<br>começa com você.</h2><p>Um passo de cada vez já é progresso.</p><div class="hero-actions"><button class="button dark" data-action="start" data-id="${esc(next.id)}">Começar treino <span>↗︎</span></button></div></div></section>
  <section class="dashboard-grid"><article class="panel"><div class="panel-head"><h3>Esta semana</h3><button class="text-button" data-view="metas">Ver metas ↗︎</button></div>
    <div class="stat-row"><div class="stat-card"><div class="number">${count}<span class="unit">/${state.weeklyGoal}</span></div><small>treinos concluídos</small></div><div class="stat-card"><div class="number">${streak()} <span class="unit">✳︎</span></div><small>dias em sequência</small></div><div class="stat-card"><div class="number">${mins}<span class="unit"> min</span></div><small>tempo de treino</small></div></div>
    <div class="week-bars">${days.map(d => `<div class="day-col"><div class="bar-track"><div class="bar-fill ${done.has(d.date) ? 'done' : ''}" style="height:${done.has(d.date) ? '100%' : '8%'}"></div></div><span>${d.label}</span></div>`).join('')}</div></article>
    <article class="panel"><div class="panel-head"><h3>Para hoje</h3><span class="tag">SUGESTÃO</span></div>
      <div class="workout-row"><div class="workout-icon">${esc(next.icon || '✳︎')}</div><div><strong>${esc(next.name)}</strong><small>${next.items.length} exercícios · ${workoutMinutes(normalizeItems(next.items))} min</small></div><button class="icon-button row-end" data-action="start" data-id="${esc(next.id)}" aria-label="Começar treino">→</button></div>
      <div class="workout-row"><div class="workout-icon">♡</div><div><strong>Cardio progressivo</strong><small>Meta de hoje: ${cardioTarget()} minutos</small></div><button class="icon-button row-end" data-action="cardio">＋</button></div></article></section>
  <section class="dashboard-grid"><article class="panel"><div class="panel-head"><h3>Seu próximo marco</h3><button class="text-button" data-view="metas">Conquistas ↗︎</button></div>${renderNextTrophy()}</article>
    <article class="panel"><div class="panel-head"><h3>Alongue antes do treino</h3><span class="tag orange">5 MIN</span></div><p class="helper">Prepare o corpo com movimentos leves antes de começar.</p><button class="button soft small" data-action="stretches">Ver alongamentos ↗︎</button></article></section>`;
}
function renderNextTrophy() {
  const s = streak(), next = [...state.trophies].sort((a, b) => a.days - b.days).find(t => t.days > s);
  if (!next) return '<p style="color:#74beff">Todos os troféus desbloqueados. Incrível! 💎</p>';
  return `<div style="display:flex;align-items:center;gap:15px"><div class="trophy-img">${trophyVisual(next.image)}</div><div><strong>${esc(next.name)} · ${next.days} dias</strong><div class="goal-progress"><span style="width:${Math.min(100, s / next.days * 100)}%"></span></div><small style="color:var(--muted)">${s} de ${next.days} dias seguidos</small></div></div>`;
}

function renderWorkouts() {
  const grid = (list, custom) => list.map(w => workoutCard(w, custom)).join('');
  return `<div class="section-heading"><div><h2>Treinos para o seu ritmo</h2><p>Escolha uma sugestão ou monte sua própria rotina com bi-set, drop-set e mais.</p></div><button class="button" data-action="new-workout">＋ Criar treino</button></div>
  ${academy?.studentSection() || ''}<span class="section-label">PRONTOS PARA COMEÇAR</span><div class="workout-grid" style="margin:13px 0 25px">${grid(presetWorkouts, false)}</div>
  ${catalog.workouts.length ? `<span class="section-label">TREINOS DA ACADEMIA</span><div class="workout-grid" style="margin:13px 0 25px">${grid(catalog.workouts, false)}</div>` : ''}
  <div class="panel-head"><h3>Meus treinos personalizados</h3></div>
  <div class="workout-grid">${state.workouts.length ? grid(state.workouts, true) : '<div class="empty-state"><span>＋</span>Seus treinos criados por você aparecem aqui.</div>'}</div>`;
}
function workoutCard(w, custom, opts = {}) {
  const items = normalizeItems(w.items.map(i => Array.isArray(i) ? { id: i[0], sets: i[1], reps: i[2] } : i));
  const techs = [...new Set(items.map(techOf).filter(t => t !== 'normal'))].map(t => `<span class="tag">${TECH[t].label}</span>`).join('');
  return `<article class="workout-card"><div class="panel-head" style="margin:0"><span class="card-symbol">${esc(w.icon || '✳︎')}</span>${custom ? `<button class="icon-button" data-action="edit-workout" data-id="${esc(w.id)}" aria-label="Editar">✎</button>` : `<span class="level-chip">${esc(opts.chip || w.level || '')}</span>`}</div>
  <h3>${esc(w.name)}</h3><p>${esc(w.focus || 'Treino personalizado')}<br>${items.length} exercícios · ${workoutMinutes(items)} min</p>${techs ? `<div class="chips">${techs}</div>` : ''}
  <div class="card-bottom"><small>${opts.label || (custom ? 'PERSONALIZADO' : 'SUGESTÃO')}</small><button class="button soft small" data-action="start" data-id="${esc(w.id)}">Começar ↗︎</button></div></article>`;
}

function renderExercises() {
  const levels = ['Todos os níveis', 'Iniciante', 'Intermediário'];
  const list = visibleEx().filter(e => (exerciseFilter === 'Todos' || inGroup(e, exerciseFilter)) && (equipmentFilter === 'Todos os equipamentos' || e.equipment === equipmentFilter) && (levelFilter === 'Todos os níveis' || e.level === levelFilter) && `${e.name} ${e.group} ${(e.also || []).join(' ')} ${e.tool || ''}`.toLowerCase().includes(exerciseSearch.toLowerCase()));
  const opts = (arr, cur) => arr.map(g => `<option ${cur === g ? 'selected' : ''}>${esc(g)}</option>`).join('');
  const chips = ['Todos', ...groupsInUse()].map(g => `<button class="group-chip ${exerciseFilter === g ? 'active' : ''}" data-action="group-filter" data-group="${esc(g)}">${esc(g)}</button>`).join('');
  return `<div class="section-heading"><div><h2>Encontre seu movimento</h2><p>${visibleEx().length} exercícios. Toque em um para ver a execução.</p></div>${!backend || academy.tabInfo().visible ? '<button class="button" data-view="gestao">⚙︎ Gestão</button>' : ''}</div>
  <div class="chip-row" role="group" aria-label="Grupo muscular">${chips}</div>
  <div class="toolbar"><input class="input search-input" id="exercise-search" placeholder="⌕  Buscar exercício" value="${esc(exerciseSearch)}">
  <select class="select" id="equipment-filter">${opts(['Todos os equipamentos', 'Sem equipamento', 'Equipamento'], equipmentFilter)}</select>
  <select class="select" id="level-filter">${opts(levels, levelFilter)}</select></div>
  <div class="exercise-grid">${list.map(e => `<article class="exercise-card clickable" data-action="show-ex" data-id="${esc(e.id)}"><div class="card-top"><span class="tag ${e.equipment === 'Equipamento' ? 'orange' : ''}">${esc(exerciseFilter !== 'Todos' && inGroup(e, exerciseFilter) ? exerciseFilter : e.group)}</span>${safeUrl(e.gif) ? '<span class="gif-badge">▶︎ GIF</span>' : ''}</div><h3>${esc(e.name)}</h3><p>${esc(e.detail)}</p><div class="exercise-meta">${esc(e.tool || e.equipment)} · ${esc(e.level)}${e.equipNumber ? ` · Nº ${esc(e.equipNumber)}` : ''}</div></article>`).join('') || '<div class="empty-state">Nenhum exercício encontrado.</div>'}</div>`;
}

function renderGoals() {
  const s = streak(), weekCount = currentWeekCount(), target = cardioTarget();
  const cardioWeek = state.cardioStart ? Math.floor((new Date(`${localDate()}T12:00:00`) - new Date(`${state.cardioStart}T12:00:00`)) / 86400000 / 7) + 1 : 1;
  return `<div class="section-heading"><div><h2>Constância que vira conquista</h2><p>Defina um ritmo possível e celebre cada etapa.</p></div></div>
  <div class="streak-banner"><span class="fire">✳︎</span><div><p><strong>${s} ${s === 1 ? 'dia' : 'dias'} seguidos</strong> de movimento</p><small>Seu próximo treino pode continuar essa sequência.</small></div></div>
  <div class="goal-layout"><article class="panel"><div class="panel-head"><h3>Meta semanal</h3><span class="tag">TREINOS</span></div><div class="goal-number">${weekCount}<span> de ${state.weeklyGoal} nesta semana</span></div><div class="goal-progress"><span style="width:${Math.min(100, weekCount / state.weeklyGoal * 100)}%"></span></div>
    <form id="weekly-goal-form" class="toolbar"><input class="input" type="number" name="goal" min="1" max="14" value="${state.weeklyGoal}" aria-label="Treinos por semana"><button class="button small">Salvar meta</button></form></article>
  <article class="panel"><div class="panel-head"><h3>Cardio progressivo</h3><span class="tag orange">SEMANA ${cardioWeek}</span></div><div class="goal-number">${target}<span> min por treino</span></div><p class="helper">Começamos com 10 min e somamos 5 min por semana até chegar a 60.</p><div class="goal-progress"><span style="width:${Math.round(target / 60 * 100)}%"></span></div><button class="button soft small" data-action="cardio">Registrar cardio de hoje ↗︎</button></article></div>
  <div class="panel" style="margin-bottom:17px"><div class="panel-head"><h3>Seus troféus de sequência</h3><button class="button outline small" data-action="edit-trophies">✎ Editar troféus</button></div><p class="helper" style="margin-bottom:16px">Ajuste os dias e o emoji ou link da imagem de cada conquista.</p>
  <div class="trophy-grid">${state.trophies.slice().sort((a, b) => a.days - b.days).map(t => `<article class="trophy-card ${s >= t.days ? 'earned' : 'locked'}"><div class="trophy-img">${trophyVisual(t.image)}</div><h3>${esc(t.name)}</h3><small>${t.days} dias ${s >= t.days ? '· conquistado' : ''}</small></article>`).join('')}</div></div>
  <div class="section-heading"><div><h2>Mobilidade antes do treino</h2><p>Escolha a sequência que combina com o treino do dia.</p></div></div>
  <div class="toolbar"><button class="button soft small" data-action="stretches" data-type="superiores">Superiores</button><button class="button soft small" data-action="stretches" data-type="inferiores">Inferiores</button></div>`;
}

function renderStretches(type) {
  const items = stretches[type] || stretches.superiores;
  return `<div class="run-header"><button class="button outline small" data-action="back">← Voltar</button><div><span class="section-label">PREPARAÇÃO</span><h2>Alongamento · ${type}</h2></div></div>
  <p class="helper" style="font-size:13px">Faça os movimentos com leveza, sem forçar a amplitude. O aquecimento é uma preparação, não precisa causar dor.</p>
  <div class="toolbar"><button class="button soft small" data-action="change-stretch" data-type="superiores">Superiores</button><button class="button soft small" data-action="change-stretch" data-type="inferiores">Inferiores</button></div>
  <div class="stretch-grid">${items.map((s, i) => `<article class="stretch-card"><span class="stretch-icon">${['◌', '↗︎', '⟳', '⌁'][i]}</span><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p><span class="duration">${esc(s[2])}</span></article>`).join('')}</div>
  <button class="button" style="margin-top:17px" data-action="continue-stretch">${standaloneStretch ? 'Concluir alongamento ✓' : 'Continuar para o treino ↗︎'}</button>`;
}

/* ---------- Treino em andamento ---------- */
function renderRun() {
  if (!activeWorkout) return '';
  if (sessionPhase === 'stretch') return renderStretches(activeWorkout.stretchType || guessStretch(activeWorkout));
  // Um exercício (ou bloco bi-set/tri-set/super-set) por vez na tela
  const items = activeWorkout.items, blocks = toBlocks(items), total = blocks.length;
  const step = Math.min(Math.max(0, state.activeSession?.step || 0), total - 1), last = step === total - 1;
  const nextNames = last ? '' : blocks[step + 1].map(k => exName(items[k])).join(' + ');
  return `<div class="run-header"><button class="button outline small" data-action="exit-session">← Sair</button><div><span class="section-label">${esc(activeWorkout.name).toUpperCase()}</span><h2>Exercício ${step + 1} de ${total}</h2></div></div>
  <div class="step-progress" aria-hidden="true"><span style="width:${Math.round((step + 1) / total * 100)}%"></span></div>
  ${renderTimer()}
  <label class="checkbox-row auto-rest"><input type="checkbox" id="auto-rest" ${state.settings.autoRest ? 'checked' : ''}> Iniciar o descanso automaticamente ao concluir a série</label>
  ${renderBlock(blocks[step], step)}
  ${last ? `<div class="panel" style="margin-top:14px"><div class="panel-head"><h3>Depois do treino</h3><span class="tag orange">CARDIO · ${cardioTarget()} MIN</span></div><p class="helper">Quando terminar, registre seu cardio progressivo.</p><button class="button soft small" data-action="cardio">Registrar cardio</button></div>` : ''}
  <button class="button big full" data-action="${last ? 'finish-session' : 'next-ex'}">${last ? 'Concluir treino ✓' : 'Ir para o próximo exercício →'}</button>
  <p class="next-hint">${last ? 'Último exercício do treino. Mandou bem!' : `Próximo exercício: <strong>${esc(nextNames)}</strong>`}</p>
  ${step > 0 ? '<button class="text-button prev-ex" data-action="prev-ex">← Exercício anterior</button>' : ''}`;
}
function assignedNote(idxs) {
  if (!activeWorkout?.assigned) return '';
  const items = activeWorkout.items, sets = Number(items[idxs[0]].sets) || 3, multi = idxs.length > 1;
  const lines = idxs.flatMap(k => Array.from({ length: sets }, (_, i) => ({ k, i, r: academy.pendingFor(activeWorkout.id, k, i) })).filter(x => x.r))
    .map(x => `<div>Série ${x.i + 1}${multi ? String.fromCharCode(65 + idxs.indexOf(x.k)) : ''}: ${esc(String(x.r.newWeight).replace('.', ','))} kg aguardando aprovação</div>`).join('');
  return `<div class="assigned-note"><strong>Treino do seu personal.</strong> Você ajusta só as cargas, e elas valem depois que ele aprovar.${lines ? `<div class="pending-lines">${lines}</div>` : ''}</div>`;
}
// Atualiza só as marcas de pendência, sem redesenhar a tela (não tira o foco de quem está digitando)
function updatePendingMarks() {
  if (view !== 'run' || !activeWorkout?.assigned || sessionPhase !== 'workout') return;
  document.querySelectorAll('[data-session-field$="-weight"]').forEach(inp => { const [k, i] = inp.dataset.sessionField.split('-'); inp.classList.toggle('pending', Boolean(academy.pendingFor(activeWorkout.id, +k, +i))); });
  const blocks = toBlocks(activeWorkout.items), step = Math.min(Math.max(0, state.activeSession?.step || 0), blocks.length - 1), note = $('.assigned-note');
  if (note) note.outerHTML = assignedNote(blocks[step]);
}
function renderBlock(idxs, bi) {
  const items = activeWorkout.items, head = items[idxs[0]], tech = techOf(head), multi = idxs.length > 1, sets = Number(head.sets) || 3, values = state.activeSession?.values || {};
  const names = idxs.map((k, n) => `<button class="ex-link" data-action="show-ex" data-id="${esc(items[k].id)}">${multi ? String.fromCharCode(65 + n) + '. ' : ''}${esc(exName(items[k]))} <span class="play">▶︎</span></button>`).join('');
  const rows = Array.from({ length: sets }, (_, i) => idxs.map((k, n) => {
    const it = items[k], v = values[`${k}-${i}`] || {}, last = lastLoad(it.id), isLast = n === idxs.length - 1;
    const asg = activeWorkout.assigned, presc = it.weights?.[i] ?? it.weight, pend = asg && academy?.pendingFor(activeWorkout.id, k, i);
    return `<span>${i + 1}${multi ? String.fromCharCode(65 + n) : ''}</span>
      <input class="input ${pend ? 'pending' : ''}" type="number" min="0" step="0.5" inputmode="decimal" placeholder="${last || 0}" data-session-field="${k}-${i}-weight" value="${esc(v.weight ?? presc ?? '')}">
      <input class="input ${asg ? 'locked' : ''}" type="number" min="1" inputmode="numeric" placeholder="${it.reps || 10}" data-session-field="${k}-${i}-reps" value="${esc(v.reps ?? it.reps ?? 10)}" ${asg ? 'readonly tabindex="-1"' : ''}>
      <input type="checkbox" aria-label="Série ${i + 1} concluída" data-session-check="${k}-${i}" ${v.done ? 'checked' : ''}>
      ${isLast ? `<button class="text-button" data-action="start-timer" data-seconds="${it.rest ?? 60}" aria-label="Iniciar descanso">⏱︎</button>` : '<span></span>'}`;
  }).join('')).join('');
  const hints = idxs.map(k => { const l = lastLoad(items[k].id); return l ? `${esc(exName(items[k]))}: última carga ${l} kg` : ''; }).filter(Boolean).join(' · ');
  const lastRest = items[idxs[idxs.length - 1]].rest ?? 60;
  const asgNote = assignedNote(idxs);
  return `<article class="run-exercise ${multi ? 'is-block' : ''}"><div class="run-exercise-top"><div class="run-names"><span class="run-index">${bi + 1}</span>${names}</div><span class="tag">${lastRest} S DESCANSO</span></div>
  ${tech !== 'normal' ? `<div class="tech-note"><span class="tag tech">${TECH[tech].label}</span><span>${TECH[tech].tip}</span></div>` : ''}
  ${hints ? `<div class="helper">${hints}</div>` : ''}
  ${asgNote}
  <div class="set-table"><span>Série</span><span>Peso (kg)</span><span>Reps</span><span>Concluída</span><span></span>${rows}</div></article>`;
}
function renderTimer() {
  const s = state.activeSession, until = s?.timerUntil, active = Boolean(until);
  const rem = until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : Math.max(0, s?.timerRemaining || 0);
  const status = active ? 'Cronômetro ativo' : s?.timerStatus === 'done' ? 'Descanso finalizado' : s?.timerStatus === 'off' ? 'Cronômetro desligado' : rem ? 'Cronômetro pausado' : 'Pronto para sua próxima série';
  return `<div class="timer-panel"><div><span class="section-label">TEMPO DE DESCANSO</span><div class="timer-time" id="timer-display">${pad(Math.floor(rem / 60))}:${pad(rem % 60)}</div><div id="timer-status" class="timer-status">${status}</div></div>
  <div class="timer-actions">${active ? '<button class="button soft" data-action="pause-timer">Ⅱ Pausar</button>' : rem ? '<button class="button soft" data-action="resume-timer">▶︎ Continuar</button>' : '<button class="button soft" data-action="start-timer" data-seconds="60">⏱︎ Iniciar 60 s</button>'}<button class="button outline" data-action="stop-timer">■ Desligar</button></div></div>`;
}

/* ---------- Gestão (dono da academia / personal) ---------- */
function renderManage() {
  const all = visibleEx(), withGif = all.filter(e => safeUrl(e.gif)).length, withEquip = all.filter(e => e.equipName || e.equipNumber || e.equipPhoto).length;
  const list = all.filter(e => (!manageNoGif || !safeUrl(e.gif)) && `${e.name} ${e.group} ${e.equipName || ''} ${e.equipNumber || ''}`.toLowerCase().includes(manageSearch.toLowerCase()));
  return `<div class="section-heading"><div><h2>Painel de gestão</h2><p>Cadastre exercícios, GIFs e equipamentos. Edições em exercícios da base ficam salvas por cima dela.</p></div><button class="button" data-action="new-exercise">＋ Novo exercício</button></div>
  <div class="stat-row" style="margin-bottom:16px"><div class="stat-card"><div class="number">${all.length}</div><small>exercícios</small></div><div class="stat-card"><div class="number">${withGif}</div><small>com GIF</small></div><div class="stat-card"><div class="number">${withEquip}</div><small>com equipamento</small></div></div>
  <div class="goal-layout"><article class="panel"><div class="panel-head"><h3>Identidade da academia</h3></div><form id="gym-form" class="modal-form"><label>Nome exibido no app<input class="input" name="gymName" maxlength="40" placeholder="Ex.: Academia Força Total" value="${esc(state.settings.gymName)}"></label><button class="button small">Salvar nome</button></form></article>
  <article class="panel"><div class="panel-head"><h3>Catálogo para os alunos</h3></div><p class="helper">Exporte seu catálogo (exercícios, GIFs, equipamentos e treinos criados por você) e publique o arquivo <strong>catalog.json</strong> junto do app. Todos os alunos passam a ver o mesmo conteúdo.</p><div class="toolbar" style="margin:12px 0 0"><button class="button soft small" data-action="export-catalog">⬇︎ Exportar catalog.json</button><button class="button outline small" data-action="import-catalog">⬆︎ Importar</button><input type="file" id="catalog-file" accept="application/json,.json" hidden></div></article></div>
  <div class="toolbar"><input class="input search-input" id="manage-search" placeholder="⌕  Buscar por nome, grupo, equipamento ou número" value="${esc(manageSearch)}"><label class="checkbox-row"><input type="checkbox" id="manage-nogif" ${manageNoGif ? 'checked' : ''}> Só sem GIF</label></div>
  <div class="manage-list">${list.map(e => `<div class="manage-row"><div class="manage-main"><strong>${esc(e.name)}</strong><small>${esc(e.group)} · ${esc(e.tool || e.equipment)}${e.equipName ? ` · ${esc(e.equipName)}${e.equipNumber ? ' nº ' + esc(e.equipNumber) : ''}` : ''}</small></div>
  <span class="tag ${safeUrl(e.gif) ? '' : 'orange'}">${safeUrl(e.gif) ? 'GIF ✓' : 'sem GIF'}</span>${state.overrides[e.id] ? '<span class="tag orange">editado</span>' : ''}${isCustom(e.id) ? '<span class="tag">novo</span>' : ''}<button class="button outline small" data-action="edit-exercise" data-id="${esc(e.id)}">Editar</button></div>`).join('') || '<div class="empty-state">Nada encontrado.</div>'}</div>`;
}

/* ============================================================
   MODAIS
   ============================================================ */
let lockedScrollY = 0;
function lockScroll() { if (document.body.classList.contains('scroll-locked')) return; lockedScrollY = window.scrollY; document.body.style.top = `-${lockedScrollY}px`; document.body.classList.add('scroll-locked'); }
function unlockScroll() { if (!document.body.classList.contains('scroll-locked')) return; document.body.classList.remove('scroll-locked'); document.body.style.top = ''; window.scrollTo(0, lockedScrollY); }
function openModal(html, wide = false) { const d = $('#modal'); d.classList.toggle('wide', wide); d.innerHTML = html; if (!d.open) { lockScroll(); d.showModal(); d.scrollTop = 0; } }
$('#modal').addEventListener('close', () => { unlockScroll(); $('#modal').innerHTML = ''; }); // também cobre o fechamento pela tecla Esc
function closeModal() { $('#modal').close(); draft = null; }
const closeBtn = '<button class="modal-close" data-action="close-modal" aria-label="Fechar">×</button>';

function exerciseDetailModal(id) {
  const e = byId(id); if (!e) return;
  const gif = safeUrl(e.gif), photo = safeUrl(e.equipPhoto), q = encodeURIComponent(`${e.name} execução correta`);
  const hasEquip = e.equipName || e.equipNumber || photo;
  const exPhoto = safeUrl(e.photo), video = safeUrl(e.video), embed = /youtu\.?be|vimeo/i.test(video);
  const media = `${gif || (!video && !exPhoto) ? `<div class="gif-box">${gif ? `<img src="${esc(gif)}" alt="Execução: ${esc(e.name)}" referrerpolicy="no-referrer">` : '<div class="gif-empty">Sem mídia cadastrada ainda.<br><small>O administrador cadastra fotos, vídeos e GIFs.</small></div>'}</div>` : ''}${video ? (embed ? `<a class="button soft small" style="margin:8px 0" href="${esc(video)}" target="_blank" rel="noopener noreferrer">Assistir ao vídeo ↗︎</a>` : `<video class="media-video" src="${esc(video)}" controls playsinline preload="metadata"></video>`) : ''}${exPhoto ? `<img class="media-photo" src="${esc(exPhoto)}" alt="Foto: ${esc(e.name)}" referrerpolicy="no-referrer">` : ''}`;
  openModal(`${closeBtn}<h2>${esc(e.name)}</h2><div class="chips"><span class="tag">${esc(e.group)}</span><span class="tag orange">${esc(e.tool || e.equipment)}</span><span class="tag orange">${esc(e.level)}</span></div>
  ${media}
  <h4>Como fazer</h4><p class="detail-text">${esc(e.detail)}</p>
  ${e.tips ? `<h4>Dicas</h4><p class="detail-text">${esc(e.tips)}</p>` : ''}${e.muscles ? `<p class="helper"><strong>Músculos:</strong> ${esc(e.muscles)}</p>` : ''}
  ${hasEquip ? `<div class="equip-card">${photo ? `<img src="${esc(photo)}" alt="Equipamento" referrerpolicy="no-referrer">` : ''}<div><span class="section-label">EQUIPAMENTO</span><strong>${esc(e.equipName || 'Equipamento')}</strong>${e.equipNumber ? `<small>Número ${esc(e.equipNumber)}</small>` : ''}</div></div>` : ''}
  <div class="modal-actions" style="justify-content:space-between"><span style="display:flex;gap:8px;flex-wrap:wrap">${safeUrl(e.ref) ? `<a class="button soft small" href="${esc(e.ref)}" target="_blank" rel="noopener noreferrer">Guia completo ↗︎</a>` : ''}<a class="button outline small" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener noreferrer">Ver vídeos ↗︎</a></span><button class="button" data-action="close-modal">Fechar</button></div>`, true);
}

function exerciseFormModal(id) {
  const e = id ? byId(id) : null, custom = id ? isCustom(id) : true;
  const field = (name, label, attrs = '') => `<label>${label}<input class="input" name="${name}" value="${esc(e?.[name] || '')}" ${attrs}></label>`;
  openModal(`${closeBtn}<h2>${e ? 'Editar exercício' : 'Novo exercício'}</h2><form id="exercise-form" class="modal-form"><input type="hidden" name="id" value="${esc(id || '')}">
  ${field('name', 'Nome', 'required maxlength="60"')}
  <div class="field-row"><label style="flex:1">Grupo muscular<input class="input" name="group" list="dl-groups" required value="${esc(e?.group || 'Peito')}"><datalist id="dl-groups">${groupsInUse().map(g => `<option value="${esc(g)}">`).join('')}</datalist></label>
  <label style="flex:1">Tipo de equipamento<input class="input" name="tool" list="dl-tools" value="${esc(e?.tool || 'Peso corporal')}"><datalist id="dl-tools">${TOOLS.map(g => `<option value="${esc(g)}">`).join('')}</datalist></label>
  <label style="flex:1">Nível<select class="select" name="level">${['Iniciante', 'Intermediário'].map(l => `<option ${e?.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
  <label>Como fazer<textarea class="input" name="detail" rows="3" maxlength="400">${esc(e?.detail || '')}</textarea></label>
  <label>Dicas e erros comuns<textarea class="input" name="tips" rows="2" maxlength="300">${esc(e?.tips || '')}</textarea></label>
  ${field('muscles', 'Músculos trabalhados', 'maxlength="80"')}
  <label>Link do GIF de execução (https://…)<input class="input" name="gif" type="url" placeholder="https://…" value="${esc(e?.gif || '')}"></label>
  <label>Link do vídeo (mp4 ou YouTube)<input class="input" name="video" type="url" placeholder="https://…" value="${esc(e?.video || '')}"></label>
  <label>Foto do exercício (link https://…)<input class="input" name="photo" type="url" placeholder="https://…" value="${esc(e?.photo || '')}"></label>
  ${academy?.active() && academy.canUpload() ? '<div class="upload-row"><span class="helper">Ou envie um arquivo:</span><label class="file-btn">GIF<input type="file" data-upload="gif" accept="image/*"></label><label class="file-btn">Vídeo<input type="file" data-upload="video" accept="video/mp4,video/*"></label><label class="file-btn">Foto<input type="file" data-upload="photo" accept="image/*"></label></div>' : ''}
  <div class="equip-fields"><span class="section-label">EQUIPAMENTO DA ACADEMIA (opcional)</span>
    <div class="field-row name-num" style="margin-top:8px"><label style="flex:2">Nome do equipamento<input class="input" name="equipName" maxlength="50" value="${esc(e?.equipName || '')}"></label><label style="flex:1">Número<input class="input" name="equipNumber" maxlength="10" value="${esc(e?.equipNumber || '')}"></label></div>
    <label style="margin-top:8px">Foto do equipamento<input type="file" id="photo-file" accept="image/*"></label><input type="hidden" name="equipPhoto" value="${esc(e?.equipPhoto || '')}">
    <div class="photo-preview" id="photo-preview">${safeUrl(e?.equipPhoto) ? `<img src="${esc(e.equipPhoto)}" alt="">` : ''}</div><button type="button" class="text-button" data-action="clear-photo">Remover foto</button></div>
  <div class="modal-actions" style="justify-content:space-between"><span>${custom && e ? '<button type="button" class="button outline small" data-action="delete-exercise" data-id="' + esc(id) + '">Excluir</button>' : hasOverride(id) ? '<button type="button" class="button outline small" data-action="reset-exercise" data-id="' + esc(id) + '">Restaurar original</button>' : ''}</span>
  <span style="display:flex;gap:8px"><button type="button" class="button outline" data-action="close-modal">Cancelar</button><button class="button">Salvar</button></span></div></form>`, true);
}

/* ---------- Editor de treino com técnicas ---------- */
function workoutModal(w, opts = {}) {
  draft = w ? JSON.parse(JSON.stringify(w)) : { id: '', name: '', focus: '', items: [{ id: visibleEx()[0].id, sets: 3, reps: 10, rest: 60, tech: 'normal', link: false }] };
  Object.assign(draft, { mode: opts.mode || 'personal', studentId: opts.studentId || null, studentName: opts.studentName || '', onSave: opts.onSave || null, toCatalog: false });
  draft.items = normalizeItems(draft.items);
  openModal(editorHTML(), true);
}
function editorHTML() {
  const groups = groupsInUse();
  const rowGroup = it => it.g || byId(it.id)?.group || groups[0];
  const groupOptions = sel => groups.map(g => `<option ${g === sel ? 'selected' : ''}>${esc(g)}</option>`).join('');
  const options = (g, sel) => {
    const list = visibleEx().filter(e => inGroup(e, g)), cur = byId(sel);
    if (cur && !list.includes(cur)) list.unshift(cur); // mantém selecionado um exercício antigo ou de outro grupo
    return list.map(e => `<option value="${esc(e.id)}" ${e.id === (cur?.id) ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
  };
  const blocks = toBlocks(draft.items);
  const weightsRow = it => (draft.mode === 'personal' ? '' : `<div class="weights-row"><span>Carga por série (kg)</span><div class="weights-inputs">${Array.from({ length: Number(it.sets) || 3 }, (_, n) => `<input class="input" type="number" min="0" step="0.5" inputmode="decimal" data-df="w${n}" aria-label="Carga da série ${n + 1}" placeholder="${n + 1}ª" value="${it.weights?.[n] ? it.weights[n] : ''}">`).join('')}</div></div>`);
  return `${closeBtn}<h2>${draft.mode === 'assign' ? `Treino de ${esc(draft.studentName)}` : draft.mode === 'template' ? 'Modelo do catálogo' : draft.id ? 'Editar treino' : 'Criar meu treino'}</h2><form class="modal-form" id="workout-form">
  <div class="field-row"><label style="flex:2">Nome do treino<input class="input" data-dn="name" required maxlength="50" placeholder="Ex.: Segunda" value="${esc(draft.name)}"></label><label style="flex:2">Foco<input class="input" data-dn="focus" maxlength="60" placeholder="Ex.: Peito" value="${esc(draft.focus)}"></label></div>
  <span class="helper">Marque “ligar ao anterior” para montar bi-set, tri-set ou super-set. Para drop-set, rest-pause ou pirâmide, escolha a técnica do exercício.</span>
  <div class="edit-list">${draft.items.map((it, i) => {
    const b = blocks.find(x => x.includes(i)), isHead = b[0] === i, label = b.length > 1 ? `<span class="tag tech">${isHead ? TECH[it.tech].label : 'ligado'}</span>` : '';
    return `<div class="edit-row ${it.link ? 'linked' : ''}" data-i="${i}"><div class="edit-pick"><label>Grupo muscular<select class="select" data-df="group">${groupOptions(rowGroup(it))}</select></label><label>Exercício<select class="select" data-df="id">${options(rowGroup(it), it.id)}</select></label></div>
    <div class="edit-row-top">${label}<span class="spacer"></span><button type="button" class="icon-button" data-action="ed-up" aria-label="Subir">↑</button><button type="button" class="icon-button" data-action="ed-down" aria-label="Descer">↓</button><button type="button" class="icon-button" data-action="ed-del" aria-label="Remover">✕</button></div>
    <div class="edit-row-grid"><label>Séries<input class="input" type="number" data-df="sets" min="1" max="12" value="${it.sets}" ${it.link ? 'disabled' : ''}></label><label>Reps<input class="input" type="number" data-df="reps" min="1" max="100" value="${it.reps}"></label><label>Descanso (s)<input class="input" type="number" data-df="rest" min="0" max="600" value="${it.rest}"></label>
    <label>Técnica<select class="select" data-df="tech" ${it.link ? 'disabled' : ''}>${Object.entries(TECH).map(([k, t]) => `<option value="${k}" ${it.tech === k ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div>
    ${weightsRow(it)}
    ${i > 0 ? `<label class="checkbox-row"><input type="checkbox" data-df="link" ${it.link ? 'checked' : ''}> Ligar ao exercício anterior (sem descanso entre eles)</label>` : ''}</div>`;
  }).join('')}</div>
  <button type="button" class="button soft small" data-action="ed-add">＋ Adicionar exercício</button>
  ${draft.mode === 'assign' ? `<label class="checkbox-row"><input type="checkbox" data-dn-check="toCatalog" ${draft.toCatalog ? 'checked' : ''}> Salvar também no meu catálogo (para reutilizar com outros alunos)</label>` : ''}
  <div class="modal-actions" style="justify-content:space-between"><span>${draft.id && draft.mode === 'personal' ? `<button type="button" class="button outline small" data-action="delete-workout" data-id="${esc(draft.id)}">Excluir treino</button>` : ''}</span><span style="display:flex;gap:8px"><button type="button" class="button outline" data-action="close-modal">Cancelar</button><button class="button">Salvar treino</button></span></div></form>`;
}
function refreshEditor() { $('#modal').innerHTML = editorHTML(); }

function trophyModal() {
  openModal(`${closeBtn}<h2>Editar troféus</h2><p class="helper">Personalize nome e dias. Em imagem, use um emoji ou cole o link HTTPS da arte do troféu.</p>
  <form id="trophy-form" class="modal-form">${state.trophies.map((t, i) => `<div style="display:grid;grid-template-columns:1fr 72px minmax(90px,1.2fr);gap:7px;align-items:end"><label>Nome<input class="input" name="name-${i}" maxlength="20" value="${esc(t.name)}"></label><label>Dias<input class="input" type="number" min="1" max="365" name="days-${i}" value="${t.days}"></label><label>Imagem<input class="input" name="image-${i}" maxlength="300" value="${esc(t.image)}" placeholder="🥉 ou https://..."></label></div>`).join('')}
  <div class="modal-actions"><button type="button" class="button outline" data-action="close-modal">Cancelar</button><button class="button">Salvar alterações</button></div></form>`);
}
const demoPicker = () => `<span class="section-label">ENTRAR COMO (DEMONSTRAÇÃO)</span><div class="manage-list" style="margin-top:8px">${backend.demoUsers().map(u => `<div class="manage-row"><div class="manage-main"><strong>${esc(u.name)}</strong><small>${u.admin ? 'Administrador · ' : ''}${u.role === 'trainer' ? 'Personal' : 'Aluno'}</small></div><button class="button soft small" data-action="demo-login" data-uid="${esc(u.uid)}">Entrar</button></div>`).join('')}</div><button class="text-button" data-action="demo-reset">Restaurar dados da demonstração</button>`;
function authModal() {
  const p = academy?.active() ? academy.profileInfo() : null;
  let body;
  if (!backend) body = '<p class="helper">Para ativar contas e a gestão da academia, configure o firebase-config.js e publique as regras (firestore.rules). Enquanto isso, este aparelho salva seus dados localmente.</p><div class="modal-actions"><button class="button" data-action="close-modal">Entendi</button></div>';
  else if (currentUser) body = `<div class="profile-card"><strong>${esc(p?.name || currentUser.email)}</strong><small>${esc(p?.role || 'Carregando perfil…')}${p?.trainer ? ` · Personal: ${esc(p.trainer)}` : ''}</small><small>${esc(currentUser.email)}</small></div><div class="modal-actions"><button class="button outline" data-action="close-modal">Fechar</button><button class="button" data-action="signout">Sair da conta</button></div>${backend.kind === 'demo' ? demoPicker() : ''}`;
  else if (backend.kind === 'demo') body = `<p class="helper">Modo demonstração: os dados ficam só neste navegador, sem segurança real. Escolha um perfil para testar.</p>${demoPicker()}`;
  else body = '<p class="helper">Entre para acessar seus treinos em qualquer aparelho. Ao entrar, os dados salvos na conta substituem os deste aparelho.</p><form class="modal-form" id="auth-form"><label>Nome (para criar conta)<input class="input" name="name" maxlength="40" autocomplete="name"></label><label>E-mail<input class="input" type="email" name="email" required autocomplete="email"></label><label>Senha<input class="input" type="password" name="password" required minlength="6" autocomplete="current-password"></label><div class="modal-actions"><button type="button" class="button outline" data-action="close-modal">Agora não</button><button class="button" name="mode" value="login">Entrar</button><button class="button soft" name="mode" value="register">Criar conta</button></div></form>';
  openModal(`${closeBtn}<h2>${currentUser ? 'Sua conta' : 'Entrar'}</h2>${body}`);
}
function registerCardio() {
  const target = cardioTarget(); if (!state.cardioStart) state.cardioStart = localDate();
  openModal(`${closeBtn}<h2>Cardio de hoje</h2><p class="helper">Sua meta progressiva para esta semana é ${target} minutos.</p><form id="cardio-form" class="modal-form"><label>Minutos feitos<input class="input" type="number" name="minutes" min="1" max="300" value="${target}" required></label><div class="modal-actions"><button type="button" class="button outline" data-action="close-modal">Cancelar</button><button class="button">Registrar cardio</button></div></form>`);
}

/* ============================================================
   SESSÃO DE TREINO E CRONÔMETRO
   ============================================================ */
function startWorkout(id) {
  activeWorkout = resolveWorkout(id); activeWorkout.stretchType = guessStretch(activeWorkout); standaloneStretch = false;
  state.activeSession = { workoutId: activeWorkout.id, startedAt: Date.now(), step: 0, values: {}, timerUntil: null, timerRemaining: 0, timerStatus: '' };
  persist(); sessionPhase = 'stretch'; view = 'run'; render();
}
function goStep(delta) {
  const s = state.activeSession; if (!s) return;
  s.step = Math.max(0, (s.step || 0) + delta); persist(); renderCurrent(); window.scrollTo(0, 0);
}
function startTimer(seconds) {
  if (!state.activeSession) return;
  const s = state.activeSession; s.timerUntil = Date.now() + Number(seconds) * 1000; s.timerRemaining = 0; s.timerStatus = '';
  persist(); clearInterval(timerInterval); timerInterval = setInterval(tickTimer, 250); renderCurrent(); tickTimer();
}
function tickTimer() {
  const s = state.activeSession, end = s?.timerUntil;
  if (!end) { clearInterval(timerInterval); return; }
  const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000)), el = $('#timer-display');
  if (el) el.textContent = `${pad(Math.floor(remaining / 60))}:${pad(remaining % 60)}`;
  if (remaining <= 0) { clearInterval(timerInterval); s.timerUntil = null; s.timerRemaining = 0; s.timerStatus = 'done'; persist(); renderCurrent(); timerDone(); }
}
function pauseTimer() {
  const s = state.activeSession; if (!s?.timerUntil) return;
  s.timerRemaining = Math.max(0, Math.ceil((s.timerUntil - Date.now()) / 1000)); s.timerUntil = null; s.timerStatus = 'paused';
  clearInterval(timerInterval); persist(); renderCurrent();
}
function stopTimer() {
  if (!state.activeSession) return;
  clearInterval(timerInterval); Object.assign(state.activeSession, { timerUntil: null, timerRemaining: 0, timerStatus: 'off' });
  persist(); renderCurrent(); toast('Cronômetro desligado.');
}
function timerDone() {
  toast('Descanso finalizado. Bora para a próxima série!'); navigator.vibrate?.([200, 100, 200]);
  try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.12, c.currentTime); o.start(); o.stop(c.currentTime + 0.3); } catch { /* sem áudio */ }
}
function finishSession() {
  const s = state.activeSession; if (!s) return;
  const details = activeWorkout.items.map((it, k) => {
    const sets = [];
    for (let i = 0; i < (Number(it.sets) || 3); i++) { const v = s.values?.[`${k}-${i}`]; if (v?.done) sets.push({ w: Number(v.weight ?? it.weight) || 0, r: Number(v.reps ?? it.reps) || 0 }); }
    return sets.length ? { id: it.id, sets } : null;
  }).filter(Boolean);
  const minutes = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
  state.logs.push({ date: localDate(), minutes, workoutId: s.workoutId, workoutName: activeWorkout.name, details });
  state.activeSession = null; clearInterval(timerInterval); persist(); activeWorkout = null; view = 'inicio'; render(); toast('Treino concluído. Mandou bem! ✳︎');
}

/* ============================================================
   CATÁLOGO (exportar / importar / carregar catalog.json)
   ============================================================ */
function exportCatalog() {
  download('catalog.json', JSON.stringify({ version: 1, gymName: state.settings.gymName, exercises: state.customExercises, overrides: state.overrides, workouts: state.workouts }, null, 2));
  toast('catalog.json gerado. Publique junto do app.');
}
async function importCatalog(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!confirm('Importar o catálogo? Exercícios, edições e treinos serão adicionados aos seus.')) return;
    (data.exercises || []).forEach(e => { if (e.id && !exList().some(x => x.id === e.id)) state.customExercises.push(e); });
    Object.assign(state.overrides, data.overrides || {});
    (data.workouts || []).forEach(w => { if (w.id && !state.workouts.some(x => x.id === w.id)) state.workouts.push(w); });
    if (data.gymName) state.settings.gymName = data.gymName;
    invalidateExercises(); persist(); render(); toast('Catálogo importado!');
  } catch { toast('Arquivo inválido.'); }
}
async function loadCatalog() {
  try {
    const res = await fetch('./catalog.json', { cache: 'no-cache' }); if (!res.ok) return;
    const data = await res.json();
    catalog = { gymName: data.gymName || '', exercises: data.exercises || [], overrides: data.overrides || {}, workouts: data.workouts || [] };
    invalidateExercises(); render();
  } catch { /* sem catálogo da academia: segue só com a base */ }
}

/* ============================================================
   EVENTOS
   ============================================================ */
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-view]');
  if (nav) { view = nav.dataset.view; render(); window.scrollTo(0, 0); return; }
  const b = e.target.closest('[data-action]'); if (!b) return;
  const a = b.dataset.action, id = b.dataset.id;
  if (backend && (a === 'delete-exercise' || a === 'reset-exercise')) { if (confirm('Remover esta edição do catálogo da academia?')) { academy.deleteExercise(id); closeModal(); } return; }
  if (academy?.action(a, b)) return;
  const actions = {
    'demo-login': async () => { await flushRemote(); backend.signInAs(b.dataset.uid); closeModal(); },
    'demo-reset': () => { if (confirm('Restaurar os dados da demonstração?')) { backend.reset(); toast('Demonstração restaurada.'); } },
    start: () => startWorkout(id),
    back: () => { if (standaloneStretch) { standaloneStretch = false; activeWorkout = null; view = stretchReturnView; } else { state.activeSession = null; activeWorkout = null; view = 'treinos'; persist(); } render(); },
    'continue-stretch': () => { if (standaloneStretch) { standaloneStretch = false; activeWorkout = null; view = stretchReturnView; render(); toast('Alongamento concluído!'); } else { sessionPhase = 'workout'; renderCurrent(); } },
    'change-stretch': () => { activeWorkout.stretchType = b.dataset.type; renderCurrent(); },
    stretches: () => { stretchReturnView = view; standaloneStretch = true; view = 'run'; activeWorkout = { name: 'Alongamento', items: [], stretchType: b.dataset.type || 'superiores' }; sessionPhase = 'stretch'; renderCurrent(); },
    'group-filter': () => { exerciseFilter = b.dataset.group; render(); },
    'new-workout': () => workoutModal(),
    'edit-workout': () => { const w = state.workouts.find(x => x.id === id); if (w) workoutModal(w); },
    'delete-workout': () => { if (confirm('Excluir este treino?')) { state.workouts = state.workouts.filter(w => w.id !== id); persist(); closeModal(); render(); toast('Treino excluído.'); } },
    'new-exercise': () => exerciseFormModal(),
    'edit-exercise': () => exerciseFormModal(id),
    'show-ex': () => exerciseDetailModal(id),
    'delete-exercise': () => { if (confirm('Excluir este exercício? Treinos que o usam ficarão com “Exercício removido”.')) { state.customExercises = state.customExercises.filter(x => x.id !== id); delete state.overrides[id]; invalidateExercises(); persist(); closeModal(); render(); toast('Exercício excluído.'); } },
    'reset-exercise': () => { delete state.overrides[id]; invalidateExercises(); persist(); closeModal(); render(); toast('Original restaurado.'); },
    'clear-photo': () => { const f = $('#exercise-form'); if (f) { f.elements.equipPhoto.value = ''; $('#photo-preview').innerHTML = ''; } },
    'export-catalog': exportCatalog,
    'import-catalog': () => $('#catalog-file').click(),
    'ed-add': () => { { const prev = draft.items[draft.items.length - 1], g = prev ? (prev.g || byId(prev.id)?.group) : GROUPS[0]; draft.items.push({ g, id: visibleEx().find(e => inGroup(e, g))?.id || visibleEx()[0].id, sets: 3, reps: 10, rest: 60, tech: 'normal', link: false }); } refreshEditor(); },
    'ed-del': () => { if (draft.items.length > 1) { draft.items.splice(+b.closest('[data-i]').dataset.i, 1); draft.items = normalizeItems(draft.items); refreshEditor(); } else toast('O treino precisa de ao menos um exercício.'); },
    'ed-up': () => { const i = +b.closest('[data-i]').dataset.i; if (i > 0) { [draft.items[i - 1], draft.items[i]] = [draft.items[i], draft.items[i - 1]]; draft.items = normalizeItems(draft.items); refreshEditor(); } },
    'ed-down': () => { const i = +b.closest('[data-i]').dataset.i; if (i < draft.items.length - 1) { [draft.items[i + 1], draft.items[i]] = [draft.items[i], draft.items[i + 1]]; draft.items = normalizeItems(draft.items); refreshEditor(); } },
    'edit-trophies': trophyModal,
    'close-modal': closeModal,
    'start-timer': () => startTimer(b.dataset.seconds || 60),
    'pause-timer': pauseTimer,
    'resume-timer': () => startTimer(state.activeSession?.timerRemaining || 60),
    'stop-timer': stopTimer,
    'next-ex': () => goStep(1),
    'prev-ex': () => goStep(-1),
    'finish-session': finishSession,
    'exit-session': () => { if (confirm('Sair do treino? O progresso desta sessão será descartado.')) { state.activeSession = null; clearInterval(timerInterval); persist(); activeWorkout = null; view = 'treinos'; render(); } },
    cardio: registerCardio,
    signout: signOut
  };
  actions[a]?.();
});
$('#account-button').addEventListener('click', authModal);
$('#account-top').addEventListener('click', authModal);

// Texto e cargas do editor são guardados enquanto a pessoa digita (o redesenho do editor não pode apagá-los)
$('#modal').addEventListener('input', e => {
  const t = e.target; if (!draft) return;
  if (t.dataset.dn) { draft[t.dataset.dn] = t.value; return; }
  const df = t.dataset.df, row = t.closest?.('[data-i]');
  if (row && /^w\d+$/.test(df || '')) { const it = draft.items[+row.dataset.i]; (it.weights ||= [])[+df.slice(1)] = Number(t.value) || 0; }
});
// Edição do treino no modal (usa "change" para não perder o foco ao digitar)
$('#modal').addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.upload && t.files[0]) {
    try { toast('Enviando arquivo…'); const form = $('#exercise-form'), url = await academy.upload(t.dataset.upload, t.files[0], form.elements.id.value); form.elements[t.dataset.upload].value = url; toast('Arquivo enviado. Toque em Salvar.'); }
    catch (err) { toast(err.message === 'demo-upload' ? 'No modo demonstração só imagens de até 250 KB.' : 'Falha no envio. Use um link ou confira o Storage.'); }
    t.value = ''; return;
  }
  if (t.dataset.dnCheck && draft) { draft[t.dataset.dnCheck] = t.checked; return; }
  if (t.id === 'photo-file' && t.files[0]) {
    try { const url = await imageFromFile(t.files[0]); $('#exercise-form').elements.equipPhoto.value = url; $('#photo-preview').innerHTML = `<img src="${url}" alt="">`; }
    catch { toast('Não foi possível ler a imagem.'); }
    return;
  }
  if (!draft) return;
  if (t.dataset.dn) { draft[t.dataset.dn] = t.value; return; }
  const df = t.dataset.df; if (!df) return;
  const i = +t.closest('[data-i]').dataset.i, it = draft.items[i];
  if (/^w\d+$/.test(df)) { (it.weights ||= [])[+df.slice(1)] = Number(t.value) || 0; return; }
  if (df === 'group') { it.g = t.value; it.id = visibleEx().find(e => inGroup(e, t.value))?.id || it.id; refreshEditor(); return; }
  it[df] = t.type === 'checkbox' ? t.checked : ['sets', 'reps', 'rest'].includes(df) ? Math.max(0, Number(t.value) || 0) : t.value;
  if (df === 'link' || df === 'tech' || df === 'sets') { draft.items = normalizeItems(draft.items); refreshEditor(); }
});

function keepFocus(id, value) { render(); const input = $(id); if (input) { input.focus(); input.setSelectionRange(value.length, value.length); } }
$('#view-container').addEventListener('input', e => {
  if (e.target.id === 'exercise-search') { exerciseSearch = e.target.value; keepFocus('#exercise-search', exerciseSearch); return; }
  if (e.target.id === 'manage-search') { manageSearch = e.target.value; keepFocus('#manage-search', manageSearch); return; }
  const f = e.target.dataset.sessionField;
  if (f && state.activeSession) { const [k, set, field] = f.split('-'); const v = (state.activeSession.values[`${k}-${set}`] ??= {}); v[field] = e.target.value; persist(); }
});
$('#view-container').addEventListener('change', e => {
  if (academy?.change(e)) return;
  const t = e.target, sf = t.dataset.sessionField;
  if (sf && activeWorkout?.assigned) { const [k, set, field] = sf.split('-'); if (field === 'weight') academy.weightCommit(activeWorkout, Number(k), Number(set), t.value); }
  if (t.id === 'equipment-filter') { equipmentFilter = t.value; render(); }
  if (t.id === 'level-filter') { levelFilter = t.value; render(); }
  if (t.id === 'manage-nogif') { manageNoGif = t.checked; render(); }
  if (t.id === 'auto-rest') { state.settings.autoRest = t.checked; persist(); }
  if (t.id === 'catalog-file' && t.files[0]) { importCatalog(t.files[0]); t.value = ''; }
  const key = t.dataset.sessionCheck;
  if (key && state.activeSession) {
    (state.activeSession.values[key] ??= {}).done = t.checked; persist();
    const k = Number(key.split('-')[0]), block = toBlocks(activeWorkout.items).find(b => b.includes(k));
    if (t.checked && state.settings.autoRest && block && block[block.length - 1] === k) startTimer(activeWorkout.items[k].rest ?? 60);
  }
});
// No notebook, a roda do mouse rola a lista de grupos musculares na horizontal
$('#view-container').addEventListener('wheel', e => {
  const row = e.target.closest('.chip-row');
  if (!row || row.scrollWidth <= row.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  row.scrollLeft += e.deltaY; e.preventDefault();
}, { passive: false });
// GIF que não carregar vira aviso amigável (bloqueio do site de origem, link quebrado ou sem internet)
document.addEventListener('error', e => {
  const img = e.target;
  if (img.tagName === 'IMG' && img.closest('.gif-box')) img.closest('.gif-box').innerHTML = '<div class="gif-empty">Não foi possível carregar o GIF.<br><small>Confira o link na aba Gestão ou a conexão.</small></div>';
}, true);

document.addEventListener('submit', async e => {
  const f = e.target, fid = f.getAttribute?.('id'), ids = ['weekly-goal-form', 'workout-form', 'exercise-form', 'trophy-form', 'auth-form', 'cardio-form', 'gym-form', 'ac-gym-form', 'ac-assign-form'];
  if (!ids.includes(fid)) return;
  e.preventDefault(); if (academy && await academy.submit(fid, f)) return; const d = new FormData(f);
  if (fid === 'weekly-goal-form') { state.weeklyGoal = Math.max(1, Math.min(14, Number(d.get('goal')) || 4)); persist(); render(); toast('Meta semanal atualizada!'); }
  if (fid === 'gym-form') { state.settings.gymName = String(d.get('gymName') || '').trim(); persist(); render(); toast('Nome salvo!'); }
  if (fid === 'workout-form') {
    const items = normalizeItems(draft.items).map(({ g, ...rest }) => rest);
    if (!items.length) { toast('Escolha ao menos um exercício.'); return; }
    if (draft.onSave) { const cb = draft.onSave, tc = draft.toCatalog, w = { name: draft.name.trim() || 'Treino', focus: draft.focus.trim(), minutes: workoutMinutes(items), items }; closeModal(); await cb(w, { toCatalog: tc }); return; }
    const id = draft.id || `custom-${crypto.randomUUID()}`;
    const workout = { id, name: draft.name.trim() || 'Meu treino', focus: draft.focus.trim() || 'Treino personalizado', minutes: workoutMinutes(items), icon: '✳︎', items };
    const index = state.workouts.findIndex(x => x.id === id);
    if (index < 0) state.workouts.push(workout); else state.workouts[index] = workout;
    persist(); closeModal(); view = 'treinos'; render(); toast('Treino salvo!');
  }
  if (fid === 'exercise-form') {
    const id = d.get('id'), tool = String(d.get('tool') || 'Peso corporal').trim();
    const data = { name: d.get('name').trim(), group: d.get('group').trim(), tool, equipment: tool === 'Peso corporal' ? 'Sem equipamento' : 'Equipamento', level: d.get('level'), detail: d.get('detail').trim() || 'Exercício adicionado por você.', tips: d.get('tips').trim(), muscles: d.get('muscles').trim(), gif: safeUrl(d.get('gif').trim()), equipName: d.get('equipName').trim(), equipNumber: d.get('equipNumber').trim(), equipPhoto: safeUrl(d.get('equipPhoto')), photo: safeUrl(String(d.get('photo') || '').trim()), video: safeUrl(String(d.get('video') || '').trim()) };
    if ((String(d.get('video') || '').trim() && !data.video) || (String(d.get('photo') || '').trim() && !data.photo)) { toast('Os links de vídeo e foto precisam começar com https://'); return; }
    if (d.get('gif').trim() && !data.gif) { toast('O link do GIF precisa começar com https://'); return; }
    if (backend) { if (!academy.isAdmin()) { toast('Somente o administrador edita exercícios.'); return; } await academy.saveExercise(id || null, data); invalidateExercises(); closeModal(); render(); return; }
    if (!id) state.customExercises.push({ id: `custom-${crypto.randomUUID()}`, ...data });
    else if (isCustom(id)) state.customExercises = state.customExercises.map(x => x.id === id ? { id, ...data } : x);
    else state.overrides[id] = data;
    invalidateExercises(); persist(); closeModal(); render(); toast('Exercício salvo!');
  }
  if (fid === 'trophy-form') { state.trophies = state.trophies.map((t, i) => ({ ...t, name: d.get(`name-${i}`) || t.name, days: Math.max(1, Number(d.get(`days-${i}`)) || t.days), image: d.get(`image-${i}`) || t.image })).sort((a, b) => a.days - b.days); persist(); closeModal(); render(); toast('Troféus atualizados!'); }
  if (fid === 'auth-form') {
    const mode = e.submitter?.value === 'register' ? 'register' : 'login';
    try { if (mode === 'register') { pendingName = String(d.get('name') || '').trim(); await backend.register(d.get('email'), d.get('password')); } else await backend.signIn(d.get('email'), d.get('password')); closeModal(); }
    catch (err) { toast(authError(err.code)); }
  }
  if (fid === 'cardio-form') { const minutes = Number(d.get('minutes')); state.cardioLogs.push({ date: localDate(), minutes }); if (!state.cardioStart) state.cardioStart = localDate(); persist(); closeModal(); render(); toast(minutes >= cardioTarget() ? 'Cardio registrado. Meta cumprida!' : 'Cardio registrado. Cada minuto conta!'); }
});

/* ============================================================
   FIREBASE (opcional)
   ============================================================ */
function authError(code) { return ({ 'auth/email-already-in-use': 'Este e-mail já tem uma conta.', 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.', 'auth/invalid-email': 'Confira o formato do e-mail.' })[code] || 'Não foi possível entrar. Confira sua conexão e configuração Firebase.'; }
async function signOut() { await flushRemote(); await backend?.signOut(); closeModal(); toast('Você saiu da conta.'); }
function wipeLocal() { state = emptyState(); localStorage.removeItem(STORAGE_KEY); activeWorkout = null; state.activeSession = null; view = 'inicio'; clearInterval(timerInterval); invalidateExercises(); }
async function setupBackend() {
  try { backend = await createBackend(); } catch (err) { console.warn(err); backend = null; }
  if (!backend) { setSync('Salvo neste aparelho'); render(); return; }
  setSync(backend.kind === 'demo' ? 'Modo demonstração' : 'Salvo neste aparelho'); render();
  backend.onAuth(async user => {
    if (user?.uid === currentUser?.uid) return;
    if (!user) { currentUser = null; academy.stop(); wipeLocal(); setSync(backend.kind === 'demo' ? 'Modo demonstração' : 'Salvo neste aparelho'); render(); return; }
    if (currentUser) { academy.stop(); wipeLocal(); }
    currentUser = user; setSync('Sincronizando…');
    try {
      const remote = await backend.get(statePath());
      if (remote) state = normalizeState(remote); else await backend.set(statePath(), state);
      invalidateExercises(); localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      await academy.start(backend, user, pendingName); pendingName = '';
      setSync(backend.kind === 'demo' ? 'Demonstração · sincronizado' : 'Sincronizado');
    } catch (err) { console.warn(err); setSync('Erro ao sincronizar (confira as regras do Firestore)'); }
    restoreSession(); render();
  });
}

/* ============================================================
   INICIALIZAÇÃO
   ============================================================ */
function onAcademyChange() {
  invalidateExercises(); restoreSession(); header();
  if (view === 'run') { updatePendingMarks(); return; }
  const a = document.activeElement;
  if (a && $('#view-container').contains(a) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(a.tagName)) return; // não atrapalha quem está digitando
  render();
}
function restoreSession() {
  const ses = state.activeSession; if (!ses || activeWorkout) return;
  if (!allWorkouts().some(w => w.id === ses.workoutId)) { if (!backend) { state.activeSession = null; persist(); } return; }
  activeWorkout = resolveWorkout(ses.workoutId); activeWorkout.stretchType = guessStretch(activeWorkout);
  view = 'run'; sessionPhase = 'workout'; render();
  if (ses.timerUntil) { timerInterval = setInterval(tickTimer, 250); tickTimer(); }
}
academy = createAcademy({ esc, safeUrl, toast, openModal, closeModal, closeBtn, exName, visibleEx, groupsInUse, workoutModal, workoutCard, workoutMinutes, normalizeItems, onChange: onAcademyChange });
render(); loadCatalog(); setupBackend();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
restoreSession();
