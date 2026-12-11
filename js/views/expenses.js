/* Despesas: total, gráficos (categorias e meses) com seletor deslizante, histórico e cadastro. */
let chartI=0,fc=null,fm=null;
let purchaseSaving=false,expenseSaving=false,expNotice='';
const CCOL=['#FF4D8D','#FFC857','#8E1B4B','#FF8A4C','#FFE9C7']; // rosa, amarelo, vinho (escuro), laranja, creme (claro): fatias vizinhas bem distintas
const mkey=t=>{const d=new Date(t);return d.getFullYear()+'-'+d.getMonth()};
const expenseDate=value=>{
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');if(!m)return null;
 const d=new Date(+m[1],+m[2]-1,+m[3]);
 return d.getFullYear()==+m[1]&&d.getMonth()==+m[2]-1&&d.getDate()==+m[3]?d.getTime():null;
};
const expenseDateInput=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const expenseFrequencyLabel=value=>(EXPENSE_FREQUENCIES.find(f=>f[0]==value)||[])[1]||'';
const expenseExtra=x=>[x.establishment,expenseFrequencyLabel(x.frequency)].filter(Boolean).join(' · ');
const allE=()=>[...S.fixed.map((x,i)=>({...x,k:'fixed',i})),...S.vari.map((x,i)=>({...x,k:'vari',i}))].map(x=>({...x,d:x.d||Date.now()})).sort((a,b)=>b.d-a.d);
const INCOME_SOURCES=[
 {id:'freelance',label:'Freelance',icon:'estudos'},
 {id:'autonomous',label:'Trabalhos autônomos',icon:'grupo'},
 {id:'sales',label:'Vendas de produtos',icon:'Compras'},
 {id:'commission',label:'Comissões',icon:'Contas'},
 {id:'services',label:'Prestação de serviços',icon:'assin'},
 {id:'apps',label:'Aplicativos de entrega ou transporte',icon:'Transporte'},
 {id:'content',label:'Criação de conteúdo e publicidade',icon:'Lazer'},
 {id:'project',label:'Trabalhos por projeto',icon:'estudos'},
 {id:'tips',label:'Gorjetas',icon:'Outros'},
 {id:'temporary',label:'Bicos e trabalhos temporários',icon:'Contas'},
 {id:'other',label:'Outras fontes',icon:'Outros'}
];
const INCOME_FIELDS={
 freelance:[{key:'activity',label:'Nome do projeto ou serviço',required:true},{key:'client',label:'Cliente ou contratante',optional:true},{key:'description',label:'Descrição',optional:true}],
 autonomous:[{key:'activity',label:'Tipo de trabalho realizado',required:true},{key:'client',label:'Nome do cliente',optional:true}],
 sales:[{key:'product',label:'Nome do produto vendido',required:true},{key:'quantity',label:'Quantidade vendida',required:true,number:true},{key:'channel',label:'Canal ou local da venda',required:true}],
 commission:[{key:'commissionSource',label:'Origem da comissão',required:true},{key:'description',label:'Descrição',optional:true}],
 services:[{key:'activity',label:'Tipo de serviço realizado',required:true},{key:'client',label:'Nome do cliente',optional:true}],
 apps:[{key:'platform',label:'Aplicativo utilizado',required:true},{key:'period',label:'Período trabalhado (opcional)',optional:true},{key:'description',label:'Descrição',optional:true}],
 content:[{key:'platform',label:'Plataforma',required:true},{key:'paymentSource',label:'Origem do pagamento',required:true}],
 project:[{key:'activity',label:'Nome do projeto ou serviço',required:true},{key:'client',label:'Cliente ou contratante',optional:true},{key:'description',label:'Descrição',optional:true}],
 tips:[{key:'tipSource',label:'Origem das gorjetas',required:true}],
 temporary:[{key:'activity',label:'Trabalho realizado',required:true},{key:'client',label:'Contratante (opcional)',optional:true},{key:'description',label:'Descrição',optional:true}],
 other:[{key:'sourceName',label:'Nome da fonte de renda',required:true},{key:'description',label:'Descrição',optional:true}]
};
const INCOME_FREQUENCIES=[['weekly','Semanal'],['biweekly','Quinzenal'],['monthly','Mensal'],['yearly','Anual'],['per_project','Por projeto']];
let incomeDraft=null,incomeSaving=false;
const allI=()=>Array.isArray(S.incomes)?S.incomes:[];
const monthI=()=>{const now=Date.now();return allI().filter(x=>incomeIsReceived(x)&&mkey(incomeCashDate(x))==mkey(now))};
const incomeMonthTotal=(type)=>fromCents(monthI().filter(x=>!type||x.type==type).reduce((a,x)=>a+toCents(x.v),0));
const monthlyIncomeCents=x=>{
 const cents=toCents(x.v),frequency=x.details&&x.details.frequency||'monthly';
 if(frequency=='weekly')return Math.floor((cents*52+6)/12);
 if(frequency=='biweekly')return Math.floor((cents*26+6)/12);
 if(frequency=='yearly')return Math.floor((cents+6)/12);
 if(frequency=='per_project')return cents*Math.max(1,Math.floor(Number(x.details&&x.details.projectsPerMonth)||1));
 return cents;
};
const incomeEstimate=()=>{
 const records=allI(),fixedRecords=records.filter(x=>x.type=='fixed'),variableRecords=records.filter(x=>x.type=='variavel');
 const legacyCents=toCents(S.income||0),legacyIsVariable=!records.length&&S.profile&&S.profile.regular=='variavel';
 const legacyFixedCents=fixedRecords.length?0:records.length?(!S.profile||S.profile.regular!='variavel'?legacyCents:0):(legacyIsVariable?0:legacyCents);
 return {
  fixedCents:fixedRecords.length?fixedRecords.reduce((a,x)=>a+monthlyIncomeCents(x),0):legacyFixedCents,
  variableCents:variableRecords.reduce((a,x)=>a+monthlyIncomeCents(x),0)+(!records.length&&legacyIsVariable?legacyCents:0)
 };
};
const estimatedIncomeCents=()=>{const totals=incomeEstimate();return totals.fixedCents+totals.variableCents};
const incomeIcon=x=>x.type=='fixed'?'Contas':(INCOME_SOURCES.find(s=>s.id==x.source)||{icon:'Outros'}).icon;
const incomeExtra=x=>Object.entries(x.details||{}).map(([k,v])=>k=='frequency'?(INCOME_FREQUENCIES.find(f=>f[0]==v)||['',v])[1]:v).filter(Boolean).join(' · ');
const incomeCashDate=x=>Number(x.receivedAt)||Number(x.d)||0;
const incomeIsReceived=x=>(x.status=='received'||!x.status)&&incomeCashDate(x)<=Date.now();
const incomeDateLabel=values=>values.status=='forecast'?'Data prevista':incomeDraft.type=='variavel'&&incomeDraft.source=='sales'?'Data da venda':'Data de recebimento';
const savedTotalCents=()=>sumCents(S.goals,'c')+S.groups.reduce((a,G)=>a+toCents(G.members[0]&&G.members[0].c),0);
const expenseIsPaid=x=>(x.status=='paid'||!x.status)&&Number(x.d)<=Date.now();
const paidExpenseRecords=()=>allE().filter(expenseIsPaid);
const monthlyExpenseCents=x=>{
 const cents=toCents(x.v),frequency=x.frequency||(x.k=='fixed'||x.type=='fixed'?'monthly':'once');
 if(frequency=='weekly')return Math.floor((cents*52+6)/12);
 if(frequency=='biweekly')return Math.floor((cents*26+6)/12);
 if(frequency=='yearly')return Math.floor((cents+6)/12);
 return frequency=='once'?0:cents;
};
const recurringExpenseCommitmentsCents=()=>allE().reduce((a,x)=>a+monthlyExpenseCents(x),0);
function expenseCapacityError(valueCents,frequency,status,limits={}){
 const available=limits.availableCents==null?availableBalanceCents():limits.availableCents;
 if(valueCents>available){
  return `Saldo disponível insuficiente: você tem ${brl(fromCents(available))}, mas a despesa é de ${brl(fromCents(valueCents))}.`;
 }
 const monthly=monthlyExpenseCents({v:fromCents(valueCents),frequency});
 const commitments=limits.commitmentsCents==null?recurringExpenseCommitmentsCents():limits.commitmentsCents;
 const income=limits.incomeCents==null?estimatedIncomeCents():limits.incomeCents;
 if(monthly&&commitments+monthly>income){
  return `Essa despesa levaria seus compromissos recorrentes a ${brl(fromCents(commitments+monthly))} por mês, acima da renda mensal estimada de ${brl(fromCents(income))}.`;
 }
 return '';
}
/* Saldo disponível = entradas recebidas − despesas (pagas e previstas) − total guardado, em centavos. Início, Perfil e formulários usam esta mesma conta. */
const balanceParts=()=>({
 incoming:allI().filter(incomeIsReceived).reduce((a,x)=>a+toCents(x.v),0),
 outgoing:sumCents(allE(),'v'),
 saved:savedTotalCents()
});
const availableBalanceCents=()=>{const b=balanceParts();return b.incoming-b.outgoing-b.saved};
const savingCapacityError=(valueCents,availableCents=availableBalanceCents())=>{
 if(valueCents<=0)return '';
 if(valueCents>availableCents)return `Saldo disponível insuficiente: você pode guardar até ${brl(fromCents(Math.max(availableCents,0)))}.`;
 return '';
};
function recordFinancialMovement(data){
 if(data.type=='saving'){
  const cents=toCents(data.v),capacityError=savingCapacityError(cents);
  if(cents<=0)throw new Error('Informe um valor maior que zero.');
  if(capacityError)throw new Error(capacityError);
 }
 if(!Array.isArray(S.movements))S.movements=[];
 const now=Date.now(),movement={id:newId(),userId:S.uid||S.email||null,createdAt:now,...data};
 S.movements.push(movement);return movement;
}
function removeFinancialMovement(id){
 const i=(S.movements||[]).findIndex(x=>x.id==id);if(i>=0)S.movements.splice(i,1);
}
function reserveMovements(){
 const legacyGoals=S.goals.flatMap((g,gi)=>(g.h||[]).filter(a=>!a.movementId).map((a,ai)=>({
  id:`legacy-goal-${gi}-${ai}`,type:'saving',v:a.v,d:a.d,createdAt:a.d,reserveName:g.n
 })));
 const legacyGroups=S.groups.flatMap((G,gi)=>(G.h||[]).filter(a=>a.u=='Você'&&!a.movementId&&!a.legacySummary).map((a,ai)=>({
  id:`legacy-group-${gi}-${ai}`,type:'saving',v:a.v,d:a.d,createdAt:a.d,reserveName:G.name,reserveType:'group'
 })));
 return [...(Array.isArray(S.movements)?S.movements:[]),...legacyGoals,...legacyGroups]
  .map(x=>({...x,movementType:x.type}));
}
function financialMovements(){
 return [
  ...allE().filter(expenseIsPaid).map(x=>({...x,movementType:'expense',label:x.n,detail:expenseExtra(x),subtype:x.k})),
  ...allI().filter(incomeIsReceived).map(x=>({...x,d:incomeCashDate(x),movementType:'income',label:x.sourceLabel||x.source||'Renda',detail:incomeExtra(x)})),
  ...reserveMovements()
 ].sort((a,b)=>(Number(b.d)||0)-(Number(a.d)||0));
}
function movementTitle(x){
 if(x.movementType=='saving')return 'Dinheiro guardado';
 if(x.movementType=='withdrawal')return 'Retirada de reserva';
 if(x.movementType=='transfer')return 'Transferência entre reservas';
 return x.label||'Movimentação';
}
function movementLabel(x){
 if(x.movementType=='income')return `Entrada · Renda ${x.type=='fixed'?'fixa':'variável'}`;
 if(x.movementType=='expense')return `Despesa · ${x.c} · ${x.subtype=='fixed'?'Fixo':'Variável'}`;
 return x.movementType=='saving'?'Aporte em reserva':x.movementType=='withdrawal'?'Valor devolvido ao saldo':'Movimentação sem efeito no saldo disponível';
}
function movementDetail(x){
 if(x.movementType=='income')return x.detail||'';
 if(x.movementType=='expense')return x.detail||'';
 if(x.movementType=='saving')return x.reserveName?`Para: ${x.reserveName}`:'';
 if(x.movementType=='withdrawal')return x.reserveName?`De: ${x.reserveName}`:'';
 if(x.movementType=='transfer')return `${x.fromName||'Reserva'} → ${x.toName||'Reserva'}`;
 return '';
}
function movementTime(x){
 const t=Number(x.createdAt)||Number(x.d)||Date.now();
 return `${dayLabel(x.d)} · ${new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`;
}
function movementDetailFields(x){
 const date=new Date(Number(x.d)||Number(x.createdAt)||Date.now()).toLocaleString('pt-BR');
 const fields=[['Tipo',movementLabel(x)],['Valor',money(x.v)],['Data e hora',date]];
 if(x.movementType=='expense'){
  fields.push(['Descrição',x.label||x.n],['Categoria',x.c],['Classificação',x.subtype=='fixed'?'Fixa':'Variável']);
  if(x.establishment)fields.push(['Estabelecimento',x.establishment]);
  if(x.frequency)fields.push(['Frequência',expenseFrequencyLabel(x.frequency)]);
  if(x.status)fields.push(['Situação',x.status=='planned'?'Prevista':'Paga']);
 }else if(x.movementType=='income'){
  fields.push(['Fonte de renda',x.sourceLabel||x.source||'Renda'],['Classificação',x.type=='fixed'?'Fixa':'Variável']);
  if(x.detail)fields.push(['Informações',x.detail]);
  if(x.status)fields.push(['Situação',x.status=='forecast'?'Prevista':'Recebida']);
 }else{
  fields.push(['Movimentação',movementTitle(x)]);
  if(x.reserveName)fields.push(['Reserva',x.reserveName]);
  if(x.fromName)fields.push(['Origem',x.fromName]);
  if(x.toName)fields.push(['Destino',x.toName]);
  if(x.note)fields.push(['Observação',x.note]);
 }
 return fields;
}
function financialMovementItem(x,actions=false){
 const positive=x.movementType=='income'||x.movementType=='withdrawal';
 const negative=x.movementType=='expense'||x.movementType=='saving';
 const sign=positive?'+':negative?'−':'';
 const color=positive?'pos':negative?'neg':'';
 const icon=x.movementType=='income'?incomeIcon(x):x.movementType=='expense'?x.c:x.movementType=='transfer'?'grupo':'Contas';
 const action=actions&&x.movementType=='expense'?`<button class="o s" aria-label="Remover" onclick="event.stopPropagation();delE('${x.k}','${x.id}')">✕</button>`:
  actions&&x.movementType=='income'?`<button class="o s" aria-label="Remover entrada" onclick="event.stopPropagation();delIncome('${x.id}')">✕</button>`:'';
 const detail=movementDetail(x);
 const detailId=registerRecordDetail(movementTitle(x),movementDetailFields(x));
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes de ${esc(movementTitle(x))}" onclick="openRecordDetail('${detailId}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${detailId}')}"><div class="mi" aria-hidden="true">${ico(icon)}</div><div class="mt"><b>${esc(movementTitle(x))}</b><div class="mu">${esc(movementLabel(x))}</div>${detail?`<div class="md">${esc(detail)}</div>`:''}</div><div class="mr"><b class="${color}">${sign}${money(x.v)}</b><div class="md">${movementTime(x)}</div></div>${action}</div>`;
}
function plannedExpenseRow(x){
 const detailId=registerRecordDetail(x.n,[['Descrição',x.n],['Valor',money(x.v)],['Categoria',x.c],['Classificação',x.k=='fixed'?'Fixa':'Variável'],['Frequência',expenseFrequencyLabel(x.frequency)||'Não informada'],['Situação','Prevista / a pagar'],['Data',new Date(Number(x.d)||Date.now()).toLocaleDateString('pt-BR')],['Estabelecimento',x.establishment]]);
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes da despesa prevista ${esc(x.n)}" onclick="openRecordDetail('${detailId}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${detailId}')}"><div class="mi" aria-hidden="true">${ico(x.c)}</div><div class="mt"><b>${esc(x.n)}</b><div class="mu">Prevista · ${esc(x.c)} · ${x.k=='fixed'?'Fixa':'Variável'}</div><div class="md">${expenseFrequencyLabel(x.frequency)||'Frequência não informada'} · ${dayLabel(x.d)}</div></div><div class="mr"><b>${money(x.v)}</b><button class="o s" onclick="event.stopPropagation();markExpensePaid('${x.k}','${x.id}')">Marcar paga</button><button class="o s" aria-label="Remover previsão" onclick="event.stopPropagation();delE('${x.k}','${x.id}')">✕</button></div></div>`;
}

function incomeValues(){
 if(incomeDraft.type=='fixed')return incomeDraft.fixed;
 if(!incomeDraft.source)return{};
 return incomeDraft.variable[incomeDraft.source]||(incomeDraft.variable[incomeDraft.source]={});
}
function incomeField(el){
 if(el.name=='amount')incomeDraft.amount=el.value;
 incomeValues()[el.name]=el.value;
}
function setIncomeType(type){
 if(type!='fixed'&&type!='variavel')return;
 incomeDraft.type=type;incomeDraft.step='amount';renderIncomeForm();
}
function setIncomeSource(source){
 if(!INCOME_SOURCES.some(s=>s.id==source))return;
 incomeDraft.source=source;incomeDraft.step='details';renderIncomeForm();
}
function incomeFrequencyField(el){
 incomeField(el);
 if(el.value=='per_project'&&!incomeValues().projectsPerMonth)incomeValues().projectsPerMonth='1';
 renderIncomeForm();
}
function setIncomeStep(step){incomeDraft.step=step;renderIncomeForm()}
function openIncome(){
 incomeDraft={step:'type',type:'',source:'',amount:'',fixed:{},variable:{}};
 openSheet('<div id="incomeForm"></div>','Fechar');renderIncomeForm();
}
function incomeInput(name,label,options={}){
 const val=incomeValues()[name]||'',required=options.required===true;
 const input=options.number
  ?`<input id="if_${name}" name="${name}" type="number" min="1" step="1" inputmode="numeric" value="${esc(val)}" oninput="incomeField(this)">`
  :`<input id="if_${name}" name="${name}" maxlength="${name=='description'?300:150}" value="${esc(val)}" oninput="incomeField(this)">`;
 return `<label class="mu" for="if_${name}">${label}${required?' *':''}</label>${input}`;
}
function incomeAmountError(){
 const amountCents=Number(String(incomeDraft.amount||'').replace(/\D/g,''));
 if(!Number.isFinite(amountCents)||amountCents>99999999999)return 'Digite um valor recebido válido.';
 if(incomeDraft.type=='fixed'&&amountCents<=100000)return 'Para cadastrar uma renda fixa, informe um valor superior a R$ 1.000,00.';
 if(incomeDraft.type=='variavel'&&amountCents<10000)return 'Para cadastrar uma renda variável, informe um valor mínimo de R$ 100,00.';
 return '';
}
function validateIncomeAmountField(){
 const error=$('#incomeError');if(!error)return;
 error.textContent=incomeDraft.amount?incomeAmountError():'';
}
function advanceIncome(){
 const error=$('#incomeError'),message=incomeAmountError();
 if(message){if(error)error.textContent=message;return}
 incomeDraft.step='details';renderIncomeForm();
}
function renderIncomeForm(){
 const root=$('#incomeForm');if(!root||!incomeDraft)return;
 const typeButtons=`<div class="income-options"><button class="lg ${incomeDraft.type=='fixed'?'on':''}" aria-pressed="${incomeDraft.type=='fixed'}" onclick="setIncomeType('fixed')"><span class="ln">${ico('Contas',22)} Renda fixa</span></button><button class="lg ${incomeDraft.type=='variavel'?'on':''}" aria-pressed="${incomeDraft.type=='variavel'}" onclick="setIncomeType('variavel')"><span class="ln">${ico('Lazer',22)} Renda variável</span></button></div>`;
 if(incomeDraft.step=='type'){
  root.innerHTML=`<b>Registrar renda</b><p class="mu">Qual é o seu tipo de renda?</p>${typeButtons}`;
  return;
 }
 if(incomeDraft.step=='amount'){
  const typeLabel=incomeDraft.type=='fixed'?'Renda fixa':'Renda variável';
  const hint=incomeDraft.type=='fixed'?'O valor precisa ser superior a R$ 1.000,00.':'O valor mínimo é R$ 100,00.';
  root.innerHTML=`<b>Registrar renda</b><div class="row"><span class="mu"><b>Qual é o seu tipo de renda?</b> ${typeLabel}</span><button class="link" style="margin:0;padding:0" onclick="setIncomeStep('type')">Alterar tipo</button></div>
   <label class="mu" for="if_amount">Quanto você recebe? *</label><input id="if_amount" name="amount" inputmode="numeric" placeholder="R$ 0,00" value="${esc(incomeDraft.amount)}" oninput="mm(this);incomeField(this);validateIncomeAmountField()">
   <p class="mu">${hint}</p><p class="err" id="incomeError" role="alert">${incomeDraft.amount?esc(incomeAmountError()):''}</p><button style="width:100%" onclick="advanceIncome()">Continuar</button>`;
  return;
 }
 if(incomeDraft.step!='details')return;
 const values=incomeValues(),today=new Date(),typeLabel=incomeDraft.type=='fixed'?'Renda fixa':'Renda variável';
 if(!values.status)values.status='received';
 const frequencies=incomeDraft.type=='variavel'&&['freelance','project'].includes(incomeDraft.source)?INCOME_FREQUENCIES:INCOME_FREQUENCIES.filter(f=>f[0]!='per_project');
 const amountCents=Number(String(incomeDraft.amount||'').replace(/\D/g,''));
 const summary=`<div class="row"><span class="mu">${typeLabel} · ${money(amountCents/100)}</span><button class="link" style="margin:0;padding:0" onclick="setIncomeStep('amount')">Alterar valor</button></div>`;
 let body='';
 if(incomeDraft.type=='variavel'&&!incomeDraft.source){
  body=`<p class="mu">De onde vem essa renda?</p><div class="income-options">${INCOME_SOURCES.map(s=>`<button class="lg" onclick="setIncomeSource('${s.id}')">${ico(s.icon,22)}<span class="ln">${s.label}</span></button>`).join('')}</div>`;
 }else{
  if(!values.date)values.date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  if(incomeDraft.type=='fixed'){
   if(!values.frequency)values.frequency='monthly';
   body=`${incomeInput('sourceName','Nome da fonte de renda (salário, aposentadoria, pensão etc.)',{required:true})}
    <label class="mu" for="if_frequency">Frequência de recebimento *</label><select id="if_frequency" name="frequency" onchange="incomeFrequencyField(this)">${frequencies.map(f=>`<option value="${f[0]}" ${values.frequency==f[0]?'selected':''}>${f[1]}</option>`).join('')}</select>
    <label class="mu" for="if_status">Situação *</label><select id="if_status" name="status" onchange="incomeField(this);renderIncomeForm()"><option value="received" ${values.status=='received'?'selected':''}>Recebida</option><option value="forecast" ${values.status=='forecast'?'selected':''}>Prevista</option></select>
    <label class="mu" for="if_date">${incomeDateLabel(values)} *</label><input id="if_date" name="date" type="date" value="${esc(values.date)}" onchange="incomeField(this)">
    ${incomeInput('description','Descrição (opcional)')}`;
  }else{
   const source=INCOME_SOURCES.find(s=>s.id==incomeDraft.source),fields=INCOME_FIELDS[incomeDraft.source]||[];
   if(!values.frequency)values.frequency='monthly';
   body=`<div class="row"><button class="link" style="margin:0;padding:0" onclick="incomeDraft.source='';renderIncomeForm()">‹ Alterar origem</button><span class="mu">${source?esc(source.label):''}</span></div>
    ${fields.map(f=>incomeInput(f.key,f.label,f)).join('')}
    <label class="mu" for="if_frequency">Frequência estimada *</label><select id="if_frequency" name="frequency" onchange="incomeFrequencyField(this)">${frequencies.map(f=>`<option value="${f[0]}" ${values.frequency==f[0]?'selected':''}>${f[1]}</option>`).join('')}</select>
    ${values.frequency=='per_project'?incomeInput('projectsPerMonth','Projetos previstos por mês',{required:true,number:true}):''}
    <label class="mu" for="if_status">Situação *</label><select id="if_status" name="status" onchange="incomeField(this);renderIncomeForm()"><option value="received" ${values.status=='received'?'selected':''}>Recebida</option><option value="forecast" ${values.status=='forecast'?'selected':''}>Prevista</option></select>
    <label class="mu" for="if_date">${incomeDateLabel(values)} *</label><input id="if_date" name="date" type="date" value="${esc(values.date)}" onchange="incomeField(this)">`;
  }
 }
 const choosingSource=incomeDraft.type=='variavel'&&!incomeDraft.source;
 root.innerHTML=`<b>Registrar renda</b><div class="row"><b>Qual é o seu tipo de renda?</b><button class="link" style="margin:0;padding:0" onclick="setIncomeStep('type')">Alterar tipo</button></div>${summary}${body}
  ${choosingSource?'':`<p class="err" id="incomeError" role="alert"></p><button id="incomeSave" style="width:100%" onclick="saveIncome()">Salvar renda</button>`}`;
}
function incomeDate(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');if(!m)return null;
 const d=new Date(+m[1],+m[2]-1,+m[3]);
 return d.getFullYear()==+m[1]&&d.getMonth()==+m[2]-1&&d.getDate()==+m[3]?d.getTime():null;
}
async function saveIncome(){
 if(incomeSaving||!incomeDraft||!incomeDraft.type||incomeDraft.step!='details')return;
 const values=incomeValues(),error=$('#incomeError'),showError=t=>{if(error)error.textContent=t};
 const amountCents=Number(String(incomeDraft.amount||'').replace(/\D/g,'')),value=amountCents/100,date=incomeDate(values.date);
 const required=incomeDraft.type=='fixed'
  ?['sourceName','frequency','status']
  :['frequency','status',...(INCOME_FIELDS[incomeDraft.source]||[]).filter(f=>f.required).map(f=>f.key),...(values.frequency=='per_project'?['projectsPerMonth']:[])];
 if(required.some(k=>!String(values[k]||'').trim()))return showError('Preencha todos os campos obrigatórios marcados com *.');
 if(!Number.isFinite(value)||value>999999999.99)return showError('Digite um valor recebido válido.');
 const amountError=incomeAmountError();if(amountError)return showError(amountError);
 if(!date)return showError('Informe uma data válida.');
 if(values.status!='received'&&values.status!='forecast')return showError('Selecione se a renda já foi recebida ou está prevista.');
 if(values.status=='received'&&date>Date.now())return showError('A data de recebimento não pode estar no futuro. Marque a renda como prevista.');
 if(values.frequency=='per_project'&&(!Number.isInteger(Number(values.projectsPerMonth))||Number(values.projectsPerMonth)<1))return showError('Informe quantos projetos você prevê por mês.');
 if(incomeDraft.type=='variavel'&&(!incomeDraft.source||!INCOME_SOURCES.some(s=>s.id==incomeDraft.source)))return showError('Selecione a origem da renda.');
 const quantity=values.quantity==null?null:Number(values.quantity);
 if(incomeDraft.source=='sales'&&(!Number.isInteger(quantity)||quantity<1))return showError('Informe uma quantidade vendida válida.');
 const source=incomeDraft.type=='fixed'?values.sourceName.trim():incomeDraft.source;
 const sourceLabel=incomeDraft.type=='fixed'?source:(INCOME_SOURCES.find(s=>s.id==source)||{}).label;
 const details={};
 if(incomeDraft.type=='fixed'){
  details.frequency=values.frequency;
  if(values.description&&values.description.trim())details.description=values.description.trim();
 }else{
  details.frequency=values.frequency;
  (INCOME_FIELDS[source]||[]).forEach(f=>{const v=String(values[f.key]||'').trim();if(v)details[f.key]=v});
  if(values.frequency=='per_project')details.projectsPerMonth=Number(values.projectsPerMonth);
 }
 const id=incomeDraft.recordId||(incomeDraft.recordId=newId());
 const record={id,userId:S.uid||S.email||null,type:incomeDraft.type,source,sourceLabel,v:value,d:date,createdAt:Date.now(),status:values.status,...(values.status=='received'?{receivedAt:date}:{}),details};
 if(!Array.isArray(S.incomes))S.incomes=[];
 const existing=S.incomes.findIndex(x=>x.id==id);if(existing<0)S.incomes.push(record);else S.incomes[existing]=record;
 incomeSaving=true;
 const button=$('#incomeSave');button.disabled=true;button.textContent='Salvando…';
 try{
  await persistNow();
  closeSheet();incomeNotice='Renda salva no histórico financeiro.';render();
  setTimeout(()=>{if(incomeNotice=='Renda salva no histórico financeiro.'){incomeNotice='';if(tab=='profile')render()}},4000);
 }catch(e){
  const i=S.incomes.findIndex(x=>x.id==record.id);if(i>=0)S.incomes.splice(i,1);
  save();showError(e.message||'Não foi possível salvar a renda. Tente novamente.');
  button.disabled=false;button.textContent='Salvar renda';
 }finally{incomeSaving=false}
}
function delIncome(id){
 const i=S.incomes.findIndex(x=>x.id==id);if(i<0)return;
 if(!confirm('Excluir esta entrada de renda?'))return;
 S.incomes.splice(i,1);save();render();
}
async function markIncomeReceived(id){
 const record=S.incomes.find(x=>x.id==id);if(!record||record.status!='forecast')return;
 const previousStatus=record.status,previousReceivedAt=record.receivedAt;
 record.status='received';record.receivedAt=Date.now();
 try{await persistNow();incomeNotice='Renda marcada como recebida.';render()}
 catch(e){record.status=previousStatus;record.receivedAt=previousReceivedAt;incomeNotice=e.message||'Não foi possível atualizar a renda.';render()}
}

/* Troca de gráfico em lugar (sem render), para o indicador deslizar. */
function setChart(i){
 chartI=i;const p=$('.pill');p.style.setProperty('--i',i);
 p.querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('on',j==i);b.setAttribute('aria-selected',j==i)});
 document.querySelectorAll('.cp').forEach((c,j)=>c.classList.toggle('on',j==i));
}
function setCat(c){fc=fc==c?null:c;render()}
function setMon(k){fm=fm==k?null:k;render()}
function delE(k,id){const i=S[k].findIndex(x=>x.id==id);if(i<0)return;S[k].splice(i,1);save();render()}
async function markExpensePaid(k,id){
 const record=(S[k]||[]).find(x=>x.id==id);if(!record||expenseIsPaid({...record,k}))return;
 const previous={status:record.status,d:record.d,paidAt:record.paidAt,dueDate:record.dueDate},now=Date.now();
 record.dueDate=record.d;record.d=now;record.paidAt=now;record.status='paid';
 try{await persistNow();expNotice='Despesa marcada como paga e adicionada ao histórico.';render()}
 catch(e){Object.assign(record,previous);expNotice=e.message||'Não foi possível atualizar a despesa.';render()}
}
function openPurchase(){
 const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 openSheet(`<b>Registrar compra</b><p class="mu">A compra será salva como despesa variável e aparecerá no histórico.</p>
  <label class="mu" for="pn">Produto</label><input id="pn" maxlength="60" placeholder="Ex.: Café">
  <label class="mu" for="pv">Valor (R$)</label><input id="pv" type="number" inputmode="decimal" min="0.01" max="999999999.99" step="0.01" placeholder="0,00">
  <label class="mu" for="pe">Estabelecimento</label><input id="pe" maxlength="100" placeholder="Ex.: Mercado ou loja">
  <label class="mu" for="pd">Data da compra</label><input id="pd" type="date" value="${date}">
  <p class="err" id="perr" role="alert"></p><button id="psave" style="width:100%" onclick="addPurchase()">Salvar compra</button>`);
}
async function addPurchase(){
 if(purchaseSaving)return;
 const product=$('#pn').value.trim(),raw=$('#pv').value.trim().replace(',','.'),value=Math.round(Number(raw)*100)/100;
 const establishment=$('#pe').value.trim(),date=$('#pd').value,err=$('#perr');
 const showError=t=>{err.textContent=t};
 if(!product)return showError('Informe o produto.');
 if(raw===''||!Number.isFinite(value)||value<=0)return showError('Digite um valor maior que zero.');
 if(value>999999999.99)return showError('Esse valor é alto demais. Confira os dígitos.');
 if(!establishment)return showError('Informe o estabelecimento.');
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
 if(!m)return showError('Informe uma data válida.');
 const d=new Date(+m[1],+m[2]-1,+m[3]);
 if(d.getFullYear()!=+m[1]||d.getMonth()!=+m[2]-1||d.getDate()!=+m[3])return showError('Informe uma data válida.');
 if(d.getTime()>Date.now())return showError('Uma compra com data futura precisa ser registrada como prevista na área de despesas.');
 const capacityError=expenseCapacityError(toCents(value),'once','paid');if(capacityError)return showError(capacityError);
 const id=newId(),record={id,userId:S.uid||S.email||null,n:product.slice(0,60),v:value,c:'Compras',d:d.getTime(),createdAt:Date.now(),establishment:establishment.slice(0,100),frequency:'once',status:'paid',paidAt:d.getTime(),financialType:'variavel'};
 S.vari.push(record);purchaseSaving=true;
 const button=$('#psave');button.disabled=true;button.textContent='Salvando…';
 try{
  await persistNow();
  closeSheet();expNotice='Compra salva no histórico como valor variável.';render();
  setTimeout(()=>{if(expNotice=='Compra salva no histórico como valor variável.'){expNotice='';if(tab=='exp')render()}},4000);
 }catch(e){
  const i=S.vari.findIndex(x=>x.id==id);if(i>=0)S.vari.splice(i,1);
  save();
  showError(e.message||'Não foi possível salvar a compra. Tente novamente.');
  button.disabled=false;button.textContent='Salvar compra';
 }finally{purchaseSaving=false}
}

function exp(){
 const records=allE(),all=records.filter(expenseIsPaid),planned=records.filter(x=>!expenseIsPaid(x)),tot=sum(all),available=availableBalanceCents();
 const bc={};all.forEach(x=>bc[x.c]=fromCents(toCents(bc[x.c]||0)+toCents(x.v)));
 let cats=Object.entries(bc).sort((a,b)=>b[1]-a[1]);
 if(cats.length>5){const top=cats.slice(0,4).filter(c=>c[0]!='Outros');cats=[...top,['Outros',fromCents(cats.filter(c=>!top.includes(c)).reduce((a,c)=>a+toCents(c[1]),0))]]}
 const names=new Set(cats.map(c=>c[0])),inCat=x=>fc=='Outros'?(!names.has(x.c)||x.c=='Outros'||cats.length<=5&&x.c==fc):x.c==fc;
 const col=(c,i)=>c[0]=='Outros'&&cats.length>1?'#6B6275':CCOL[i%5];
 const R=40,C=2*Math.PI*R;let off=0;
 const arcs=cats.map((c,i)=>{const l=tot?c[1]/tot*C:0,s=`<circle cx="50" cy="50" r="${R}" fill="none" stroke="${col(c,i)}" stroke-width="14" stroke-dasharray="${Math.max(l-1.5,0)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`;off+=l;return s}).join('');
 const pie=`<div class="pie"><svg viewBox="0 0 100 100" role="img" aria-label="Despesas por categoria"><circle cx="50" cy="50" r="${R}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="14"/>${arcs}</svg><div class="pc"><span class="mu">Total</span><b>${money(tot)}</b></div></div>
 <div class="legend">${cats.map((c,i)=>`<button class="lg ${fc==c[0]?'on':''}" onclick="setCat('${c[0]}')"><span class="dot" style="background:${col(c,i)}"></span><span class="ln">${ico(c[0],20)} ${c[0]}</span><span class="mu">${Math.round(c[1]/tot*100)}%</span><b>${money(c[1])}</b></button>`).join('')}</div>`;
 const now=new Date(),ms=[];for(let j=5;j>=0;j--){const d=new Date(now.getFullYear(),now.getMonth()-j,1);ms.push({k:d.getFullYear()+'-'+d.getMonth(),l:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),y:d.getFullYear(),v:0})}
 all.forEach(x=>{const m=ms.find(m=>m.k==mkey(x.d));if(m)m.v=fromCents(toCents(m.v)+toCents(x.v))});
 const mx=Math.max(...ms.map(m=>m.v),1),avg=fromCents(Math.round(ms.reduce((a,m)=>a+toCents(m.v),0)/6));
 const cols=`<div class="cols">${ms.map((m,j)=>`<button class="col ${j==5?'cur':''} ${fm==m.k?'on':''}" aria-label="${m.l}: ${money(m.v)}" onclick="setMon('${m.k}')"><span class="cv">${money(m.v)}</span><i style="height:${Math.max(m.v/mx*100,2)}%"></i><small>${m.l}${j==0||ms[j-1].y!=m.y?' '+String(m.y).slice(2):''}</small></button>`).join('')}</div><p class="mu" style="text-align:center">Média dos últimos 6 meses: ${money(avg)}</p>`;
 const list=financialMovements().filter(x=>(!fc||(x.movementType=='expense'&&inCat(x)))&&(!fm||mkey(x.d)==fm));
 const chips=(fc?`<button class="chip" onclick="setCat(null)">${fc} ✕</button>`:'')+(fm?`<button class="chip" onclick="setMon(null)">${ms.find(m=>m.k==fm)?.l||'mês'} ✕</button>`:'');
 return `${expNotice?`<div class="card hero" role="status">${esc(expNotice)}</div>`:''}<div class="row"><h2 style="margin:0">Despesas</h2><button class="o s" onclick="openPurchase()">Registrar compra</button></div><div class="card hero total"><div class="mu">Total gasto</div><div class="bigv">${money(tot)}</div></div>
 <div class="xg"><div>${tot?`<div class="pill" style="--i:${chartI}" role="tablist"><i class="pind"></i><button role="tab" class="${chartI==0?'on':''}" aria-selected="${chartI==0}" onclick="setChart(0)">Categorias</button><button role="tab" class="${chartI==1?'on':''}" aria-selected="${chartI==1}" onclick="setChart(1)">Meses</button></div>
 <div class="cp ${chartI==0?'on':''}">${pie}</div><div class="cp ${chartI==1?'on':''}">${cols}</div>`:'<div class="card mu">Sem despesas registradas para exibir nos gráficos.</div>'}</div>
 <div><h2 style="margin-top:0">Histórico financeiro</h2><div class="chips">${chips}</div>${list.length?`<div class="card">${list.map(x=>financialMovementItem(x,true)).join('')}</div>`:'<div class="card mu">Nenhuma movimentação neste filtro.</div>'}
 ${planned.length?`<h2>Despesas previstas</h2><div class="card">${planned.map(plannedExpenseRow).join('')}</div>`:''}</div></div>
 <h2>Adicionar despesa</h2><div class="card"><div class="row"><span class="mu">Saldo disponível</span><b class="${available<0?'neg':'pos'}">${money(fromCents(available))}</b></div><p class="mu">O valor informado não pode ultrapassar o saldo disponível.</p><label class="mu" for="en">Nome ou descrição</label><input id="en" placeholder="Ex.: Mercado" maxlength="60">
 <label class="mu" for="ev">Valor (R$)</label><input id="ev" type="number" inputmode="decimal" min="0.01" max="999999999.99" step="0.01" placeholder="Valor">
 <label class="mu" for="ec">Categoria</label><select id="ec" onchange="setExpenseCategoryType()"><option value="">Escolha uma categoria</option>${EXPENSE_CATEGORY_GROUPS.map(g=>`<optgroup label="${g.label}">${g.categories.map(c=>`<option value="${c}">${c}</option>`).join('')}</optgroup>`).join('')}</select>
 <label class="mu" for="et">Classificação</label><select id="et"><option value="fixed">Fixa</option><option value="vari" selected>Variável</option></select>
 <label class="mu" for="ef">Frequência de pagamento</label><select id="ef">${EXPENSE_FREQUENCIES.map(f=>`<option value="${f[0]}" ${f[0]=='once'?'selected':''}>${f[1]}</option>`).join('')}</select>
 <label class="mu" for="es">Situação</label><select id="es"><option value="paid" selected>Paga</option><option value="planned">Prevista / a pagar</option></select>
 <label class="mu" for="ed">Data</label><input id="ed" type="date" value="${expenseDateInput()}">
 <p class="err" id="eerr" role="alert"></p><button id="esave" onclick="addE()" style="width:100%">Adicionar despesa</button></div>`;
}
function setExpenseCategoryType(){
 const category=$('#ec').value;if(category)$('#et').value=expenseTypeForCategory(category);
}
async function addE(){
 if(expenseSaving)return;
 const n=$('#en').value.trim(),raw=$('#ev').value.trim().replace(',','.'),cents=Math.round(Number(raw)*100),v=fromCents(cents),c=$('#ec').value,type=$('#et').value,frequency=$('#ef').value,status=$('#es').value,d=expenseDate($('#ed').value),err=t=>{$('#eerr').textContent=t};
 if(!n)return err('Dê um nome ao gasto.');
 if(raw===''||!Number.isFinite(v))return err('Digite o valor do gasto.');
 if(v<=0)return err('O valor precisa ser maior que zero.');
 if(v>999999999.99)return err('Esse valor é alto demais. Confira os dígitos.');
 if(!EXPENSE_CATEGORIES.includes(c))return err('Selecione uma categoria.');
 if(type!='fixed'&&type!='vari')return err('Selecione uma classificação válida.');
 if(!EXPENSE_FREQUENCIES.some(f=>f[0]==frequency))return err('Selecione uma frequência de pagamento.');
 if(status!='paid'&&status!='planned')return err('Informe se a despesa está paga ou prevista.');
 if(d==null)return err('Informe uma data válida.');
 if(status=='paid'&&d>Date.now())return err('Uma despesa com data futura precisa ficar como prevista.');
 const capacityError=expenseCapacityError(cents,frequency,status);if(capacityError)return err(capacityError);
 const now=Date.now(),record={id:newId(),userId:S.uid||S.email||null,n:n.slice(0,60),v,c,d,createdAt:now,frequency,status};
 S[type].push(record);expenseSaving=true;
 const button=$('#esave');button.disabled=true;button.textContent='Salvando…';
 try{
  await persistNow();expNotice='Despesa salva no histórico de gastos.';render();
  setTimeout(()=>{if(expNotice=='Despesa salva no histórico de gastos.'){expNotice='';if(tab=='exp')render()}},4000);
 }catch(e){
  const i=S[type].findIndex(x=>x.id==record.id);if(i>=0)S[type].splice(i,1);
  err(e.message||'Não foi possível salvar a despesa. Tente novamente.');
  button.disabled=false;button.textContent='Adicionar despesa';
 }finally{expenseSaving=false}
}
