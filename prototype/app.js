/* Daily Maromba — protótipo. Estado salvo só no aparelho (localStorage aqui; SQLite no app). */
(function () {
  const KEY = 'daily-maromba-proto-v1';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const DAY = 86400000;
  const dkey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const weekStart = (d) => { const x = startOfDay(d); const wd = (x.getDay() + 6) % 7; return new Date(x - wd * DAY); };
  const fmtTime = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(ss).padStart(2, '0'); };
  const fmtKg = (n) => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
  const fmtBig = (n) => n >= 10000 ? (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' t' : Math.round(n).toLocaleString('pt-BR') + ' kg';
  const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const WDL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const dshort = (d) => { const x = new Date(d); return `${x.getDate()} ${MON[x.getMonth()]}`; };

  const C = window.CATALOG;
  const GN = Object.fromEntries(C.GROUPS.map((g) => [g.id, g.name]));
  const TPL_BY_GROUP = { biceps: 'curl', triceps: 'pushdown', peito: 'pushup', costas: 'row_bent', dorsais: 'pullup', quadriceps: 'squat_air', posterior: 'hinge', gluteos: 'bridge', panturrilha: 'calf_stand', ombros: 'press', antebraco: 'wrist_curl', abdomen: 'crunch' };
  const PK_BY_GROUP = { biceps: 'biceps', triceps: 'triceps', peito: 'chest', costas: 'midback', dorsais: 'lats', quadriceps: 'quads', posterior: 'hams', gluteos: 'glutes', panturrilha: 'calves', ombros: 'delts', antebraco: 'forearm', abdomen: 'abs' };

  // ---------------- estado ----------------
  let S = load();
  function blank() { return { name: '', created: Date.now(), restWeekdays: [0], restDates: [], workouts: [], sessions: [], cardio: [], custom: [], weeklyGoal: 4, notifyHour: 20, lastPush: '', demo: false }; }
  function load() { try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.name) return Object.assign(blank(), r); } catch (e) {} return blank(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  const allEx = () => C.list.concat(S.custom);
  const exById = (id) => allEx().find((e) => e.id === id);
  const art = new Map();
  const svgFor = (ex) => { if (!art.has(ex.id)) art.set(ex.id, Figure.render(ex)); return art.get(ex.id); };

  // ---------------- UI estado ----------------
  const ui = { tab: 'home', overlays: [], cat: { q: '', group: 'todos', loc: 'todos', gear: 'todos' }, timerMode: 'cardio', pickFor: null, sheet: null };
  const live = { session: null, rest: null, cardio: null, restT: null };

  // ---------------- dados de exemplo ----------------
  function seed() {
    const W = (name, items) => ({ id: uid(), name, items: items.map(([exId, sets, reps, kg, rest]) => ({ exId, sets, reps, kg, rest: rest || 90 })) });
    S.workouts = [
      W('Treino A — Peito e tríceps', [['supino-reto-barra', 4, 10, 40], ['supino-inclinado-halteres', 3, 10, 16], ['crossover-polia-alta', 3, 12, 15, 60], ['triceps-pulley-corda', 3, 12, 20, 60], ['triceps-frances-halter', 3, 10, 14, 60]]),
      W('Treino B — Costas e bíceps', [['puxada-frontal-aberta', 4, 10, 45], ['remada-baixa-polia', 3, 10, 40], ['remada-unilateral-halter', 3, 10, 20], ['rosca-direta-barra', 3, 10, 20, 60], ['rosca-martelo', 3, 12, 12, 60]]),
      W('Treino C — Pernas', [['agachamento-livre-barra', 4, 8, 50, 120], ['leg-press-45', 4, 10, 120], ['cadeira-extensora', 3, 12, 35, 60], ['mesa-flexora', 3, 12, 30, 60], ['panturrilha-em-pe-maquina', 4, 15, 40, 45]]),
      W('Calistenia em casa', [['flexao-tradicional', 4, 15, 0, 60], ['barra-fixa-pronada', 4, 6, 0, 90], ['agachamento-livre', 4, 20, 0, 60], ['mergulho-paralelas', 3, 8, 0, 90]]),
    ];
    S.sessions = []; S.cardio = []; S.restWeekdays = [0, 4, 6];
    const today = startOfDay(Date.now());
    const plan = { 1: 0, 3: 1, 5: 2, 2: 3 }; // seg A, qua B, sex C, ter calistenia
    for (let back = 56; back >= 2; back--) {
      const d = new Date(today - back * DAY); const wd = d.getDay();
      if (!(wd in plan)) { if ((wd === 4 || wd === 6) && back % 3 === 0) S.cardio.push({ id: uid(), date: +d + 18.5 * 3600000, type: wd === 4 ? 'Esteira' : 'Bicicleta', sec: (20 + (back % 4) * 5) * 60 }); continue; }
      if (back % 11 === 0) continue; // algumas faltas
      const w = S.workouts[plan[wd]];
      const prog = (56 - back) / 56; // 0..1
      const sets = [];
      for (const it of w.items) {
        const kg = it.kg ? Math.round((it.kg * (0.82 + prog * 0.26)) / 2.5) * 2.5 : 0;
        for (let i = 0; i < it.sets; i++) sets.push({ exId: it.exId, kg, reps: it.kg ? Math.max(6, it.reps - (i > 1 ? 1 : 0)) : Math.round(it.reps * (0.7 + prog * 0.4)), done: true });
      }
      const start = +d + 7 * 3600000 + (back % 3) * 1800000;
      S.sessions.push(mkSession(w, sets, start, (48 + (back % 5) * 6) * 60));
      if (wd === 5 && back % 2 === 0) S.cardio.push({ id: uid(), date: start + 4000000, type: 'Corrida', sec: 18 * 60 });
    }
    S.demo = true;
  }
  function mkSession(w, sets, start, sec) {
    const volume = sets.filter((s) => s.done).reduce((a, s) => a + (s.kg || 0) * (s.reps || 0), 0);
    return { id: uid(), workoutId: w.id, name: w.name, date: start, sec, sets, volume };
  }

  // ---------------- regras de dia ----------------
  const trainedOn = (k) => S.sessions.some((s) => dkey(s.date) === k) || S.cardio.some((c) => dkey(c.date) === k);
  const isRest = (d) => S.restWeekdays.includes(new Date(d).getDay()) || S.restDates.includes(dkey(d));
  function dayState(d) {
    const k = dkey(d), t = startOfDay(Date.now());
    if (trainedOn(k)) return 'done';
    if (isRest(d)) return 'rest';
    if (startOfDay(d) >= t) return 'fut';
    if (startOfDay(d) < startOfDay(S.created) && !S.demo) return 'fut';
    return 'miss';
  }
  function streak() {
    let n = 0; let d = startOfDay(Date.now());
    if (dayState(d) === 'fut') d = new Date(+d - DAY);
    for (let i = 0; i < 400; i++) { const st = dayState(d); if (st === 'done') n++; else if (st !== 'rest') break; d = new Date(+d - DAY); }
    return n;
  }

  // ---------------- notificação "Cadê você?" ----------------
  function checkMissed(force) {
    const y = new Date(startOfDay(Date.now()) - DAY);
    const today = dkey(Date.now());
    if (force || (dayState(y) === 'miss' && S.lastPush !== today)) {
      S.lastPush = today; save();
      showPush('Cadê você?', `${S.name ? S.name + ', o' : 'O'}ntem era dia de treino e você não apareceu. Bora hoje? 💪`);
    }
  }
  function showPush(title, body) {
    const el = document.createElement('div');
    el.className = 'push'; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="app-ico">DM</div><div class="grow"><div class="row spread"><b>${esc(title)}</b><span class="small muted">agora</span></div><div class="small">${esc(body)}</div></div>`;
    el.onclick = () => el.remove();
    $('#phone').appendChild(el);
    setTimeout(() => el.remove(), 6500);
    try { navigator.vibrate && navigator.vibrate([80, 60, 80]); } catch (e) {}
  }
  function toast(msg) {
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
    $('#phone').appendChild(el); setTimeout(() => el.remove(), 1800);
  }
  let actx;
  function beep() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.25); } catch (e) {}
    try { navigator.vibrate && navigator.vibrate(300); } catch (e) {}
  }

  // ---------------- ícones ----------------
  const I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  };

  // ---------------- render principal ----------------
  function render() {
    const scr = $('#screen'), tabs = $('#tabs');
    if (!S.name) { tabs.hidden = true; scr.innerHTML = onboarding(); bindOnboarding(); $('#layer').innerHTML = ''; return; }
    tabs.hidden = false;
    const T = [['home', 'Início', I.home], ['treinos', 'Treinos', I.list], ['catalogo', 'Catálogo', I.book], ['timer', 'Timer', I.timer], ['relatorios', 'Relatórios', I.chart]];
    tabs.innerHTML = T.map(([id, l, ic]) => `<button data-tab="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic}<span>${l}</span></button>`).join('');
    tabs.querySelectorAll('button').forEach((b) => (b.onclick = () => { ui.tab = b.dataset.tab; ui.pickFor = null; render(); $('#screen').scrollTop = 0; }));
    scr.innerHTML = ({ home: homeView, treinos: workoutsView, catalogo: catalogView, timer: timerView, relatorios: reportsView })[ui.tab]();
    bind(scr);
    renderLayer();
  }

  // ---------------- onboarding ----------------
  function onboarding() {
    const demoFig = Figure.render(C.list.find((e) => e.id === 'agachamento-livre-barra'));
    return `<div class="pad" style="min-height:100%;align-content:center;gap:22px">
      <div class="hero-art" style="max-width:220px;justify-self:center;border-radius:50%">${demoFig}</div>
      <div style="text-align:center;display:grid;gap:8px"><span class="eyebrow">Bem-vindo ao</span><h1 style="font-size:46px">Daily Maromba</h1>
      <p class="muted">Seus treinos, cronômetros e evolução. Sem login: tudo fica salvo só no seu celular.</p></div>
      <label class="field">Como você quer ser chamado?<input id="ob-name" type="text" maxlength="30" placeholder="Seu nome" autocomplete="given-name"></label>
      <label class="row small"><input id="ob-demo" type="checkbox" checked style="width:20px;height:20px"> Preencher com 8 semanas de dados de exemplo (para ver os relatórios)</label>
      <button class="btn primary block" id="ob-go">Começar</button></div>`;
  }
  function bindOnboarding() {
    const go = () => {
      const n = $('#ob-name').value.trim();
      if (!n) { $('#ob-name').focus(); $('#ob-name').placeholder = 'Digite seu nome para continuar'; return; }
      S = blank(); S.name = n;
      if ($('#ob-demo').checked) seed(); else S.workouts = [{ id: uid(), name: 'Meu primeiro treino', items: [] }];
      save(); ui.tab = 'home'; render(); setTimeout(() => checkMissed(), 700);
    };
    $('#ob-go').onclick = go;
    $('#ob-name').onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  // ---------------- início ----------------
  function homeView() {
    const now = new Date(); const ws = weekStart(now);
    const days = [...Array(7)].map((_, i) => new Date(+ws + i * DAY));
    const todayK = dkey(now);
    const doneWeek = days.filter((d) => dayState(d) === 'done').length;
    const restToday = isRest(now), trainedToday = trainedOn(todayK);
    const lastS = [...S.sessions].sort((a, b) => b.date - a.date)[0];
    const vWeek = S.sessions.filter((s) => s.date >= +ws).reduce((a, s) => a + s.volume, 0);
    const next = S.workouts[(S.sessions.length) % Math.max(1, S.workouts.length)];
    let todayCard;
    if (trainedToday) todayCard = `<span class="tag good">${I.check.replace('<svg', '<svg width="14" height="14"')} Treino de hoje concluído</span><p>Mandou bem, ${esc(S.name)}. Descanse e hidrate-se.</p>`;
    else if (restToday) todayCard = `<span class="tag">Dia de descanso</span><p>Hoje é para recuperar. A notificação "Cadê você?" não dispara em dias de descanso.</p>
      ${S.restDates.includes(todayK) ? `<button class="btn ghost sm" data-act="unrest">Desmarcar descanso de hoje</button>` : ''}`;
    else todayCard = `<p class="muted small">Sugestão para hoje</p><h2>${esc(next ? next.name : 'Crie seu primeiro treino')}</h2>
      <div class="row">${next ? `<button class="btn primary grow" data-start="${next.id}">${I.play} Iniciar treino</button>` : ''}<button class="btn ghost" data-act="rest-today">${I.moon} Descanso</button></div>`;
    return `<div class="pad">
      <div class="top"><div><div class="eyebrow">${WDL[now.getDay()]}, ${dshort(now)}</div><h1>Olá, ${esc(S.name)}</h1></div>
        <button class="icon-btn" data-open="settings" aria-label="Ajustes">${I.gear}</button></div>
      ${S.demo ? `<div class="row small muted"><span class="tag accent">Exemplo</span> Os números abaixo vêm dos dados de demonstração.</div>` : ''}
      <div class="card">${todayCard}</div>
      <div class="card"><div class="row spread"><h3>Esta semana</h3><span class="small muted num">${doneWeek} de ${S.weeklyGoal} treinos</span></div>
        <div class="week">${days.map((d) => { const st = dayState(d); const isT = dkey(d) === todayK; return `<div class="day">${WD[d.getDay()]}<div class="b ${st} ${isT ? 'today' : ''}" title="${({ done: 'Treinou', rest: 'Descanso', miss: 'Faltou', fut: '' })[st]}">${d.getDate()}</div></div>`; }).join('')}</div>
        <div class="legend"><span><i style="background:var(--accent)"></i>Treinou</span><span><i style="background:repeating-linear-gradient(135deg,var(--surface2) 0 3px,var(--line) 3px 5px)"></i>Descanso</span><span><i style="box-shadow:inset 0 0 0 1.5px var(--bad)"></i>Faltou</span></div></div>
      <div class="stats3">
        <div class="card stat"><span class="v">${streak()}</span><span class="l">dias de sequência</span></div>
        <div class="card stat"><span class="v">${fmtBig(vWeek).replace(' kg', '')}</span><span class="l">${vWeek >= 10000 ? 'toneladas' : 'kg'} levantados na semana</span></div>
        <div class="card stat"><span class="v">${S.sessions.length}</span><span class="l">treinos no total</span></div>
      </div>
      ${lastS ? `<div class="card"><div class="row spread"><h3>Último treino</h3><span class="small muted">${dshort(lastS.date)}</span></div>
        <div class="row spread"><span>${esc(lastS.name)}</span><span class="num muted small">${fmtTime(lastS.sec)} · ${fmtBig(lastS.volume)}</span></div></div>` : ''}
      <button class="btn ghost" data-act="test-push">Testar notificação "Cadê você?"</button>
    </div>`;
  }

  // ---------------- treinos ----------------
  function workoutsView() {
    return `<div class="pad">
      <div class="top"><div><div class="eyebrow">Seus treinos</div><h1>Treinos</h1></div><button class="btn primary sm" data-act="new-workout">${I.plus} Novo</button></div>
      ${S.workouts.length ? S.workouts.map((w) => {
        const exs = w.items.map((i) => exById(i.exId)).filter(Boolean);
        const sets = w.items.reduce((a, i) => a + i.sets, 0);
        return `<div class="card"><div class="row spread"><h2>${esc(w.name)}</h2></div>
          <div class="row" style="gap:6px">${exs.slice(0, 5).map((e) => `<div class="thumb" style="width:44px;height:44px">${svgFor(e)}</div>`).join('')}${exs.length > 5 ? `<span class="tag">+${exs.length - 5}</span>` : ''}</div>
          <p class="small muted">${exs.length} exercícios · ${sets} séries${exs.length ? ' · ' + [...new Set(exs.map((e) => GN[e.group]))].join(', ') : ''}</p>
          <div class="row"><button class="btn primary grow" data-start="${w.id}" ${exs.length ? '' : 'disabled'}>${I.play} Iniciar</button><button class="btn ghost" data-edit="${w.id}">Editar</button></div></div>`;
      }).join('') : `<div class="empty"><p>Você ainda não tem treinos.</p><button class="btn primary" data-act="new-workout">Criar treino</button></div>`}
    </div>`;
  }

  // ---------------- catálogo ----------------
  function filtered() {
    const f = ui.cat; const q = f.q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return allEx().filter((e) => {
      if (f.group === 'calistenia') { if (!e.cal) return false; } else if (f.group !== 'todos' && !e.groups.includes(f.group)) return false;
      if (f.loc !== 'todos' && !e.loc.includes(f.loc)) return false;
      if (f.gear !== 'todos' && e.gear !== f.gear) return false;
      if (q && !e.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)) return false;
      return true;
    });
  }
  function catalogView() {
    const f = ui.cat; const list = filtered();
    const pick = ui.pickFor ? S.workouts.find((w) => w.id === ui.pickFor) : null;
    const counts = {}; allEx().forEach((e) => e.groups.forEach((g) => (counts[g] = (counts[g] || 0) + 1)));
    const groupChips = [['todos', 'Todos'], ['calistenia', 'Calistenia']].concat(C.GROUPS.map((g) => [g.id, g.name, g.future && !counts[g.id]]));
    return `<div class="pad">
      ${pick ? `<div class="card flat row spread"><span class="small">Adicionando em <b>${esc(pick.name)}</b>: toque no + de um exercício</span><button class="btn sm primary" data-act="end-pick">Concluir</button></div>` : ''}
      <div class="top"><div><div class="eyebrow">${allEx().length} exercícios</div><h1>Catálogo</h1></div><button class="btn primary sm" data-act="custom">${I.plus} Adicionar exercício</button></div>
      <div class="row" style="position:relative"><span style="position:absolute;left:12px;top:12px;color:var(--muted);width:20px;height:20px">${I.search}</span>
        <input id="cat-q" type="text" placeholder="Pesquisar pelo nome" value="${esc(f.q)}" style="padding-left:40px" aria-label="Pesquisar exercício"></div>
      <div class="chips" role="group" aria-label="Grupo muscular">${groupChips.map(([id, n, fut]) => `<button class="chip" data-group="${id}" aria-pressed="${f.group === id}" ${fut ? 'disabled title="Categoria futura"' : ''}>${n}${fut ? ' · em breve' : id !== 'todos' && id !== 'calistenia' ? ` <span class="muted">${counts[id] || 0}</span>` : ''}</button>`).join('')}</div>
      <div class="row"><div class="seg grow" role="group" aria-label="Local">${[['todos', 'Todos'], ['academia', 'Academia'], ['casa', 'Casa']].map(([id, n]) => `<button data-loc="${id}" aria-pressed="${f.loc === id}">${n}</button>`).join('')}</div>
        <select id="cat-gear" aria-label="Equipamento" style="width:42%"><option value="todos">Equipamento</option>${Object.entries(C.GEAR).map(([k, v]) => `<option value="${k}" ${f.gear === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="small muted" id="cat-count">${list.length} resultado${list.length === 1 ? '' : 's'}</div>
      <div class="grid2" id="cat-grid">${catGrid(list, !!pick)}</div>
    </div>`;
  }
  function catGrid(list, picking) {
    const q = ui.cat.q.trim();
    const addCard = `<div class="card flat" style="grid-column:1/-1;text-align:center;justify-items:center"><p class="small muted">Não encontrou o exercício que você faz?</p>
      <button class="btn primary" data-act="custom">${I.plus} ${q ? `Adicionar "${esc(q)}"` : 'Adicionar exercício'}</button></div>`;
    if (!list.length) return `<div class="empty" style="grid-column:1/-1"><p>Nenhum exercício com esses filtros.</p><button class="btn ghost sm" data-act="clear-filters">Limpar filtros</button></div>` + addCard;
    return list.map((e) => `<div class="ex-card" style="position:relative"><button data-ex="${e.id}" style="all:unset;cursor:pointer;display:grid" aria-label="${esc(e.name)}">
      <div class="art">${svgFor(e)}</div><div class="meta"><span class="name">${esc(e.name)}</span><span class="sub">${e.loc.map((l) => (l === 'academia' ? 'Academia' : 'Casa')).join(' · ')} · ${esc(C.GEAR[e.gear])}</span></div></button>
      ${picking ? `<button class="icon-btn" data-add="${e.id}" aria-label="Adicionar ${esc(e.name)}" style="position:absolute;top:8px;right:8px;background:var(--accent);color:var(--accent-ink);border:0">${I.plus}</button>` : ''}
      ${e.custom ? `<span class="tag accent" style="position:absolute;top:8px;left:8px">Seu</span>` : ''}</div>`).join('') + addCard;
  }

  // ---------------- timer ----------------
  const CARDIO = ['Esteira', 'Bicicleta', 'Corrida', 'Elíptico', 'Corda', 'Escada', 'Caminhada', 'Outro'];
  function timerView() {
    const m = ui.timerMode;
    let body = '';
    if (m === 'cardio') {
      const c = live.cardio || { type: 'Esteira', acc: 0, run: null };
      const el = c.acc + (c.run ? (Date.now() - c.run) / 1000 : 0);
      const recent = [...S.cardio].sort((a, b) => b.date - a.date).slice(0, 5);
      body = `<div class="chips">${CARDIO.map((t) => `<button class="chip" data-ctype="${t}" aria-pressed="${c.type === t}">${t}</button>`).join('')}</div>
        <div class="card" style="text-align:center;padding:28px 14px;gap:16px"><span class="eyebrow">Cardio · ${esc(c.type)}</span><div class="timer-big" id="cardio-t" style="font-size:78px">${fmtTime(el)}</div>
        <div class="row" style="justify-content:center"><button class="btn primary" data-act="cardio-toggle" style="min-width:130px">${c.run ? I.pause + ' Pausar' : I.play + (el ? ' Continuar' : ' Iniciar')}</button>
        ${el ? `<button class="btn ghost" data-act="cardio-save">Salvar</button><button class="btn ghost" data-act="cardio-reset">Zerar</button>` : ''}</div></div>
        <div class="card"><h3>Últimas sessões de cardio</h3>${recent.length ? recent.map((r) => `<div class="row spread small"><span>${esc(r.type)} · ${dshort(r.date)}</span><span class="num">${fmtTime(r.sec)}</span></div>`).join('') : '<p class="small muted">Nenhuma ainda.</p>'}</div>`;
    } else {
      const r = live.rest; const total = r ? r.total : ui.restPreset || 90;
      const left = r ? Math.max(0, (r.end - Date.now()) / 1000) : total;
      const C2 = 2 * Math.PI * 100;
      body = `<div class="chips">${[30, 45, 60, 90, 120, 180].map((s) => `<button class="chip" data-preset="${s}" aria-pressed="${(ui.restPreset || 90) === s}">${s < 60 ? s + ' s' : s / 60 + ' min' + (s % 60 ? '' : '')}</button>`).join('')}</div>
        <div class="card" style="padding:24px 14px;gap:18px"><div class="ring"><svg viewBox="0 0 220 220"><circle cx="110" cy="110" r="100" fill="none" stroke="var(--surface2)" stroke-width="12"/>
          <circle id="ring-p" cx="110" cy="110" r="100" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C2}" stroke-dashoffset="${C2 * (1 - left / total)}"/></svg>
          <div style="text-align:center"><div class="timer-big" id="rest-t">${fmtTime(left)}</div><span class="small muted">descanso</span></div></div>
        <div class="row" style="justify-content:center">${r ? `<button class="btn ghost" data-act="rest-plus">+15 s</button><button class="btn primary" data-act="rest-stop">Parar</button>` : `<button class="btn primary" data-act="rest-start" style="min-width:150px">${I.play} Iniciar descanso</button>`}</div></div>
        <p class="small muted">Durante o treino, o descanso começa sozinho quando você marca uma série como feita.</p>`;
    }
    return `<div class="pad"><div class="top"><div><div class="eyebrow">Cronômetros</div><h1>Timer</h1></div></div>
      <div class="seg"><button data-tmode="cardio" aria-pressed="${m === 'cardio'}">Cardio</button><button data-tmode="rest" aria-pressed="${m === 'rest'}">Descanso</button></div>${body}</div>`;
  }

  // ---------------- relatórios ----------------
  function weekly(n, fn) {
    const ws = weekStart(Date.now()); const out = [];
    for (let i = n - 1; i >= 0; i--) { const a = +ws - i * 7 * DAY, b = a + 7 * DAY; out.push({ start: a, v: fn(a, b) }); }
    return out;
  }
  function barChart(data, unit, fmt) {
    const W = 330, H = 150, pl = 34, pb = 20, pt = 18;
    const max = Math.max(1, ...data.map((d) => d.v));
    const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); const m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; })();
    const bw = (W - pl) / data.length;
    const y = (v) => pt + (H - pt - pb) * (1 - v / nice);
    const ticks = [0, nice / 2, nice];
    let s = ticks.map((t) => `<line x1="${pl}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" stroke-width="1"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${fmt(t)}</text>`).join('');
    data.forEach((d, i) => {
      const x = pl + i * bw + bw * 0.22, w = bw * 0.56, yy = y(d.v), h = Math.max(0, H - pb - yy);
      const last = i === data.length - 1;
      s += `<g class="bar" data-tip="Semana de ${dshort(d.start)}: ${esc(fmt(d.v, true))} ${unit}"><rect x="${pl + i * bw}" y="${pt}" width="${bw}" height="${H - pt - pb}" fill="transparent"/>
        ${h > 0 ? `<path d="M${x} ${H - pb} V${yy + 4} Q${x} ${yy} ${x + 4} ${yy} H${x + w - 4} Q${x + w} ${yy} ${x + w} ${yy + 4} V${H - pb} Z" fill="var(--accent)" opacity="${last ? 1 : 0.55}"/>` : ''}
        <text x="${x + w / 2}" y="${H - 5}" text-anchor="middle" font-size="10" fill="var(--muted)">${dshort(d.start).split(' ')[0]}/${new Date(d.start).getMonth() + 1}</text>
        ${last && d.v ? `<text x="${x + w / 2}" y="${yy - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">${fmt(d.v)}</text>` : ''}</g>`;
    });
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">${s}</svg><div class="tip">Toque em uma barra para ver o valor.</div></div>`;
  }
  function spark(vals) {
    if (vals.length < 2) return '';
    const W = 90, H = 26, mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * (W - 4) + 2, H - 3 - ((v - mn) / r) * (H - 6)]);
    const p = pts[pts.length - 1];
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts.map((q) => q.join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/><circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--accent)"/></svg>`;
  }
  function records() {
    const map = {};
    [...S.sessions].sort((a, b) => a.date - b.date).forEach((s) => {
      const best = {};
      s.sets.forEach((st) => { if (st.done && st.kg > 0) best[st.exId] = Math.max(best[st.exId] || 0, st.kg); });
      for (const [id, kg] of Object.entries(best)) {
        const r = map[id] || (map[id] = { id, first: kg, best: 0, date: 0, hist: [] });
        r.hist.push(kg); if (kg > r.best) { r.best = kg; r.date = s.date; }
      }
    });
    return Object.values(map).filter((r) => exById(r.id)).sort((a, b) => b.date - a.date);
  }
  function reportsView() {
    const vol = weekly(8, (a, b) => S.sessions.filter((s) => s.date >= a && s.date < b).reduce((x, s) => x + s.volume, 0));
    const last4 = vol.slice(4).reduce((a, d) => a + d.v, 0), prev4 = vol.slice(0, 4).reduce((a, d) => a + d.v, 0);
    const pct = prev4 ? Math.round(((last4 - prev4) / prev4) * 100) : 0;
    const recs = records();
    const ups = recs.filter((r) => r.best > r.first);
    const top = ups.sort((a, b) => (b.best - b.first) / b.first - (a.best - a.first) / a.first)[0];
    const freq = weekly(8, (a, b) => { const ks = new Set(); S.sessions.forEach((s) => s.date >= a && s.date < b && ks.add(dkey(s.date))); return ks.size; });
    const cardio = weekly(8, (a, b) => Math.round(S.cardio.filter((c) => c.date >= a && c.date < b).reduce((x, c) => x + c.sec, 0) / 60));
    const totalDays = S.sessions.length;
    // calendário: 8 semanas
    const ws = weekStart(Date.now());
    let cal = '<span></span>' + ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d) => `<span style="text-align:center">${d}</span>`).join('');
    for (let w = 7; w >= 0; w--) {
      const a = +ws - w * 7 * DAY; cal += `<span>${new Date(a).getDate()}/${new Date(a).getMonth() + 1}</span>`;
      for (let i = 0; i < 7; i++) { const d = new Date(a + i * DAY); const st = dayState(d); cal += `<div class="c ${st}" title="${dshort(d)}"></div>`; }
    }
    const good = pct > 0;
    const freqAvg = (freq.slice(0, 7).reduce((a, d) => a + d.v, 0) / 7).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    return `<div class="pad">
      <div class="top"><div><div class="eyebrow">Últimas 8 semanas</div><h1>Relatórios</h1></div></div>
      ${S.demo ? `<div class="row small muted"><span class="tag accent">Exemplo</span> Relatórios calculados com os dados de demonstração.</div>` : ''}
      <div class="card congrats">${totalDays ? (good ? `<span class="eyebrow" style="color:inherit;opacity:.8">Evolução</span><h2>Parabéns, ${esc(S.name)}! Você evoluiu.</h2>
        <p>Você levantou <b class="num">${pct}% a mais</b> nas últimas 4 semanas do que nas 4 anteriores.${top ? ` Destaque: ${esc(exById(top.id).name)} subiu de ${fmtKg(top.first)} para ${fmtKg(top.best)} kg.` : ''}</p>`
        : `<h2>Bora retomar, ${esc(S.name)}!</h2><p>Sua carga total caiu ${Math.abs(pct)}% em relação às 4 semanas anteriores. Constância vence intensidade.</p>`)
        : `<h2>${esc(S.name)}, seu relatório começa no primeiro treino.</h2><p>Registre um treino para ver sua evolução aqui.</p>`}</div>
      <div class="card"><div class="row spread"><h3>Carga levantada por semana</h3><span class="small muted">kg × repetições</span></div>${barChart(vol, 'kg', (v, full) => full ? Math.round(v).toLocaleString('pt-BR') : v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v))}</div>
      <div class="card"><div class="row spread"><h3>Frequência</h3><span class="small muted">média ${freqAvg} treinos/semana</span></div>
        <div class="stats3"><div class="stat"><span class="v">${freq[7].v}</span><span class="l">treinos nesta semana</span></div><div class="stat"><span class="v">${streak()}</span><span class="l">dias de sequência</span></div><div class="stat"><span class="v">${totalDays}</span><span class="l">treinos no período</span></div></div>
        <div class="cal num">${cal}</div>
        <div class="legend"><span><i style="background:var(--accent)"></i>Treinou</span><span><i style="background:repeating-linear-gradient(135deg,var(--surface2) 0 3px,var(--line) 3px 5px)"></i>Descanso</span><span><i style="background:var(--bad-soft);box-shadow:inset 0 0 0 1.5px var(--bad)"></i>Faltou</span></div></div>
      <div class="card"><div class="row spread"><h3>Marcas pessoais (kg)</h3><span class="small muted">maior carga por exercício</span></div>
        ${recs.length ? recs.slice(0, 12).map((r) => { const e = exById(r.id); const d = r.best - r.first; return `<div class="pr"><div class="row" style="min-width:0"><div class="thumb" style="width:40px;height:40px">${svgFor(e)}</div><div style="min-width:0"><div class="small" style="font-weight:600">${esc(e.name)}</div>
          <div class="small muted">${dshort(r.date)}${d > 0 ? ` · <span style="color:var(--good);font-weight:600">+${fmtKg(d)} kg</span> desde o início` : ''}</div></div></div>
          <div style="display:grid;justify-items:end"><span class="kg">${fmtKg(r.best)}<span class="small muted"> kg</span></span>${spark(r.hist)}</div></div>`; }).join('') : '<p class="small muted">Suas marcas aparecem aqui quando você registrar séries com carga.</p>'}</div>
      <div class="card"><div class="row spread"><h3>Cardio por semana</h3><span class="small muted">minutos</span></div>${barChart(cardio, 'min', (v) => Math.round(v))}</div>
    </div>`;
  }

  // ---------------- camadas (overlay / sheet) ----------------
  function open(o) { ui.overlays.push(o); renderLayer(); }
  function closeTop() { const o = ui.overlays.pop(); if (o && o.stop) o.stop(); renderLayer(); }
  let stopAnim = null;
  function renderLayer() {
    const L = $('#layer');
    if (stopAnim) { stopAnim(); stopAnim = null; }
    let html = '';
    const top = ui.overlays[ui.overlays.length - 1];
    if (live.session) html += sessionOverlay();
    if (top) html += ({ exercise: exerciseOverlay, edit: editOverlay, settings: settingsOverlay, custom: customOverlay })[top.type](top);
    if (ui.sheet) html += sheetHTML(ui.sheet);
    L.innerHTML = html;
    bind(L);
    if (top && top.type === 'exercise' && top.anim !== false) { const el = $('#detail-art svg', L); if (el) stopAnim = Figure.animate(el, exById(top.id)); }
  }

  function exerciseOverlay(o) {
    const e = exById(o.id);
    const locs = e.loc.map((l) => (l === 'academia' ? 'Academia' : 'Casa')).join(' e ');
    return `<section class="overlay" aria-label="${esc(e.name)}"><div class="bar"><button class="icon-btn" data-act="close" aria-label="Voltar">${I.back}</button><span class="title">${esc(e.name)}</span></div>
      <div class="body"><div class="pad">
        <div class="hero-art" id="detail-art">${o.anim === false ? svgFor(e) : '<svg viewBox="0 0 200 200"></svg>'}</div>
        <div class="seg"><button data-anim="1" aria-pressed="${o.anim !== false}">Animação</button><button data-anim="0" aria-pressed="${o.anim === false}">Início e fim</button></div>
        <div><h1 style="font-size:30px">${esc(e.name)}</h1></div>
        <div class="row wrap" style="gap:6px">${e.groups.filter((g) => GN[g]).map((g) => `<span class="tag accent">${GN[g]}</span>`).join('')}<span class="tag">${locs}</span><span class="tag">${esc(e.diff)}</span>${e.cal ? '<span class="tag good">Calistenia</span>' : ''}</div>
        <div class="card"><div class="row"><span class="dot" style="background:var(--muscle)"></span><span class="small muted" style="width:92px">Principal</span><b class="grow small">${esc(e.prim)}</b></div>
          <div class="row"><span class="dot" style="background:var(--muscle2)"></span><span class="small muted" style="width:92px">Secundários</span><span class="grow small">${esc(e.sec)}</span></div>
          <div class="row"><span class="dot" style="background:var(--fig-metal)"></span><span class="small muted" style="width:92px">Equipamento</span><span class="grow small">${esc(e.equip)}</span></div></div>
        <div class="card"><h3>Posição inicial</h3><p>${esc(e.start)}</p></div>
        ${e.steps.length ? `<div class="card"><h3>Execução</h3><ol class="steps">${e.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol></div>` : ''}
        <div class="card"><h3>Respiração</h3><p>${esc(e.resp)}</p></div>
        ${e.err.length ? `<div class="card"><h3>Erros comuns</h3><ul class="bul">${e.err.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
        <div class="card flat"><h3>Segurança</h3><p class="small">${esc(e.seg)}</p></div>
        ${e.nota ? `<p class="small muted">${esc(e.nota)}</p>` : ''}
        <p class="small muted">Arquivo de capa: <code>${esc(e.image || e.id + '.webp')}</code></p>
        ${e.custom ? `<button class="btn danger" data-act="del-custom" data-id="${e.id}">Excluir este exercício</button>` : ''}
      </div></div>
      <div class="foot"><button class="btn primary block" data-addto="${e.id}">${I.plus} Adicionar ao treino</button></div></section>`;
  }

  function editOverlay(o) {
    const w = S.workouts.find((x) => x.id === o.id);
    if (!w) return '';
    return `<section class="overlay"><div class="bar"><button class="icon-btn" data-act="close" aria-label="Voltar">${I.back}</button><span class="title">Editar treino</span><button class="btn sm danger" data-act="del-workout" data-id="${w.id}">Excluir</button></div>
      <div class="body"><div class="pad">
        <label class="field">Nome do treino<input type="text" id="w-name" value="${esc(w.name)}" maxlength="40"></label>
        ${w.items.length ? w.items.map((it, i) => { const e = exById(it.exId); if (!e) return ''; return `<div class="card" style="gap:8px"><div class="row"><div class="thumb">${svgFor(e)}</div><div class="grow"><b class="small">${esc(e.name)}</b><div class="small muted">${GN[e.group] || ''}</div></div><button class="x" data-rm="${i}" aria-label="Remover">${I.close.replace('<svg', '<svg width="18" height="18"')}</button></div>
          <div class="row" style="gap:6px">
            <label class="field grow">Séries<div class="row" style="gap:4px"><button class="icon-btn" data-step="${i}:sets:-1" aria-label="Menos uma série">−</button><input type="number" class="num" inputmode="numeric" data-f="${i}:sets" value="${it.sets}" style="text-align:center;padding:6px"><button class="icon-btn" data-step="${i}:sets:1" aria-label="Mais uma série">+</button></div></label>
          </div>
          <div class="row" style="gap:6px"><label class="field grow">Repetições<input type="number" class="num" inputmode="numeric" data-f="${i}:reps" value="${it.reps}"></label>
            <label class="field grow">Carga (kg)<input type="number" class="num" inputmode="decimal" step="0.5" data-f="${i}:kg" value="${it.kg}" ${e.cal ? 'placeholder="corpo"' : ''}></label>
            <label class="field grow">Descanso (s)<input type="number" class="num" inputmode="numeric" step="15" data-f="${i}:rest" value="${it.rest}"></label></div></div>`; }).join('')
        : `<div class="empty"><p>Nenhum exercício ainda.</p></div>`}
        <button class="btn ghost block" data-act="pick" data-id="${w.id}">${I.plus} Adicionar exercícios do catálogo</button>
      </div></div>
      <div class="foot"><button class="btn primary block" data-act="close">Salvar</button></div></section>`;
  }

  function settingsOverlay() {
    return `<section class="overlay"><div class="bar"><button class="icon-btn" data-act="close" aria-label="Voltar">${I.back}</button><span class="title">Ajustes</span></div>
      <div class="body"><div class="pad">
        <label class="field">Seu nome (aparece nos relatórios)<input type="text" id="set-name" value="${esc(S.name)}" maxlength="30"></label>
        <div class="card"><h3>Dias de descanso fixos</h3><p class="small muted">Nesses dias a notificação "Cadê você?" não dispara.</p>
          <div class="week">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="chip" data-rwd="${d}" aria-pressed="${S.restWeekdays.includes(d)}" style="padding:9px 0;text-align:center">${WDL[d].slice(0, 3)}</button>`).join('')}</div></div>
        <div class="card"><h3>Meta semanal</h3><div class="row"><button class="icon-btn" data-goal="-1" aria-label="Diminuir">−</button><b class="num grow" style="text-align:center;font-size:20px">${S.weeklyGoal} treinos</b><button class="icon-btn" data-goal="1" aria-label="Aumentar">+</button></div></div>
        <div class="card"><h3>Notificação "Cadê você?"</h3><p class="small muted">Se você não treinar em um dia que não é de descanso, o app avisa às ${S.notifyHour}h (no app real, como notificação do sistema, sem internet).</p>
          <div class="row"><button class="icon-btn" data-hour="-1" aria-label="Mais cedo">−</button><b class="num grow" style="text-align:center;font-size:20px">${S.notifyHour}:00</b><button class="icon-btn" data-hour="1" aria-label="Mais tarde">+</button></div>
          <button class="btn ghost" data-act="test-push">Testar agora</button></div>
        <div class="card"><h3>Dados</h3><p class="small muted">Tudo fica salvo apenas neste aparelho. No app final haverá exportar/importar backup em arquivo.</p>
          ${S.demo ? `<button class="btn ghost" data-act="clear-demo">Apagar dados de exemplo e começar do zero</button>` : `<button class="btn ghost" data-act="load-demo">Carregar dados de exemplo</button>`}
          <button class="btn danger" data-act="reset">Apagar tudo e voltar à tela inicial</button></div>
      </div></div></section>`;
  }

  function customOverlay() {
    const q = ui.cat.q.trim();
    const g0 = ui.cat.group !== 'todos' && ui.cat.group !== 'calistenia' ? ui.cat.group : '';
    return `<section class="overlay"><div class="bar"><button class="icon-btn" data-act="close" aria-label="Voltar">${I.back}</button><span class="title">Adicionar exercício</span></div>
      <div class="body"><div class="pad">
        <p class="muted">Faz um exercício que não está no catálogo? Coloque o nome e a categoria. Ele passa a aparecer no catálogo e pode entrar nos seus treinos e relatórios.</p>
        <label class="field">Nome do exercício<input type="text" id="cx-name" maxlength="50" placeholder="Ex.: Muscle-up" value="${esc(q)}"></label>
        <div class="field">Categoria<div class="row wrap" style="gap:8px" role="radiogroup" aria-label="Categoria">${C.GROUPS.map((g) => `<button class="chip" role="radio" data-cxg="${g.id}" aria-pressed="${g0 === g.id}" aria-checked="${g0 === g.id}">${g.name}</button>`).join('')}</div></div>
        <details class="card flat"><summary style="cursor:pointer;font-weight:600">Mais detalhes (opcional)</summary>
          <div style="display:grid;gap:12px;margin-top:12px">
            <label class="field">Tipo<select id="cx-type"><option value="db">Com carga (kg)</option><option value="bw" ${ui.cat.group === 'calistenia' ? 'selected' : ''}>Calistenia / peso corporal</option></select></label>
            <label class="field">Local<select id="cx-loc"><option value="ac">Academia e casa</option><option value="a">Academia</option><option value="c">Casa</option></select></label>
            <label class="field">Como fazer<input type="text" id="cx-desc" maxlength="200" placeholder="Descrição curta da execução"></label>
          </div></details>
        <p class="small" id="cx-err" style="color:var(--bad)" role="alert"></p>
      </div></div>
      <div class="foot"><button class="btn primary block" data-act="save-custom">Adicionar ao catálogo</button></div></section>`;
  }

  // sessão de treino
  function sessionOverlay() {
    const ss = live.session;
    const el = (Date.now() - ss.start) / 1000;
    const groups = [];
    ss.sets.forEach((s, i) => { let g = groups.find((x) => x.exId === s.exId); if (!g) groups.push((g = { exId: s.exId, idx: [] })); g.idx.push(i); });
    const doneN = ss.sets.filter((s) => s.done).length;
    const r = live.rest;
    return `<section class="overlay" style="z-index:15"><div class="bar"><button class="btn sm ghost" data-act="cancel-session">Sair</button><span class="title" style="text-align:center">${esc(ss.name)}</span><button class="btn sm primary" data-act="finish">Concluir</button></div>
      <div class="body"><div class="pad" style="padding-bottom:8px">
        <div class="card" style="text-align:center;gap:4px"><span class="eyebrow">Tempo de treino</span><div class="timer-big" id="sess-t">${fmtTime(el)}</div><span class="small muted num" id="sess-sub">${doneN}/${ss.sets.length} séries · ${fmtBig(ss.sets.filter((s) => s.done).reduce((a, s) => a + s.kg * s.reps, 0))}</span></div>
        ${groups.map((g) => { const e = exById(g.exId); return `<div class="card" style="gap:8px"><div class="row"><button class="thumb" data-ex="${e.id}" style="padding:0;border:0" aria-label="Ver execução">${svgFor(e)}</button><div class="grow"><b class="small">${esc(e.name)}</b><div class="small muted">Descanso ${ss.rest[g.exId] || 90} s</div></div></div>
          <div class="set-row head"><span>Série</span><span style="text-align:center">kg</span><span style="text-align:center">Reps</span><span></span><span></span></div>
          ${g.idx.map((i, n) => { const s = ss.sets[i]; return `<div class="set-row"><span class="n">${n + 1}</span><input type="number" class="num" inputmode="decimal" step="0.5" data-sf="${i}:kg" value="${s.kg || ''}" placeholder="${e.cal ? 'corpo' : '0'}" aria-label="Carga série ${n + 1}"><input type="number" class="num" inputmode="numeric" data-sf="${i}:reps" value="${s.reps || ''}" aria-label="Repetições série ${n + 1}"><button class="check" data-done="${i}" aria-pressed="${!!s.done}" aria-label="Série feita">${I.check}</button><button class="x" data-rmset="${i}" aria-label="Remover série">×</button></div>`; }).join('')}
          <button class="btn sm ghost" data-addset="${g.exId}">${I.plus} Adicionar série</button></div>`; }).join('')}
      </div></div>
      ${r ? `<div class="restbar"><div class="grow"><div class="small" style="opacity:.75">Descanso</div><div class="t" id="rb-t">${fmtTime((r.end - Date.now()) / 1000)}</div><div class="prog"><i id="rb-p" style="width:${(100 * (r.end - Date.now())) / (r.total * 1000)}%"></i></div></div><button class="btn sm" data-act="rest-plus">+15 s</button><button class="btn sm" data-act="rest-stop">Pular</button></div>` : ''}
    </section>`;
  }

  function sheetHTML(sh) {
    if (sh.type === 'addto') {
      const e = exById(sh.exId);
      return `<div class="sheet-bg" data-act="close-sheet"><div class="sheet" data-stop><h2>Adicionar "${esc(e.name)}"</h2><p class="small muted">Escolha o treino:</p>
        <div class="list">${S.workouts.map((w) => `<button class="list-item" data-addto-w="${w.id}"><span class="grow"><b>${esc(w.name)}</b><br><span class="small muted">${w.items.length} exercícios</span></span>${I.plus.replace('<svg', '<svg width="20" height="20"')}</button>`).join('')}
        <button class="list-item" data-addto-w="new"><span class="grow"><b>Novo treino</b></span>${I.plus.replace('<svg', '<svg width="20" height="20"')}</button></div></div></div>`;
    }
    if (sh.type === 'summary') {
      const s = sh.s;
      return `<div class="sheet-bg"><div class="sheet" data-stop style="text-align:center"><span class="eyebrow">Treino concluído</span><h1>Parabéns, ${esc(S.name)}!</h1>
        <div class="stats3" style="text-align:left"><div class="card stat"><span class="v">${fmtTime(s.sec)}</span><span class="l">duração</span></div><div class="card stat"><span class="v">${s.sets.filter((x) => x.done).length}</span><span class="l">séries</span></div><div class="card stat"><span class="v">${fmtBig(s.volume).replace(' kg', '')}</span><span class="l">${s.volume >= 10000 ? 't' : 'kg'} levantados</span></div></div>
        ${sh.prs.length ? `<div class="card" style="text-align:left"><h3>Novas marcas pessoais</h3>${sh.prs.map((p) => `<div class="row spread small"><span>${esc(exById(p.id).name)}</span><b class="num" style="color:var(--good)">${fmtKg(p.kg)} kg</b></div>`).join('')}</div>` : ''}
        <button class="btn primary block" data-act="close-sheet">Fechar</button></div></div>`;
    }
    if (sh.type === 'confirm') {
      return `<div class="sheet-bg" data-act="close-sheet"><div class="sheet" data-stop><h2>${esc(sh.title)}</h2><p class="muted">${esc(sh.text)}</p><div class="row"><button class="btn ghost grow" data-act="close-sheet">Cancelar</button><button class="btn danger grow" data-act="confirm-yes">${esc(sh.yes)}</button></div></div></div>`;
    }
    return '';
  }

  // ---------------- ações ----------------
  function startSession(wid) {
    const w = S.workouts.find((x) => x.id === wid); if (!w) return;
    const sets = []; const rest = {};
    w.items.forEach((it) => { rest[it.exId] = it.rest; for (let i = 0; i < it.sets; i++) sets.push({ exId: it.exId, kg: it.kg || 0, reps: it.reps, done: false }); });
    live.session = { wid, name: w.name, start: Date.now(), sets, rest };
    ui.overlays = []; renderLayer();
  }
  function finishSession() {
    const ss = live.session; const w = S.workouts.find((x) => x.id === ss.wid) || { id: ss.wid, name: ss.name };
    const done = ss.sets.filter((s) => s.done);
    if (!done.length) { toast('Marque pelo menos uma série como feita'); return; }
    const prevBest = {}; S.sessions.forEach((s) => s.sets.forEach((st) => { if (st.done) prevBest[st.exId] = Math.max(prevBest[st.exId] || 0, st.kg); }));
    const sess = mkSession(w, ss.sets.map((s) => ({ ...s })), ss.start, (Date.now() - ss.start) / 1000);
    const best = {}; done.forEach((st) => (best[st.exId] = Math.max(best[st.exId] || 0, st.kg)));
    const prs = Object.entries(best).filter(([id, kg]) => kg > 0 && kg > (prevBest[id] || 0)).map(([id, kg]) => ({ id, kg }));
    S.sessions.push(sess); save();
    live.session = null; live.rest = null;
    ui.sheet = { type: 'summary', s: sess, prs };
    render();
  }
  function startRest(sec) { live.rest = { total: sec, end: Date.now() + sec * 1000 }; }

  function bind(root) {
    root.querySelectorAll('[data-stop]').forEach((el) => el.addEventListener('click', (e) => e.stopPropagation()));
    const on = (sel, fn) => root.querySelectorAll(sel).forEach((el) => el.addEventListener('click', (ev) => { ev.stopPropagation(); fn(el, ev); }));
    on('[data-start]', (el) => startSession(el.dataset.start));
    on('[data-edit]', (el) => open({ type: 'edit', id: el.dataset.edit }));
    on('[data-open]', (el) => open({ type: el.dataset.open }));
    on('[data-ex]', (el) => open({ type: 'exercise', id: el.dataset.ex }));
    on('[data-anim]', (el) => { const t = ui.overlays[ui.overlays.length - 1]; t.anim = el.dataset.anim === '1'; renderLayer(); });
    on('[data-addto]', (el) => { ui.sheet = { type: 'addto', exId: el.dataset.addto }; renderLayer(); });
    on('[data-addto-w]', (el) => {
      let w; if (el.dataset.addtoW === 'new') { w = { id: uid(), name: 'Novo treino', items: [] }; S.workouts.push(w); } else w = S.workouts.find((x) => x.id === el.dataset.addtoW);
      addItem(w, ui.sheet.exId); ui.sheet = null; save(); toast(`Adicionado em ${w.name}`); renderLayer(); if (ui.tab === 'treinos') render();
    });
    on('[data-add]', (el) => { const w = S.workouts.find((x) => x.id === ui.pickFor); if (w) { addItem(w, el.dataset.add); save(); toast(`${exById(el.dataset.add).name} adicionado`); } });
    on('[data-group]', (el) => { ui.cat.group = el.dataset.group; render(); });
    on('[data-loc]', (el) => { ui.cat.loc = el.dataset.loc; render(); });
    on('[data-tmode]', (el) => { ui.timerMode = el.dataset.tmode; render(); });
    on('[data-ctype]', (el) => { live.cardio = live.cardio || { type: 'Esteira', acc: 0, run: null }; live.cardio.type = el.dataset.ctype; render(); });
    on('[data-preset]', (el) => { ui.restPreset = +el.dataset.preset; if (!live.rest) render(); });
    on('[data-rwd]', (el) => { const d = +el.dataset.rwd; S.restWeekdays = S.restWeekdays.includes(d) ? S.restWeekdays.filter((x) => x !== d) : S.restWeekdays.concat(d); save(); renderLayer(); render(); });
    on('[data-goal]', (el) => { S.weeklyGoal = Math.min(7, Math.max(1, S.weeklyGoal + +el.dataset.goal)); save(); renderLayer(); });
    on('[data-hour]', (el) => { S.notifyHour = (S.notifyHour + +el.dataset.hour + 24) % 24; save(); renderLayer(); });
    on('[data-rm]', (el) => { const w = curEdit(); w.items.splice(+el.dataset.rm, 1); save(); renderLayer(); });
    on('[data-step]', (el) => { const [i, f, d] = el.dataset.step.split(':'); const w = curEdit(); w.items[i][f] = Math.max(1, w.items[i][f] + +d); save(); renderLayer(); });
    on('[data-done]', (el) => {
      const s = live.session.sets[+el.dataset.done]; s.done = !s.done;
      if (s.done) { if (!s.reps) s.reps = 10; startRest(live.session.rest[s.exId] || 90); }
      renderLayerKeepScroll();
    });
    on('[data-rmset]', (el) => { live.session.sets.splice(+el.dataset.rmset, 1); renderLayerKeepScroll(); });
    on('[data-addset]', (el) => { const id = el.dataset.addset; const last = [...live.session.sets].reverse().find((s) => s.exId === id); const at = live.session.sets.lastIndexOf(last); live.session.sets.splice(at + 1, 0, { exId: id, kg: last ? last.kg : 0, reps: last ? last.reps : 10, done: false }); renderLayerKeepScroll(); });
    on('[data-cxg]', (el) => { root.querySelectorAll('[data-cxg]').forEach((b) => { const on2 = b === el; b.setAttribute('aria-pressed', on2); b.setAttribute('aria-checked', on2); }); });
    on('[data-act]', (el, ev) => act(el.dataset.act, el, ev));

    root.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('change', () => { const [i, f] = inp.dataset.f.split(':'); curEdit().items[i][f] = Math.max(0, parseFloat(inp.value) || 0); save(); }));
    root.querySelectorAll('[data-sf]').forEach((inp) => inp.addEventListener('input', () => { const [i, f] = inp.dataset.sf.split(':'); live.session.sets[i][f] = Math.max(0, parseFloat(inp.value) || 0); }));
    const wn = $('#w-name', root); if (wn) wn.addEventListener('input', () => { curEdit().name = wn.value || 'Treino'; save(); });
    const sn = $('#set-name', root); if (sn) sn.addEventListener('change', () => { if (sn.value.trim()) { S.name = sn.value.trim(); save(); render(); } });
    const q = $('#cat-q', root); if (q) q.addEventListener('input', () => { ui.cat.q = q.value; refreshGrid(); });
    const gs = $('#cat-gear', root); if (gs) gs.addEventListener('change', () => { ui.cat.gear = gs.value; refreshGrid(); });
    root.querySelectorAll('.chart').forEach((ch) => ch.querySelectorAll('.bar').forEach((b) => { const f = () => (ch.querySelector('.tip').textContent = b.dataset.tip); b.addEventListener('click', f); b.addEventListener('mouseenter', f); }));
  }
  function refreshGrid() { const list = filtered(); $('#cat-grid').innerHTML = catGrid(list, !!ui.pickFor); $('#cat-count').textContent = `${list.length} resultado${list.length === 1 ? '' : 's'}`; bind($('#cat-grid')); }
  function renderLayerKeepScroll() { const b = $('#layer .overlay .body'); const y = b ? b.scrollTop : 0; renderLayer(); const b2 = $('#layer .overlay .body'); if (b2) b2.scrollTop = y; }
  const curEdit = () => S.workouts.find((w) => w.id === ui.overlays[ui.overlays.length - 1].id);
  function addItem(w, exId) { const e = exById(exId); if (w.items.some((i) => i.exId === exId)) return; w.items.push({ exId, sets: 3, reps: e.cal ? 12 : 10, kg: 0, rest: 90 }); }

  function act(a, el) {
    switch (a) {
      case 'close': closeTop(); if (ui.tab === 'treinos' || ui.tab === 'home') render(); break;
      case 'close-sheet': ui.sheet = null; renderLayer(); render(); break;
      case 'rest-today': S.restDates.push(dkey(Date.now())); save(); render(); toast('Hoje marcado como descanso'); break;
      case 'unrest': S.restDates = S.restDates.filter((k) => k !== dkey(Date.now())); save(); render(); break;
      case 'test-push': checkMissed(true); break;
      case 'new-workout': { const w = { id: uid(), name: 'Treino ' + String.fromCharCode(65 + S.workouts.length), items: [] }; S.workouts.push(w); save(); render(); open({ type: 'edit', id: w.id }); break; }
      case 'del-workout': ui.sheet = { type: 'confirm', title: 'Excluir treino?', text: 'O histórico das sessões já feitas continua nos relatórios.', yes: 'Excluir', run: () => { S.workouts = S.workouts.filter((w) => w.id !== el.dataset.id); ui.overlays = []; save(); render(); } }; renderLayer(); break;
      case 'confirm-yes': { const f = ui.sheet.run; ui.sheet = null; f(); renderLayer(); break; }
      case 'pick': ui.pickFor = el.dataset.id; ui.overlays = []; ui.tab = 'catalogo'; render(); break;
      case 'end-pick': { const id = ui.pickFor; ui.pickFor = null; ui.tab = 'treinos'; render(); open({ type: 'edit', id }); break; }
      case 'clear-filters': ui.cat = { q: '', group: 'todos', loc: 'todos', gear: 'todos' }; render(); break;
      case 'custom': open({ type: 'custom' }); break;
      case 'save-custom': {
        let name = $('#cx-name').value.trim(); name = name.charAt(0).toUpperCase() + name.slice(1); const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
        if (!name) { $('#cx-err').textContent = 'Dê um nome ao exercício.'; return; }
        if (allEx().some((e) => norm(e.name) === norm(name))) { $('#cx-err').textContent = 'Já existe um exercício com esse nome no catálogo.'; return; }
        const gb = $('[data-cxg][aria-pressed="true"]'); if (!gb) { $('#cx-err').textContent = 'Escolha a categoria do exercício.'; return; }
        const g = gb.dataset.cxg, gear = $('#cx-type').value, loc = $('#cx-loc').value, desc = $('#cx-desc').value.trim();
        const id = 'meu-' + norm(name).replace(/[^a-z0-9]+/g, '-');
        S.custom.push({ id, name, groups: [g], group: g, loc: loc.split('').map((c) => (c === 'a' ? 'academia' : 'casa')), gear, tpl: TPL_BY_GROUP[g], pk: [PK_BY_GROUP[g]], sk: [], prim: GN[g], sec: '—', diff: 'Personalizado', equip: gear === 'bw' ? 'Peso corporal' : 'Com carga', start: desc || 'Exercício adicionado por você.', steps: [], resp: 'Expire na fase de esforço e inspire no retorno.', err: [], seg: 'Escolha uma carga e amplitude adequadas à sua capacidade.', nota: 'Exercício criado por você. Ilustração genérica do grupo muscular.', cal: gear === 'bw', custom: true, image: id + '.webp' });
        const pw = ui.pickFor && S.workouts.find((w) => w.id === ui.pickFor); if (pw) addItem(pw, id);
        save(); closeTop(); ui.cat = { q: '', group: g, loc: 'todos', gear: 'todos' }; render(); toast(pw ? `Adicionado ao catálogo e em ${pw.name}` : 'Exercício adicionado ao catálogo'); break;
      }
      case 'del-custom': {
        const id = el.dataset.id;
        ui.sheet = { type: 'confirm', title: 'Excluir exercício?', text: 'Ele sai do catálogo e dos seus treinos. O histórico já registrado continua nos relatórios.', yes: 'Excluir', run: () => { S.custom = S.custom.filter((e) => e.id !== id); S.workouts.forEach((w) => (w.items = w.items.filter((i) => i.exId !== id))); art.delete(id); ui.overlays = []; save(); render(); } };
        renderLayer(); break;
      }
      case 'cardio-toggle': { const c = (live.cardio = live.cardio || { type: 'Esteira', acc: 0, run: null }); if (c.run) { c.acc += (Date.now() - c.run) / 1000; c.run = null; } else c.run = Date.now(); render(); break; }
      case 'cardio-reset': live.cardio = { type: live.cardio.type, acc: 0, run: null }; render(); break;
      case 'cardio-save': { const c = live.cardio; const sec = c.acc + (c.run ? (Date.now() - c.run) / 1000 : 0); if (sec < 1) return; S.cardio.push({ id: uid(), date: Date.now(), type: c.type, sec: Math.round(sec) }); save(); live.cardio = { type: c.type, acc: 0, run: null }; render(); toast('Cardio salvo nos relatórios'); break; }
      case 'rest-start': startRest(ui.restPreset || 90); render(); break;
      case 'rest-plus': if (live.rest) { live.rest.end += 15000; live.rest.total += 15; } live.session ? renderLayerKeepScroll() : render(); break;
      case 'rest-stop': live.rest = null; live.session ? renderLayerKeepScroll() : render(); break;
      case 'finish': finishSession(); break;
      case 'cancel-session': ui.sheet = { type: 'confirm', title: 'Sair sem salvar?', text: 'As séries marcadas neste treino serão descartadas.', yes: 'Sair', run: () => { live.session = null; live.rest = null; } }; renderLayer(); break;
      case 'clear-demo': ui.sheet = { type: 'confirm', title: 'Apagar dados de exemplo?', text: 'Treinos, sessões e cardio de demonstração serão removidos. Seu nome e ajustes continuam.', yes: 'Apagar', run: () => { Object.assign(S, { workouts: [{ id: uid(), name: 'Meu primeiro treino', items: [] }], sessions: [], cardio: [], demo: false, created: Date.now() }); save(); ui.overlays = []; render(); } }; renderLayer(); break;
      case 'load-demo': seed(); save(); ui.overlays = []; render(); break;
      case 'reset': ui.sheet = { type: 'confirm', title: 'Apagar tudo?', text: 'Todos os seus dados deste aparelho serão apagados.', yes: 'Apagar tudo', run: () => { try { localStorage.removeItem(KEY); } catch (e) {} S = blank(); ui.overlays = []; live.session = null; render(); } }; renderLayer(); break;
    }
  }

  // ---------------- relógio ----------------
  setInterval(() => {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    if (live.session) set('sess-t', fmtTime((Date.now() - live.session.start) / 1000));
    if (live.cardio && live.cardio.run) set('cardio-t', fmtTime(live.cardio.acc + (Date.now() - live.cardio.run) / 1000));
    if (live.rest) {
      const left = (live.rest.end - Date.now()) / 1000;
      if (left <= 0) { live.rest = null; beep(); toast('Descanso terminado: próxima série!'); live.session ? renderLayerKeepScroll() : ui.tab === 'timer' && render(); return; }
      set('rb-t', fmtTime(left)); set('rest-t', fmtTime(left));
      const p = document.getElementById('rb-p'); if (p) p.style.width = (100 * left) / live.rest.total + '%';
      const rp = document.getElementById('ring-p'); if (rp) rp.setAttribute('stroke-dashoffset', 2 * Math.PI * 100 * (1 - left / live.rest.total));
    }
  }, 250);

  render();
  if (S.name) setTimeout(() => checkMissed(), 900);
})();
