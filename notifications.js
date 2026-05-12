// ============================================================
// js/notifications.js — Notificações locais via Web API
// ============================================================

const Notifs = (() => {
  let _permission = 'default';

  async function requestPermission() {
    if (!('Notification' in window)) return false;
    _permission = await Notification.requestPermission();
    return _permission === 'granted';
  }

  function canNotify() {
    return 'Notification' in window && Notification.permission === 'granted';
  }

  function show(title, body, opts = {}) {
    if (!canNotify()) return;
    const n = new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-96.png',
      silent: opts.silent ?? false,
      tag: opts.tag ?? 'routine-notif',
      ...opts,
    });
    n.onclick = () => { window.focus(); n.close(); };
    return n;
  }

  // Agenda um lembrete via setTimeout (sessão atual)
  function scheduleOnce(title, body, dateOrMs, opts = {}) {
    const delay = dateOrMs instanceof Date
      ? dateOrMs.getTime() - Date.now()
      : dateOrMs;
    if (delay <= 0) return null;
    return setTimeout(() => show(title, body, opts), delay);
  }

  // Lembrete diário de hábito (armazena próximo horário)
  function scheduleDailyHabit(habit) {
    if (!habit.reminderHour == null) return;
    const now = new Date();
    const next = new Date();
    next.setHours(habit.reminderHour, habit.reminderMinute ?? 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    scheduleOnce(
      `⏰ Hora do seu hábito!`,
      `Não esqueça: ${habit.name}`,
      next,
      { tag: `habit-${habit.id}` }
    );
  }

  // Lembrete de tarefa por prazo
  function scheduleTaskReminder(task) {
    if (!task.dueDate) return;
    const due = new Date(task.dueDate);
    const reminder = new Date(due.getTime() - 30 * 60 * 1000); // 30min antes
    scheduleOnce(
      `📋 Tarefa vencendo!`,
      `"${task.title}" vence em 30 minutos`,
      reminder,
      { tag: `task-${task.id}` }
    );
  }

  return { requestPermission, canNotify, show, scheduleOnce, scheduleDailyHabit, scheduleTaskReminder };
})();

window.Notifs = Notifs;
