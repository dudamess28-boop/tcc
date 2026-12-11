/* Dashboard: total guardado, receitas, despesas e movimentações recentes. */
const money=n=>S.hide?'R$ ••••':brl(n);
function dayLabel(t){
 const d=new Date(t||Date.now()),n=new Date(),k=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),diff=Math.round((k(n)-k(d))/864e5);
 return diff<=0?'Hoje':diff==1?'Ontem':d.toLocaleDateString('pt-BR',{day:'numeric',month:'short'}).replace('.','');
}
function home(){
 const saved=fromCents(savedTotalCents()),balance=fromCents(availableBalanceCents()),spent=sum(paidExpenseRecords());
 const actualIncome=incomeMonthTotal(),income=actualIncome||fromCents(estimatedIncomeCents());
 const list=financialMovements().slice(0,6);
 return `<h2 style="margin-top:var(--s2)">Olá, ${esc(aiNick())}</h2><div class="dash"><div class="dl">
 <div class="card hero total"><div class="row"><span class="mu">Total guardado</span><button class="o s" onclick="S.hide=!S.hide;save();render()">${S.hide?'Mostrar':'Ocultar'}</button></div>
 <div class="bigv">${money(saved)}</div></div>
 <div class="card hero total"><div class="mu">Saldo disponível</div><div class="bigv ${balance<0?'neg':'pos'}">${money(balance)}</div><div class="mu">Entradas recebidas − despesas (pagas e previstas) − valores guardados</div></div>
 <div class="row duo"><div class="card"><div class="mu">${actualIncome?'Receitas neste mês':'Renda mensal estimada'}</div><b class="pos">+${money(income)}</b></div><div class="card"><div class="mu">Despesas</div><b>−${money(spent)}</b></div></div></div>
 <div class="dr"><div class="row" style="margin:var(--s4) 0 var(--s1)"><h2 style="margin:0">Movimentações recentes</h2><button class="link" style="margin:0" onclick="go('exp')">Ver tudo</button></div>
 ${list.length?`<div class="card">${list.map(x=>financialMovementItem(x)).join('')}</div>`:'<div class="card mu">Nenhuma movimentação ainda. Registre um gasto em Gastos ou uma renda no Perfil.<div class="row" style="margin-top:var(--s2)"><button class="o s" onclick="go(\'exp\')">Registrar gasto</button><button class="o s" onclick="go(\'profile\')">Registrar renda</button></div></div>'}</div></div>`;
}
