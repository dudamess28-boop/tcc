/* Questionário inicial (5 perguntas), resumo e avatar. Salva em S.profile. */
const OB=[
 {k:'regular',t:'Qual é o seu tipo de renda?',y:'choice',o:[['fixa','Renda fixa'],['variavel','Renda variável']]},
 {k:'income',t:'Quanto você recebe?',h:'Informe um valor mensal aproximado.',y:'money'},
 {k:'spend',t:'Quanto você costuma gastar por mês?',h:'Considere tudo, fixo e variável.',y:'money'},
 {k:'fixedSpend',t:'Desse total, quanto são gastos fixos?',h:'Aluguel, contas, parcelas.',y:'money'},
 {k:'expenses',t:'Cadastre suas despesas',h:'Adicione despesas existentes para elas aparecerem em Gastos e no histórico.',y:'expenses'},
 {k:'payday',t:'Em que dia do mês você recebe?',h:'Esse dia define o início do seu ciclo.',y:'day'}
];
let ob={i:0,d:{avatar:'estrela'}};
let obSaving=false,obNotice='';
const obShell=(inner,back)=>`<div class="ob"><div class="bar" aria-hidden="true"><i style="width:${Math.round(ob.i/(OB.length+1)*100)}%"></i></div>${back?'<button class="link" style="align-self:flex-start;margin:var(--s2) 0 0;padding:0" onclick="obBack()">‹ Voltar</button>':''}${inner}</div>`;
const obToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const obEmptyExpense=()=>({n:'',c:'',v:null,type:'vari',frequency:'once',status:'paid',date:obToday()});
function obView(){
 const i=ob.i,q=OB[i];
 if(i==OB.length){const d=ob.d,f=v=>brl(v);
  const t=d.income!=null&&d.spend!=null?`Você recebe cerca de <b>${f(d.income)}</b> e gasta cerca de <b>${f(d.spend)}</b> por mês.`:'Vamos completar o que faltou com o uso do app.';
  return obShell(`<h1>Tudo certo?</h1><p class="mu">${t}</p><div class="grow"></div><button onclick="ob.i++;render()">Confirmar</button>`,true)}
 if(i>OB.length)return obShell(`<h1>Escolha seu avatar</h1><p class="mu">Ele aparece no seu perfil e nas metas em grupo.</p>
  <div class="avgrid">${AVATARS.map(a=>`<button class="${ob.d.avatar==a[0]?'on':''}" aria-label="${a[0]}" onclick="ob.d.avatar='${a[0]}';render()">${avTile(a[0],56)}</button>`).join('')}</div>
  ${obNotice?`<p class="err" role="alert">${esc(obNotice)}</p>`:''}<div class="grow"></div><button id="obFinishBtn" ${obSaving?'disabled':''} onclick="obFinish()">${obSaving?'Salvando…':'Entrar no Nexo'}</button>`,true);
 if(q.y=='expenses')return obExpenseView(q);
 const body=q.y=='choice'?q.o.map(o=>`<button class="o opt" onclick="obSet('${o[0]}')">${o[1]}</button>`).join('')
  :`<input id="obv" ${q.y=='money'?'inputmode="numeric" placeholder="R$ 0,00" oninput="mm(this);'+(q.k=='income'?'obIncomeInput(this)':'')+'"':'inputmode="numeric" placeholder="1 a 31" maxlength="2"'} value="${ob.d[q.k]!=null&&q.y=='money'?brl(ob.d[q.k]):(ob.d[q.k]||'')}" autofocus>
  ${q.k=='income'?`<p class="mu">${ob.d.regular=='fixa'?'O valor precisa ser superior a R$ 1.000,00.':'O valor mínimo é R$ 100,00.'}</p>`:''}
  <p class="err" id="oerr" role="alert">${q.k=='income'&&ob.d.income!=null?esc(obIncomeError(ob.d.income,ob.d.regular)):''}</p><div class="grow"></div><button onclick="obNext()">Continuar</button>
  ${q.y=='money'&&q.k!='income'?'<button class="link" onclick="obSkip()">Prefiro não informar</button>':''}`;
 return obShell(`<h1>${q.t}</h1><p class="mu">${q.h||''}</p>${body}`,i>0);
}
function obExpenseView(q){
 const draft=ob.d.expenseDraft||(ob.d.expenseDraft=obEmptyExpense()),records=ob.d.expenses||[];
 const categories=EXPENSE_CATEGORY_GROUPS.map(g=>`<optgroup label="${g.label}">${g.categories.map(c=>`<option value="${c}" ${draft.c==c?'selected':''}>${c}</option>`).join('')}</optgroup>`).join('');
 const rows=records.map(x=>`<div class="mv"><div class="mt"><b>${esc(x.n)}</b><div class="mu">${esc(x.c)} · ${x.type=='fixed'?'Fixa':'Variável'} · ${EXPENSE_FREQUENCIES.find(f=>f[0]==x.frequency)[1]} · ${x.status=='planned'?'Prevista':'Paga'}</div></div><div class="mr"><b>${brl(x.v)}</b><div class="md">${new Date(x.d).toLocaleDateString('pt-BR')}</div></div><button class="o s" aria-label="Remover ${esc(x.n)}" onclick="obExpenseRemove('${x.id}')">✕</button></div>`).join('');
 return obShell(`<h1>${q.t}</h1><p class="mu">${q.h} A classificação sugerida pela categoria pode ser alterada.</p>
  ${rows?`<div class="card">${rows}</div>`:''}
  <div class="card">
   <label class="mu" for="ob_en">Nome ou descrição *</label><input id="ob_en" name="n" maxlength="60" value="${esc(draft.n)}" oninput="obExpenseField(this)" placeholder="Ex.: Aluguel">
   <label class="mu" for="ob_ec">Categoria *</label><select id="ob_ec" name="c" onchange="obExpenseCategory(this)"><option value="">Escolha uma categoria</option>${categories}</select>
   <label class="mu" for="ob_ev">Valor (R$) *</label><input id="ob_ev" name="v" inputmode="numeric" value="${draft.v==null?'':brl(draft.v)}" oninput="mm(this);obExpenseField(this)" placeholder="R$ 0,00">
   <label class="mu" for="ob_et">Classificação *</label><select id="ob_et" name="type" onchange="obExpenseField(this)"><option value="fixed" ${draft.type=='fixed'?'selected':''}>Fixa</option><option value="vari" ${draft.type=='vari'?'selected':''}>Variável</option></select>
   <label class="mu" for="ob_ef">Frequência de pagamento *</label><select id="ob_ef" name="frequency" onchange="obExpenseField(this)">${EXPENSE_FREQUENCIES.map(f=>`<option value="${f[0]}" ${draft.frequency==f[0]?'selected':''}>${f[1]}</option>`).join('')}</select>
   <label class="mu" for="ob_es">Situação *</label><select id="ob_es" name="status" onchange="obExpenseField(this)"><option value="paid" ${draft.status=='paid'?'selected':''}>Paga</option><option value="planned" ${draft.status=='planned'?'selected':''}>Prevista / a pagar</option></select>
   <label class="mu" for="ob_ed">Data *</label><input id="ob_ed" name="date" type="date" value="${esc(draft.date)}" onchange="obExpenseField(this)">
   <p class="err" id="obExpenseError" role="alert"></p><button class="o" style="width:100%" onclick="obExpenseAdd()">Adicionar despesa</button>
  </div><div class="grow"></div><button onclick="obExpenseContinue()">Continuar</button><button class="link" onclick="obExpenseContinue()">Prefiro adicionar depois</button>`,true);
}
function obExpenseField(el){
 const draft=ob.d.expenseDraft||(ob.d.expenseDraft=obEmptyExpense());
 draft[el.name]=el.name=='v'?mv(el):el.value;
}
function obExpenseCategory(el){
 const draft=ob.d.expenseDraft||(ob.d.expenseDraft=obEmptyExpense());
 draft.c=el.value;if(el.value)draft.type=expenseTypeForCategory(el.value);
 render();
}
function obExpenseDate(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');if(!m)return null;
 const d=new Date(+m[1],+m[2]-1,+m[3]);
 return d.getFullYear()==+m[1]&&d.getMonth()==+m[2]-1&&d.getDate()==+m[3]?d.getTime():null;
}
function obExpenseAdd(){
 const draft=ob.d.expenseDraft||(ob.d.expenseDraft=obEmptyExpense()),error=$('#obExpenseError'),show=t=>{if(error)error.textContent=t};
 const n=String(draft.n||'').trim(),value=Number(draft.v),date=obExpenseDate(draft.date);
 if(!n)return show('Informe o nome ou a descrição da despesa.');
 if(!EXPENSE_CATEGORIES.includes(draft.c))return show('Selecione uma categoria.');
 if(!Number.isFinite(value)||value<=0)return show('Informe um valor maior que zero.');
 if(value>999999999.99)return show('Esse valor é alto demais. Confira os dígitos.');
 if(draft.type!='fixed'&&draft.type!='vari')return show('Selecione a classificação da despesa.');
 if(!EXPENSE_FREQUENCIES.some(f=>f[0]==draft.frequency))return show('Selecione a frequência de pagamento.');
 if(draft.status!='paid'&&draft.status!='planned')return show('Informe se a despesa está paga ou prevista.');
 if(!date)return show('Informe uma data válida.');
 if(draft.status=='paid'&&date>Date.now())return show('Uma despesa com data futura precisa ficar como prevista.');
 const drafted=ob.d.expenses||[],incomeCents=allI().length?estimatedIncomeCents():toCents(ob.d.income||0);
 const commitmentsCents=recurringExpenseCommitmentsCents()+drafted.reduce((a,x)=>a+monthlyExpenseCents(x),0);
 const projectedBalance=availableBalanceCents()+(allI().length?0:toCents(ob.d.income||0))-drafted.reduce((a,x)=>a+toCents(x.v),0);
 const capacityError=expenseCapacityError(toCents(value),draft.frequency,draft.status,{incomeCents,commitmentsCents,availableCents:projectedBalance});
 if(capacityError)return show(capacityError);
 if(!Array.isArray(ob.d.expenses))ob.d.expenses=[];
 ob.d.expenses.push({id:newId(),n:n.slice(0,60),c:draft.c,v:fromCents(toCents(value)),type:draft.type,frequency:draft.frequency,status:draft.status,d:date});
 ob.d.expenseDraft=obEmptyExpense();render();return true;
}
function obExpenseRemove(id){ob.d.expenses=(ob.d.expenses||[]).filter(x=>x.id!=id);render()}
function obExpenseContinue(){
 const draft=ob.d.expenseDraft||{},hasInput=String(draft.n||'').trim()||draft.c||draft.v!=null;
 if(hasInput&&!obExpenseAdd())return;
 ob.i++;render();
}
function obBack(){ob.i--;render()}
function obSet(v){ob.d[OB[ob.i].k]=v;ob.i++;render()}
function obSkip(){if(OB[ob.i]&&OB[ob.i].k=='income')return;ob.d[OB[ob.i].k]=null;ob.i++;render()}
function obIncomeError(value,type){
 const cents=toCents(value||0);
 if(type=='fixa'&&cents<=100000)return 'Para cadastrar uma renda fixa, informe um valor superior a R$ 1.000,00.';
 if(type=='variavel'&&cents<10000)return 'Para cadastrar uma renda variável, informe um valor mínimo de R$ 100,00.';
 return '';
}
function obIncomeInput(el){
 ob.d.income=mv(el);const error=$('#oerr');
 if(error)error.textContent=ob.d.income==null?'':obIncomeError(ob.d.income,ob.d.regular);
}
function obNext(){
 const q=OB[ob.i],el=$('#obv');let v;
 if(q.y=='money'){
  v=mv(el);
  if(q.k=='income'){
   if(ob.d.regular!='fixa'&&ob.d.regular!='variavel'){$('#oerr').textContent='Selecione primeiro o tipo de renda.';return}
   const error=obIncomeError(v,ob.d.regular);if(error){$('#oerr').textContent=error;return}
  }else if(v==null||v<=0){$('#oerr').textContent='Digite um valor ou toque em "Prefiro não informar".';return}
 }
 else{v=+el.value;if(!(v>=1&&v<=31)){$('#oerr').textContent='Digite um dia entre 1 e 31.';return}}
 obSet(v);
}
async function obFinish(){
 if(obSaving)return;
 const previous=JSON.parse(JSON.stringify(S)),d=ob.d,fixedSpend=d.fixedSpend??null,variableSpend=d.spend!=null?Math.max(0,d.spend-(fixedSpend||0)):null;
 obSaving=true;obNotice='';
 const button=$('#obFinishBtn');if(button){button.disabled=true;button.textContent='Salvando…'}
 S.profile={...(S.profile||{}),income:d.income??null,regular:d.regular??null,spend:d.spend??null,fixedSpend,variableSpend,payday:d.payday??null,avatar:d.avatar,onboardingIncomeId:d.incomeRecordId||null};
 if(d.income!=null){
  S.income=d.income;S.incomes=Array.isArray(S.incomes)?S.incomes:[];
  const type=d.regular=='fixa'?'fixed':'variavel',sourceLabel=type=='fixed'?'Renda fixa informada no questionário':'Renda variável informada no questionário';
  let record=S.incomes.find(x=>x.id==d.incomeRecordId||x.onboarding===true||x.sourceLabel=='Renda fixa informada no questionário'||x.sourceLabel=='Renda variável informada no questionário');
  if(!record){record={id:d.incomeRecordId||newId(),d:Date.now(),createdAt:Date.now()};S.incomes.push(record)}
  Object.assign(record,{userId:S.uid||S.email||record.userId||null,type,source:type=='fixed'?'onboarding-fixed':'other',sourceLabel,onboarding:true,v:d.income,status:'received',receivedAt:record.receivedAt||Date.now(),details:{frequency:'monthly',...(type=='variavel'?{sourceName:'Renda informada no questionário inicial'}:{})}});
  d.incomeRecordId=record.id;S.profile.onboardingIncomeId=record.id;
 }
 S.fixed=Array.isArray(S.fixed)?S.fixed:[];S.vari=Array.isArray(S.vari)?S.vari:[];
 (d.expenses||[]).forEach(x=>{
  const list=x.type=='fixed'?S.fixed:S.vari,index=list.findIndex(e=>e.id==x.id),previousRecord=index>=0?list[index]:null;
  const record={id:x.id,userId:S.uid||S.email||null,n:x.n,c:x.c,v:x.v,d:x.d,createdAt:previousRecord&&previousRecord.createdAt||Date.now(),frequency:x.frequency,status:x.status};
  if(index<0)list.push(record);else list[index]=record;
 });
 S.onboarding=false;
 try{await persistNow();obSaving=false;tab='home';render()}
 catch(e){console.error('Falha ao salvar respostas do questionário',e);S=previous;obSaving=false;obNotice='Não foi possível salvar suas respostas. Verifique a conexão e tente novamente.';render()}
}
