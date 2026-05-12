# RoutineApp — PWA

Aplicativo web progressivo (PWA) para organização de rotina, hábitos, finanças e metas.

## 🚀 Deploy no Vercel

### Opção 1 — Vercel CLI
```bash
npm i -g vercel
vercel deploy
```

### Opção 2 — Vercel Dashboard
1. Acesse [vercel.com](https://vercel.com) e faça login
2. Clique em **"Add New → Project"**
3. Faça upload desta pasta ou conecte ao repositório GitHub
4. Clique em **Deploy** — sem configuração necessária

### Opção 3 — GitHub + Vercel (recomendado)
```bash
git init && git add . && git commit -m "initial"
git remote add origin https://github.com/SEU_USUARIO/routineapp.git
git push -u origin main
# Conecte o repo no Vercel dashboard — deploy automático a cada push
```

## 📁 Estrutura
```
routineapp/
├── index.html              # Shell da SPA
├── sw.js                   # Service Worker (offline/cache)
├── manifest.json           # PWA manifest
├── vercel.json             # Config de deploy
├── css/
│   ├── style.css           # Design system completo
│   └── animations.css      # Keyframes e micro-animações
├── js/
│   ├── app.js              # Orquestrador principal
│   ├── db.js               # Camada de dados (localStorage)
│   ├── charts.js           # Gráficos em Canvas
│   ├── notifications.js    # Web Notifications API
│   └── views/
│       ├── dashboard.js    # Dashboard
│       ├── tasks.js        # Tarefas + drag & drop
│       ├── habits.js       # Hábitos + streak + grade
│       ├── finance.js      # Finanças + gráfico pizza
│       ├── goals.js        # Metas + etapas
│       ├── focus.js        # Pomodoro timer
│       ├── planning.js     # Calendário + visão semanal
│       ├── hobbies.js      # Hobbies + registro de tempo
│       └── achievements.js # Conquistas + XP
└── icons/                  # Ícones PWA (72–512px)
```

## 📱 Instalar como App
Ao abrir no celular, o banner de instalação aparece automaticamente.
- **Android (Chrome):** toque em "Instalar" no banner ou no menu ⋮ → "Adicionar à tela inicial"
- **iOS (Safari):** toque em Compartilhar → "Adicionar à Tela de Início"

## 💾 Dados
Todos os dados ficam no **localStorage** do navegador — 100% offline, zero backend.
