/* ============================================================
   db.js — Camada de dados do RoutineApp
   localStorage como store; API consistente em todo o app.
   Expõe window.DB globalmente.
   ============================================================ */

const DB = (() => {
  // ── Primitivos ────────────────────────────────────────────────
  const read  = (k, d = []) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; } catch { return d; } };
  const write = (k, v)      => localStorage.setItem(k, JSON.stringify(v));
  const uid   = ()          => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = ()          => new Date().toISOString().slice(0, 10);

  // ── Settings ──────────────────────────────────────────────────
  const Settings = {
    get: (k, d) => { const s = read('settings', {}); return s[k] !== undefined ? s[k] : d; },
    set: (k, v) => { const s = read('settings', {}); s[k] = v; write('settings', s); },
    all: ()     => read('settings', {}),
  };

  // ── Generic CRUD factory (all / get / create / update / delete / save) ──
  const store = (key, defaults = []) => ({
    all:    ()         => read(key, defaults),
    list:   ()         => read(key, defaults),           // alias
    get:    (id)       => read(key, defaults).find(x => x.id === id) ?? null,
    create: (item)     => { const arr = read(key, defaults); const n = { ...item, id: uid(), createdAt: new Date().toISOString() }; write(key, [...arr, n]); return n; },
    add:    (item)     => { const arr = read(key, defaults); const n = { ...item, id: uid(), createdAt: new Date().toISOString() }; write(key, [...arr, n]); return n; }, // alias
    update: (id, patch)=> { write(key, read(key, defaults).map(x => x.id === id ? { ...x, ...patch, updatedAt: new Date().toISOString() } : x)); },
    delete: (id)       => { write(key, read(key, defaults).filter(x => x.id !== id)); },
    remove: (id)       => { write(key, read(key, defaults).filter(x => x.id !== id)); }, // alias
    save:   (arr)      => write(key, arr),
    clear:  ()         => write(key, []),
    reorder:(srcId, dstId) => {
      const arr = read(key, defaults);
      const si = arr.findIndex(x => x.id === srcId);
      const di = arr.findIndex(x => x.id === dstId);
      if (si < 0 || di < 0) return;
      const [item] = arr.splice(si, 1);
      arr.splice(di, 0, item);
      write(key, arr);
    },
  });

  // ── Tasks ─────────────────────────────────────────────────────
  const Tasks = {
    ...store('tasks'),
    today:   ()    => Tasks.all().filter(t => !t.dueDate || t.dueDate === today()),
    overdue: ()    => Tasks.all().filter(t => t.dueDate && t.dueDate < today() && !t.completedAt),
    byDate:  (d)   => Tasks.all().filter(t => t.dueDate === d),
    toggle:  (id)  => {
      const t = Tasks.get(id); if (!t) return;
      const done = !t.completedAt;
      Tasks.update(id, { completedAt: done ? new Date().toISOString() : null });
      if (done) {
        Gamification.addXp(10, 'Tarefa concluída ✅');
        Gamification.unlock('first_task');
        if (t.recurrence && t.recurrence !== 'none') {
          const base = new Date((t.dueDate || today()) + 'T00:00:00');
          if (t.recurrence === 'daily')   base.setDate(base.getDate() + 1);
          if (t.recurrence === 'weekly')  base.setDate(base.getDate() + 7);
          if (t.recurrence === 'monthly') base.setMonth(base.getMonth() + 1);
          const { id: _, createdAt: __, completedAt: ___, ...rest } = t;
          Tasks.create({ ...rest, dueDate: base.toISOString().slice(0, 10), completedAt: null });
        }
      }
    },
    stats: () => {
      const all = Tasks.all(), td = today();
      const todayT = all.filter(t => !t.dueDate || t.dueDate === td);
      return {
        total:      all.length,
        todayTotal: todayT.length,
        todayDone:  todayT.filter(t => !!t.completedAt).length,
        overdue:    all.filter(t => t.dueDate && t.dueDate < td && !t.completedAt).length,
        pending:    all.filter(t => !t.completedAt).length,
      };
    },
  };

  // ── Habits ────────────────────────────────────────────────────
  const Habits = {
    ...store('habits'),
    mark: (id) => {
      const h = Habits.get(id); if (!h) return;
      const td = today();
      const completions = { ...(h.completions || {}) };
      completions[td] = (completions[td] || 0) + 1;
      Habits.update(id, { completions });
      if (completions[td] >= (h.targetCount || 1)) {
        Gamification.addXp(15, 'Hábito concluído 🔄');
        Gamification.updateStreak();
      }
    },
    isToday:      h => ((h.completions || {})[today()] || 0) >= (h.targetCount || 1),
    todayProgress:h => Math.min(((h.completions || {})[today()] || 0) / (h.targetCount || 1), 1),
    streak: h => {
      let s = 0, d = new Date();
      while (true) {
        const k = d.toISOString().slice(0, 10);
        if ((h.completions || {})[k] >= (h.targetCount || 1)) { s++; d.setDate(d.getDate() - 1); } else break;
      }
      return s;
    },
    grid30: h => Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (29 - i));
      const k = d.toISOString().slice(0, 10);
      const c = (h.completions || {})[k] || 0, t = h.targetCount || 1;
      return c === 0 ? 'none' : c >= t ? 'done' : 'partial';
    }),
  };

  // ── Finance ───────────────────────────────────────────────────
  const _defaultCats = [
    { id:'cat_food',      name:'Alimentação',  emoji:'🍽️',  color:'#10d68e' },
    { id:'cat_transport', name:'Transporte',   emoji:'🚗',  color:'#4facfe' },
    { id:'cat_health',    name:'Saúde',        emoji:'💊',  color:'#f5534f' },
    { id:'cat_education', name:'Educação',     emoji:'📚',  color:'#8b5cf6' },
    { id:'cat_leisure',   name:'Lazer',        emoji:'🎬',  color:'#f5a623' },
    { id:'cat_home',      name:'Casa',         emoji:'🏠',  color:'#5b4cf5' },
    { id:'cat_shopping',  name:'Compras',      emoji:'🛍️', color:'#ec4899' },
    { id:'cat_salary',    name:'Salário',      emoji:'💰',  color:'#10d68e' },
    { id:'cat_freelance', name:'Freelance',    emoji:'💻',  color:'#4facfe' },
    { id:'cat_invest',    name:'Investimento', emoji:'📈',  color:'#f5a623' },
    { id:'cat_other',     name:'Outros',       emoji:'📌',  color:'#9999b5' },
  ];

  const Finance = {
    ...store('transactions'),
    categories: () => {
      const saved = read('categories', null);
      if (saved) return saved;
      write('categories', _defaultCats); return _defaultCats;
    },
    getCategory: id => Finance.categories().find(c => c.id === id) || _defaultCats.at(-1),
    addCategory: cat => { const cats = Finance.categories(); const n = { ...cat, id: 'cat_' + uid() }; write('categories', [...cats, n]); return n; },
    summary: (year, month) => {
      const txns = Finance.all().filter(t => { const d = new Date(t.date); return d.getFullYear() === year && d.getMonth() + 1 === month; });
      let income = 0, expense = 0; const byCategory = {};
      for (const t of txns) {
        if (t.type === 'income') income += t.amount;
        else { expense += t.amount; byCategory[t.categoryId] = (byCategory[t.categoryId] || 0) + t.amount; }
      }
      return { income, expense, balance: income - expense, byCategory, transactions: txns };
    },
    budget:    () => Settings.get('monthlyBudget', 0),
    setBudget: v  => Settings.set('monthlyBudget', v),
  };

  // ── Goals ─────────────────────────────────────────────────────
  const Goals = {
    ...store('goals'),
    toggleStep: (goalId, stepId) => {
      const g = Goals.get(goalId); if (!g) return;
      const steps = (g.steps || []).map(s =>
        s.id === stepId ? { ...s, completed: !s.completed, completedAt: !s.completed ? new Date().toISOString() : null } : s
      );
      const allDone = steps.length > 0 && steps.every(s => s.completed);
      Goals.update(goalId, { steps, completed: allDone });
      Gamification.addXp(25, 'Etapa concluída 🎯');
      if (allDone) { Gamification.addXp(100, 'Meta concluída! 🏆'); Gamification.unlock('goal_done'); }
    },
    progress: g => {
      if (!g.steps || g.steps.length === 0) return g.completed ? 1 : 0;
      return g.steps.filter(s => s.completed).length / g.steps.length;
    },
    daysLeft: g => g.deadline ? Math.ceil((new Date(g.deadline) - new Date()) / 86400000) : null,
  };

  // ── Hobbies ───────────────────────────────────────────────────
  const Hobbies = {
    ...store('hobbies'),
    logSession: (id, data) => {
      const h = Hobbies.get(id); if (!h) return;
      const sessions = [...(h.sessions || []), { ...data, id: uid() }];
      const totalMinutes = sessions.reduce((s, x) => s + (x.minutes || 0), 0);
      const td = today();
      const weeklyMinutes = sessions.filter(s => {
        const sd = new Date(s.date + 'T00:00:00'), now = new Date();
        const ws = new Date(now); ws.setDate(now.getDate() - now.getDay());
        return sd >= ws;
      }).reduce((s, x) => s + (x.minutes || 0), 0);
      Hobbies.update(id, { sessions, totalMinutes, weeklyMinutes });
      Gamification.addXp(5, 'Sessão de hobby registrada ✦');
      Gamification.unlock('hobby_first');
    },
    weeklyMinutes: h => {
      const now = new Date(), ws = new Date(now); ws.setDate(now.getDate() - now.getDay());
      return (h.sessions || []).filter(s => new Date(s.date + 'T00:00:00') >= ws).reduce((s, x) => s + (x.minutes || 0), 0);
    },
    totalMinutes: h => (h.sessions || []).reduce((s, x) => s + (x.minutes || 0), 0),
  };

  // ── Focus ─────────────────────────────────────────────────────
  const Focus = {
    ...store('focusSessions'),
    saveSession: data => {
      const s = Focus.create(data);
      Gamification.addXp(20, 'Sessão Pomodoro concluída 🎯');
      Gamification.unlock('focus_first');
      const total = Focus.all().filter(s => s.completed).length;
      if (total >= 10) Gamification.unlock('focus_10');
      const txn = Finance.all().length;
      if (txn >= 30) Gamification.unlock('saver');
      return s;
    },
    todayMinutes:  () => Focus.all().filter(s => s.completed && s.startedAt?.startsWith(today())).reduce((a, s) => a + (s.durationMinutes || 0), 0),
    todaySessions: () => Focus.all().filter(s => s.completed && s.startedAt?.startsWith(today())),
  };

  // ── Planning ──────────────────────────────────────────────────
  const Planning = {
    notes:   ()         => read('planningNotes', {}),
    setNote: (date, t)  => { const n = Planning.notes(); n[date] = t; write('planningNotes', n); },
    getNote: date       => Planning.notes()[date] || '',
  };

  // ── Gamification ──────────────────────────────────────────────
  const _defaultAchs = [
    { id:'first_task',  title:'Primeira Tarefa',    emoji:'✅', desc:'Conclua sua primeira tarefa',       xp:50,  unlocked:false },
    { id:'streak_3',    title:'3 Dias Seguidos',     emoji:'🔥', desc:'3 dias consecutivos de hábitos',   xp:75,  unlocked:false },
    { id:'streak_7',    title:'Uma Semana!',          emoji:'🌟', desc:'7 dias consecutivos de hábitos',   xp:150, unlocked:false },
    { id:'streak_30',   title:'Mês Perfeito',         emoji:'🏆', desc:'30 dias consecutivos',             xp:500, unlocked:false },
    { id:'focus_first', title:'Primeiro Foco',        emoji:'🎯', desc:'Complete uma sessão Pomodoro',     xp:50,  unlocked:false },
    { id:'focus_10',    title:'Concentração Total',   emoji:'🧠', desc:'10 sessões Pomodoro concluídas',   xp:200, unlocked:false },
    { id:'goal_first',  title:'Sonhador',             emoji:'🚀', desc:'Crie sua primeira meta',           xp:50,  unlocked:false },
    { id:'goal_done',   title:'Realizador',           emoji:'🎉', desc:'Conclua uma meta completa',        xp:300, unlocked:false },
    { id:'saver',       title:'Poupador',             emoji:'💰', desc:'Registre 30 transações',           xp:100, unlocked:false },
    { id:'hobby_first', title:'Apaixonado',           emoji:'✦',  desc:'Registre seu primeiro hobby',     xp:50,  unlocked:false },
    { id:'level_5',     title:'Nível 5',             emoji:'⭐', desc:'Alcance o nível 5',                xp:200, unlocked:false },
    { id:'level_10',    title:'Veterano',             emoji:'💎', desc:'Alcance o nível 10',              xp:500, unlocked:false },
  ];

  const Gamification = {
    XP_PER_LEVEL: 100,
    state: () => ({ xp: Settings.get('xp',0), level: Settings.get('level',1), streak: Settings.get('streak',0) }),
    xp:     () => Settings.get('xp', 0),
    level:  () => Settings.get('level', 1),
    streak: () => Settings.get('streak', 0),
    levelProgress: () => {
      const xp = Settings.get('xp', 0), lv = Settings.get('level', 1);
      return xp / (lv * Gamification.XP_PER_LEVEL);
    },
    addXp: (amount, reason) => {
      let xp = Settings.get('xp', 0) + amount;
      let lv = Settings.get('level', 1);
      let leveled = false;
      while (xp >= lv * Gamification.XP_PER_LEVEL) { xp -= lv * Gamification.XP_PER_LEVEL; lv++; leveled = true; }
      Settings.set('xp', xp); Settings.set('level', lv);
      if (leveled) {
        Gamification.unlock('level_' + lv);
        document.dispatchEvent(new CustomEvent('levelup', { detail: { level: lv } }));
      }
      document.dispatchEvent(new CustomEvent('xp-gained', { detail: { amount, reason, xp, level: lv } }));
    },
    updateStreak: () => {
      const last = Settings.get('lastStreakDate', ''), td = today();
      if (last === td) return;
      const yd = new Date(); yd.setDate(yd.getDate() - 1);
      const ydStr = yd.toISOString().slice(0, 10);
      const s = last === ydStr ? Settings.get('streak', 0) + 1 : 1;
      Settings.set('streak', s); Settings.set('lastStreakDate', td);
      if (s >= 3)  Gamification.unlock('streak_3');
      if (s >= 7)  Gamification.unlock('streak_7');
      if (s >= 30) Gamification.unlock('streak_30');
    },
    achievements: () => { const s = read('achievements', null); if (s) return s; write('achievements', _defaultAchs); return _defaultAchs; },
    unlock: id => {
      const achs = Gamification.achievements();
      const a = achs.find(a => a.id === id);
      if (!a || a.unlocked) return;
      a.unlocked = true; a.unlockedAt = new Date().toISOString();
      write('achievements', achs);
      document.dispatchEvent(new CustomEvent('achievement-unlocked', { detail: a }));
    },
  };

  return { Settings, Tasks, Habits, Finance, Goals, Hobbies, Focus, Planning, Gamification, uid, today };
})();

window.DB = DB;
