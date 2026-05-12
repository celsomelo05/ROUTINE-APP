// ============================================================
// js/views/planning.js — Calendário e planejamento semanal
// ============================================================
window.Views = window.Views || {};

Views.planning = {
  title: 'Planejamento',
  _selected: DB.today(),
  _viewMonth: null,

  render() {
    if (!this._viewMonth) {
      const n = new Date();
      this._viewMonth = new Date(n.getFullYear(), n.getMonth(), 1);
    }
    const tasks = DB.Tasks.all();
    const today = DB.today();
    const selDate = this._selected;

    const year  = this._viewMonth.getFullYear();
    const month = this._viewMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month+1, 0).getDate();
    const monthName = this._viewMonth.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});

    // Days with tasks
    const taskDates = new Set(tasks.map(t=>t.dueDate).filter(Boolean));

    // Build calendar cells
    let cells = '';
    const dayNames = ['D','S','T','Q','Q','S','S'];
    cells += dayNames.map(d=>`<div class="cal-day-name">${d}</div>`).join('');

    for (let i=0; i<firstDay; i++) {
      const prevD = new Date(year, month, -firstDay+i+1);
      cells += `<div class="cal-day other-month">${prevD.getDate()}</div>`;
    }
    for (let d=1; d<=daysInMonth; d++) {
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const isToday = dateStr === today;
      const isSel   = dateStr === selDate;
      const hasTasks= taskDates.has(dateStr);
      cells += `<div class="cal-day ${isToday?'today':''} ${isSel&&!isToday?'selected':''}" onclick="Views.planning._selected='${dateStr}';App.render();">
        ${d}${hasTasks?`<div class="cal-dot"></div>`:''}
      </div>`;
    }

    // Selected day tasks
    const dayTasks = tasks.filter(t=>t.dueDate===selDate);
    const fmtSel   = new Date(selDate+'T00:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});

    return `
    <div class="view-enter">
      <div class="view-header">
        <div class="view-title">Planejamento</div>
        <button class="btn btn-primary" onclick="Views.planning._newForDate()">+ Tarefa</button>
      </div>

      <div class="card" style="margin-bottom:1.25rem;padding:1rem;">
        <div class="calendar-header">
          <button class="btn btn-ghost btn-icon" onclick="Views.planning._prevMonth()">‹</button>
          <span style="font-family:Syne;font-weight:700;text-transform:capitalize;">${monthName}</span>
          <button class="btn btn-ghost btn-icon" onclick="Views.planning._nextMonth()">›</button>
        </div>
        <div class="calendar-grid">${cells}</div>
      </div>

      <!-- Selected day -->
      <div>
        <div class="row-between" style="margin-bottom:0.75rem;">
          <div>
            <div class="section-title" style="margin:0;text-transform:capitalize;">${fmtSel}</div>
            ${selDate===today?`<span class="badge badge-primary" style="margin-top:4px;">Hoje</span>`:''}
          </div>
          <button class="btn btn-ghost btn-sm" onclick="Views.planning._newForDate()">+ Tarefa</button>
        </div>
        ${dayTasks.length ? `
        <div class="stack stagger-children">
          ${dayTasks.map(t=>{
            const pColors={urgent:'var(--error)',high:'var(--warning)',medium:'var(--primary-light)',low:'var(--success)'};
            return `
            <div class="task-item ${t.completedAt?'completed':''}">
              <button class="task-check ${t.completedAt?'checked':''}" onclick="DB.Tasks.toggle('${t.id}');App.render();">${t.completedAt?'✓':''}</button>
              <div class="task-body">
                <div class="task-title">${t.title}</div>
                <div class="task-meta">
                  <span class="priority-dot" style="background:${pColors[t.priority||'medium']}"></span>
                  <span class="text-xs text-muted">${t.priority||'Média'}</span>
                  ${t.estimatedMinutes?`<span class="task-meta-item">⏱ ${t.estimatedMinutes}min</span>`:''}
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>` : `
        <div class="empty-state" style="padding:1.5rem;">
          <div class="empty-emoji">📅</div>
          <div class="empty-title">Dia livre!</div>
          <div class="empty-text">Nenhuma tarefa para este dia</div>
        </div>`}
      </div>

      <!-- Weekly overview -->
      <div style="margin-top:1.5rem;">
        <div class="section-title">Visão Semanal</div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;">
          ${this._weeklyOverview(tasks, today)}
        </div>
      </div>
    </div>`;
  },

  _weeklyOverview(tasks, today) {
    const d = new Date(today+'T00:00:00');
    const dayOfWeek = d.getDay();
    const monday = new Date(d); monday.setDate(d.getDate() - dayOfWeek + (dayOfWeek===0?-6:1));
    const dayNames=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
    return dayNames.map((dn,i)=>{
      const dd = new Date(monday); dd.setDate(monday.getDate()+i);
      const key = `${dd.getFullYear()}-${String(dd.getMonth()+1).padStart(2,'0')}-${String(dd.getDate()).padStart(2,'0')}`;
      const cnt = tasks.filter(t=>t.dueDate===key).length;
      const done= tasks.filter(t=>t.dueDate===key&&t.completedAt).length;
      const isT = key===today;
      return `<div style="text-align:center;padding:8px 4px;border-radius:10px;background:${isT?'rgba(91,76,245,0.15)':'var(--surface)'};border:1px solid ${isT?'rgba(91,76,245,0.3)':'var(--border)'};cursor:pointer;" onclick="Views.planning._selected='${key}';App.render();">
        <div style="font-size:0.65rem;color:var(--text-3);margin-bottom:4px;">${dn}</div>
        <div style="font-family:Syne;font-size:1rem;font-weight:700;${isT?'color:var(--primary-light)':''};">${dd.getDate()}</div>
        ${cnt>0?`<div style="font-size:0.65rem;color:${done===cnt?'var(--success)':'var(--accent)'};">${done}/${cnt}</div>`:''}
      </div>`;
    }).join('');
  },

  _prevMonth() { this._viewMonth.setMonth(this._viewMonth.getMonth()-1); App.render(); },
  _nextMonth() { this._viewMonth.setMonth(this._viewMonth.getMonth()+1); App.render(); },
  _newForDate() { Views.tasks.openForm(); },
  afterRender() {},
};
