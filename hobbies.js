// ============================================================
// js/views/hobbies.js — Hobbies com registro de tempo e metas
// ============================================================
window.Views = window.Views || {};

Views.hobbies = {
  title: 'Hobbies',
  render() {
    const hobbies = DB.Hobbies.all();
    const totals  = hobbies.reduce((s,h)=>s+(h.totalMinutes||0), 0);
    return `
    <div class="view-enter">
      <div class="view-header">
        <div>
          <div class="view-title">Hobbies</div>
          <div class="view-subtitle">${Math.round(totals/60)}h registradas no total</div>
        </div>
        <button class="btn btn-primary" onclick="Views.hobbies.openForm()">+ Novo</button>
      </div>

      ${hobbies.length ? `
      <div class="stack stagger-children">
        ${hobbies.map(h=>this._hobbyCard(h)).join('')}
      </div>` : `
      <div class="empty-state">
        <div class="empty-emoji">✦</div>
        <div class="empty-title">Nenhum hobby cadastrado</div>
        <div class="empty-text">Registre suas atividades favoritas e acompanhe seu progresso</div>
        <button class="btn btn-primary btn-sm" style="margin-top:8px;" onclick="Views.hobbies.openForm()">Adicionar hobby</button>
      </div>`}
    </div>`;
  },

  _hobbyCard(h) {
    const weekMin  = h.weeklyMinutes || 0;
    const goalMin  = h.weeklyGoal   || 60;
    const prog     = Math.min(weekMin/goalMin, 1);
    const colors   = ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc'];
    const color    = colors[DB.Hobbies.all().indexOf(h)%colors.length];
    const totalH   = Math.round((h.totalMinutes||0)/60*10)/10;

    return `
    <div class="hobby-card">
      <div class="hobby-header">
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <span class="hobby-emoji">${h.emoji||'✦'}</span>
          <div>
            <div class="hobby-name">${h.name}</div>
            <div class="hobby-time">${totalH}h no total</div>
          </div>
        </div>
        <div style="display:flex;gap:4px;">
          <button class="btn btn-ghost btn-sm" onclick="Views.hobbies.logSession('${h.id}')">+ Sessão</button>
          <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;" onclick="Views.hobbies.openForm('${h.id}')">✎</button>
          <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;color:var(--error);" onclick="App.confirm('Excluir hobby?','').then(ok=>{if(ok){DB.Hobbies.delete('${h.id}');App.render();}})">✕</button>
        </div>
      </div>

      <div class="row-between" style="margin-bottom:6px;">
        <span class="text-sm text-muted">Meta semanal: ${Math.round(goalMin/60*10)/10}h</span>
        <span style="font-family:Syne;font-weight:700;font-size:0.85rem;color:${color};">${Math.round(weekMin/60*10)/10}h</span>
      </div>
      <div class="progress-wrap">
        <div class="progress-fill" style="width:${prog*100}%;background:${color};"></div>
      </div>

      ${h.sessions && h.sessions.length ? `
      <div style="margin-top:0.75rem;display:flex;flex-wrap:wrap;gap:4px;">
        ${h.sessions.slice(-8).map(s=>`
          <div style="font-size:0.72rem;padding:3px 8px;border-radius:99px;background:${color}22;color:${color};border:1px solid ${color}44;">
            ${s.minutes}min · ${_fmtDate(s.date)}
          </div>`).join('')}
      </div>` : ''}
    </div>`;
  },

  afterRender() {},

  logSession(id) {
    App.openModal('Registrar Sessão',`
      <div class="form-group">
        <label class="form-label">Duração (minutos) *</label>
        <input id="hs-mins" class="form-control" type="number" min="1" max="480" placeholder="Ex: 45" value="30">
      </div>
      <div class="form-group">
        <label class="form-label">Data</label>
        <input id="hs-date" class="form-control" type="date" value="${DB.today()}">
      </div>
      <div class="form-group">
        <label class="form-label">Nota (opcional)</label>
        <input id="hs-note" class="form-control" placeholder="Ex: Toquei violão, estudei acordes">
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="Views.hobbies._saveSession('${id}')">Salvar</button>
      </div>
    `);
  },

  _saveSession(id) {
    const mins = parseInt(document.getElementById('hs-mins')?.value);
    if (!mins||mins<=0) { App.showToast('Informe a duração','error'); return; }
    DB.Hobbies.logSession(id,{ minutes: mins, date: document.getElementById('hs-date')?.value||DB.today(), note: document.getElementById('hs-note')?.value.trim() });
    DB.Gamification.unlock('hobby_first');
    App.closeModal(); App.render();
    App.showToast(`${mins} minutos registrados! ✦`,'success');
  },

  openForm(id=null) {
    const h = id ? DB.Hobbies.get(id) : null;
    const emojis = ['✦','🎸','📚','🎨','🏃','🚴','🎮','✍️','🎬','🍳','✂️','🌿','📷','🎭','⚽'];
    App.openModal(h?'Editar Hobby':'Novo Hobby',`
      <div class="form-group">
        <label class="form-label">Nome *</label>
        <input id="hb-name" class="form-control" placeholder="Ex: Violão, Corrida..." value="${h?.name||''}">
      </div>
      <div class="form-group">
        <label class="form-label">Emoji</label>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${emojis.map(e=>`<button class="emoji-pick ${(h?.emoji||'✦')===e?'active':''}" style="width:36px;height:36px;border-radius:8px;border:1px solid var(--border);background:${(h?.emoji||'✦')===e?'var(--primary)':'var(--surface)'};font-size:1.1rem;cursor:pointer;transition:all .2s;" onclick="document.querySelectorAll('.emoji-pick').forEach(b=>{b.style.background='var(--surface)';b.classList.remove('active')});this.style.background='var(--primary)';this.classList.add('active');document.getElementById('hb-emoji').value='${e}'">${e}</button>`).join('')}
        </div>
        <input id="hb-emoji" type="hidden" value="${h?.emoji||'✦'}">
      </div>
      <div class="form-group">
        <label class="form-label">Meta semanal (minutos)</label>
        <input id="hb-goal" class="form-control" type="number" min="1" placeholder="Ex: 120" value="${h?.weeklyGoal||60}">
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="Views.hobbies._save('${id||''}')">Salvar</button>
      </div>
    `);
  },

  _save(id) {
    const name = document.getElementById('hb-name')?.value.trim();
    if (!name) { App.showToast('Informe o nome','error'); return; }
    const data = { name, emoji: document.getElementById('hb-emoji')?.value||'✦', weeklyGoal: parseInt(document.getElementById('hb-goal')?.value)||60 };
    if (id) { DB.Hobbies.update(id,data); } else { DB.Hobbies.create(data); }
    App.closeModal(); App.render(); App.showToast('Hobby salvo!','success');
  }
};

function _fmtDate(s){if(!s)return'';const d=new Date(s+'T00:00:00');return d.toLocaleDateString('pt-BR',{day:'numeric',month:'short'});}
