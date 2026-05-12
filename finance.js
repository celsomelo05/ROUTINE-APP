// ============================================================
// js/views/finance.js — Finanças com gráficos e categorias
// ============================================================

window.Views = window.Views || {};

Views.finance = {
  title: 'Finanças',
  _tab: 'summary',
  _month: null,

  render() {
    if (!this._month) {
      const n = new Date();
      this._month = `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}`;
    }
    const txns = DB.Finance.all().filter(t => t.date?.startsWith(this._month));
    const cats = DB.Finance.categories();
    const income  = txns.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
    const expense = txns.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
    const balance = income - expense;
    const budget  = DB.Settings.get('monthlyBudget', 0);
    const budPct  = budget > 0 ? Math.min(expense/budget, 1) : 0;

    const fmt = v => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

    const monthName = new Date(this._month+'-15').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});

    return `
    <div class="view-enter">
      <div class="view-header">
        <div>
          <div class="view-title">Finanças</div>
          <div class="view-subtitle">${monthName}</div>
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button class="btn btn-ghost btn-sm" onclick="Views.finance._prevMonth()">‹</button>
          <button class="btn btn-ghost btn-sm" onclick="Views.finance._nextMonth()">›</button>
          <button class="btn btn-primary" onclick="Views.finance.openForm()">+ Lançar</button>
        </div>
      </div>

      <!-- Balance hero -->
      <div class="finance-hero" style="margin-bottom:1.25rem;">
        <div style="font-size:0.82rem;color:rgba(255,255,255,0.5);margin-bottom:4px;">Saldo do Mês</div>
        <div class="finance-balance ${balance>=0?'positive':'negative'}" style="font-size:2rem;margin-bottom:1rem;">${fmt(balance)}</div>
        <div class="grid-2" style="gap:0.75rem;">
          <div style="background:rgba(16,214,142,0.1);border-radius:12px;padding:12px;">
            <div style="font-size:0.72rem;color:rgba(255,255,255,0.5);margin-bottom:4px;">↓ Receitas</div>
            <div style="font-family:Syne;font-weight:800;font-size:1.1rem;color:var(--success);">${fmt(income)}</div>
          </div>
          <div style="background:rgba(245,83,79,0.1);border-radius:12px;padding:12px;">
            <div style="font-size:0.72rem;color:rgba(255,255,255,0.5);margin-bottom:4px;">↑ Gastos</div>
            <div style="font-family:Syne;font-weight:800;font-size:1.1rem;color:var(--error);">${fmt(expense)}</div>
          </div>
        </div>
        ${budget>0?`
        <div style="margin-top:1rem;">
          <div class="row-between" style="margin-bottom:6px;">
            <span style="font-size:0.78rem;color:rgba(255,255,255,0.5);">Orçamento: ${fmt(budget)}</span>
            <span style="font-size:0.78rem;font-weight:700;color:${budPct>=1?'var(--error)':'var(--success)'};">${Math.round(budPct*100)}%</span>
          </div>
          <div style="height:6px;background:rgba(255,255,255,0.1);border-radius:99px;overflow:hidden;">
            <div style="height:100%;width:${budPct*100}%;background:${budPct>=1?'var(--error)':'var(--success)'};border-radius:99px;transition:width .6s;"></div>
          </div>
          ${budPct>=1?`<div style="margin-top:6px;font-size:0.75rem;color:var(--error);">⚠️ Orçamento ultrapassado em ${fmt(expense-budget)}</div>`:''}
        </div>`:
        `<button class="btn btn-ghost btn-sm" style="margin-top:1rem;color:rgba(255,255,255,0.6);" onclick="Views.finance.setBudget()">+ Definir orçamento mensal</button>`}
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button class="tab-btn ${this._tab==='summary'?'active':''}" onclick="Views.finance._tab='summary';App.render();">Resumo</button>
        <button class="tab-btn ${this._tab==='transactions'?'active':''}" onclick="Views.finance._tab='transactions';App.render();">Lançamentos</button>
        <button class="tab-btn ${this._tab==='categories'?'active':''}" onclick="Views.finance._tab='categories';App.render();">Categorias</button>
      </div>

      ${this._tab==='summary'      ? this._renderSummary(txns, cats, fmt, expense) : ''}
      ${this._tab==='transactions' ? this._renderTransactions(txns, cats, fmt) : ''}
      ${this._tab==='categories'   ? this._renderCategories(txns, cats, fmt, expense) : ''}
    </div>`;
  },

  _renderSummary(txns, cats, fmt, expense) {
    // Last 6 months expense line chart
    const months = [];
    const expVals = [];
    const incVals = [];
    for (let i=5; i>=0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth()-i);
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      const mTxns = DB.Finance.all().filter(t=>t.date?.startsWith(key));
      months.push(d.toLocaleDateString('pt-BR',{month:'short'}));
      expVals.push(mTxns.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));
      incVals.push(mTxns.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));
    }

    // Recent transactions
    const recent = txns.sort((a,b)=>b.date?.localeCompare(a.date)).slice(0,5);

    return `
    <div class="stack">
      <div class="card" style="padding:1rem;">
        <div class="section-title">Evolução dos últimos 6 meses</div>
        <div style="position:relative;width:100%;height:160px;">
          <canvas id="finance-line" style="width:100%;height:160px;"></canvas>
        </div>
      </div>

      ${recent.length ? `
      <div>
        <div class="section-title">Lançamentos Recentes</div>
        <div class="stack">
          ${recent.map(t => this._txnItem(t, cats, fmt)).join('')}
        </div>
      </div>` : ''}
    </div>`;
  },

  _renderTransactions(txns, cats, fmt) {
    const sorted = [...txns].sort((a,b)=>b.date?.localeCompare(a.date));
    if (!sorted.length) return `<div class="empty-state"><div class="empty-emoji">💸</div><div class="empty-title">Sem lançamentos</div><button class="btn btn-primary btn-sm" style="margin-top:8px;" onclick="Views.finance.openForm()">Lançar</button></div>`;

    // Group by date
    const groups = {};
    sorted.forEach(t => {
      const k = t.date||'';
      if (!groups[k]) groups[k] = [];
      groups[k].push(t);
    });

    return `<div class="stack">
      ${Object.entries(groups).map(([date, items]) => `
        <div>
          <div class="text-xs text-muted" style="padding:4px 0 6px;font-weight:600;">${_fmtDate(date)}</div>
          <div class="stack">
            ${items.map(t => this._txnItem(t, cats, fmt)).join('')}
          </div>
        </div>
      `).join('')}
    </div>`;
  },

  _renderCategories(txns, cats, fmt, totalExpense) {
    const bycat = {};
    txns.filter(t=>t.type==='expense').forEach(t => {
      bycat[t.categoryId] = (bycat[t.categoryId]||0) + t.amount;
    });
    const sorted = Object.entries(bycat).sort((a,b)=>b[1]-a[1]);
    if (!sorted.length) return `<div class="empty-state"><div class="empty-emoji">📊</div><div class="empty-title">Sem dados</div></div>`;

    const catColors = ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc','#fb923c'];

    return `
    <div class="stack">
      <div class="card" style="padding:1rem;">
        <div class="section-title">Gastos por Categoria</div>
        <div style="display:flex;gap:1rem;align-items:center;">
          <div style="width:140px;height:140px;flex-shrink:0;position:relative;">
            <canvas id="cat-donut" style="width:140px;height:140px;"></canvas>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
            ${sorted.slice(0,5).map(([cid,val],i) => {
              const cat = cats.find(c=>c.id===cid) || {name:'Outros',emoji:'📌'};
              const pct = totalExpense>0?(val/totalExpense*100).toFixed(0):0;
              const col = catColors[i%catColors.length];
              return `<div style="display:flex;align-items:center;gap:6px;font-size:0.78rem;">
                <div style="width:8px;height:8px;border-radius:50%;background:${col};flex-shrink:0;"></div>
                <span style="flex:1;">${cat.emoji} ${cat.name}</span>
                <span style="font-weight:700;color:${col};">${pct}%</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div class="card" style="padding:1rem;">
        <div class="section-title">Detalhamento</div>
        <div class="stack">
          ${sorted.map(([cid,val],i) => {
            const cat = cats.find(c=>c.id===cid)||{name:'Outros',emoji:'📌'};
            const pct = totalExpense>0?val/totalExpense:0;
            const col = catColors[i%catColors.length];
            return `
            <div>
              <div class="row-between" style="margin-bottom:4px;">
                <span style="font-size:0.88rem;">${cat.emoji} ${cat.name}</span>
                <span style="font-family:Syne;font-weight:700;font-size:0.88rem;color:${col};">${fmt(val)}</span>
              </div>
              <div class="progress-wrap" style="height:5px;">
                <div class="progress-fill" style="width:${pct*100}%;background:${col};"></div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  },

  _txnItem(t, cats, fmt) {
    const cat = cats.find(c=>c.id===t.categoryId)||{name:'Outros',emoji:'📌'};
    const catColors = ['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc'];
    const col = catColors[cats.indexOf(cat)%catColors.length] || '#5b4cf5';
    return `
    <div class="txn-item">
      <div class="txn-icon" style="background:${col}22;">${cat.emoji}</div>
      <div class="txn-body">
        <div class="txn-title">${t.title}</div>
        <div class="txn-cat">${cat.name}${t.date?' · '+_fmtDate(t.date):''}</div>
      </div>
      <div class="txn-amount ${t.type}">${t.type==='income'?'+':'-'}${fmt(t.amount)}</div>
      <button class="btn-icon" style="width:28px;height:28px;font-size:0.75rem;color:var(--error);" data-txn-del="${t.id}">✕</button>
    </div>`;
  },

  afterRender() {
    // Line chart
    const months=[], expVals=[], incVals=[];
    for(let i=5;i>=0;i--){
      const d=new Date(); d.setMonth(d.getMonth()-i);
      const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      const mTxns=DB.Finance.all().filter(t=>t.date?.startsWith(key));
      months.push(d.toLocaleDateString('pt-BR',{month:'short'}));
      expVals.push(mTxns.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));
      incVals.push(mTxns.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));
    }
    requestAnimationFrame(()=>{
      Charts.line('finance-line', months, [
        {values: incVals, color:'#10d68e'},
        {values: expVals, color:'#f5534f'},
      ]);

      // Donut chart
      const txns=DB.Finance.all().filter(t=>t.date?.startsWith(this._month)&&t.type==='expense');
      const cats=DB.Finance.categories();
      const bycat={};
      txns.forEach(t=>{bycat[t.categoryId]=(bycat[t.categoryId]||0)+t.amount;});
      const colors=['#5b4cf5','#f5a623','#10d68e','#f5534f','#4facfe','#c084fc','#fb923c'];
      const donutData=Object.entries(bycat).map(([cid,val],i)=>({value:val,color:colors[i%colors.length]}));
      Charts.donut('cat-donut', donutData, {centerLabel: `${donutData.length}`, centerSize:14});
    });

    document.querySelectorAll('[data-txn-del]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        App.confirm('Excluir lançamento?','').then(ok=>{
          if(ok){DB.Finance.delete(btn.dataset.txnDel);App.render();}
        });
      });
    });
  },

  _prevMonth() {
    const [y,m]=this._month.split('-').map(Number);
    const d=new Date(y,m-2,1);
    this._month=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    App.render();
  },
  _nextMonth() {
    const [y,m]=this._month.split('-').map(Number);
    const d=new Date(y,m,1);
    this._month=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    App.render();
  },

  setBudget() {
    const cur = DB.Settings.get('monthlyBudget',0);
    App.openModal('Orçamento Mensal',`
      <div class="form-group">
        <label class="form-label">Limite mensal de gastos</label>
        <input id="budget-val" class="form-control" type="number" min="0" step="50" placeholder="0,00" value="${cur||''}">
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="DB.Settings.set('monthlyBudget',parseFloat(document.getElementById('budget-val').value)||0);App.closeModal();App.render();App.showToast('Orçamento definido!','success');">Salvar</button>
      </div>
    `);
  },

  openForm() {
    const cats = DB.Finance.categories();
    App.openModal('Novo Lançamento',`
      <div class="form-group">
        <label class="form-label">Tipo</label>
        <div class="choice-group" id="tf-type">
          <button class="choice-btn active" data-val="expense" onclick="document.querySelectorAll('#tf-type .choice-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');">💸 Gasto</button>
          <button class="choice-btn" data-val="income" onclick="document.querySelectorAll('#tf-type .choice-btn').forEach(b=>b.classList.remove('active'));this.classList.add('active');">💰 Receita</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Descrição *</label>
        <input id="tf-title" class="form-control" placeholder="Ex: Mercado, Salário...">
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Valor *</label>
          <input id="tf-amount" class="form-control" type="number" min="0" step="0.01" placeholder="0,00">
        </div>
        <div class="form-group">
          <label class="form-label">Data</label>
          <input id="tf-date" class="form-control" type="date" value="${DB.today()}">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Categoria</label>
        <select id="tf-cat" class="form-control">
          ${cats.map(c=>`<option value="${c.id}">${c.emoji} ${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="App.closeModal()">Cancelar</button>
        <button class="btn btn-primary" onclick="Views.finance._save()">Salvar</button>
      </div>
    `);
  },

  _save() {
    const title  = document.getElementById('tf-title')?.value.trim();
    const amount = parseFloat(document.getElementById('tf-amount')?.value);
    if (!title) { App.showToast('Informe a descrição','error'); return; }
    if (!amount||amount<=0) { App.showToast('Informe um valor válido','error'); return; }
    DB.Finance.create({
      title, amount,
      type:       document.querySelector('#tf-type .choice-btn.active')?.dataset.val || 'expense',
      date:       document.getElementById('tf-date')?.value || DB.today(),
      categoryId: document.getElementById('tf-cat')?.value || 'other',
    });
    DB.Gamification.unlock('saver');
    App.closeModal(); App.render();
    App.showToast('Lançamento registrado!','success');
  }
};

function _fmtDate(s){if(!s)return'';const d=new Date(s+'T00:00:00');return d.toLocaleDateString('pt-BR',{day:'numeric',month:'short'});}
