// ============================================================
// js/views/dashboard.js — Dashboard principal
// ============================================================
window.Views = window.Views || {};

Views.dashboard = {
  title: 'Início',

  render() {
    const today    = DB.today();
    const stats    = DB.Tasks.stats();
    const habits   = DB.Habits.all();
    const active   = habits.filter(h => h.active !== false);
    const habDone  = active.filter(h => DB.Habits.isToday(h));
    const habPct   = active.length ? Math.round(habDone.length / active.length * 100) : 0;
    const focusMins= DB.Focus.todayMinutes();
    const gam      = DB.Gamification.state();
    const prog     = DB.Gamification.levelProgress();
    const streak   = DB.Gamification.streak();

    const now  = new Date();
    const hour = now.getHours();
    const greet= hour < 12 ? 'Bom dia ☀️' : hour < 18 ? 'Boa tarde 🌤️' : 'Boa noite 🌙';
    const dateStr = now.toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' });

    const { income, expense, balance } = DB.Finance.summary(now.getFullYear(), now.getMonth() + 1);
    const fmt = v => v.toLocaleString('pt-BR', { style:'currency', currency:'BRL' });

    const dueTasks = DB.Tasks.all().filter(t => (t.dueDate === today || !t.dueDate) && !t.completedAt);
    const overdue  = DB.Tasks.overdue();

    return `
    <div class="view-enter">

      <!-- Hero -->
      <div class="card-glass" style="padding:1.5rem;margin-bottom:1.25rem;background:linear-gradient(135deg,rgba(91,76,245,0.12),rgba(245,166,35,0.06));border-color:rgba(91,76,245,0.2);">
        <div class="row-between">
          <div>
            <div style="color:var(--text-2);font-size:0.85rem;margin-bottom:2px;">${greet}</div>
            <div style="font-family:Syne,sans-serif;font-size:1.4rem;font-weight:800;line-height:1.2;text-transform:capitalize;">${dateStr}</div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-family:Syne,sans-serif;font-size:1.3rem;font-weight:800;color:var(--accent);">Nv ${gam.level}</div>
            <div style="font-size:0.72rem;color:var(--text-3);">${gam.xp} XP</div>
          </div>
        </div>
        ${streak > 0 ? `
        <div style="margin-top:0.9rem;display:inline-flex;align-items:center;gap:6px;background:rgba(245,166,35,0.12);border:1px solid rgba(245,166,35,0.25);border-radius:99px;padding:4px 12px;font-size:0.78rem;font-weight:700;color:var(--accent);">
          🔥 ${streak} dia${streak > 1 ? 's' : ''} de sequência!
        </div>` : ''}
        <!-- XP bar -->
        <div style="margin-top:0.85rem;">
          <div class="progress-wrap" style="height:4px;">
            <div class="progress-fill" style="width:${Math.round(prog * 100)}%;background:linear-gradient(90deg,var(--primary),var(--accent));"></div>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div class="grid-3" style="margin-bottom:1.25rem;">
        <div class="stat-card" style="--stat-color:var(--success)">
          <div class="stat-emoji">✅</div>
          <div class="stat-value">${stats.todayDone}<span style="font-size:1rem;opacity:.5">/${stats.todayTotal}</span></div>
          <div class="stat-label">Tarefas hoje</div>
        </div>
        <div class="stat-card" style="--stat-color:var(--primary-light)">
          <div class="stat-emoji">🔄</div>
          <div class="stat-value">${habPct}<span style="font-size:1rem;opacity:.5">%</span></div>
          <div class="stat-label">Hábitos</div>
        </div>
        <div class="stat-card" style="--stat-color:var(--accent)">
          <div class="stat-emoji">🎯</div>
          <div class="stat-value">${focusMins}<span style="font-size:1rem;opacity:.5">m</span></div>
          <div class="stat-label">Foco hoje</div>
        </div>
      </div>

      <!-- Overdue alert -->
      ${overdue.length ? `
      <div style="background:var(--error-bg);border:1px solid rgba(245,83,79,0.25);border-radius:12px;padding:10px 14px;font-size:0.82rem;color:var(--error);margin-bottom:1rem;display:flex;align-items:center;gap:8px;cursor:pointer;" onclick="App.navigate('tasks')">
        <span>⚠️</span>
        <span>${overdue.length} tarefa${overdue.length > 1 ? 's' : ''} atrasada${overdue.length > 1 ? 's' : ''} — toque para ver</span>
        <span style="margin-left:auto;">→</span>
      </div>` : ''}

      <!-- Today's tasks -->
      <div style="margin-bottom:1.5rem;">
        <div class="row-between" style="margin-bottom:0.75rem;">
          <div class="section-title" style="margin:0;">Tarefas de Hoje</div>
          <button class="btn btn-ghost btn-sm" onclick="App.navigate('tasks')">Ver todas →</button>
        </div>
        <div class="stack stagger-children" id="dash-tasks">
          ${dueTasks.slice(0, 4).map(_dashTask).join('') || `
          <div class="empty-state" style="padding:1.5rem;">
            <div class="empty-emoji">🎉</div>
            <div class="empty-title">Dia livre!</div>
            <div class="empty-text">Sem tarefas pendentes para hoje</div>
            <button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="Views.tasks.openForm()">Criar tarefa</button>
          </div>`}
          ${dueTasks.length > 4 ? `<button class="btn btn-ghost btn-sm btn-block" onclick="App.navigate('tasks')">+ ${dueTasks.length - 4} mais tarefas</button>` : ''}
        </div>
      </div>

      <!-- Habits -->
      <div style="margin-bottom:1.5rem;">
        <div class="row-between" style="margin-bottom:0.75rem;">
          <div class="section-title" style="margin:0;">Hábitos</div>
          <button class="btn btn-ghost btn-sm" onclick="App.navigate('habits')">Ver todos →</button>
        </div>
        ${active.length ? `
        <div class="grid-2">
          ${active.slice(0, 4).map(_dashHabit).join('')}
        </div>` : `
        <div class="empty-state" style="padding:1.5rem;">
          <div class="empty-emoji">🌱</div>
          <div class="empty-title">Nenhum hábito cadastrado</div>
          <button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="App.navigate('habits')">Criar hábito</button>
        </div>`}
      </div>

      <!-- Finance -->
      <div style="margin-bottom:1.5rem;">
        <div class="row-between" style="margin-bottom:0.75rem;">
          <div class="section-title" style="margin:0;">Finanças do Mês</div>
          <button class="btn btn-ghost btn-sm" onclick="App.navigate('finance')">Detalhes →</button>
        </div>
        <div class="finance-hero">
          <div style="font-size:0.78rem;color:rgba(255,255,255,0.45);margin-bottom:4px;">Saldo</div>
          <div class="finance-balance ${balance >= 0 ? 'positive' : 'negative'}">${fmt(balance)}</div>
          <div class="grid-2" style="margin-top:1rem;gap:0.75rem;">
            <div style="background:rgba(16,214,142,0.1);border-radius:12px;padding:12px;">
              <div style="font-size:0.72rem;color:rgba(255,255,255,0.4);">↓ Receitas</div>
              <div style="font-family:Syne,sans-serif;font-weight:800;color:var(--success);font-size:1.1rem;">${fmt(income)}</div>
            </div>
            <div style="background:rgba(245,83,79,0.1);border-radius:12px;padding:12px;">
              <div style="font-size:0.72rem;color:rgba(255,255,255,0.4);">↑ Gastos</div>
              <div style="font-family:Syne,sans-serif;font-weight:800;color:var(--error);font-size:1.1rem;">${fmt(expense)}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div>
        <div class="section-title">Atalhos</div>
        <div class="grid-2" style="gap:0.6rem;">
          ${_quickBtn('◉','Modo Foco','focus','var(--accent)')}
          ${_quickBtn('✦','Hobbies','hobbies','var(--info)')}
          ${_quickBtn('▦','Planejamento','planning','var(--primary-light)')}
          ${_quickBtn('⬟','Conquistas','achievements','var(--warning)')}
        </div>
      </div>

    </div>`;
  },

  afterRender() {
    document.querySelectorAll('[data-dash-check]').forEach(btn => {
      btn.addEventListener('click', () => {
        DB.Tasks.toggle(btn.dataset.dashCheck);
        App.showToast('✅ +10 XP', 'success', 1500);
        App.render();
      });
    });
    document.querySelectorAll('[data-dash-habit]').forEach(btn => {
      btn.addEventListener('click', () => {
        DB.Habits.mark(btn.dataset.dashHabit);
        App.showToast('🔄 Hábito marcado! +15 XP', 'success', 1500);
        App.render();
      });
    });
  }
};

function _dashTask(t) {
  const pColors = { urgent:'var(--error)', high:'var(--warning)', medium:'var(--primary-light)', low:'var(--success)' };
  return `
  <div class="task-item ${t.completedAt ? 'completed' : ''}">
    <button class="task-check ${t.completedAt ? 'checked' : ''}" data-dash-check="${t.id}">
      ${t.completedAt ? '✓' : ''}
    </button>
    <div class="task-body">
      <div class="task-title">${_esc(t.title)}</div>
      <div class="task-meta">
        <span class="priority-dot" style="background:${pColors[t.priority || 'medium']}"></span>
        <span class="text-xs text-muted">${{urgent:'Urgente',high:'Alta',medium:'Média',low:'Baixa'}[t.priority||'medium']}</span>
        ${t.dueDate ? `<span class="task-meta-item">📅 ${_fmtDate(t.dueDate)}</span>` : ''}
        ${t.estimatedMinutes ? `<span class="task-meta-item">⏱ ${t.estimatedMinutes}m</span>` : ''}
      </div>
    </div>
  </div>`;
}

function _dashHabit(h) {
  const done = DB.Habits.isToday(h);
  const prog = DB.Habits.todayProgress(h);
  return `
  <div class="habit-card ${done ? 'completed' : ''}" data-dash-habit="${h.id}" style="cursor:pointer;">
    <div class="habit-header">
      <span style="font-size:1.4rem;">${h.emoji || '✦'}</span>
      <div class="habit-check-icon" style="${done ? 'background:var(--success);border-color:var(--success);color:#111;' : ''}">${done ? '✓' : ''}</div>
    </div>
    <div class="habit-name" style="font-size:0.85rem;">${_esc(h.name)}</div>
    <div style="margin-top:6px;">
      <div class="progress-wrap" style="height:4px;">
        <div class="progress-fill ${done ? 'success' : ''}" style="width:${prog * 100}%"></div>
      </div>
    </div>
  </div>`;
}

function _quickBtn(icon, label, view, color) {
  return `
  <button onclick="App.navigate('${view}')"
    style="display:flex;align-items:center;gap:0.75rem;padding:0.85rem 1rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);transition:all .2s;text-align:left;font-family:inherit;cursor:pointer;color:inherit;"
    onmouseover="this.style.borderColor='${color}50'" onmouseout="this.style.borderColor='var(--border)'">
    <span style="font-size:1.3rem;color:${color};">${icon}</span>
    <span style="font-weight:600;font-size:0.88rem;">${label}</span>
  </button>`;
}

function _fmtDate(s) {
  if (!s) return '';
  return new Date(s + 'T00:00:00').toLocaleDateString('pt-BR', { day:'numeric', month:'short' });
}
function _esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
