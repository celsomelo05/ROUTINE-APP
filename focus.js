// ============================================================
// js/views/focus.js — Timer Pomodoro completo
// ============================================================

window.Views = window.Views || {};

Views.focus = {
  title: 'Modo Foco',
  _interval: null,
  _state: {
    phase:     'work',      // 'work' | 'short' | 'long'
    remaining: 25 * 60,
    running:   false,
    sessions:  0,
  },

  _durations: { work: 25*60, short: 5*60, long: 15*60 },
  _BEFORE_LONG: 4,

  render() {
    const s       = this._state;
    const total   = this._durations[s.phase];
    const prog    = 1 - s.remaining / total;
    const circumf = 2 * Math.PI * 90; // r=90
    const offset  = circumf * (1 - prog);
    const mins    = String(Math.floor(s.remaining/60)).padStart(2,'0');
    const secs    = String(s.remaining%60).padStart(2,'0');
    const today   = DB.today();
    const sessions= DB.Focus.todaySessions();
    const totMins = sessions.reduce((a,s)=>a+s.duration,0);
    const history = DB.Focus.all().slice(-10).reverse();
    const pLabels = {work:'Trabalho',short:'Pausa curta',long:'Pausa longa'};

    return `
    <div class="view-enter">
      <div class="view-header">
        <div class="view-title">Modo Foco</div>
        <div class="view-subtitle">${sessions.length} sessões · ${totMins} min hoje</div>
      </div>

      <div class="focus-container">
        <!-- Phase selector -->
        <div class="pomodoro-phases">
          ${['work','short','long'].map(p=>`
            <button class="phase-btn ${s.phase===p?'active':''}" onclick="Views.focus._setPhase('${p}')">${pLabels[p]}</button>
          `).join('')}
        </div>

        <!-- Timer ring -->
        <div class="timer-ring-wrap">
          <svg class="timer-ring-svg" viewBox="0 0 200 200">
            <defs>
              <linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#5b4cf5"/>
                <stop offset="100%" stop-color="#f5a623"/>
              </linearGradient>
            </defs>
            <circle class="timer-ring-bg" cx="100" cy="100" r="90"/>
            <circle class="timer-ring-fill" cx="100" cy="100" r="90"
              stroke-dasharray="${circumf}"
              stroke-dashoffset="${offset}"
              id="timer-ring-circle"/>
          </svg>
          <div class="timer-display">
            <div class="timer-time" id="timer-time">${mins}:${secs}</div>
            <div class="timer-phase">${pLabels[s.phase]}</div>
          </div>
        </div>

        <!-- Session dots -->
        <div class="sessions-dots">
          ${Array.from({length:this._BEFORE_LONG},(_,i)=>`
            <div class="session-dot ${i<(s.sessions%this._BEFORE_LONG)?'done':''}"></div>
          `).join('')}
        </div>

        <!-- Controls -->
        <div class="timer-controls">
          <button class="btn btn-ghost btn-icon" onclick="Views.focus._reset()" title="Reiniciar" style="width:48px;height:48px;font-size:1.1rem;">↺</button>
          <button class="timer-btn-main" id="timer-main" onclick="Views.focus._toggle()">
            ${s.running ? '⏸' : '▶'}
          </button>
          <button class="btn btn-ghost btn-icon" onclick="Views.focus._skip()" title="Pular" style="width:48px;height:48px;font-size:1.1rem;">⏭</button>
        </div>

        <!-- Stats row -->
        <div class="grid-3" style="width:100%;gap:0.75rem;">
          <div class="stat-card" style="--stat-color:var(--primary-light);text-align:center;">
            <div class="stat-emoji">🎯</div>
            <div class="stat-value">${sessions.length}</div>
            <div class="stat-label">Hoje</div>
          </div>
          <div class="stat-card" style="--stat-color:var(--accent);text-align:center;">
            <div class="stat-emoji">⏱</div>
            <div class="stat-value">${totMins}</div>
            <div class="stat-label">Minutos</div>
          </div>
          <div class="stat-card" style="--stat-color:var(--success);text-align:center;">
            <div class="stat-emoji">📅</div>
            <div class="stat-value">${DB.Focus.all().length}</div>
            <div class="stat-label">Total</div>
          </div>
        </div>

        <!-- History -->
        ${history.length ? `
        <div style="width:100%;">
          <div class="section-title">Histórico Recente</div>
          <div class="stack">
            ${history.map(s=>`
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border-radius:10px;border:1px solid var(--border);font-size:0.82rem;">
                <span>🎯 ${s.duration} min de foco</span>
                <span class="text-muted">${_fmtDate(s.date)}</span>
              </div>
            `).join('')}
          </div>
        </div>` : ''}
      </div>
    </div>`;
  },

  afterRender() {
    // Keep timer running even across re-renders
    if (this._state.running) {
      this._startInterval();
    }
  },

  _toggle() {
    if (this._state.running) { this._pause(); }
    else { this._start(); }
  },

  _start() {
    this._state.running = true;
    this._updateUI();
    this._startInterval();
    Notifs.requestPermission();
  },

  _pause() {
    this._state.running = false;
    clearInterval(this._interval);
    this._interval = null;
    this._updateUI();
  },

  _reset() {
    this._pause();
    this._state.remaining = this._durations[this._state.phase];
    this._updateUI();
    App.render();
  },

  _skip() {
    this._pause();
    this._onPhaseEnd();
  },

  _setPhase(phase) {
    this._pause();
    this._state.phase     = phase;
    this._state.remaining = this._durations[phase];
    App.render();
  },

  _startInterval() {
    clearInterval(this._interval);
    this._interval = setInterval(() => {
      if (!this._state.running) return;
      this._state.remaining--;
      if (this._state.remaining <= 0) {
        this._onPhaseEnd();
      } else {
        this._updateUI();
      }
    }, 1000);
  },

  _onPhaseEnd() {
    clearInterval(this._interval);
    this._interval = null;
    this._state.running = false;

    if (this._state.phase === 'work') {
      // Save session
      DB.Focus.save({ duration: this._durations.work / 60, date: DB.today() });
      this._state.sessions++;
      DB.Gamification.addXp(20, 'Sessão Pomodoro');
      DB.Gamification.unlock('focus_first');
      if (DB.Focus.all().length >= 10) DB.Gamification.unlock('focus_10');
      Notifs.show('🎉 Sessão concluída!', 'Ótimo trabalho! Hora de uma pausa.');
      App.showToast('Sessão concluída! +20 XP 🎯','success');
      App.spawnConfetti();

      // Next phase
      const nextPhase = this._state.sessions % this._BEFORE_LONG === 0 ? 'long' : 'short';
      this._state.phase     = nextPhase;
      this._state.remaining = this._durations[nextPhase];
    } else {
      // Back to work
      Notifs.show('⏰ Pausa encerrada!', 'Hora de focar novamente.');
      this._state.phase     = 'work';
      this._state.remaining = this._durations.work;
    }
    App.render();
  },

  _updateUI() {
    const s      = this._state;
    const total  = this._durations[s.phase];
    const prog   = 1 - s.remaining / total;
    const circ   = 2 * Math.PI * 90;
    const offset = circ * (1 - prog);
    const mins   = String(Math.floor(s.remaining/60)).padStart(2,'0');
    const secs   = String(s.remaining%60).padStart(2,'0');

    const timeEl   = document.getElementById('timer-time');
    const ringEl   = document.getElementById('timer-ring-circle');
    const btnEl    = document.getElementById('timer-main');

    if (timeEl)  timeEl.textContent  = `${mins}:${secs}`;
    if (ringEl)  ringEl.style.strokeDashoffset = offset;
    if (btnEl)   btnEl.textContent   = s.running ? '⏸' : '▶';

    // Page title
    document.title = s.running ? `${mins}:${secs} · Foco — RoutineApp` : 'RoutineApp';
  },
};

function _fmtDate(s){if(!s)return'';const d=new Date(s+'T00:00:00');return d.toLocaleDateString('pt-BR',{day:'numeric',month:'short'});}
