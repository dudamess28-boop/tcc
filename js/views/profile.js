/* Perfil: avatar, total acumulado, dados financeiros e pessoais, mensagens, sair e excluir conta. */
let avOpen=false,incomeNotice='',prefNotice='',prefNoticeError=false,themeNotice='',themeNoticeError=false,expenseEditNotice='',profileSection='summary',accountNotice='';
function motivMsgs(){
 const a=[],saved=fromCents(savedTotalCents());
 if(saved>0)a.push(`Você já guardou ${money(saved)} no total.`);
 const g=S.goals.filter(g=>g.c>0&&g.c<g.t).sort((x,y)=>y.c/y.t-x.c/x.t)[0];
 if(g)a.push(`Sua meta ${g.n} está em ${Math.round(pct(g.c,g.t))}%.`);
 const d=S.goals.filter(g=>g.c>=g.t).length;
 if(d)a.push(d==1?'Você concluiu 1 meta. Bom trabalho!':`Você concluiu ${d} metas. Bom trabalho!`);
 if(S.groups.some(G=>G.members.length>1&&ranking(G)[0].i==0&&G.members[0].c>0))a.push('Você é o 1º lugar na meta do grupo.');
 return a.length?a:['Que tal começar com um primeiro aporte? Qualquer valor conta.'];
}
function profileIncomeRow(x){
 const type=x.type=='fixed'?'Renda fixa':'Renda variável',extra=incomeExtra(x),monthly=fromCents(monthlyIncomeCents(x)),forecast=x.status=='forecast';
 const detailId=registerRecordDetail('Detalhes da renda',[['Fonte',x.sourceLabel||x.source||'Renda'],['Classificação',type],['Valor recebido',money(x.v)],['Estimativa mensal',`${money(monthly)}/mês`],['Situação',forecast?'Prevista':'Recebida'],['Data',new Date(Number(x.receivedAt)||Number(x.d)||Date.now()).toLocaleString('pt-BR')],['Informações adicionais',extra]]);
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes de ${esc(x.sourceLabel||'renda')}" onclick="openRecordDetail('${detailId}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${detailId}')}"><div class="mi" aria-hidden="true">${ico(incomeIcon(x))}</div><div class="mt"><b>${esc(x.sourceLabel||x.source||'Renda')}</b><div class="mu">${type} · ${forecast?'Prevista':'Recebida'}</div>${extra?`<div class="md">${esc(extra)}</div>`:''}</div><div class="mr"><b class="${forecast?'':'pos'}">${forecast?'':'+'}${money(x.v)}</b><div class="md">${money(monthly)}/mês</div>${forecast?`<button class="o s" onclick="event.stopPropagation();markIncomeReceived('${x.id}')">Marcar recebida</button>`:''}</div></div>`;
}
function profileExpenseRow(x){
 const record={...x,movementType:'expense',label:x.n,subtype:x.k},detailId=registerRecordDetail(x.n,movementDetailFields(record));
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes da despesa ${esc(x.n)}" onclick="openRecordDetail('${detailId}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${detailId}')}"><div class="mi" aria-hidden="true">${ico(x.c)}</div><div class="mt"><b>${esc(x.n)}</b><div class="mu">${esc(x.c)} · ${x.k=='fixed'?'Fixa':'Variável'}</div><div class="md">${expenseFrequencyLabel(x.frequency)||'Frequência não informada'} · ${dayLabel(x.d)}</div></div><div class="mr"><b>${money(x.v)}</b><button class="o s" onclick="event.stopPropagation();openProfileExpense('${x.k}','${x.id}')">Editar</button></div></div>`;
}
function openProfileExpense(type,id){
 if(type!='fixed'&&type!='vari')return;
 const expense=(type=='fixed'?S.fixed:S.vari).find(x=>x.id==id);if(!expense)return;
 const categories=EXPENSE_CATEGORY_GROUPS.flatMap(g=>g.categories).map(c=>`<option value="${esc(c)}" ${expense.c==c?'selected':''}>${esc(c)}</option>`).join('');
 openSheet(`<h3 style="margin-top:0">Editar despesa</h3>
  <label class="mu" for="profileExpenseName">Descrição</label><input id="profileExpenseName" maxlength="60" value="${esc(expense.n)}">
  <label class="mu" for="profileExpenseValue">Valor (R$)</label><input id="profileExpenseValue" inputmode="numeric" oninput="mm(this)" value="${brl(expense.v)}">
  <label class="mu" for="profileExpenseCategory">Categoria</label><select id="profileExpenseCategory">${categories}</select>
  <label class="mu" for="profileExpenseType">Classificação</label><select id="profileExpenseType"><option value="fixed" ${type=='fixed'?'selected':''}>Fixa</option><option value="vari" ${type=='vari'?'selected':''}>Variável</option></select>
  <label class="mu" for="profileExpenseFrequency">Frequência</label><select id="profileExpenseFrequency">${EXPENSE_FREQUENCIES.map(f=>`<option value="${f[0]}" ${expense.frequency==f[0]?'selected':''}>${f[1]}</option>`).join('')}</select>
  <label class="mu" for="profileExpenseStatus">Situação</label><select id="profileExpenseStatus"><option value="paid" ${expense.status!='planned'?'selected':''}>Paga</option><option value="planned" ${expense.status=='planned'?'selected':''}>Prevista / a pagar</option></select>
  <label class="mu" for="profileExpenseDate">Data</label><input id="profileExpenseDate" type="date" value="${expenseDateInput(new Date(Number(expense.d)||Date.now()))}">
  <p class="err" id="profileExpenseError" role="alert"></p><button id="profileExpenseSave" style="width:100%" onclick="saveProfileExpense('${type}','${id}')">Salvar alterações</button>`,'Cancelar');
}
async function saveProfileExpense(type,id){
 if(type!='fixed'&&type!='vari')return;
 const error=$('#profileExpenseError'),button=$('#profileExpenseSave'),name=$('#profileExpenseName').value.trim(),value=mv($('#profileExpenseValue')),category=$('#profileExpenseCategory').value,nextType=$('#profileExpenseType').value,frequency=$('#profileExpenseFrequency').value,status=$('#profileExpenseStatus').value,date=expenseDate($('#profileExpenseDate').value);
 const show=text=>{if(error)error.textContent=text};
 if(!name)return show('Informe a descrição da despesa.');
 if(value==null||value<=0||value>999999999.99)return show('Informe um valor válido.');
 if(!EXPENSE_CATEGORIES.includes(category))return show('Selecione uma categoria.');
 if(nextType!='fixed'&&nextType!='vari')return show('Selecione uma classificação.');
 if(!EXPENSE_FREQUENCIES.some(f=>f[0]==frequency))return show('Selecione uma frequência.');
 if(status!='paid'&&status!='planned')return show('Selecione a situação da despesa.');
 if(!date)return show('Informe uma data válida.');
 if(status=='paid'&&date>Date.now())return show('Uma despesa paga não pode ter data futura.');
 const source=type=='fixed'?S.fixed:S.vari,index=source.findIndex(x=>x.id==id),current=source[index];if(!current)return show('Esta despesa não está mais disponível.');
 const available=availableBalanceCents()+toCents(current.v),commitments=Math.max(0,recurringExpenseCommitmentsCents()-monthlyExpenseCents({...current,k:type}));
 const limitError=expenseCapacityError(toCents(value),frequency,status,{availableCents:available,commitmentsCents:commitments,incomeCents:estimatedIncomeCents()});
 if(limitError)return show(limitError);
 const updated={...current,n:name.slice(0,60),c:category,v:fromCents(toCents(value)),d:date,frequency,status},target=nextType=='fixed'?S.fixed:S.vari;
 if(nextType==type)source[index]=updated;else{source.splice(index,1);target.push(updated)}
 if(button){button.disabled=true;button.textContent='Salvando…'}
 try{await persistNow();expenseEditNotice='Despesa atualizada no Perfil.';closeSheet();render()}
 catch(e){
  if(nextType==type)source[index]=current;else{const moved=target.findIndex(x=>x.id==id);if(moved>=0)target.splice(moved,1);source.splice(index,0,current)}
  console.error('Falha ao atualizar despesa pelo Perfil',e);show(e.message||'Não foi possível salvar a despesa. Tente novamente.');
  if(button){button.disabled=false;button.textContent='Salvar alterações'}
 }
}
function profileGoalRow(g){
 const done=g.c>=g.t,id=registerRecordDetail('Meta individual',[['Nome',g.n],['Valor desejado',money(g.t)],['Valor guardado',money(g.c)],['Situação',done?'Concluída':'Em andamento'],['Prazo',g.dl?gDate(g.dl):'Sem prazo']]);
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes da meta ${esc(g.n)}" onclick="openRecordDetail('${id}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${id}')}"><div class="mi" aria-hidden="true">${gIcon(g)}</div><div class="mt"><b>${esc(g.n)}</b>${done?'<div class="mu">Concluída ✓</div>':''}</div><b>${money(g.c)}</b></div>`;
}
function profileGroupRow(G){
 const contribution=G.members[0]&&G.members[0].c||0,id=registerRecordDetail('Meta em grupo',[['Nome',G.name],['Valor desejado',money(G.target)],['Sua parte guardada',money(contribution)],['Participantes',`${G.members.length} de ${G.exp||G.members.length}`]]);
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes da meta em grupo ${esc(G.name)}" onclick="openRecordDetail('${id}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${id}')}"><div class="mi" aria-hidden="true">${ico('grupo')}</div><div class="mt"><b>${esc(G.name)}</b><div class="mu">Sua parte no grupo</div></div><b>${money(contribution)}</b></div>`;
}
function profileMotivMessage(text){
 const id=registerRecordDetail('Mensagem do NEXO',[['Mensagem',text]]);
 return `<div class="card record-clickable" role="button" tabindex="0" aria-label="Abrir mensagem completa" onclick="openRecordDetail('${id}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${id}')}">${esc(text)}</div>`;
}
function onboardingIncomeRecord(){
 const records=allI(),id=S.profile&&S.profile.onboardingIncomeId;
 return records.find(x=>x.id==id||x.onboarding===true||x.sourceLabel=='Renda fixa informada no questionário'||x.sourceLabel=='Renda variável informada no questionário'||x.details&&x.details.sourceName=='Renda informada no questionário inicial')||null;
}
function setProfileSection(section){
 if(!['summary','personal','preferences','security'].includes(section))return;
 profileSection=section;render();
}
function profileNameForm(prefix){
 const nameId=prefix+'Name',errorId=prefix+'NameError';
 return `<div class="card"><h3>Nome</h3><label class="mu" for="${nameId}">Como aparece no NEXO</label><input id="${nameId}" maxlength="60" autocomplete="name" value="${esc(S.user||'')}"><p class="err" id="${errorId}" role="alert"></p><button style="width:100%" onclick="updateAccountName('${nameId}','${errorId}')">Salvar nome</button></div>`;
}
function profileEmailForm(prefix){
 const emailId=prefix+'Email',passwordId=prefix+'EmailPassword',errorId=prefix+'EmailError';
 return `<div class="card"><h3>E-mail</h3><label class="mu" for="${emailId}">E-mail da conta</label><input id="${emailId}" type="email" autocomplete="email" value="${esc(S.email||'')}"><label class="mu" for="${passwordId}">Senha atual, se for solicitada</label><input id="${passwordId}" type="password" autocomplete="current-password"><p class="err" id="${errorId}" role="alert"></p><button style="width:100%" onclick="updateAccountEmail('${emailId}','${passwordId}','${errorId}')">Salvar e-mail</button></div>`;
}
function balanceExplanation(){const b=balanceParts();return `Saldo disponível = entradas recebidas ${money(fromCents(b.incoming))} − despesas pagas e previstas ${money(fromCents(b.outgoing))} − total guardado ${money(fromCents(b.saved))}. A renda mensal estimada não é tratada como dinheiro já recebido.`}
function profileSummary(P,saved,balance,estimatedIncome,incomeRecords,fixedEstimate,variableEstimate){
 const month=paidExpenseRecords().filter(x=>mkey(x.d)==mkey(Date.now())),fixedNow=sum(month.filter(x=>x.k=='fixed')),variNow=sum(month.filter(x=>x.k=='vari'));
 const incomeFixed=incomeMonthTotal('fixed'),incomeVari=incomeMonthTotal('variavel'),onboarding=onboardingIncomeRecord(),salary=onboarding?onboarding.v:Number(S.income)||Number(P.income)||0;
 return `<div class="profile-summary-grid">
 <div class="card"><div class="mu">Renda mensal estimada</div><b class="pos">${money(estimatedIncome)}</b></div>
 <div class="card"><div class="mu">Saldo disponível</div><b class="${balance<0?'neg':'pos'}">${money(balance)}</b></div>
 <div class="card"><div class="mu">Total guardado</div><b>${money(saved)}</b></div>
 <div class="card"><div class="mu">Despesas registradas neste mês</div><b>${money(fromCents(toCents(fixedNow)+toCents(variNow)))}</b></div>
 </div>
 <p class="mu">${balanceExplanation()}</p>
 <h3>Renda do questionário inicial</h3><div class="card">
 <label class="mu" for="pf_salary">Salário ou renda mensal informada</label><input id="pf_salary" inputmode="numeric" oninput="mm(this)" placeholder="R$ 0,00" value="${salary?brl(salary):''}">
 <p class="mu">Este valor atualiza a renda-base usada nos cálculos do NEXO.</p><p class="err" id="salaryError" role="alert"></p>
 <div class="row"><button style="flex:1" onclick="saveOnboardingIncome()">Salvar valor</button><button class="o" style="flex:1" onclick="deleteOnboardingIncome()">Excluir valor</button></div></div>
 <h3>Fontes de renda</h3><div class="card">
 <div class="row"><span class="mu">Renda fixa estimada</span><b class="pos">+${money(fixedEstimate)}</b></div>
 <div class="row"><span class="mu">Renda variável estimada</span><b class="pos">+${money(variableEstimate)}</b></div>
 <div class="row"><span class="mu">Renda fixa recebida neste mês</span><b class="pos">+${money(incomeFixed)}</b></div>
 <div class="row"><span class="mu">Renda variável recebida neste mês</span><b class="pos">+${money(incomeVari)}</b></div>
 <div class="profile-income-list"><b>Registros de renda</b>${incomeRecords.length?incomeRecords.map(profileIncomeRow).join(''):'<p class="mu">Nenhuma fonte adicional cadastrada.</p>'}</div>
 <button class="o" style="width:100%;margin-top:var(--s2)" onclick="openIncome()">Registrar renda</button></div>
 <h3>Metas</h3><div class="card">${S.goals.map(profileGoalRow).join('')}${S.groups.map(profileGroupRow).join('')}</div>
 <h3>Mensagens</h3><div class="carousel">${motivMsgs().map(profileMotivMessage).join('')}</div>
 <h3>Orçamento mensal</h3><div class="card">
 <div class="mu">Valor fixo mensal</div><input id="pf_fx" inputmode="numeric" oninput="mm(this)" placeholder="R$ 0,00" value="${P.fixedSpend?brl(P.fixedSpend):''}">
 <div class="mu">Valor variável mensal</div><input id="pf_vr" inputmode="numeric" oninput="mm(this)" placeholder="R$ 0,00" value="${P.variableSpend?brl(P.variableSpend):''}">
 <div class="row"><span class="mu">Valor fixo registrado neste mês</span><b>${money(fixedNow)}</b></div><div class="row"><span class="mu">Valor variável registrado neste mês</span><b>${money(variNow)}</b></div>
 <label class="mu" for="pf_reg">Regularidade da renda</label><select id="pf_reg">${[['','Não informado'],['fixa','Fixa'],['variavel','Variável'],['mista','Mista']].map(o=>`<option value="${o[0]}" ${P.regular==o[0]?'selected':''}>${o[1]}</option>`).join('')}</select>
 <label class="mu" for="pf_pd">Dia de recebimento</label><input id="pf_pd" inputmode="numeric" maxlength="2" placeholder="1 a 31" value="${P.payday||''}">
 <button style="width:100%" onclick="saveFin()">Salvar orçamento</button></div>
 <h3>Despesas registradas</h3><details class="card profile-expense-list"><summary>Consultar e editar despesas (${allE().length})</summary>${allE().length?allE().map(profileExpenseRow).join(''):'<p class="mu">Nenhuma despesa cadastrada.</p>'}</details>`;
}
function profile(){
 const P=S.profile||{},saved=fromCents(savedTotalCents()),balance=fromCents(availableBalanceCents()),totals=incomeEstimate();
 const fixedEstimate=fromCents(totals.fixedCents),variableEstimate=fromCents(totals.variableCents),estimatedIncome=fromCents(totals.fixedCents+totals.variableCents);
 const incomeRecords=allI().slice().sort((a,b)=>(a.type=='fixed'?-1:1)-(b.type=='fixed'?-1:1)||b.d-a.d);
 const sections={summary:profileSummary(P,saved,balance,estimatedIncome,incomeRecords,fixedEstimate,variableEstimate),
  personal:`<h3>Informações pessoais</h3><div class="card"><p class="mu">Nome e e-mail associados à sua conta NEXO.</p></div>${profileNameForm('personal')}${profileEmailForm('personal')}`,
  preferences:`<h3>Preferências</h3><div class="card"><label class="mu" for="pf_nick">Como prefere ser chamado</label><input id="pf_nick" maxlength="60" placeholder="${esc(S.user)}" value="${esc((S.prefs&&S.prefs.nick)||'')}"><button style="width:100%" onclick="savePrefs()">Salvar preferência</button>${prefNotice?`<p class="${prefNoticeError?'err':'mu'}" role="status">${esc(prefNotice)}</p>`:''}</div>
  <div class="card"><label class="mu" for="pf_theme">Tema do aplicativo</label><select id="pf_theme" onchange="saveTheme(this.value)"><option value="dark" ${(S.prefs&&S.prefs.theme||document.documentElement.dataset.theme||'dark')=='dark'?'selected':''}>Dark Theme · Escuro</option><option value="light" ${(S.prefs&&S.prefs.theme||document.documentElement.dataset.theme||'dark')=='light'?'selected':''}>Light Theme · Claro</option></select><p class="mu">A escolha fica salva nas preferências da sua conta.</p>${themeNotice?`<p class="${themeNoticeError?'err':'mu'}" role="status">${esc(themeNotice)}</p>`:''}</div>
  <div class="card"><div class="row"><div><b>Ocultar valores</b><p class="mu">Esconde valores financeiros nas telas do app.</p></div><button class="o s" aria-pressed="${!!S.hide}" onclick="S.hide=!S.hide;save();render()">${S.hide?'Mostrar':'Ocultar'}</button></div></div>`,
  security:`<h3>Segurança e conta</h3>${profileNameForm('security')}${profileEmailForm('security')}
  <div class="card"><h3>Alterar senha</h3><label class="mu" for="securityCurrentPassword">Senha atual, se solicitada</label><input id="securityCurrentPassword" type="password" autocomplete="current-password"><label class="mu" for="securityNewPassword">Nova senha</label><input id="securityNewPassword" type="password" autocomplete="new-password"><label class="mu" for="securityConfirmPassword">Confirmar nova senha</label><input id="securityConfirmPassword" type="password" autocomplete="new-password"><p class="mu">Use 8 ou mais caracteres, com maiúscula, minúscula, número e símbolo.</p><p class="err" id="securityPasswordError" role="alert"></p><button style="width:100%" onclick="changeAccountPassword()">Alterar senha</button></div>
  <button class="o" style="width:100%;margin:var(--s2) 0" onclick="if(confirm('Deseja sair?')){Auth.signOut();render()}">Sair da conta</button>
  <div class="card danger"><b>Zona de risco</b><p class="mu">Excluir a conta apaga seus dados pessoais e o perfil financeiro. O histórico compartilhado das metas em grupo permanece conforme as regras atuais do NEXO.</p><button class="o" onclick="openDel()">Excluir conta</button></div>`};
 const tabs=[['summary','Resumo'],['personal','Informações pessoais'],['preferences','Preferências'],['security','Segurança']];
 return `${incomeNotice?`<div class="card hero" role="status">${esc(incomeNotice)}</div>`:''}${expenseEditNotice?`<div class="card hero" role="status">${esc(expenseEditNotice)}</div>`:''}${accountNotice?`<div class="card ${accountNotice.error?'danger':'hero'}" role="status">${esc(accountNotice.text)}</div>`:''}<h2>Perfil</h2>
 <div class="card hero profile-head"><button class="avbtn" aria-label="Trocar avatar" onclick="avOpen=!avOpen;render()">${avatar(64)}</button><div><b>${esc(S.user)}</b><div class="mu">${esc(S.email||'sem e-mail')}</div></div>
 ${avOpen?`<div class="avgrid">${AVATARS.map(a=>`<button class="${P.avatar==a[0]?'on':''}" aria-label="${a[0]}" onclick="setAv('${a[0]}')">${avTile(a[0],48)}</button>`).join('')}</div>`:''}</div>
 <div class="profile-menu" role="tablist" aria-label="Seções do perfil">${tabs.map(([key,label])=>`<button type="button" role="tab" aria-selected="${profileSection==key}" class="${profileSection==key?'on':''}" onclick="setProfileSection('${key}')">${label}</button>`).join('')}</div>
 <section class="profile-section" role="tabpanel">${sections[profileSection]||sections.summary}</section>`;
}
function setAv(id){S.profile=S.profile||{};S.profile.avatar=id;avOpen=false;save();render()}
async function savePrefs(){
 const nick=$('#pf_nick').value.trim().slice(0,60);
 if(!nick){prefNotice='Informe como prefere ser chamado.';prefNoticeError=true;render();return}
 const previousPrefs=S.prefs;
 S.prefs={...(S.prefs||{}),nick};prefNotice='Salvando…';prefNoticeError=false;render();
 try{await persistNow();prefNotice='Preferência salva.'}
 catch(e){console.error('Falha ao salvar preferências',e);S.prefs=previousPrefs;prefNotice='Não foi possível salvar agora. Verifique a conexão e tente novamente.';prefNoticeError=true}
 render();
}
async function saveTheme(theme){
 if(!validTheme(theme))return;
 const previousPrefs=S.prefs,previousTheme=document.documentElement.dataset.theme||'dark';
 S.prefs={...(S.prefs||{}),theme};applyTheme(theme,S.uid);themeNotice='Salvando tema…';themeNoticeError=false;render();
 try{await persistNow();themeNotice='Tema salvo.'}
 catch(e){console.error('Falha ao salvar o tema',e);S.prefs=previousPrefs;applyTheme(previousTheme,S.uid);themeNotice='Não foi possível salvar o tema. Verifique a conexão e tente novamente.';themeNoticeError=true}
 render();
}
async function saveOnboardingIncome(){
 const input=$('#pf_salary'),error=$('#salaryError'),value=mv(input),oldIncome=S.income,oldRecord=onboardingIncomeRecord(),oldRecordValue=oldRecord&&oldRecord.v;
 const oldProfileIncome=S.profile&&S.profile.income,oldIncomeId=S.profile&&S.profile.onboardingIncomeId;
 if(value==null||value<=0){if(error)error.textContent='Informe um valor válido ou use “Excluir valor”.';return}
 const P=S.profile=S.profile||{},type=oldRecord&&oldRecord.type||(P.regular=='fixa'?'fixed':'variavel'),validation=obIncomeError(value,type=='fixed'?'fixa':'variavel');
 if(validation){if(error)error.textContent=validation;return}
 let record=oldRecord,created=false;
 if(!record){
  if(!Array.isArray(S.incomes))S.incomes=[];
  const now=Date.now(),id=newId();
  record={id,userId:S.uid||S.email||null,type,source:type=='fixed'?'onboarding-fixed':'other',sourceLabel:type=='fixed'?'Renda fixa informada no questionário':'Renda variável informada no questionário',onboarding:true,v:value,d:now,createdAt:now,status:'received',receivedAt:now,details:{frequency:'monthly',...(type=='variavel'?{sourceName:'Renda informada no questionário inicial'}:{})}};
  S.incomes.push(record);created=true;
 }
 record.v=value;S.income=value;P.income=value;P.onboardingIncomeId=record.id;
 if(error)error.textContent='';
 try{await persistNow();incomeNotice='Renda do questionário atualizada.'}
 catch(e){
  if(created)S.incomes=S.incomes.filter(x=>x.id!=record.id);else record.v=oldRecordValue;
  S.income=oldIncome;if(oldProfileIncome==null)delete P.income;else P.income=oldProfileIncome;
  if(oldIncomeId==null)delete P.onboardingIncomeId;else P.onboardingIncomeId=oldIncomeId;
  incomeNotice=e.message||'Não foi possível salvar a renda. Tente novamente.';
 }
 render();
}
async function deleteOnboardingIncome(){
 const record=onboardingIncomeRecord(),P=S.profile=S.profile||{},index=record?S.incomes.indexOf(record):-1;
 if(!record&&!S.income&&!P.income){incomeNotice='Não há uma renda do questionário para excluir.';render();return}
 if(!confirm('Excluir a renda informada no questionário? As demais fontes de renda não serão alteradas.'))return;
 const oldIncome=S.income,oldProfileIncome=P.income,oldIncomeId=P.onboardingIncomeId;
 if(index>=0)S.incomes.splice(index,1);
 S.income=0;P.income=null;delete P.onboardingIncomeId;
 try{await persistNow();incomeNotice='Renda do questionário excluída.'}
 catch(e){if(record&&index>=0)S.incomes.splice(index,0,record);S.income=oldIncome;if(oldProfileIncome==null)delete P.income;else P.income=oldProfileIncome;if(oldIncomeId)P.onboardingIncomeId=oldIncomeId;incomeNotice=e.message||'Não foi possível excluir a renda. Tente novamente.'}
 render();
}
async function saveFin(){
 const P=S.profile=S.profile||{},pd=String($('#pf_pd').value||'').trim(),record=onboardingIncomeRecord(),recordIndex=record?S.incomes.indexOf(record):-1;
 if(pd&&(Number(pd)<1||Number(pd)>31||!Number.isInteger(Number(pd)))){incomeNotice='Informe um dia de recebimento entre 1 e 31.';render();return}
 const previous={regular:P.regular,fixedSpend:P.fixedSpend,variableSpend:P.variableSpend,spend:P.spend,payday:P.payday};
 const previousRecord=recordIndex>=0?JSON.parse(JSON.stringify(record)):null,regular=$('#pf_reg').value||null;
 P.regular=regular;P.fixedSpend=fromCents(toCents(mv($('#pf_fx'))||0));P.variableSpend=fromCents(toCents(mv($('#pf_vr'))||0));P.spend=fromCents(toCents(P.fixedSpend)+toCents(P.variableSpend));P.payday=pd?Number(pd):null;
 if(record&&['fixa','variavel'].includes(regular)){
  const type=regular=='fixa'?'fixed':'variavel';
  record.type=type;record.source=type=='fixed'?'onboarding-fixed':'other';
  record.sourceLabel=type=='fixed'?'Renda fixa informada no questionário':'Renda variável informada no questionário';
  record.details={...(record.details||{}),frequency:'monthly'};
  if(type=='variavel')record.details.sourceName='Renda informada no questionário inicial';
  else delete record.details.sourceName;
 }
 try{await persistNow();incomeNotice='Orçamento atualizado.'}
 catch(e){Object.assign(P,previous);if(previousRecord)S.incomes[recordIndex]=previousRecord;incomeNotice=e.message||'Não foi possível salvar o orçamento. Tente novamente.'}
 render();
}
async function updateAccountName(inputId,errorId){
 const name=$('#'+inputId).value.trim(),error=$('#'+errorId);
 if(!name){if(error)error.textContent='Informe um nome.';return}
 if(name.length>60){if(error)error.textContent='O nome pode ter até 60 caracteres.';return}
 let authUpdated=false;
 try{await Auth.updateName(name);authUpdated=true;S.user=name;await persistNow();accountNotice={text:'Nome atualizado.',error:false}}
 catch(e){
  if(authUpdated){S.user=name;save();accountNotice={text:'O nome foi atualizado na autenticação, mas o perfil não sincronizou. Confira a conexão e tente novamente.',error:true}}
  else if(error)error.textContent=e.message||'Não foi possível atualizar o nome.'
 }
 render();
}
async function updateAccountEmail(inputId,passwordId,errorId){
 const email=$('#'+inputId).value.trim(),password=$('#'+passwordId).value,error=$('#'+errorId);
 if(!/^\S+@\S+\.\S+$/.test(email)){if(error)error.textContent='Digite um e-mail válido.';return}
 if(email==S.email){if(error)error.textContent='Este já é o e-mail atual da conta.';return}
 let authUpdated=false;
 try{await Auth.updateEmail(email,password);authUpdated=true;S.email=email;await persistNow();accountNotice={text:'E-mail da conta atualizado.',error:false}}
 catch(e){
  if(authUpdated){S.email=email;save();accountNotice={text:'O e-mail foi atualizado na autenticação, mas o perfil não sincronizou. Confira a conexão e tente novamente.',error:true}}
  else if(error)error.textContent=e.message||'Não foi possível atualizar o e-mail.'
 }
 render();
}
async function changeAccountPassword(){
 const current=$('#securityCurrentPassword').value,next=$('#securityNewPassword').value,confirmPassword=$('#securityConfirmPassword').value,error=$('#securityPasswordError');
 if(pwScore(next).lvl<3){if(error)error.textContent='A nova senha precisa ter 8 ou mais caracteres, maiúscula, minúscula, número e símbolo.';return}
 if(next!=confirmPassword){if(error)error.textContent='As senhas não coincidem.';return}
 try{await Auth.updatePassword(current,next);accountNotice={text:'Senha atualizada.',error:false}}
 catch(e){if(error)error.textContent=e.message||'Não foi possível atualizar a senha.';return}
 render();
}
function openDel(){
 const d=document.createElement('div');d.className='sheet';d.id='delsheet';
 d.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="Excluir conta"><b>Excluir conta</b>
 <p class="mu">Serão apagados seus dados pessoais, perfil financeiro, metas pessoais e movimentações. Nas metas em grupo, suas contribuições continuam no histórico como "Ex-participante".</p>
 <p class="mu">Para confirmar, digite <b>DELETE</b>:</p><input id="delin" autocomplete="off" oninput="$('#delgo').disabled=this.value!=='DELETE'">
 <button id="delgo" class="danger-btn" disabled onclick="delAccount()">Excluir definitivamente</button><button class="o" style="width:100%;margin-top:var(--s2)" onclick="$('#delsheet').remove()">Cancelar</button></div>`;
 document.body.appendChild(d);$('#delin').focus();
}
function delAccount(){
 if($('#delin').value!=='DELETE')return;
 if(Cloud){
  const b=$('#delgo');b.disabled=true;b.textContent='Excluindo…';S.noSync=true;clearTimeout(cloudT);
  Auth.deleteAccount().then(()=>{$('#delsheet').remove();authMode='in';avOpen=false;authNotice='Sua conta foi excluída.';render()})
   .catch(er=>{S.noSync=false;b.disabled=false;b.textContent='Excluir definitivamente';alert(er.message)});
  return;
 }
 try{localStorage.removeItem('nexo')}catch(e){}
 S=fresh();authNotice='Sua conta foi excluída.';$('#delsheet').remove();authMode='in';avOpen=false;render();
}
