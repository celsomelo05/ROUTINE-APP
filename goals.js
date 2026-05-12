// ============================================================
// js/views/goals.js — Metas com etapas e progresso
// ============================================================

window.Views = window.Views || {};

Views.goals = {
  title: 'Metas',
  _tab: 'all',

  render() {
    const goals = DB.Goals.all();
    const byTF  = { short: goals.filter(g=>g.timeframe==='short'), medium: goals.filter(g=>g.timeframe==='medium'), long: goals.filter(g=>g.timeframe==='long') };
    const done  = goals.filter(g=>g.completed);
    const active= goals.filter(g=>!g.completed);

    return `
    <div class="view-enter">
      <div class="view-header">
        <div>
          <div class="view-title">Metas</div>
          <div class="view-subtitle">${active.length} ativa${active.length!==1?'s':''} · ${done.length} concluída${done.length!==1?'s':''}</div>
        </div>
        <button class="btn btn-primary" onclick="Views.goals.openForm()">+ Nova</button>
      </div>

      <div class="tabs">
        <button class="tab-btn ${this._tab==='all'?'active':''}"    onclick="Views.goals._tab='all';App.render();">Todas</button>
        <button class="tab-btn ${this._tab==='short'?'active':''}"  onclick="Views.goals._tab='short';App.render();">Curto</button>
        <button class="tab-btn ${this._tab==='medium'?'active':''}" onclick="Views.goals._tab='medium';App.render();">Médio</button>
        <button class="tab-btn ${this._tab==='long'?'active':''}"   onclick="Views.goals._tab='long';App.render();">Longo</button>
      </div>

      ${this._renderGoals(this._tab === 'all' ? goals : byTF[this._tab] || [])}
    </div>`;
  },

  _renderGoals(goals) {
    if (!goals.length) return `<div class="empty-state"><div class="empty-emoji">🚀</div><div class="empty-title">Nenhuma meta aqui</div><button class="btn btn-primary btn-sm" style="margin-top:8px;" onclick="Views.goals.openForm()">Criar meta</button></div>`;
    const active   = goals.filter(g=>!g.completed);
    const completed= goals.filter(g=>g.completed);
    return `
    <div class="stack stagger-children">
      ${active.map(g=>this._goalCard(g)).join('')}
      ${completed.length ? `
        <div class="divider"></div>
        <div class="section-title" style="color:var(--text-3);">Concluídas</div>
        ${completed.map(g=>this._goalCard(g)).join('')}
      ` : ''}
    </div>`;
  },

  _goalCard(g) {
    const steps    = g.steps||[];
    const doneS    = steps.filter(s=>s.done).length;
    const prog     = steps.length ? doneS/steps.length : g.completed ? 1 : 0;
    const pct      = Math.round(prog*100);
    const tfLabel  = {short:'Curto prazo',medium:'Médio prazo',long:'Longo prazo'}[g.timeframe]||'';
    const deadline = g.deadline ? new Date(g.deadline+'T00:00:00') : null;
    const daysLeft = deadline ? Math.ceil((deadline-new Date())/86400000) : null;
    const colors   = ['#5b4cf5','#f5a623','#10d68e','#4facfe','#c084fc'];
    const color    = colors[DB.Goals.all().indexOf(g)%colors.length];

    return `
    <div class="goal-card ${g.completed?'opacity:0.6':''}">
      <div class="goal-header">
        <span class="goal-emoji">${g.emoji||'🎯'}</span>
        <div style="flex:1;min-width:0;">
          <div class="goal-name">${g.title}</div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:2px;">
            <span class="badge badge-primary">${tfLabel}</span>
            ${g.completed ? `<span class="badge badge-success">✓ Concluída</span>` : ''}
            ${daysLeft !== null && !g.completed ? `<span class="badge ${daysLeft<0?'badge-error':daysLeft<7?'badge-warning':'badge-info'}">${daysLeft<0?'Vencida':daysLeft===0?'Hoje':daysLeft+' dias'}</span>` : ''}
          </div>
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;" data-goal-edit="${g.id}">✎</button>
          <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;color:var(--error);" data-goal-del="${g.id}">✕</button>
        </div>
      </div>

      <div class="goal-progress-label">
        <span class="text-sm text-muted">Progresso</span>
        <span style="font-family:Syne;font-weight:700;font-size:0.85rem;color:${color};">${pct}%</span>
      </div>
      <div class="progress-wrap" style="height:8px;margin-bottom:0.75rem;">
        <div class="progress-fill" style="width:${pct}%;background:${color};"></div>
      </div>

      ${g.description ? `<div class="text-sm text-muted" style="margin-bottom:0.75rem;">${g.description}</div>` : ''}

      ${steps.length ? `
      <div class="goal-steps">
        ${steps.map((s,si) => `
          <div class="goal-step ${s.done?'done':''}">
            <button class="step-check ${s.done?'checked':''}" data-goal-step="${g.id}" data-step-idx="${si}" title="Marcar etapa">
              ${s.done?'✓':''}
            </button>
            <span>${s.title}</span>
          </div>`).join('')}
      </div>` : ''}

      ${!g.completed && prog>=1 ? `
      <button class="btn btn-success btn-sm btn-block" style="margin-top:0.75rem;" data-goal-complete="${g.id}">
        🎉 Marcar como Concluída
      </button>` : ''}
    </div>`;
  },

  afterRender() {
    document.querySelectorAll('[data-goal-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        DB.Goals.toggleStep(btn.dataset.goalStep, parseInt(btn.dataset.stepIdx));
        App.render();
      });
    });
    document.querySelectorAll('[data-goal-complete]').forEach(btn => {
      btn.addEventListener('click', () => {
        DB.Goals.complete(btn.dataset.goalComplete);
        DB.Gamification.unlock('goal_done');
        App.showToast('Meta concluída! 🎉 +300 XP','success');
        App.spawnConfetti();
        App.render();
      });
    });
    document.querySelectorAll('[data-goal-edit]').forEach(btn => {
      btn.addEventListener('click', () => this.openForm(btn.dataset.goalEdit));
    });
    document.querySelectorAll('[data-goal-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        App.confirm('Excluir meta?','Todo o progresso será perdido.').then(ok => {
          if (ok) { DB.Goals.delete(btn.dataset.goalDel); App.render(); }
        });
      });
    });
  },

  openForm(id=null) {
    const g = id ? DB.Goals.get(id) : null;
    const steps = (g?.steps||[]).map(s=>s.title).join('\n');
    App.openModal(g?'Editar Meta':'Nova Meta',`
      <div class="form-group">
        <label class="form-label">Título *</label>
        <input id="gf-title" class="form-control" placeholder="Qual é sua meta?" value="${g?.title||''}">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Emoji</label>
          <input id="gf-emoji" class="form-control" placeholder="🎯" maxlength="2" value="${g?.emoji||'🎯'}">
        </div>
        <div class="form-group">
          <label class="form-label">Prazo</label>
          <input id="gf-deadline" class="form-control" type="date" value="${g?.deadline||''}">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Horizonte</label>
        <div class="choice-group" id="gf-tf">
          ${['short','medium','long'].map(t=>`<button class="choice-btn ${(g?.timeframe||'medium')===t?'active':''}" data-val="${t}" onclick="document.querySelectorAll('#gf-tf .choice-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');">${{short:'Curto prazo',medium:'Médio prazo',long:'Longo prazo'}[t]}</button>`).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Descrição</label>
        <textarea id="gf-desc" class="form-control" rows="2" placeholder="Descreva sua meta...">${g?.description||''}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Etapas (uma por linha)</label>
        <textarea id="gf-steps" class="form-control" rows="4" placeholder="Pesquisar cursos&#10;Fazer matrícula&#10;Concluir módulo 1">${steps}</textarea>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="Views.goals._save('${id||''}')">Salvar</button>
      </div>
    `);
  },

  _save(id) {
    const title = document.getElementById('gf-title')?.value.trim();
    if (!title) { App.showToast('Informe um título','error'); return; }
    const stepLines = (document.getElementById('gf-steps')?.value||'').split('\n').map(s=>s.trim()).filter(Boolean);
    const data = {
      title,
      emoji:      document.getElementById('gf-emoji')?.value.trim()||'🎯',
      deadline:   document.getElementById('gf-deadline')?.value||null,
      timeframe:  document.querySelector('#gf-tf .choice-btn.active')?.dataset.val||'medium',
      description:document.getElementById('gf-desc')?.value.trim(),
      steps: id
        ? (() => {
            const old = DB.Goals.get(id)?.steps||[];
            return stepLines.map((t,i) => old[i] ? {...old[i],title:t} : {title:t,done:false});
          })()
        : stepLines.map(t=>({title:t,done:false})),
    };
    if (id) { DB.Goals.update(id,data); App.showToast('Meta atualizada!','success'); }
    else { DB.Goals.create(data); DB.Gamification.unlock('goal_first'); App.showToast('Meta criada! 🚀','success'); }
    App.closeModal(); App.render();
  }
};
