// ============================================================
// js/views/habits.js — Hábitos com streak e grade de consistência
// ============================================================

window.Views = window.Views || {};

Views.habits = {
  title: 'Hábitos',
  _tab: 'today',

  render() {
    const habits = DB.Habits.all();
    const today  = DB.today();
    const active = habits.filter(h => h.active !== false);
    const done   = active.filter(h => (h.completions||{})[today] >= (h.targetCount||1));
    const pct    = active.length ? Math.round(done.length/active.length*100) : 0;

    return `
    <div class="view-enter">
      <div class="view-header">
        <div>
          <div class="view-title">Hábitos</div>
          <div class="view-subtitle">${done.length}/${active.length} concluídos hoje · ${pct}%</div>
        </div>
        <button class="btn btn-primary" onclick="Views.habits.openForm()">+ Novo</button>
      </div>

      <!-- Progresso geral -->
      <div class="card" style="margin-bottom:1.25rem;padding:1rem;">
        <div class="row-between" style="margin-bottom:8px;">
          <span class="text-sm text-muted">Consistência de Hoje</span>
          <span style="font-family:Syne;font-weight:700;color:var(--success);">${pct}%</span>
        </div>
        <div class="progress-wrap" style="height:8px;">
          <div class="progress-fill success" style="width:${pct}%"></div>
        </div>
        ${DB.Gamification.streak() > 0 ? `
        <div style="margin-top:10px;font-size:0.82rem;color:var(--accent);font-weight:700;">
          🔥 Sequência: ${DB.Gamification.streak()} dia${DB.Gamification.streak()>1?'s':''}
        </div>` : ''}
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button class="tab-btn ${this._tab==='today'?'active':''}" onclick="Views.habits._tab='today';App.render();">Hoje</button>
        <button class="tab-btn ${this._tab==='all'?'active':''}" onclick="Views.habits._tab='all';App.render();">Todos</button>
        <button class="tab-btn ${this._tab==='stats'?'active':''}" onclick="Views.habits._tab='stats';App.render();">Estatísticas</button>
      </div>

      ${this._tab === 'today'  ? this._renderToday(active, today) : ''}
      ${this._tab === 'all'    ? this._renderAll(habits, today) : ''}
      ${this._tab === 'stats'  ? this._renderStats(active, today) : ''}
    </div>`;
  },

  _renderToday(habits, today) {
    if (!habits.length) return `<div class="empty-state"><div class="empty-emoji">🌱</div><div class="empty-title">Nenhum hábito ativo</div><button class="btn btn-primary btn-sm" style="margin-top:8px;" onclick="Views.habits.openForm()">Criar hábito</button></div>`;
    return `<div class="stack stagger-children">${habits.map(h => this._habitCard(h, today)).join('')}</div>`;
  },

  _renderAll(habits, today) {
    if (!habits.length) return `<div class="empty-state"><div class="empty-emoji">🌱</div><div class="empty-title">Nenhum hábito</div></div>`;
    return `<div class="stack stagger-children">${habits.map(h => this._habitCardFull(h, today)).join('')}</div>`;
  },

  _renderStats(habits, today) {
    if (!habits.length) return `<div class="empty-state"><div class="empty-emoji">📊</div><div class="empty-title">Sem dados</div></div>`;
    return `
    <div class="stack">
      ${habits.map(h => {
        const streak  = DB.Habits.streak(h.id);
        const consist = DB.Habits.consistency(h.id, 30);
        const grid    = DB.Habits.grid(h.id, 28);
        const color   = ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc'][habits.indexOf(h) % 6];
        return `
        <div class="card">
          <div style="display:flex;align-items:center;gap:0.75rem;margin-bottom:1rem;">
            <span style="font-size:1.6rem;">${h.emoji||'✦'}</span>
            <div>
              <div style="font-weight:700;">${h.name}</div>
              <div class="text-xs text-muted">${h.frequency==='daily'?'Diário':h.frequency==='weekly'?'Semanal':'Personalizado'}</div>
            </div>
            <div style="margin-left:auto;text-align:right;">
              <div style="font-family:Syne;font-size:1.3rem;font-weight:800;color:var(--accent);">🔥${streak}</div>
              <div class="text-xs text-muted">dias</div>
            </div>
          </div>
          <div class="row-between text-sm text-muted" style="margin-bottom:6px;">
            <span>Consistência (30d)</span>
            <span style="font-weight:700;color:${color};">${Math.round(consist*100)}%</span>
          </div>
          <div class="progress-wrap" style="margin-bottom:1rem;">
            <div class="progress-fill" style="width:${consist*100}%;background:${color};"></div>
          </div>
          <div class="section-title">Últimos 28 dias</div>
          <div class="consistency-grid">
            ${grid.map(done => `<div class="cg-cell ${done?'done':''}"></div>`).join('')}
          </div>
        </div>`;
      }).join('')}
    </div>`;
  },

  _habitCard(h, today) {
    const count  = (h.completions||{})[today] || 0;
    const target = h.targetCount || 1;
    const done   = count >= target;
    const prog   = Math.min(count/target, 1);
    const streak = DB.Habits.streak(h.id);
    const colors = ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc'];
    const color  = h.color || colors[DB.Habits.all().indexOf(h) % colors.length];

    return `
    <div class="habit-card ${done?'completed':''}" id="habit-${h.id}">
      <div class="habit-header">
        <div style="display:flex;align-items:center;gap:0.6rem;">
          <span style="font-size:1.6rem;">${h.emoji||'✦'}</span>
          <div>
            <div class="habit-name">${h.name}</div>
            <div class="habit-freq">${h.frequency==='daily'?'Diário':h.frequency==='weekly'?'Semanal':'Personalizado'} · ${count}/${target}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          ${streak > 0 ? `<span class="habit-streak">🔥${streak}</span>` : ''}
          <button class="habit-check-icon" data-habit-mark="${h.id}" title="${done?'Já concluído':'Marcar como feito'}">
            ${done ? '✓' : '+'}
          </button>
        </div>
      </div>
      <div class="progress-wrap">
        <div class="progress-fill" style="width:${prog*100}%;background:${color};transition:width 0.5s var(--ease);"></div>
      </div>
      <div class="row-between" style="margin-top:6px;">
        <div class="consistency-grid" style="flex-wrap:nowrap;overflow:hidden;max-width:200px;">
          ${DB.Habits.grid(h.id, 14).map(d => `<div class="cg-cell ${d?'done':''}" style="${d?'background:'+color:''}"></div>`).join('')}
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;" data-habit-edit="${h.id}">✎</button>
          <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;color:var(--error);" data-habit-del="${h.id}">✕</button>
        </div>
      </div>
    </div>`;
  },

  _habitCardFull(h, today) {
    return this._habitCard(h, today);
  },

  afterRender() {
    document.querySelectorAll('[data-habit-mark]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.habitMark;
        const result = DB.Habits.mark(id);
        if (result === 'completed') {
          DB.Gamification.unlock('first_task');
          App.showToast('Hábito concluído! +15 XP 🎉', 'success');
          App.spawnConfetti();
        } else {
          App.showToast('Progresso registrado!', 'info');
        }
        App.render();
      });
    });

    document.querySelectorAll('[data-habit-edit]').forEach(btn => {
      btn.addEventListener('click', e => { e.stopPropagation(); this.openForm(btn.dataset.habitEdit); });
    });

    document.querySelectorAll('[data-habit-del]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        App.confirm('Excluir hábito?','Todo o histórico será perdido.').then(ok => {
          if (ok) { DB.Habits.delete(btn.dataset.habitDel); App.render(); }
        });
      });
    });
  },

  openForm(id = null) {
    const h = id ? DB.Habits.get(id) : null;
    const emojis = ['✦','🏃','📚','💧','🧘','🍎','💪','🎸','✍️','🌿','😴','🚴','🏊','🎯','🧹'];
    App.openModal(h ? 'Editar Hábito' : 'Novo Hábito', `
      <div class="form-group">
        <label class="form-label">Nome *</label>
        <input id="hf-name" class="form-control" placeholder="Ex: Beber água" value="${h?.name||''}">
      </div>
      <div class="form-group">
        <label class="form-label">Emoji</label>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${emojis.map(e => `<button class="emoji-pick ${(h?.emoji||'✦')===e?'active':''}" style="width:36px;height:36px;border-radius:8px;border:1px solid var(--border);background:${(h?.emoji||'✦')===e?'var(--primary)':'var(--surface)'};font-size:1.1rem;cursor:pointer;transition:all .2s;" onclick="document.querySelectorAll('.emoji-pick').forEach(b=>{b.style.background='var(--surface)';b.classList.remove('active')});this.style.background='var(--primary)';this.classList.add('active');document.getElementById('hf-emoji').value='${e}'">${e}</button>`).join('')}
        </div>
        <input id="hf-emoji" type="hidden" value="${h?.emoji||'✦'}">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Frequência</label>
          <select id="hf-freq" class="form-control">
            <option value="daily" ${h?.frequency==='daily'?'selected':''}>Diário</option>
            <option value="weekly" ${h?.frequency==='weekly'?'selected':''}>Semanal</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Meta por dia</label>
          <input id="hf-target" class="form-control" type="number" min="1" max="20" value="${h?.targetCount||1}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Lembrete (hora)</label>
          <input id="hf-rh" class="form-control" type="number" min="0" max="23" placeholder="Ex: 8" value="${h?.reminderHour??''}">
        </div>
        <div class="form-group">
          <label class="form-label">Lembrete (min)</label>
          <input id="hf-rm" class="form-control" type="number" min="0" max="59" placeholder="Ex: 30" value="${h?.reminderMinute??''}">
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="Views.habits._save('${id||''}')">Salvar</button>
      </div>
    `);
  },

  _save(id) {
    const name = document.getElementById('hf-name')?.value.trim();
    if (!name) { App.showToast('Informe um nome', 'error'); return; }
    const rh = document.getElementById('hf-rh')?.value;
    const data = {
      name,
      emoji:          document.getElementById('hf-emoji')?.value || '✦',
      frequency:      document.getElementById('hf-freq')?.value || 'daily',
      targetCount:    parseInt(document.getElementById('hf-target')?.value) || 1,
      reminderHour:   rh !== '' ? parseInt(rh) : null,
      reminderMinute: parseInt(document.getElementById('hf-rm')?.value) || 0,
      active: true,
    };
    if (id) { DB.Habits.update(id, data); App.showToast('Hábito atualizado!','success'); }
    else { DB.Habits.create(data); DB.Gamification.unlock('first_task'); App.showToast('Hábito criado! 🌱','success'); }
    App.closeModal(); App.render();
  }
};
