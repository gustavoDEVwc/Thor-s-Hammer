// Modo academia: perfis (administrador, personal e aluno), treinos atribuídos,
// catálogo do personal, solicitações de carga e catálogo compartilhado de exercícios.
import { newId } from './backend.js';

export function createAcademy(ctx) {
  const { esc, safeUrl, toast } = ctx;
  let bk = null, me = null, profile = null, isAdmin = false, trainerProfile = null;
  let tab = '', openStudent = null, exGroup = 'Todos', exNoMedia = false;
  let stopAll = [], stopRole = [], seenReq = null, prevStatus = {};
  const reqIndex = {};
  const data = { users: [], workouts: [], templates: [], requests: [], exercises: [], gym: {}, logs: {} };

  const emit = () => ctx.onChange();
  const active = () => Boolean(bk && me && profile);
  const isTrainer = () => profile?.role === 'trainer';
  const isStudent = () => !isTrainer();
  const students = () => data.users.filter(u => u.trainerId === me?.uid && u.role === 'student');
  const trainers = () => data.users.filter(u => u.role === 'trainer');
  const nameOf = uid => data.users.find(u => u.id === uid)?.name || 'Aluno';
  const fmt = n => String(Number(n) || 0).replace('.', ',');
  const ago = ts => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`; };
  const guard = fn => async (...a) => { try { return await fn(...a); } catch (err) { console.warn(err); toast(err?.code === 'permission-denied' ? 'Sem permissão para esta ação.' : 'Não foi possível concluir. Tente novamente.'); } };

  /* ---------- ciclo de vida ---------- */
  function stop() {
    [...stopAll, ...stopRole].forEach(u => u?.()); stopAll = []; stopRole = [];
    bk = me = profile = trainerProfile = null; isAdmin = false; seenReq = null; prevStatus = {}; Object.keys(reqIndex).forEach(k => delete reqIndex[k]);
    Object.assign(data, { users: [], workouts: [], templates: [], requests: [], exercises: [], gym: {}, logs: {} });
    openStudent = null; tab = '';
  }

  async function start(backend, user, nameHint) {
    stop(); bk = backend; me = user;
    let p = await bk.get(`users/${me.uid}`);
    if (!p) { p = { name: nameHint || me.email.split('@')[0], email: me.email, role: 'student', trainerId: null, createdAt: Date.now() }; await bk.set(`users/${me.uid}`, p); }
    profile = p;
    try { isAdmin = Boolean(await bk.get(`admins/${me.uid}`)); } catch { isAdmin = false; }
    stopAll.push(bk.watchDoc(`users/${me.uid}`, np => {
      if (!np) return;
      const changed = !profile || np.role !== profile.role || np.trainerId !== profile.trainerId;
      profile = np; if (changed) subscribeByRole(); emit();
    }));
    subscribeByRole(); emit();
  }

  function watch(coll, filters, key, after) {
    stopRole.push(bk.watch(coll, filters, rows => { data[key] = rows; after?.(rows); emit(); }, err => console.warn('Sem acesso a', coll, err?.code || err)));
  }
  function subscribeByRole() {
    stopRole.forEach(u => u?.()); stopRole = [];
    Object.assign(data, { users: [], workouts: [], templates: [], requests: [] }); seenReq = null; prevStatus = {};
    trainerProfile = null;
    if (profile.trainerId) bk.get(`users/${profile.trainerId}`).then(t => { trainerProfile = t; emit(); }).catch(() => {});
    watch('exercises', [], 'exercises');
    watch('gym', [], 'gymDocs', rows => { data.gym = rows.find(r => r.id === 'settings') || {}; });
    if (isAdmin) watch('users', [], 'users');
    if (isTrainer()) {
      if (!isAdmin) watch('users', [['trainerId', '==', me.uid]], 'users');
      watch('workouts', [['trainerId', '==', me.uid]], 'workouts');
      watch('templates', [['trainerId', '==', me.uid]], 'templates');
      watch('weightRequests', [['trainerId', '==', me.uid], ['status', '==', 'pending']], 'requests', notifyTrainer);
    } else {
      watch('workouts', [['studentId', '==', me.uid]], 'workouts');
      watch('weightRequests', [['studentId', '==', me.uid]], 'requests', trackMine);
    }
    tab = '';
  }

  /* ---------- notificações (dentro do app) ---------- */
  function notifyTrainer(rows) {
    const ids = new Set(rows.map(r => r.id));
    if (seenReq) rows.filter(r => !seenReq.has(r.id)).forEach(r => toast(`${r.studentName || 'Aluno'} alterou a carga de ${r.exerciseName}.`));
    seenReq = ids;
    try { (rows.length ? navigator.setAppBadge?.(rows.length) : navigator.clearAppBadge?.())?.catch?.(() => {}); } catch { /* sem suporte */ }
  }
  function trackMine(rows) {
    Object.keys(reqIndex).forEach(k => delete reqIndex[k]);
    rows.forEach(r => {
      if (r.status === 'pending') reqIndex[`${r.workoutId}|${r.itemIndex}|${r.setIndex}`] = r.id;
      if (prevStatus[r.id] === 'pending' && r.status === 'approved') toast(`Seu personal aprovou a carga de ${r.exerciseName}: ${fmt(r.newWeight)} kg.`);
      if (prevStatus[r.id] === 'pending' && r.status === 'rejected') toast(`Seu personal manteve a carga de ${r.exerciseName}.`);
    });
    prevStatus = Object.fromEntries(rows.map(r => [r.id, r.status]));
  }
  const pendingCount = () => (isTrainer() ? data.requests.length : data.requests.filter(r => r.status === 'pending').length);

  /* ---------- informações para o app ---------- */
  const role = () => (isAdmin ? 'admin' : isTrainer() ? 'trainer' : 'student');
  const roleLabel = () => (isAdmin ? (isTrainer() ? 'Administrador e personal' : 'Administrador') : isTrainer() ? 'Personal' : 'Aluno');
  const tabInfo = () => ({ visible: active() && (isAdmin || isTrainer()), label: 'Academia', badge: isTrainer() ? data.requests.length : 0 });
  const assigned = () => (active() && isStudent() ? data.workouts : []);
  const exercises = () => data.exercises;
  const gymName = () => data.gym?.gymName || '';
  const profileInfo = () => ({ name: profile?.name || '', role: roleLabel(), trainer: trainerProfile?.name || '', email: me?.email || '' });
  const pendingFor = (workoutId, k, i) => data.requests.find(r => r.status === 'pending' && r.workoutId === workoutId && r.itemIndex === k && r.setIndex === i) || null;

  /* ---------- alteração de carga pelo aluno ---------- */
  const weightCommit = guard(async (w, k, i, value) => {
    if (!active() || !profile.trainerId) return;
    const it = w.items[k], key = `${w.id}|${k}|${i}`, existingId = reqIndex[key];
    const presc = Number(it.weights?.[i] ?? it.weight ?? 0), nv = value === '' ? presc : Number(value);
    if (!Number.isFinite(nv) || nv < 0) return;
    if (nv === presc) { if (existingId) { delete reqIndex[key]; await bk.remove(`weightRequests/${existingId}`); toast('Alteração de carga cancelada.'); } return; }
    if (existingId) await bk.update(`weightRequests/${existingId}`, { newWeight: nv });
    else {
      const id = newId(); reqIndex[key] = id;
      await bk.set(`weightRequests/${id}`, { studentId: me.uid, studentName: profile.name, trainerId: profile.trainerId, workoutId: w.id, workoutName: w.name, itemIndex: k, setIndex: i, exerciseId: it.id, exerciseName: ctx.exName(it), oldWeight: presc, newWeight: nv, status: 'pending', createdAt: Date.now() });
    }
    toast('Carga enviada ao seu personal para aprovação.');
  });

  const approve = guard(async id => {
    const req = data.requests.find(r => r.id === id); if (!req) return;
    const wk = data.workouts.find(w => w.id === req.workoutId), it = wk?.items?.[req.itemIndex], now = Date.now();
    if (!wk || !it || it.id !== req.exerciseId) { await bk.update(`weightRequests/${id}`, { status: 'rejected', resolvedAt: now }); toast('O treino mudou desde a solicitação. Ela foi descartada.'); return; }
    const items = JSON.parse(JSON.stringify(wk.items)), target = items[req.itemIndex], sets = Number(target.sets) || 3;
    const weights = Array.from({ length: sets }, (_, s) => Number(target.weights?.[s] ?? target.weight ?? 0));
    weights[req.setIndex] = Number(req.newWeight); target.weights = weights;
    await bk.batch([{ type: 'update', path: `workouts/${wk.id}`, data: { items, updatedAt: now } }, { type: 'update', path: `weightRequests/${id}`, data: { status: 'approved', resolvedAt: now } }]);
    toast(`Carga aprovada: ${req.exerciseName} ${fmt(req.newWeight)} kg.`);
  });
  const reject = guard(async id => { await bk.update(`weightRequests/${id}`, { status: 'rejected', resolvedAt: Date.now() }); toast('Alteração recusada.'); });

  /* ---------- treinos do personal ---------- */
  const workoutDoc = (w, extra) => ({ name: w.name, focus: w.focus, icon: '★', minutes: w.minutes, items: JSON.parse(JSON.stringify(w.items)), ...extra });
  const saveAssigned = guard(async (studentId, w, existingId, toCatalog) => {
    const id = existingId || newId(), prev = data.workouts.find(x => x.id === id), now = Date.now();
    const ops = [{ type: 'set', path: `workouts/${id}`, data: workoutDoc(w, { studentId, trainerId: me.uid, createdAt: prev?.createdAt || now, updatedAt: now }) }];
    if (toCatalog) ops.push({ type: 'set', path: `templates/${newId()}`, data: workoutDoc(w, { trainerId: me.uid, createdAt: now }) });
    await bk.batch(ops); toast(toCatalog ? 'Treino salvo para o aluno e no seu catálogo.' : 'Treino salvo para o aluno.');
  });
  const saveTemplate = guard(async (w, existingId) => {
    const id = existingId || newId(), prev = data.templates.find(x => x.id === id);
    await bk.set(`templates/${id}`, workoutDoc(w, { trainerId: me.uid, createdAt: prev?.createdAt || Date.now(), updatedAt: Date.now() })); toast('Modelo salvo no catálogo.');
  });
  const copyToStudent = guard(async (tpl, studentId) => {
    const now = Date.now();
    await bk.set(`workouts/${newId()}`, workoutDoc(tpl, { studentId, trainerId: me.uid, templateId: tpl.id, createdAt: now, updatedAt: now }));
    toast(`Treino atribuído a ${nameOf(studentId)}.`);
  });

  /* ---------- administração ---------- */
  const assignTrainer = guard(async (uid, trainerId) => {
    const t = trainerId || null, ops = [];
    await bk.update(`users/${uid}`, { trainerId: t });
    (await bk.list('workouts', [['studentId', '==', uid]])).forEach(w => ops.push({ type: 'update', path: `workouts/${w.id}`, data: { trainerId: t } }));
    (await bk.list('weightRequests', [['studentId', '==', uid], ['status', '==', 'pending']])).forEach(r => ops.push(t ? { type: 'update', path: `weightRequests/${r.id}`, data: { trainerId: t } } : { type: 'delete', path: `weightRequests/${r.id}` }));
    if (ops.length) await bk.batch(ops);
    toast(t ? `${nameOf(uid)} agora é aluno(a) de ${nameOf(t)}.` : `${nameOf(uid)} ficou sem personal.`);
  });
  const setRole = guard(async (uid, newRole) => {
    const own = data.users.filter(u => u.trainerId === uid).length;
    if (newRole !== 'trainer' && own && !confirm(`${nameOf(uid)} tem ${own} aluno(s). Eles ficarão sem personal. Continuar?`)) { emit(); return; }
    if (newRole !== 'trainer') for (const u of data.users.filter(x => x.trainerId === uid)) await assignTrainer(u.id, null);
    await bk.update(`users/${uid}`, { role: newRole, ...(newRole === 'trainer' ? { trainerId: null } : {}) });
    toast('Perfil atualizado.');
  });
  const saveExercise = guard(async (id, fields) => {
    const prev = id ? data.exercises.find(e => e.id === id) : null, newOne = !id;
    const docId = id || `custom-${newId()}`;
    await bk.set(`exercises/${docId}`, { ...fields, custom: newOne ? true : Boolean(prev?.custom), updatedAt: Date.now() });
    toast('Exercício salvo para toda a academia.');
  });
  const deleteExercise = guard(async id => { await bk.remove(`exercises/${id}`); toast('Exercício removido do catálogo da academia.'); });
  const upload = (kind, file, exId) => bk.upload(`exercises/${exId || 'novo'}/${kind}-${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`, file);
  const loadLogs = async uid => { try { const st = await bk.get(`users/${uid}/data/state`); data.logs[uid] = (st?.logs || []).slice(-5).reverse(); } catch { data.logs[uid] = []; } emit(); };

  /* ---------- telas ---------- */
  const tabs = () => [
    ...(isTrainer() ? [['alunos', 'Meus alunos'], ['solicitacoes', `Solicitações${data.requests.length ? ` (${data.requests.length})` : ''}`], ['catalogo', 'Meu catálogo']] : []),
    ...(isAdmin ? [['equipe', 'Equipe e alunos'], ['exercicios', 'Exercícios e mídia'], ['academia', 'Academia']] : [])
  ];
  function render() {
    if (!active()) return '<div class="empty-state">Carregando seu perfil…</div>';
    const ts = tabs(); if (!ts.some(t => t[0] === tab)) tab = ts[0]?.[0] || '';
    const views = { alunos: viewStudents, solicitacoes: viewRequests, catalogo: viewTemplates, equipe: viewTeam, exercicios: viewExercises, academia: viewGym };
    return `<div class="section-heading"><div><h2>Academia</h2><p>${esc(profile.name)} · ${roleLabel()}</p></div></div>
    <div class="chip-row">${ts.map(([k, l]) => `<button class="group-chip ${tab === k ? 'active' : ''}" data-action="ac-tab" data-tab="${k}">${esc(l)}</button>`).join('')}</div>${(views[tab] || (() => ''))()}`;
  }

  function viewStudents() {
    if (openStudent) return viewStudentDetail();
    const list = students();
    return `<p class="helper" style="margin-bottom:12px">Alunos que o administrador atribuiu a você.</p><div class="manage-list">${list.map(u => {
      const n = data.workouts.filter(w => w.studentId === u.id).length, p = data.requests.filter(r => r.studentId === u.id).length;
      return `<div class="manage-row"><div class="manage-main"><strong>${esc(u.name)}</strong><small>${n} treino(s)${p ? ` · ${p} alteração(ões) de carga pendente(s)` : ''}</small></div><button class="button soft small" data-action="ac-open-student" data-id="${esc(u.id)}">Abrir</button></div>`;
    }).join('') || '<div class="empty-state">Nenhum aluno atribuído a você ainda. O administrador faz a distribuição em Academia → Equipe e alunos.</div>'}</div>`;
  }
  function viewStudentDetail() {
    const st = data.users.find(u => u.id === openStudent); if (!st) { openStudent = null; return viewStudents(); }
    const ws = data.workouts.filter(w => w.studentId === st.id), logs = data.logs[st.id];
    return `<div class="run-header"><button class="button outline small" data-action="ac-close-student">← Alunos</button><div><span class="section-label">ALUNO</span><h2>${esc(st.name)}</h2></div></div>
    <div class="toolbar"><button class="button" data-action="ac-new-workout">＋ Novo treino</button><button class="button soft" data-action="ac-from-template">Carregar do catálogo</button></div>
    <div class="workout-grid">${ws.map(w => `<article class="workout-card"><div class="panel-head" style="margin:0"><span class="card-symbol">${esc(w.icon || '★')}</span><span class="level-chip">${w.items.length} exercícios</span></div><h3>${esc(w.name)}</h3><p>${esc(w.focus || '')}<br>${ctx.workoutMinutes(ctx.normalizeItems(w.items))} min</p>
      <div class="card-bottom" style="flex-wrap:wrap;gap:6px"><button class="button soft small" data-action="ac-edit-workout" data-id="${esc(w.id)}">Editar</button><button class="button outline small" data-action="ac-save-template" data-id="${esc(w.id)}">Salvar no catálogo</button><button class="button outline small" data-action="ac-del-workout" data-id="${esc(w.id)}">Excluir</button></div></article>`).join('') || '<div class="empty-state">Nenhum treino atribuído a este aluno ainda.</div>'}</div>
    <div class="panel" style="margin-top:18px"><div class="panel-head"><h3>Últimos treinos feitos</h3></div>${logs ? (logs.map(l => `<div class="workout-row"><div class="workout-icon">✓</div><div><strong>${esc(l.workoutName || 'Treino')}</strong><small>${esc(l.date)} · ${l.minutes || 0} min</small></div></div>`).join('') || '<p class="helper">Ainda sem treinos registrados.</p>') : '<p class="helper">Carregando…</p>'}</div>`;
  }
  function viewRequests() {
    const list = [...data.requests].sort((a, b) => b.createdAt - a.createdAt);
    return `<p class="helper" style="margin-bottom:12px">O aluno só altera a carga depois que você confirmar. Enquanto isso, o treino continua com a carga que você prescreveu.</p><div class="manage-list">${list.map(r => `<div class="manage-row req-row"><div class="manage-main"><strong>${esc(r.studentName || nameOf(r.studentId))} · ${esc(r.exerciseName)}</strong><small>${esc(r.workoutName || 'Treino')} · série ${r.setIndex + 1}: ${fmt(r.oldWeight)} → <b>${fmt(r.newWeight)} kg</b> · ${ago(r.createdAt)}</small></div>
      <button class="button small" data-action="ac-approve" data-id="${esc(r.id)}">Aprovar</button><button class="button outline small" data-action="ac-reject" data-id="${esc(r.id)}">Recusar</button></div>`).join('') || '<div class="empty-state">Nenhuma alteração de carga aguardando você.</div>'}</div>`;
  }
  function viewTemplates() {
    return `<div class="section-heading"><div><h2>Meu catálogo de treinos</h2><p>Modelos seus, reutilizáveis em qualquer aluno.</p></div><button class="button" data-action="ac-new-template">＋ Novo modelo</button></div>
    <div class="workout-grid">${data.templates.map(t => `<article class="workout-card"><div class="panel-head" style="margin:0"><span class="card-symbol">${esc(t.icon || '★')}</span><span class="level-chip">${t.items.length} exercícios</span></div><h3>${esc(t.name)}</h3><p>${esc(t.focus || '')}</p>
      <div class="card-bottom" style="flex-wrap:wrap;gap:6px"><button class="button soft small" data-action="ac-assign-template" data-id="${esc(t.id)}">Atribuir a aluno</button><button class="button outline small" data-action="ac-edit-template" data-id="${esc(t.id)}">Editar</button><button class="button outline small" data-action="ac-del-template" data-id="${esc(t.id)}">Excluir</button></div></article>`).join('') || '<div class="empty-state">Nenhum modelo ainda. Crie um aqui ou use “Salvar no catálogo” em um treino de aluno.</div>'}</div>`;
  }
  function viewTeam() {
    const tr = trainers(), sts = data.users.filter(u => u.role === 'student'), none = sts.filter(u => !u.trainerId).length;
    const opts = (sel) => `<option value="">— sem personal —</option>${tr.map(t => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}`;
    return `<div class="stat-row" style="margin-bottom:16px"><div class="stat-card"><div class="number">${tr.length}</div><small>personais</small></div><div class="stat-card"><div class="number">${sts.length}</div><small>alunos</small></div><div class="stat-card"><div class="number">${none}</div><small>sem personal</small></div></div>
    <p class="helper" style="margin-bottom:12px">Quem cria conta no app entra como aluno. Aqui você define quem é personal e distribui os alunos. Só o administrador faz a atribuição.</p>
    <div class="manage-list">${[...data.users].sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'trainer' ? -1 : 1)).map(u => `<div class="manage-row"><div class="manage-main"><strong>${esc(u.name)}</strong><small>${esc(u.email || '')}</small></div>
      <select class="select" data-ac="role" data-uid="${esc(u.id)}" aria-label="Perfil"><option value="student" ${u.role === 'student' ? 'selected' : ''}>Aluno</option><option value="trainer" ${u.role === 'trainer' ? 'selected' : ''}>Personal</option></select>
      ${u.role === 'student' ? `<select class="select" data-ac="trainer" data-uid="${esc(u.id)}" aria-label="Personal responsável">${opts(u.trainerId)}</select>` : ''}</div>`).join('') || '<div class="empty-state">Nenhum usuário cadastrado ainda.</div>'}</div>`;
  }
  function viewExercises() {
    const hasMedia = e => safeUrl(e.gif) || safeUrl(e.video) || safeUrl(e.photo);
    const list = ctx.visibleEx().filter(e => (exGroup === 'Todos' || e.group === exGroup) && (!exNoMedia || !hasMedia(e)));
    const withMedia = ctx.visibleEx().filter(hasMedia).length;
    return `<div class="section-heading"><div><h2>Exercícios e mídia</h2><p>Só o administrador cadastra fotos, vídeos e GIFs. Todos os alunos veem o mesmo catálogo.</p></div><button class="button" data-action="new-exercise">＋ Novo exercício</button></div>
    <div class="stat-row" style="margin-bottom:12px"><div class="stat-card"><div class="number">${ctx.visibleEx().length}</div><small>exercícios</small></div><div class="stat-card"><div class="number">${withMedia}</div><small>com mídia</small></div><div class="stat-card"><div class="number">${ctx.visibleEx().length - withMedia}</div><small>sem mídia</small></div></div>
    <div class="toolbar"><select class="select" data-ac="exgroup">${['Todos', ...ctx.groupsInUse()].map(g => `<option ${g === exGroup ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select><label class="checkbox-row"><input type="checkbox" data-ac="nomedia" ${exNoMedia ? 'checked' : ''}> Só sem mídia</label></div>
    <div class="manage-list">${list.map(e => `<div class="manage-row"><div class="manage-main"><strong>${esc(e.name)}</strong><small>${esc(e.group)} · ${esc(e.tool || '')}</small></div><span class="tag ${safeUrl(e.gif) ? '' : 'orange'}">GIF</span><span class="tag ${safeUrl(e.video) ? '' : 'orange'}">VÍDEO</span><span class="tag ${safeUrl(e.photo) ? '' : 'orange'}">FOTO</span><button class="button outline small" data-action="edit-exercise" data-id="${esc(e.id)}">Editar</button></div>`).join('') || '<div class="empty-state">Nada encontrado.</div>'}</div>`;
  }
  function viewGym() {
    return `<article class="panel"><div class="panel-head"><h3>Identidade da academia</h3></div><form id="ac-gym-form" class="modal-form"><label>Nome exibido no app para todos<input class="input" name="gymName" maxlength="40" value="${esc(gymName())}" placeholder="Ex.: Academia Força Total"></label><button class="button small">Salvar nome</button></form></article>
    <article class="panel" style="margin-top:14px"><div class="panel-head"><h3>Seu acesso</h3></div><p class="helper">Você é <strong>${roleLabel()}</strong>. O perfil de administrador é definido no Firebase (coleção <code>admins</code>) e não pode ser concedido pelo app.</p></article>`;
  }

  /* seção exibida ao aluno na aba Treinos */
  function studentSection() {
    if (!active() || !isStudent()) return '';
    const pend = pendingCount(), who = trainerProfile?.name;
    const head = profile.trainerId ? `<span class="section-label">TREINOS DO SEU PERSONAL${who ? ` · ${esc(who).toUpperCase()}` : ''}</span>` : '';
    const cards = data.workouts.map(w => ctx.workoutCard(w, false, { label: 'DO PERSONAL', chip: 'Só as cargas' })).join('');
    const body = profile.trainerId ? (cards || '<div class="empty-state">Seu personal ainda não montou um treino para você.</div>')
      : '<div class="empty-state">Você ainda não tem um personal atribuído. Fale com a recepção para ele ser definido.</div>';
    return `${head}<div class="workout-grid" style="margin:13px 0 ${pend ? 8 : 25}px">${body}</div>${pend ? `<p class="helper" style="margin-bottom:25px">⏳ ${pend} alteração(ões) de carga aguardando aprovação do personal.</p>` : ''}`;
  }

  /* ---------- eventos ---------- */
  function editorFor(w, mode, studentId, onSave) {
    ctx.workoutModal(w, { mode, studentId, studentName: studentId ? nameOf(studentId) : '', onSave });
  }
  function action(a, b) {
    const id = b.dataset.id;
    const map = {
      'ac-tab': () => { tab = b.dataset.tab; openStudent = null; emit(); },
      'ac-open-student': () => { openStudent = id; loadLogs(id); emit(); },
      'ac-close-student': () => { openStudent = null; emit(); },
      'ac-new-workout': () => editorFor(null, 'assign', openStudent, (w, o) => saveAssigned(openStudent, w, null, o.toCatalog)),
      'ac-edit-workout': () => { const w = data.workouts.find(x => x.id === id); if (w) editorFor(w, 'assign', w.studentId, (nw, o) => saveAssigned(w.studentId, nw, w.id, o.toCatalog)); },
      'ac-del-workout': () => { if (confirm('Excluir este treino do aluno?')) guard(() => bk.remove(`workouts/${id}`))().then(() => toast('Treino excluído.')); },
      'ac-save-template': () => { const w = data.workouts.find(x => x.id === id); if (w) saveTemplate(w, null); },
      'ac-from-template': () => ctx.openModal(`${ctx.closeBtn}<h2>Carregar do catálogo</h2><p class="helper">O treino é copiado para ${esc(nameOf(openStudent))}. Depois você pode ajustar séries e cargas.</p><div class="manage-list">${data.templates.map(t => `<div class="manage-row"><div class="manage-main"><strong>${esc(t.name)}</strong><small>${t.items.length} exercícios</small></div><button class="button small" data-action="ac-load-template" data-id="${esc(t.id)}">Carregar</button></div>`).join('') || '<div class="empty-state">Seu catálogo está vazio.</div>'}</div>`),
      'ac-load-template': () => { const t = data.templates.find(x => x.id === id); if (t) { copyToStudent(t, openStudent); ctx.closeModal(); } },
      'ac-new-template': () => editorFor(null, 'template', null, w => saveTemplate(w, null)),
      'ac-edit-template': () => { const t = data.templates.find(x => x.id === id); if (t) editorFor(t, 'template', null, w => saveTemplate(w, t.id)); },
      'ac-del-template': () => { if (confirm('Excluir este modelo do catálogo? Treinos já atribuídos não são afetados.')) guard(() => bk.remove(`templates/${id}`))().then(() => toast('Modelo excluído.')); },
      'ac-assign-template': () => ctx.openModal(`${ctx.closeBtn}<h2>Atribuir a aluno</h2><form id="ac-assign-form" class="modal-form"><input type="hidden" name="tpl" value="${esc(id)}"><label>Aluno<select class="select" name="student" required>${students().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label><div class="modal-actions"><button type="button" class="button outline" data-action="close-modal">Cancelar</button><button class="button">Atribuir</button></div></form>`),
      'ac-approve': () => approve(id),
      'ac-reject': () => reject(id)
    };
    if (!map[a]) return false; map[a](); return true;
  }
  function change(e) {
    const t = e.target, k = t.dataset.ac; if (!k) return false;
    if (k === 'role') setRole(t.dataset.uid, t.value);
    if (k === 'trainer') assignTrainer(t.dataset.uid, t.value);
    if (k === 'exgroup') { exGroup = t.value; emit(); }
    if (k === 'nomedia') { exNoMedia = t.checked; emit(); }
    return true;
  }
  async function submit(id, form) {
    const d = new FormData(form);
    if (id === 'ac-gym-form') { await guard(() => bk.set('gym/settings', { gymName: String(d.get('gymName') || '').trim() }))(); toast('Nome da academia salvo.'); return true; }
    if (id === 'ac-assign-form') { const t = data.templates.find(x => x.id === d.get('tpl')); if (t) { await copyToStudent(t, d.get('student')); ctx.closeModal(); } return true; }
    return false;
  }

  return {
    start, stop, active, role, roleLabel, isAdmin: () => isAdmin, isTrainer, tabInfo, assigned, exercises, gymName, profileInfo,
    pendingFor, pendingCount, weightCommit, saveExercise, deleteExercise, upload, canUpload: () => Boolean(bk?.canUpload),
    hasRemote: id => data.exercises.some(e => e.id === id), isRemoteCustom: id => data.exercises.some(e => e.id === id && e.custom),
    render, studentSection, action, change, submit
  };
}
