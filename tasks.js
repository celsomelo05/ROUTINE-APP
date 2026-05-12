// ============================================================
// js/views/tasks.js — Gerenciamento completo de Tarefas
// ============================================================

window.Views = window.Views || {};

Views.tasks = {
  title: 'Tarefas',
  _filter: 'today',
  _dragSrc: null,

  render() {
    const all    = DB.Tasks.all();
    const today  = DB.today();
    const filter = this._filter;

    const lists = {
      all:       all,
      today:     all.filter(t => t.dueDate === today || (!t.dueDate && !t.completedAt)),
      pending:   all.filter(t => !t.completedAt),
      completed: all.filter(t => !!t.completedAt),
      overdue:   all.filter(t => t.dueDate && t.dueDate < today && !t.completedAt),
    };

    const shown   = lists[filter] || all;
    const done    = lists.today.filter(t => !!t.completedAt).length;
    const total   = lists.today.length;
    const pct     = total ? Math.round((done / total) * 100) : 0;

    return `
    <div class="view-enter">
      <div class="view-header">
        <div>
          <div class="view-title">Tarefas</div>
          <div class="view-subtitle">${done} de ${total} concluídas hoje</div>
        </div>
        <button class="btn btn-primary" onclick="Views.tasks.openForm()">+ Nova</button>
      </div>

      <!-- Progresso do dia -->
      <div class="card" style="margin-bottom:1.25rem;padding:1rem;">
        <div class="row-between" style="margin-bottom:8px;">
          <span style="font-size:0.82rem;color:var(--text-2);">Progresso de Hoje</span>
          <span style="font-family:Syne;font-weight:700;color:var(--primary-light);">${pct}%</span>
        </div>
        <div class="progress-wrap" style="height:8px;">
          <div class="progress-fill" style="width:${pct}%"></div>
        </div>
      </div>

      <!-- Filtros -->
      <div class="tabs" style="margin-bottom:1.25rem;">
        ${[['today','Hoje'],['all','Todas'],['pending','Pendentes'],['completed','Concluídas'],['overdue','Atrasadas']].map(([k,l]) => `
          <button class="tab-btn ${filter===k?'active':''}" onclick="Views.tasks._filter='${k}';App.render();">${l}${lists[k].length?' <span style=\'opacity:.7;font-size:.7em;\'>'+lists[k].length+'</span>':''}</button>
        `).join('')}
      </div>

      <!-- Task list -->
      <div class="stack stagger-children" id="task-list">
        ${shown.length ? shown.map(t => this._taskCard(t)).join('') : `
          <div class="empty-state">
            <div class="empty-emoji">📝</div>
            <div class="empty-title">${filter==='completed'?'Nenhuma concluída':'Nenhuma tarefa aqui!'}</div>
            <div class="empty-text">Toque em "+ Nova" para criar</div>
            ${filter==='today'?`<button class="btn btn-primary btn-sm" style="margin-top:0.5rem;" onclick="Views.tasks.openForm()">Criar tarefa</button>`:''}
          </div>`}
      </div>
    </div>`;
  },

  afterRender() {
    // Drag & drop reorder
    document.querySelectorAll('.task-item[draggable]').forEach(el => {
      el.addEventListener('dragstart', e => {
        this._dragSrc = el;
        el.classList.add('dragging');
      });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
      el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drag-over'); });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', e => {
        e.preventDefault();
        el.classList.remove('drag-over');
        if (this._dragSrc && this._dragSrc !== el) {
          const srcId = this._dragSrc.dataset.id;
          const dstId = el.dataset.id;
          DB.Tasks.reorder(srcId, dstId);
          App.render();
        }
      });
    });

    // Checkbox
    document.querySelectorAll('[data-task-check]').forEach(btn => {
      btn.addEventListener('click', () => {
        DB.Tasks.toggle(btn.dataset.taskCheck);
        btn.classList.add('just-checked');
        App.showToast(btn.classList.contains('checked') ? '✅ Tarefa concluída! +10 XP' : 'Tarefa reaberta', 'success');
        setTimeout(() => App.render(), 300);
      });
    });

    // Delete
    document.querySelectorAll('[data-task-delete]').forEach(btn => {
      btn.addEventListener('click', () => {
        App.confirm('Excluir tarefa?', 'Esta ação não pode ser desfeita.').then(ok => {
          if (ok) { DB.Tasks.delete(btn.dataset.taskDelete); App.render(); }
        });
      });
    });

    // Edit
    document.querySelectorAll('[data-task-edit]').forEach(btn => {
      btn.addEventListener('click', () => this.openForm(btn.dataset.taskEdit));
    });
  },

  _taskCard(t) {
    const pColors = { urgent:'var(--error)', high:'var(--warning)', medium:'var(--primary-light)', low:'var(--success)' };
    const pLabels = { urgent:'Urgente', high:'Alta', medium:'Média', low:'Baixa' };
    const recLabels = { none:'', daily:'Diária', weekly:'Semanal', monthly:'Mensal' };
    const today = DB.today();
    const isOverdue = t.dueDate && t.dueDate < today && !t.completedAt;

    return `
    <div class="task-item ${t.completedAt?'completed':''} ${isOverdue?'overdue':''}"
         draggable="true" data-id="${t.id}"
         style="border-color:${isOverdue?'rgba(245,83,79,0.3)':''}">
      <button class="task-check ${t.completedAt?'checked':''}" data-task-check="${t.id}" aria-label="Concluir">
        ${t.completedAt ? '✓' : ''}
      </button>
      <div class="task-body">
        <div class="task-title">${t.title}</div>
        ${t.description ? `<div class="text-sm text-muted" style="margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${t.description}</div>` : ''}
        <div class="task-meta" style="margin-top:6px;">
          <span class="badge priority-${t.priority||'medium'}">${pLabels[t.priority||'medium']}</span>
          ${t.dueDate ? `<span class="task-meta-item ${isOverdue?'text-error':''}">📅 ${_fmtDate(t.dueDate)}${isOverdue?' · atrasada':''}</span>` : ''}
          ${t.recurrence && t.recurrence!=='none' ? `<span class="task-meta-item">🔄 ${recLabels[t.recurrence]}</span>` : ''}
          ${t.estimatedMinutes ? `<span class="task-meta-item">⏱ ${t.estimatedMinutes}min</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button class="btn-icon" data-task-edit="${t.id}" title="Editar" style="width:32px;height:32px;font-size:0.85rem;">✎</button>
        <button class="btn-icon" data-task-delete="${t.id}" title="Excluir" style="width:32px;height:32px;font-size:0.85rem;color:var(--error);">✕</button>
      </div>
      <div class="drag-handle" title="Arrastar">⠿</div>
    </div>`;
  },

  openForm(id = null) {
    const task = id ? DB.Tasks.get(id) : null;
    App.openModal(task ? 'Editar Tarefa' : 'Nova Tarefa', `
      <div class="form-group">
        <label class="form-label">Título *</label>
        <input id="tf-title" class="form-control" placeholder="O que precisa ser feito?" value="${task?.title||''}" maxlength="100">
      </div>
      <div class="form-group">
        <label class="form-label">Descrição</label>
        <textarea id="tf-desc" class="form-control" placeholder="Mais detalhes..." rows="2">${task?.description||''}</textarea>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Prazo</label>
          <input id="tf-date" class="form-control" type="date" value="${task?.dueDate||''}">
        </div>
        <div class="form-group">
          <label class="form-label">Tempo estimado</label>
          <input id="tf-mins" class="form-control" type="number" min="5" max="480" placeholder="30" value="${task?.estimatedMinutes||30}">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Prioridade</label>
        <div class="choice-group" id="tf-priority">
          ${['low','medium','high','urgent'].map(p => `
            <button class="choice-btn ${(task?.priority||'medium')===p?'active':''}" data-val="${p}"
              onclick="document.querySelectorAll('#tf-priority .choice-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');">
              ${{low:'Baixa',medium:'Média',high:'Alta',urgent:'Urgente'}[p]}
            </button>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Repetição</label>
        <div class="choice-group" id="tf-recurrence">
          ${['none','daily','weekly','monthly'].map(r => `
            <button class="choice-btn ${(task?.recurrence||'none')===r?'active':''}" data-val="${r}"
              onclick="document.querySelectorAll('#tf-recurrence .choice-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');">
              ${{none:'Nenhuma',daily:'Diária',weekly:'Semanal',monthly:'Mensal'}[r]}
            </button>`).join('')}
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="Views.tasks._save('${id||''}')">Salvar</button>
      </div>
    `);
  },

  _save(id) {
    const title = document.getElementById('tf-title')?.value.trim();
    if (!title) { App.showToast('Informe um título', 'error'); return; }

    const data = {
      title,
      description:        document.getElementById('tf-desc')?.value.trim(),
      dueDate:            document.getElementById('tf-date')?.value || null,
      estimatedMinutes:   parseInt(document.getElementById('tf-mins')?.value) || 30,
      priority:           document.querySelector('#tf-priority .choice-btn.active')?.dataset.val || 'medium',
      recurrence:         document.querySelector('#tf-recurrence .choice-btn.active')?.dataset.val || 'none',
    };

    if (id) {
      DB.Tasks.update(id, data);
      App.showToast('Tarefa atualizada!', 'success');
    } else {
      DB.Tasks.create(data);
      DB.Gamification.unlock('first_task');
      App.showToast('Tarefa criada! 🎉', 'success');
    }
    App.closeModal();
    App.render();
  }
};

function _fmtDate(s) {
  if (!s) return '';
  const d = new Date(s + 'T00:00:00');
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}
