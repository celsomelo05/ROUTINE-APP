// ============================================================
// app.js — Orquestrador principal do RoutineApp
// Inicializa o app, roteamento de views, modal, toasts, PWA
// ============================================================

const App = (() => {
  // ── Estado ────────────────────────────────────────────────────
  let _currentView = 'dashboard';
  let _modalOpen   = false;
  let _installPrompt = null;

  // ── View registry ─────────────────────────────────────────────
  const VIEW_TITLES = {
    dashboard:    'Início',
    tasks:        'Tarefas',
    habits:       'Hábitos',
    finance:      'Finanças',
    goals:        'Metas',
    focus:        'Foco',
    planning:     'Planejamento',
    hobbies:      'Hobbies',
    achievements: 'Conquistas',
  };

  // ── Init ──────────────────────────────────────────────────────
  function init() {
    // Restore theme
    const savedTheme = DB.Settings.get('theme', 'dark');
    setTheme(savedTheme);

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Check URL params for deep link
    const params = new URLSearchParams(location.search);
    const initView = params.get('view') || 'dashboard';

    // Splash → App
    setTimeout(() => {
      document.getElementById('splash').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      navigate(initView);
      if (params.get('new') === '1' && Views.tasks) {
        setTimeout(() => Views.tasks.openForm(), 400);
      }
    }, 1800);

    // Bind nav items (sidebar + bottom nav)
    document.querySelectorAll('[data-view]').forEach(el => {
      el.addEventListener('click', () => {
        navigate(el.dataset.view);
        closeSidebar();
      });
    });

    // Mobile menu toggle
    document.getElementById('menu-btn').addEventListener('click', toggleSidebar);
    document.querySelector('.sidebar-overlay')?.addEventListener('click', closeSidebar);

    // Modal close
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', closeModal);

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      setTheme(cur === 'dark' ? 'light' : 'dark');
    });

    // Gamification events
    document.addEventListener('xp-gained',           _onXpGained);
    document.addEventListener('levelup',             _onLevelUp);
    document.addEventListener('achievement-unlocked', _onAchievement);

    // PWA install
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      _installPrompt = e;
      const banner = document.getElementById('install-banner');
      if (banner && !DB.Settings.get('installDismissed', false)) {
        setTimeout(() => banner.classList.remove('hidden'), 3000);
      }
    });
    document.getElementById('install-btn')?.addEventListener('click', _handleInstall);
    document.getElementById('install-dismiss')?.addEventListener('click', () => {
      document.getElementById('install-banner').classList.add('hidden');
      DB.Settings.set('installDismissed', true);
    });

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      setTimeout(() => Notifs.requestPermission(), 5000);
    }

    // Update XP bars
    _updateXpBars();
  }

  // ── Navigation ────────────────────────────────────────────────
  function navigate(viewName) {
    if (!Views[viewName]) { console.warn('View not found:', viewName); return; }
    _currentView = viewName;
    render();

    // Update nav active states
    document.querySelectorAll('[data-view]').forEach(el => {
      el.classList.toggle('active', el.dataset.view === viewName);
    });

    // Update topbar title
    const title = VIEW_TITLES[viewName] || viewName;
    const el = document.getElementById('topbar-title');
    if (el) el.textContent = title;

    // Scroll to top
    document.getElementById('view-container')?.scrollTo(0, 0);

    // Update URL (no reload)
    history.replaceState(null, '', `/?view=${viewName}`);
  }

  function render() {
    const container = document.getElementById('view-container');
    if (!container) return;
    const view = Views[_currentView];
    if (!view) return;

    try {
      container.innerHTML = view.render();
      if (typeof view.afterRender === 'function') {
        // Small delay to allow DOM paint
        requestAnimationFrame(() => view.afterRender());
      }
    } catch (err) {
      console.error('Render error in', _currentView, err);
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">⚠️</div>
          <div class="empty-title">Erro ao carregar</div>
          <div class="empty-text">${err.message}</div>
          <button class="btn btn-primary btn-sm" style="margin-top:8px" onclick="App.navigate('dashboard')">Voltar ao início</button>
        </div>`;
    }
  }

  // ── Sidebar (mobile) ──────────────────────────────────────────
  function toggleSidebar() {
    const sidebar  = document.getElementById('sidebar');
    const btn      = document.getElementById('menu-btn');
    const overlay  = document.querySelector('.sidebar-overlay');
    sidebar.classList.toggle('open');
    btn.classList.toggle('open');
    if (overlay) overlay.classList.toggle('show');
  }

  function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const btn     = document.getElementById('menu-btn');
    const overlay = document.querySelector('.sidebar-overlay');
    sidebar.classList.remove('open');
    btn.classList.remove('open');
    if (overlay) overlay.classList.remove('show');
  }

  // ── Modal ─────────────────────────────────────────────────────
  function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-backdrop').classList.add('open');
    document.getElementById('modal').classList.add('open');
    document.getElementById('modal').removeAttribute('aria-hidden');
    _modalOpen = true;

    // Focus first input
    requestAnimationFrame(() => {
      const first = document.querySelector('#modal-body input, #modal-body textarea, #modal-body select');
      if (first) first.focus();
    });
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.remove('open');
    document.getElementById('modal').classList.remove('open');
    document.getElementById('modal').setAttribute('aria-hidden', 'true');
    _modalOpen = false;
  }

  // ── Confirm dialog ────────────────────────────────────────────
  function confirm(title, message) {
    return new Promise(resolve => {
      openModal(title, `
        <p style="color:var(--text-2);font-size:0.92rem;">${message}</p>
        <div class="form-actions" style="margin-top:0.5rem;">
          <button class="btn btn-ghost" onclick="App.closeModal();App._confirmResolve(false)">Cancelar</button>
          <button class="btn btn-danger" onclick="App.closeModal();App._confirmResolve(true)">Confirmar</button>
        </div>
      `);
      App._confirmResolve = resolve;
    });
  }

  // ── Toast ─────────────────────────────────────────────────────
  function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 320);
    }, duration);
  }

  // ── Theme ─────────────────────────────────────────────────────
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    DB.Settings.set('theme', theme);
    const icon = document.getElementById('theme-icon');
    if (icon) icon.textContent = theme === 'dark' ? '☀' : '☾';
    // Update meta theme-color
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#08080f' : '#f0f0f8';
  }

  // ── XP bars update ─────────────────────────────────────────────
  function _updateXpBars() {
    const prog  = DB.Gamification.levelProgress();
    const level = DB.Gamification.level();
    const xp    = DB.Gamification.xp();
    const pct   = Math.round(prog * 100);

    // Sidebar
    const sBar = document.getElementById('xp-bar');
    const sLv  = document.getElementById('xp-level-num');
    const sXp  = document.getElementById('xp-value');
    if (sBar) sBar.style.width = pct + '%';
    if (sLv)  sLv.textContent  = level;
    if (sXp)  sXp.textContent  = xp;

    // Topbar
    const tBar = document.getElementById('top-xp-bar');
    const tLv  = document.getElementById('top-level');
    if (tBar) tBar.style.width = pct + '%';
    if (tLv)  tLv.textContent  = level;
  }

  // ── Gamification callbacks ────────────────────────────────────
  function _onXpGained(e) {
    _updateXpBars();
    // Flash XP widget
    const widget = document.getElementById('sidebar-xp');
    if (widget) { widget.classList.add('xp-flash'); setTimeout(() => widget.classList.remove('xp-flash'), 500); }
  }

  function _onLevelUp(e) {
    const { level } = e.detail;
    showToast(`🎉 Level up! Você é nível ${level} agora!`, 'success', 5000);
    _confetti();
  }

  function _onAchievement(e) {
    const { title, emoji, xp } = e.detail;
    showToast(`${emoji} Conquista desbloqueada: <strong>${title}</strong> +${xp} XP`, 'success', 5000);
  }

  // ── Confetti ──────────────────────────────────────────────────
  function _confetti() {
    const colors = ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc'];
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('div');
      p.className = 'confetti-particle';
      p.style.cssText = `
        left:${Math.random() * 100}vw;
        top:-10px;
        background:${colors[i % colors.length]};
        animation-duration:${1.5 + Math.random() * 2}s;
        animation-delay:${Math.random() * 0.5}s;
        transform:rotate(${Math.random() * 360}deg);
        border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      `;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 4000);
    }
  }

  // ── PWA Install ───────────────────────────────────────────────
  async function _handleInstall() {
    if (!_installPrompt) return;
    const banner = document.getElementById('install-banner');
    if (banner) banner.classList.add('hidden');
    _installPrompt.prompt();
    const { outcome } = await _installPrompt.userChoice;
    if (outcome === 'accepted') showToast('RoutineApp instalado! 🎉', 'success');
    _installPrompt = null;
  }

  // ── Keyboard shortcuts ────────────────────────────────────────
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && _modalOpen) closeModal();
  });

  // ── Expose public API ──────────────────────────────────────────
  return { init, navigate, render, openModal, closeModal, confirm, showToast, setTheme, _confirmResolve: null };
})();

// ── Bootstrap ──────────────────────────────────────────────────
// Inject sidebar overlay element
document.body.insertAdjacentHTML('beforeend', '<div class="sidebar-overlay"></div>');

// Start app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', App.init.bind(App));
} else {
  App.init();
}

window.App = App;
