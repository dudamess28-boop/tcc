/* Metas pessoais: lista, criação, detalhe com anel, aportes e histórico. */
let gid=null,nic='outro',goalSaving=false,goalFilter='all';
const GI={viagem:'✈️',casa:'🏠',carro:'🚗',celular:'📱',estudos:'🎓',reserva:'🛟',presente:'🎁',casamento:'💍',saude:'💊',outro:'⭐'}; // provisórios até os ícones 3D
const gDate=d=>new Date(d+'T12:00:00').toLocaleDateString('pt-BR',{month:'short',year:'numeric'}).replace('.','');
const gIcon=g=>ico(g.ic||'outro');

function goalCard(g,i){
 const p=pct(g.c,g.t),done=g.c>=g.t,f=fromCents(Math.max(toCents(g.t)-toCents(g.c),0));
 return `<div class="card gc" role="button" tabindex="0" onclick="ggid=null;gid=${i};render();scrollTo(0,0)" onkeydown="if(event.key=='Enter')this.click()">
 <div class="row"><div class="mi" aria-hidden="true">${gIcon(g)}</div><div class="mt"><b>${esc(g.n)}</b><div class="mu">${done?'Meta atingida ✓':'Faltam '+money(f)}${g.dl?' · até '+gDate(g.dl):''}</div></div><span class="mu">${Math.round(p)}%</span></div>
 <div class="bar"><i style="width:${p}%"></i></div><div class="mu">${money(g.c)} de ${money(g.t)}</div></div>`;
}
function goalMovementRow(a){
 const outgoing=a.kind=='withdrawal'||a.kind=='transfer_out',title=a.kind=='withdrawal'?'Retirada':a.kind=='transfer_out'?'Transferência enviada':a.kind=='transfer_in'?'Transferência recebida':'Aporte';
 const detail=a.toName?`Para: ${a.toName}`:a.fromName?`De: ${a.fromName}`:'',detailId=registerRecordDetail('Movimentação da meta',[['Tipo',title],['Valor',money(a.v)],['Data e hora',new Date(Number(a.d)||Date.now()).toLocaleString('pt-BR')],['Detalhes',detail]]);
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes: ${title}" onclick="openRecordDetail('${detailId}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${detailId}')}"><div class="mi" aria-hidden="true">${ico(a.kind&&a.kind.startsWith('transfer')?'grupo':'Contas')}</div><div class="mt"><b>${title}</b>${detail?`<div class="mu">${esc(detail)}</div>`:''}</div><div class="mr"><b class="${outgoing?'neg':'pos'}">${outgoing?'−':'+'}${money(a.v)}</b><div class="md">${movementTime(a)}</div></div></div>`;
}
function goalDetail(g,i){
 const p=pct(g.c,g.t),f=fromCents(Math.max(toCents(g.t)-toCents(g.c),0)),R=42,C=2*Math.PI*R;
 let est='';
 if(g.dl&&f>0){const ms=Math.ceil((new Date(g.dl+'T12:00:00')-Date.now())/2629800000);est=ms<1?'O prazo já venceu. Ajuste a data ou conclua a meta.':`Para chegar a tempo, guarde cerca de <b>${money(f/ms)}</b> por mês.`}
 return `<button class="link" style="margin:0 0 var(--s2);padding:0" onclick="gid=null;ggid=null;render()">‹ Metas</button>
 <div class="card hero" style="text-align:center"><div class="mi" style="margin:0 auto var(--s1)" aria-hidden="true">${gIcon(g)}</div><b>${esc(g.n)}</b>
 <div class="pie ring"><svg viewBox="0 0 100 100" role="img" aria-label="${Math.round(p)}% concluído"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF4D8D"/><stop offset=".55" stop-color="#FF8A4C"/><stop offset="1" stop-color="#FFC857"/></linearGradient></defs>
 <circle cx="50" cy="50" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10"/>
 <circle class="rp" style="--c:${C}" cx="50" cy="50" r="${R}" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p/100)}" transform="rotate(-90 50 50)"/></svg>
 <div class="pc"><b style="font-size:28px">${Math.round(p)}%</b>${g.c>=g.t?'<span class="mu">Atingida ✓</span>':''}</div></div>
 <div class="row" style="align-items:flex-start"><div><div class="mu">Guardado</div><b>${money(g.c)}</b></div><div><div class="mu">Falta</div><b>${money(f)}</b></div><div><div class="mu">Prazo</div><b>${g.dl?gDate(g.dl):'Sem prazo'}</b></div></div>
 ${est?`<p class="mu" style="margin:var(--s3) 0 0">${est}</p>`:''}</div>
 <h2>Adicionar dinheiro</h2><div class="card"><p class="mu" id="goalAvailable">Saldo disponível para guardar: ${money(fromCents(Math.max(availableBalanceCents(),0)))}</p><input id="dv" inputmode="numeric" placeholder="R$ 0,00" oninput="mm(this);validateGoalDeposit(${i})">
 <div class="chips">${[50,100,200].map(n=>`<button class="chip" onclick="qa(${n})">+R$ ${n}</button>`).join('')}</div>
 <p class="err" id="derr" role="alert"></p><button id="depositButton" style="width:100%" onclick="dep(${i})">Adicionar dinheiro</button></div>
 <div class="row"><button class="o" style="flex:1" ${g.c<=0?'disabled':''} onclick="openWithdraw(${i})">Retirar dinheiro</button>${S.goals.length>1?`<button class="o" style="flex:1" ${g.c<=0?'disabled':''} onclick="openTransfer(${i})">Transferir entre metas</button>`:''}</div>
 <h2>Movimentações da meta</h2>${(g.h||[]).length?`<div class="card">${[...g.h].reverse().map(goalMovementRow).join('')}</div>`:'<div class="card mu">Nenhuma movimentação registrada ainda.</div>'}
 <button class="o" style="width:100%;margin-top:var(--s3)" onclick="delG(${i})">Excluir meta</button>`;
}
function setGoalFilter(filter){
 if(!['all','individual','group'].includes(filter))return;
 goalFilter=filter;
 const control=$('.goal-filter'),index=['all','individual','group'].indexOf(filter);
 if(!control)return;
 control.style.setProperty('--i',index);
 control.querySelectorAll('[data-goal-filter]').forEach(button=>{
  const selected=button.dataset.goalFilter==filter;
  button.classList.toggle('on',selected);button.setAttribute('aria-selected',selected);
 });
 document.querySelectorAll('.goal-section').forEach(section=>{
  section.hidden=filter!='all'&&section.dataset.goalKind!=filter;
 });
}
function goals(){
 if(gid!=null&&S.goals[gid]){ggid=null;return goalDetail(S.goals[gid],gid)}
 if(ggid!=null&&S.groups[ggid]){gid=null;return groupDetail(S.groups[ggid])}
 gid=null;ggid=null;
 const act=S.goals.map((g,i)=>[g,i]).filter(x=>x[0].c<x[0].t),done=S.goals.map((g,i)=>[g,i]).filter(x=>x[0].c>=x[0].t);
 const index=['all','individual','group'].indexOf(goalFilter);
 return `<h2>Metas</h2><div class="goal-filter" role="tablist" aria-label="Filtrar metas" style="--i:${index}">
 <i class="goal-filter-indicator" aria-hidden="true"></i>
 ${[['all','Todos'],['individual','Individual'],['group','Em grupo']].map(([key,label])=>`<button type="button" role="tab" data-goal-filter="${key}" aria-selected="${goalFilter==key}" class="${goalFilter==key?'on':''}" onclick="setGoalFilter('${key}')">${label}</button>`).join('')}
 </div>
 <section class="goal-section" data-goal-kind="individual" role="tabpanel"${goalFilter=='group'?' hidden':''}>
 <div class="row"><h3>Individuais</h3>${plusBtn('openNewGoal()','Nova meta individual')}</div>
 <div class="ggrid">${act.map(x=>goalCard(x[0],x[1])).join('')||(!done.length?'<div class="card mu">Toque no + para criar sua primeira meta.</div>':'')}</div>
 ${done.length?`<h3>Concluídas</h3><div class="ggrid">${done.map(x=>goalCard(x[0],x[1])).join('')}</div>`:''}
 </section>
 <section class="goal-section" data-goal-kind="group" role="tabpanel"${goalFilter=='individual'?' hidden':''}>${group()}</section>`;
}
function openNewGoal(){
 nic='outro';
 openSheet(`<b>Nova meta</b><input id="gn" placeholder="Ex: Viagem para o Japão" style="margin-top:var(--s2)"><input id="gt" inputmode="numeric" placeholder="Valor desejado" oninput="mm(this)">
 <div class="mu" style="margin-bottom:6px">Prazo (opcional)</div><input id="gd" type="date">
 <div class="icg">${Object.keys(GI).map(k=>`<button class="${k==nic?'on':''}" data-i="${k}" aria-label="${k}" onclick="pickIc('${k}')">${ico(k,26)}</button>`).join('')}</div>
 <button onclick="addG()" style="width:100%">Criar meta</button>`);
}
function pickIc(id){nic=id;document.querySelectorAll('.icg button').forEach(b=>b.classList.toggle('on',b.dataset.i==id))}
function addG(){const n=$('#gn').value.trim(),t=mv($('#gt'));if(!n)return alert('Informe o nome da meta.');if(!t)return alert('Informe um valor maior que zero.');S.goals.push({n,t,c:0,dl:$('#gd').value||null,ic:nic,h:[]});nic='outro';closeSheet();save();render()}
function qa(n){const e=$('#dv');e.value=brl((mv(e)||0)+n);validateGoalDeposit(gid)}
function validateGoalDeposit(i){
 const amount=toCents(mv($('#dv'))||0),available=availableBalanceCents(),capacityError=savingCapacityError(amount,available),error=$('#derr'),button=$('#depositButton'),balance=$('#goalAvailable');
 if(error)error.textContent=capacityError;
 if(button)button.disabled=!!capacityError;
 if(balance)balance.textContent=`Saldo disponível para guardar: ${money(fromCents(Math.max(available,0)))}`;
}
async function dep(i){
 const g=S.goals[i],error=$('#derr');if(!g||goalSaving)return;
 const amountCents=toCents(mv($('#dv')));
 if(amountCents<=0){if(error)error.textContent='Informe um valor maior que zero.';return}
 let cents=amountCents;const remaining=Math.max(toCents(g.t)-toCents(g.c),0);
 if(cents>remaining&&remaining>0&&confirm(`Esse valor passa do que falta (${brl(fromCents(remaining))}). Completar só o necessário?\nOK = completar com ${brl(fromCents(remaining))}. Cancelar = manter ${brl(fromCents(cents))}.`))cents=remaining;
 const capacityError=savingCapacityError(cents);if(capacityError){if(error)error.textContent=capacityError;return}
 const value=fromCents(cents),oldC=g.c,historyLength=(g.h||[]).length,d=Date.now();
 let movement;try{movement=recordFinancialMovement({type:'saving',v:value,d,reserveName:g.n,reserveType:'goal',direction:'out'})}catch(e){if(error)error.textContent=e.message;return}
 (g.h=g.h||[]).push({kind:'deposit',movementId:movement.id,v:value,d});
 g.c=fromCents(toCents(g.c)+cents);
 goalSaving=true;const button=$('button[onclick="dep('+i+')"]');if(button)button.disabled=true;
 try{await persistNow()}
 catch(e){g.c=oldC;g.h.splice(historyLength);removeFinancialMovement(movement.id);if(error)error.textContent=e.message||'Não foi possível registrar o aporte. Tente novamente.';if(button)button.disabled=false;goalSaving=false;return}
 goalSaving=false;render();
}
function openWithdraw(i){
 const g=S.goals[i];if(!g)return;
 openSheet(`<b>Retirar dinheiro</b><p class="mu">Disponível nesta reserva: ${money(g.c)}</p><label class="mu" for="wv">Valor (R$)</label><input id="wv" inputmode="numeric" placeholder="R$ 0,00" oninput="mm(this)"><p class="err" id="werr" role="alert"></p><button id="wgo" style="width:100%" onclick="withdrawGoal(${i})">Retirar para saldo disponível</button>`);
}
async function withdrawGoal(i){
 const g=S.goals[i],error=$('#werr');if(!g)return;
 const cents=toCents(mv($('#wv')));
 if(cents<=0){if(error)error.textContent='Informe um valor maior que zero.';return}
 if(cents>toCents(g.c)){if(error)error.textContent='O valor informado é maior que o saldo desta reserva.';return}
 const value=fromCents(cents),oldC=g.c,historyLength=(g.h||[]).length,d=Date.now();
 const movement=recordFinancialMovement({type:'withdrawal',v:value,d,reserveName:g.n,reserveType:'goal',direction:'in'});
 (g.h=g.h||[]).push({kind:'withdrawal',movementId:movement.id,v:value,d});
 g.c=fromCents(toCents(g.c)-cents);
 const button=$('#wgo');if(button){button.disabled=true;button.textContent='Salvando…'}
 try{await persistNow()}
 catch(e){g.c=oldC;g.h.splice(historyLength);removeFinancialMovement(movement.id);if(error)error.textContent=e.message||'Não foi possível registrar a retirada. Tente novamente.';if(button){button.disabled=false;button.textContent='Retirar para saldo disponível'}return}
 closeSheet();render();
}
function openTransfer(index){
 if(S.goals.length<2)return;
 const source=Number.isInteger(index)?index:0,destination=(source+1)%S.goals.length;
 openSheet(`<b>Transferir entre metas</b><label class="mu" for="ts">De</label><select id="ts">${S.goals.map((g,i)=>`<option value="${i}" ${i==source?'selected':''}>${esc(g.n)} · ${money(g.c)}</option>`).join('')}</select>
 <label class="mu" for="td">Para</label><select id="td">${S.goals.map((g,i)=>`<option value="${i}" ${i==destination?'selected':''}>${esc(g.n)}</option>`).join('')}</select>
 <label class="mu" for="tv">Valor (R$)</label><input id="tv" inputmode="numeric" placeholder="R$ 0,00" oninput="mm(this)"><p class="err" id="terr" role="alert"></p>
 <button id="tgo" style="width:100%" onclick="transferGoal()">Transferir</button>`);
}
async function transferGoal(){
 const fromIndex=Number($('#ts').value),toIndex=Number($('#td').value),source=S.goals[fromIndex],destination=S.goals[toIndex],error=$('#terr');
 if(!source||!destination||fromIndex==toIndex){if(error)error.textContent='Escolha duas metas diferentes.';return}
 const cents=toCents(mv($('#tv')));
 if(cents<=0){if(error)error.textContent='Informe um valor maior que zero.';return}
 if(cents>toCents(source.c)){if(error)error.textContent='O valor informado é maior que o saldo da meta de origem.';return}
 const value=fromCents(cents),sourceC=source.c,destinationC=destination.c,sourceHistory=(source.h||[]).length,destinationHistory=(destination.h||[]).length,d=Date.now();
 const movement=recordFinancialMovement({type:'transfer',v:value,d,fromName:source.n,toName:destination.n,fromType:'goal',toType:'goal'});
 (source.h=source.h||[]).push({kind:'transfer_out',movementId:movement.id,v:value,d,toName:destination.n});
 (destination.h=destination.h||[]).push({kind:'transfer_in',movementId:movement.id,v:value,d,fromName:source.n});
 source.c=fromCents(toCents(source.c)-cents);destination.c=fromCents(toCents(destination.c)+cents);
 const button=$('#tgo');if(button){button.disabled=true;button.textContent='Salvando…'}
 try{await persistNow()}
 catch(e){source.c=sourceC;destination.c=destinationC;source.h.splice(sourceHistory);destination.h.splice(destinationHistory);removeFinancialMovement(movement.id);if(error)error.textContent=e.message||'Não foi possível transferir o valor. Tente novamente.';if(button){button.disabled=false;button.textContent='Transferir'}return}
 closeSheet();render();
}
async function delG(i){
 const g=S.goals[i];
 if(!confirm(g.c>0?`Excluir "${g.n}"? Os ${brl(g.c)} guardados voltarão ao saldo disponível.`:`Excluir "${g.n}"?`))return;
 const movement=g.c>0?recordFinancialMovement({type:'withdrawal',v:fromCents(toCents(g.c)),d:Date.now(),reserveName:g.n,reserveType:'goal',direction:'in',note:'Meta excluída'}):null;
 S.goals.splice(i,1);const oldGid=gid;gid=null;
 try{await persistNow()}
 catch(e){S.goals.splice(i,0,g);gid=oldGid;if(movement)removeFinancialMovement(movement.id);alert(e.message||'Não foi possível excluir a meta. Tente novamente.');render();return}
 render()
}
