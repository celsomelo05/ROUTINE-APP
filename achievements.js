// ============================================================
// js/views/achievements.js — Conquistas e sistema de XP
// ============================================================
window.Views = window.Views || {};

Views.achievements = {
  title: 'Conquistas',

  render() {
    const achs  = DB.Gamification.achievements();
    const gam   = DB.Gamification.state();
    const prog  = DB.Gamification.levelProgress();
    const unlocked = achs.filter(a => a.unlocked);
    const locked   = achs.filter(a => !a.unlocked);
    const xpNext   = gam.level * DB.Gamification.XP_PER_LEVEL;

    return `
    <div class="view-enter">
      <div class="view-header">
        <div>
          <div class="view-title">Conquistas</div>
          <div class="view-subtitle">${unlocked.length} de ${achs.length} desbloqueadas</div>
        </div>
      </div>

      <!-- XP / Level card -->
      <div class="card" style="margin-bottom:1.5rem;background:linear-gradient(135deg,rgba(91,76,245,0.15),rgba(245,166,35,0.08));border-color:rgba(91,76,245,0.25);padding:1.5rem;">
        <div class="row-between" style="margin-bottom:1rem;">
          <div>
            <div style="font-size:0.8rem;color:var(--text-2);margin-bottom:2px;">Seu nível</div>
            <div style="font-family:Syne,sans-serif;font-size:2.5rem;font-weight:800;color:var(--accent);line-height:1;">
              ${gam.level}
            </div>
          </div>
          <div style="width:72px;height:72px;border-radius:50%;background:rgba(91,76,245,0.15);border:2px solid rgba(91,76,245,0.35);display:flex;align-items:center;justify-content:center;flex-direction:column;">
            <span style="font-size:1.4rem;">⬟</span>
            <span style="font-size:0.6rem;color:var(--text-3);margin-top:1px;">NÍV</span>
          </div>
        </div>
        <div class="row-between" style="margin-bottom:6px;">
          <span style="font-size:0.78rem;color:var(--text-2);">Progresso para nível ${gam.level + 1}</span>
          <span style="font-family:Syne,sans-serif;font-size:0.82rem;font-weight:700;color:var(--primary-light);">${gam.xp} / ${xpNext} XP</span>
        </div>
        <div class="progress-wrap" style="height:10px;">
          <div class="progress-fill" style="width:${Math.round(prog * 100)}%;background:linear-gradient(90deg,var(--primary),var(--accent));"></div>
        </div>

        <!-- Stats row -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.75rem;margin-top:1.25rem;">
          ${_achStat('🔥', 'Sequência', `${gam.streak} dia${gam.streak !== 1 ? 's' : ''}`)}
          ${_achStat('✅', 'Tarefas', DB.Tasks.stats().todayDone + ' hoje')}
          ${_achStat('⬟', 'Conquistas', `${unlocked.length}/${achs.length}`)}
        </div>
      </div>

      <!-- Unlocked -->
      ${unlocked.length ? `
      <div style="margin-bottom:1.5rem;">
        <div class="section-title">Desbloqueadas</div>
        <div class="achievement-grid stagger-children">
          ${unlocked.map(a => _achCard(a, true)).join('')}
        </div>
      </div>` : ''}

      <!-- Locked -->
      ${locked.length ? `
      <div>
        <div class="section-title">Bloqueadas</div>
        <div class="achievement-grid stagger-children">
          ${locked.map(a => _achCard(a, false)).join('')}
        </div>
      </div>` : `
      <div class="empty-state">
        <div class="empty-emoji">🏆</div>
        <div class="empty-title">Todas conquistadas!</div>
        <div class="empty-text">Você desbloqueou todas as conquistas. Parabéns!</div>
      </div>`}

    </div>`;
  },

  afterRender() {}
};

function _achStat(emoji, label, val) {
  return `
  <div style="background:rgba(255,255,255,0.04);border-radius:10px;padding:10px;text-align:center;">
    <div style="font-size:1.1rem;margin-bottom:3px;">${emoji}</div>
    <div style="font-family:Syne,sans-serif;font-size:0.95rem;font-weight:700;">${val}</div>
    <div style="font-size:0.68rem;color:var(--text-3);">${label}</div>
  </div>`;
}

function _achCard(a, unlocked) {
  return `
  <div class="achievement-card ${unlocked ? 'unlocked' : 'locked'}" title="${a.desc}">
    <div class="ach-emoji">${a.emoji}</div>
    <div class="ach-title">${a.title}</div>
    <div class="ach-desc">${a.desc}</div>
    <div class="ach-xp">+${a.xp} XP</div>
    ${unlocked && a.unlockedAt ? `
    <div style="font-size:0.65rem;color:var(--text-3);margin-top:4px;">
      ${new Date(a.unlockedAt).toLocaleDateString('pt-BR', { day:'numeric', month:'short' })}
    </div>` : ''}
  </div>`;
}
