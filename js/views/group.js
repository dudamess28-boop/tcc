/* Metas compartilhadas: Firestore é a fonte de verdade; grupos antigos continuam locais até serem migrados. */
let ggid=null,groupSaving=false;
const gMem=i=>i==0?avatar(36):avTile(AVATARS[(i*3+1)%AVATARS.length][0],36);
const quota=(G,i)=>{const t=toCents(G.target),b=Math.floor(t/G.exp),admin=G.members[i]&&(G.members[i].uid?G.members[i].uid==G.creatorUid:i==0);return (b+(admin?t-b*G.exp:0))/100}; // centavos que sobram vão para o administrador
const ranking=G=>G.members.map((m,i)=>({...m,i,f:G.h.findIndex(a=>a.u==m.n)})).sort((a,b)=>b.c-a.c||((a.f<0)-(b.f<0))||(a.f-b.f));
const RK=['🥇','🥈','🥉'];
const GG=()=>S.groups[ggid];
const GROUPS='groupGoals',GROUP_INVITES='groupInvites',GROUP_INVITE_KEY='nexo-group-invite';
let groupInvitePreview=null,groupInviteLoading=false,groupInviteError='',groupInviteLoadedToken='',groupInviteNotice='',groupNotice='',groupJoinSaving=false;
let groupSyncUid=null,groupMembershipUnsub=null,groupSyncError='',sharedGroupWatchers=new Map();
const groupInviteToken=()=>{
 const fromUrl=new URLSearchParams(location.search).get('convite');
 if(fromUrl){try{sessionStorage.setItem(GROUP_INVITE_KEY,fromUrl)}catch(e){}return fromUrl}
 try{return sessionStorage.getItem(GROUP_INVITE_KEY)||''}catch(e){return ''}
};
const groupTimestamp=value=>value&&typeof value.toMillis=='function'?value.toMillis():Number(value)||0;
const groupUserName=()=>String(S.user||S.email||'Participante').trim().slice(0,60)||'Participante';
const groupPath=id=>FB.db.collection(GROUPS).doc(id);
const invitePath=token=>FB.db.collection(GROUP_INVITES).doc(token);
const groupInviteData=(id,G,token)=>({
 groupId:id,name:G.name,description:G.description||'',targetCents:toCents(G.target),
 deadline:G.dl||null,creatorUid:G.creatorUid||S.uid,creatorName:G.creatorName||groupUserName(),active:true,
 createdAt:firebase.firestore.FieldValue.serverTimestamp(),
 expiresAt:firebase.firestore.Timestamp.fromDate(new Date(Date.now()+30*86400000))
});
function groupPublicUrl(token){
 const url=new URL(location.pathname,location.origin);url.searchParams.set('convite',token);return url.href;
}
function clearGroupInvite(){
 try{sessionStorage.removeItem(GROUP_INVITE_KEY)}catch(e){}
 const url=new URL(location.href);url.searchParams.delete('convite');history.replaceState(null,'',url);
 groupInvitePreview=null;groupInviteLoading=false;groupInviteError='';groupInviteLoadedToken='';groupInviteNotice='';
}
function groupRebuild(){
 const local=(S.groups||[]).filter(G=>!G.cloudId);
 const selected=ggid!=null&&S.groups[ggid]?S.groups[ggid].cloudId:null;
 const remote=[...sharedGroupWatchers.values()].map(w=>groupRecord(w)).filter(Boolean);
 S.groups=[...local,...remote];
 if(selected)ggid=S.groups.findIndex(G=>G.cloudId==selected);
 if(tab=='goals'&&!groupInviteToken())render();
}
function groupRecord(w){
 const d=w.data;if(!d)return null;
 const members=w.members.map(x=>x.data),own=members.find(x=>x.uid==S.uid);
 const totals={};w.contributions.forEach(x=>{
  const c=x.data,sign=c.kind=='withdrawal'?-1:1;
  totals[c.uid]=(totals[c.uid]||0)+sign*Number(c.amountCents||0);
 });
 members.sort((a,b)=>(a.uid==S.uid?-1:b.uid==S.uid?1:groupTimestamp(a.joinedAt)-groupTimestamp(b.joinedAt)));
 const names=Object.fromEntries(members.map(m=>[m.uid,m.name]));
 const history=w.contributions.map(x=>({id:x.id,movementId:x.id,u:names[x.data.uid]||x.data.name||'Participante',uid:x.data.uid,v:fromCents(x.data.amountCents),d:groupTimestamp(x.data.createdAt),kind:x.data.kind=='withdrawal'?'withdrawal':'deposit'})).sort((a,b)=>a.d-b.d);
 const messages=w.messages.map(x=>({id:x.id,uid:x.data.uid,u:x.data.name||'Participante',t:x.data.text||'',d:groupTimestamp(x.data.createdAt)})).sort((a,b)=>a.d-b.d);
 return {
  cloudId:w.id,name:d.name,description:d.description||'',target:fromCents(d.targetCents),
  dl:d.deadline||null,exp:d.maxMembers,members:members.map(m=>({uid:m.uid,n:m.name,c:fromCents(totals[m.uid]||0)})),
  msgs:messages,h:history,creatorUid:d.creatorUid,creatorName:d.creatorName,isAdmin:d.creatorUid==S.uid,
  inv:d.activeInviteToken||'',closed:d.status=='closed',cel:false
 };
}
function groupWatch(id){
 if(sharedGroupWatchers.has(id))return;
 const ref=groupPath(id),w={id,data:null,members:[],contributions:[],messages:[],unsubs:[]};
 sharedGroupWatchers.set(id,w);
 const failed=e=>{console.error('Falha ao sincronizar meta em grupo',e);groupSyncError='Não foi possível atualizar as metas em grupo agora. Verifique a conexão e tente de novo em instantes.';if(tab=='goals')render()};
 w.unsubs.push(ref.onSnapshot(s=>{if(!s.exists){console.error('Meta compartilhada não disponível',id);groupSyncError='Uma meta compartilhada não está mais disponível.';return}groupSyncError='';w.data=s.data();groupRebuild()},failed));
 w.unsubs.push(ref.collection('members').onSnapshot(s=>{w.members=s.docs.map(x=>({id:x.id,data:x.data()}));groupRebuild()},failed));
 w.unsubs.push(ref.collection('contributions').onSnapshot(s=>{w.contributions=s.docs.map(x=>({id:x.id,data:x.data()}));groupRebuild()},failed));
 w.unsubs.push(ref.collection('messages').onSnapshot(s=>{w.messages=s.docs.map(x=>({id:x.id,data:x.data()}));groupRebuild()},failed));
}
function groupShareSync(){
 const uid=Cloud&&S.uid?S.uid:null;if(uid==groupSyncUid)return;
 if(groupMembershipUnsub)groupMembershipUnsub();groupMembershipUnsub=null;
 sharedGroupWatchers.forEach(w=>w.unsubs.forEach(u=>u()));sharedGroupWatchers.clear();
 groupSyncUid=uid;groupSyncError='';
 if(!uid){groupRebuild();return}
 groupMembershipUnsub=FB.db.collectionGroup('members').where('uid','==',uid).onSnapshot(s=>{
  const ids=new Set(s.docs.map(d=>d.ref.parent.parent.id));
  sharedGroupWatchers.forEach((w,id)=>{if(!ids.has(id)){w.unsubs.forEach(u=>u());sharedGroupWatchers.delete(id)}});
  ids.forEach(groupWatch);groupRebuild();
 },e=>{console.error('Falha ao carregar participações em metas',e);groupSyncError='Não foi possível carregar suas metas em grupo agora. Verifique a conexão e tente de novo em instantes.';groupRebuild()});
}
function groupMaybeLoadInvite(){
 const token=groupInviteToken();if(!token||!Cloud||token==groupInviteLoadedToken||groupInviteLoading)return;
 groupInviteLoadedToken=token;groupInviteLoading=true;groupInviteError='';groupInvitePreview=null;
 invitePath(token).get().then(s=>{
  if(token!=groupInviteToken())return;
  groupInviteLoading=false;
  if(!s.exists){groupInviteError='Este convite é inválido, expirou ou foi revogado.';render();return}
  const d=s.data();if(d.expiresAt&&d.expiresAt.toMillis()<=Date.now()){groupInviteError='Este convite expirou. Peça um novo link ao administrador da meta.';render();return}
  groupInvitePreview={...d,token};render();
 }).catch(e=>{console.error('Falha ao carregar convite',e);if(token==groupInviteToken()){groupInviteLoading=false;groupInviteError=e.code=='permission-denied'?'Este convite é inválido, expirou ou foi revogado. Peça um link atualizado ao administrador.':'Não foi possível carregar este convite. Confira sua conexão e tente novamente.';render()}});
}
function groupInviteCard(authenticated){
 const token=groupInviteToken();if(!token)return '';
 if(!Cloud)return `<div class="card danger"><b>Convite indisponível</b><p class="mu">Para participar de uma meta compartilhada, o NEXO precisa estar conectado ao Firebase.</p></div>`;
 if(groupInviteLoading||(!groupInvitePreview&&!groupInviteError))return `<div class="card"><b>Carregando convite…</b></div>`;
 if(groupInviteError)return `<div class="card danger"><b>Convite não disponível</b><p class="mu">${esc(groupInviteError)}</p>${authenticated?'<button class="o" onclick="dismissGroupInvite()">Voltar ao NEXO</button>':''}</div>`;
 const d=groupInvitePreview,joined=S.groups.some(G=>G.cloudId==d.groupId),expiry=d.expiresAt&&d.expiresAt.toMillis?new Date(d.expiresAt.toMillis()).toLocaleDateString('pt-BR'):'';
 return `<div class="card hero"><div class="mu">Convite para meta em grupo</div><h2 style="margin:var(--s1) 0">${esc(d.name)}</h2>${d.description?`<p class="mu">${esc(d.description)}</p>`:''}
  <div class="row"><span class="mu">Objetivo</span><b>${money(fromCents(d.targetCents))}</b></div>
  <div class="row"><span class="mu">Criada por</span><b>${esc(d.creatorName)}</b></div>
  ${d.deadline?`<div class="row"><span class="mu">Prazo</span><b>${esc(d.deadline)}</b></div>`:''}${expiry?`<div class="mu">Convite válido até ${expiry}</div>`:''}
  ${authenticated?joined?'<p class="mu">Você já participa desta meta.</p><button style="width:100%" onclick="openInvitedGroup()">Abrir meta</button>':`<p class="mu">Entre para acompanhar o progresso e contribuir junto com o grupo.</p><button id="joinGroupBtn" style="width:100%" onclick="joinGroupInvite()">Entrar na meta</button>`:'<p class="mu">Entre ou crie sua conta abaixo para confirmar a participação.</p>'}
  ${groupInviteNotice?`<p class="err" role="status">${esc(groupInviteNotice)}</p>`:''}
 </div>`;
}
function dismissGroupInvite(){clearGroupInvite();render()}
function openInvitedGroup(){
 const id=groupInvitePreview&&groupInvitePreview.groupId,index=S.groups.findIndex(G=>G.cloudId==id);
 if(index>=0){clearGroupInvite();tab='goals';gid=null;ggid=index;render();scrollTo(0,0)}
}
async function hydrateSharedGroup(id){
 groupWatch(id);const w=sharedGroupWatchers.get(id),ref=groupPath(id);
 const [g,m,c,msg]=await Promise.all([ref.get(),ref.collection('members').get(),ref.collection('contributions').get(),ref.collection('messages').get()]);
 if(!g.exists)throw new Error('Meta não encontrada.');
 w.data=g.data();w.members=m.docs.map(x=>({id:x.id,data:x.data()}));w.contributions=c.docs.map(x=>({id:x.id,data:x.data()}));w.messages=msg.docs.map(x=>({id:x.id,data:x.data()}));groupRebuild();
}
async function joinGroupInvite(){
 if(groupJoinSaving)return;
 if(!S.uid){groupInviteNotice='Entre ou crie uma conta para participar desta meta.';render();return}
 const token=groupInviteToken(),preview=groupInvitePreview;if(!token||!preview)return;
 if(S.groups.some(G=>G.cloudId==preview.groupId)){openInvitedGroup();return}
 groupJoinSaving=true;groupInviteNotice='';const button=$('#joinGroupBtn');if(button){button.disabled=true;button.textContent='Entrando…'}
 try{
  const invite=await invitePath(token).get();if(!invite.exists)throw new Error('invalid');
  const data=invite.data(),expires=data.expiresAt&&data.expiresAt.toMillis?data.expiresAt.toMillis():0;
  if(data.groupId!=preview.groupId||data.active!==true||expires<=Date.now())throw new Error('invalid');
  const ref=groupPath(data.groupId),memberRef=ref.collection('members').doc(S.uid);
  if((await memberRef.get()).exists){await hydrateSharedGroup(data.groupId);openInvitedGroup();return}
  const batch=FB.db.batch();
  batch.set(memberRef,{uid:S.uid,name:groupUserName(),role:'member',joinedAt:firebase.firestore.FieldValue.serverTimestamp(),inviteToken:token,contributionCents:0,lastMovementId:'',lastMovementCents:0,lastMovementKind:''});
  batch.update(ref,{memberCount:firebase.firestore.FieldValue.increment(1),memberUids:firebase.firestore.FieldValue.arrayUnion(S.uid),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
  await batch.commit();
  await hydrateSharedGroup(data.groupId);
  clearGroupInvite();tab='goals';gid=null;ggid=S.groups.findIndex(G=>G.cloudId==data.groupId);groupNotice='Você entrou na meta em grupo.';render();scrollTo(0,0);
  setTimeout(()=>{if(groupNotice=='Você entrou na meta em grupo.'){groupNotice='';if(tab=='goals')render()}},4500);
 }catch(e){
  console.error('Falha ao entrar na meta pelo convite',e);
  groupInviteNotice=e.message=='invalid'?'Este convite é inválido, expirou ou foi revogado.':e.code=='permission-denied'?'Não foi possível entrar. O convite pode ter expirado, atingido o limite de participantes ou já ter sido usado.':'Não foi possível entrar na meta agora. Verifique a conexão e tente novamente.';
  if(button){button.disabled=false;button.textContent='Entrar na meta'}
  render();
 }finally{groupJoinSaving=false}
}

function donut(items,total){
 const R=40,C=2*Math.PI*R;let off=0;
 return `<svg viewBox="0 0 100 100" role="img" aria-label="Contribuições por participante"><circle cx="50" cy="50" r="${R}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="14"/>${items.map(x=>{const l=total?x.v/total*C:0,s=`<circle cx="50" cy="50" r="${R}" fill="none" stroke="${x.col}" stroke-width="14" stroke-dasharray="${Math.max(l-1.5,0)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`;off+=l;return s}).join('')}</svg>`;
}
function group(){
 if(ggid!=null&&S.groups[ggid])return groupDetail(S.groups[ggid]);
 ggid=null;
 return `${groupSyncError?`<div class="card danger" role="alert">${esc(groupSyncError)}</div>`:''}<div class="row"><h3>Em grupo</h3>${plusBtn('openNewGroup()','Nova meta em grupo')}</div>
 ${S.groups.length?`<div class="ggrid">${S.groups.map(gCard).join('')}</div>`:''}`;
}
function gCard(G,i){
 const c=fromCents(sumCents(G.members,'c')),p=pct(c,G.target);
 return `<div class="card gc" role="button" tabindex="0" onclick="ggid=${i};render();scrollTo(0,0)" onkeydown="if(event.key=='Enter')this.click()">
 <div class="row"><div class="mi" aria-hidden="true">${ico('grupo')}</div><div class="mt"><b>${esc(G.name)}</b><div class="mu">${G.members.length} de ${G.exp} participantes</div></div><span class="mu">${Math.round(p)}%</span></div>
 <div class="bar b"><i style="width:${p}%"></i></div><div class="mu">${money(c)} de ${money(G.target)}${G.closed?' · Encerrada':!G.cloudId?' · Local':' · Sincronizada'}</div></div>`;
}
function openGroupMessage(index){
 const message=GG()&&GG().msgs[index];if(!message)return;
 openRecordDetail(registerRecordDetail('Mensagem do grupo',[['Autor',message.u],['Data',new Date(Number(message.d)||Date.now()).toLocaleString('pt-BR')],['Mensagem',message.t]]));
}
function groupContributionRow(G,a){
 const i=Math.max(G.members.findIndex(m=>m.uid==a.uid||m.n==a.u),0),withdrawal=a.kind=='withdrawal',action=withdrawal?'Retirada':'Contribuição';
 const detailId=registerRecordDetail('Detalhes da contribuição',[['Participante',a.u],['Tipo',action],['Valor',money(a.v)],['Data',new Date(Number(a.d)||Date.now()).toLocaleString('pt-BR')]]);
 return `<div class="mv record-clickable" role="button" tabindex="0" aria-label="Ver detalhes da ${action.toLowerCase()} de ${esc(a.u)}" onclick="openRecordDetail('${detailId}')" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openRecordDetail('${detailId}')}">${gMem(i)}<div class="mt"><b>${esc(a.u)}</b><div class="mu">${action}</div></div><div class="mr"><b class="${withdrawal?'':'pos'}">${withdrawal?'−':'+'}${money(a.v)}</b><div class="md">${dayLabel(a.d)}</div></div></div>`;
}
function groupDetail(G){
 const c=fromCents(sumCents(G.members,'c')),p=pct(c,G.target),f=fromCents(Math.max(toCents(G.target)-toCents(c),0)),R=42,C=2*Math.PI*R,rk=ranking(G),me=rk.findIndex(x=>x.i==0)+1,meM=G.members[0],history=G.h.filter(a=>!a.legacySummary);
 const ms=G.dl?Math.ceil((new Date(G.dl+'T12:00:00')-Date.now())/2629800000):null;
 const cc=rk.filter(x=>x.c>0).map((x,j)=>({v:x.c,col:CCOL[j%5],x}));
 const items=[...cc,...(f>0?[{v:f,col:'var(--chart-empty)'}]:[])];
 const pie=`<div class="pie">${donut(items,Math.max(G.target,c))}<div class="pc"><span class="mu">Guardado</span><b>${money(c)}</b></div></div><div class="legend">${cc.map(x=>`<div class="lg"><span class="dot" style="background:${x.col}"></span>${avTile(x.x.i==0?(S.profile&&S.profile.avatar):AVATARS[(x.x.i*3+1)%AVATARS.length][0],24)}<span class="ln">${esc(x.x.n)}</span><span class="mu">${Math.round(x.v/Math.max(G.target,c)*100)}%</span><b>${money(x.v)}</b></div>`).join('')}${f>0?`<div class="lg"><span class="dot" style="background:rgba(255,255,255,.2)"></span><span class="ln">Falta guardar</span><b>${money(f)}</b></div>`:''}</div>`;
 const now=new Date(),mo=[];for(let j=5;j>=0;j--){const d=new Date(now.getFullYear(),now.getMonth()-j,1);mo.push({k:d.getFullYear()+'-'+d.getMonth(),l:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),v:0})}
 history.filter(a=>a.kind!='withdrawal').forEach(a=>{const m=mo.find(m=>m.k==mkey(a.d));if(m)m.v=fromCents(toCents(m.v)+toCents(a.v))});
 const mx=Math.max(...mo.map(m=>m.v),1);
 const cols=`<div class="cols">${mo.map((m,j)=>`<button class="col ${j==5?'cur':''}" aria-label="${m.l}: ${money(m.v)}" onclick="this.classList.toggle('on')"><span class="cv">${money(m.v)}</span><i style="height:${Math.max(m.v/mx*100,2)}%"></i><small>${m.l}</small></button>`).join('')}</div>`;
 const rankTxt=meM.c>0?`Você está em ${me}º lugar`:'Faça seu primeiro aporte para entrar no ranking';
 return `${groupNotice?`<div class="card hero" role="status">${esc(groupNotice)}</div>`:''}<button class="link" style="margin:0;padding:0" onclick="ggid=null;render()">‹ Metas</button><div class="row"><h2 style="margin:var(--s2) 0">${esc(G.name)}</h2>${G.cloudId&&G.isAdmin&&!G.closed?'<button class="s" onclick="openInvite()">Convidar</button>':''}</div>
 ${G.closed?'<div class="card mu">Esta meta foi encerrada pelo administrador. As contribuições continuam visíveis no histórico.</div>':''}${!G.cloudId?'<div class="card mu">Esta meta foi salva localmente e ainda não é compartilhada com outras contas. Crie uma nova meta para usar convites reais.</div>':''}<div class="xg"><div>
 <div class="card hero" style="text-align:center"><div class="pie ring"><svg viewBox="0 0 100 100" role="img" aria-label="${Math.round(p)}% da meta"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF4D8D"/><stop offset=".55" stop-color="#FF8A4C"/><stop offset="1" stop-color="#FFC857"/></linearGradient></defs>
 <circle cx="50" cy="50" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10"/>
 <circle class="rp" style="--c:${C}" cx="50" cy="50" r="${R}" fill="none" stroke="url(#rg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p/100)}" transform="rotate(-90 50 50)"/>
 ${p>0&&p<100?`<g class="mk" style="--a:${3.6*p}deg"><circle cx="50" cy="8" r="6" fill="#fff" opacity=".25"/><circle cx="50" cy="8" r="3" fill="#fff"/></g>`:''}</svg>
 <div class="pc"><b style="font-size:28px">${Math.round(p)}%</b><span class="mu">${money(c)}</span></div></div>
 <div class="mu">Meta ${money(G.target)} · falta ${money(f)}${ms!=null?` · ${ms>0?'faltam '+ms+(ms==1?' mês':' meses'):'prazo vencido'}`:''}</div>
 <div class="mu" style="margin-top:6px">Sua cota: ${money(quota(G,0))} · ${G.members.length} de ${G.exp} entraram</div></div>
 <div class="card row"><div class="row" style="justify-content:flex-start">${avatar(40)}<b>${rankTxt}</b></div></div>
 <div class="pill" style="--i:${chartI}" role="tablist"><i class="pind"></i><button role="tab" class="${chartI==0?'on':''}" aria-selected="${chartI==0}" onclick="setChart(0)">Participantes</button><button role="tab" class="${chartI==1?'on':''}" aria-selected="${chartI==1}" onclick="setChart(1)">Meses</button></div>
 <div class="cp ${chartI==0?'on':''}">${pie}</div><div class="cp ${chartI==1?'on':''}">${cols}</div>
 <h2>Ranking</h2><div class="card">${rk.map((x,j)=>`<div class="mv"><span style="width:28px;text-align:center">${j<3&&x.c>0?RK[j]:j+1}</span><div style="position:relative">${gMem(x.i)}${j==0&&x.c>0&&x.i!=0?'<span class="crown">👑</span>':''}</div><div class="mt"><b>${esc(x.n)}</b><div class="mu">${x.uid?x.uid==G.creatorUid?'Administrador':'Membro':x.i==0?'Administrador':'Membro'} · ${money(x.c)} de ${money(quota(G,x.i))}</div></div><b>${money(x.c)}</b></div>`).join('')}</div>
 <p class="mu" id="groupAvailable">Saldo disponível para guardar: ${money(fromCents(Math.max(availableBalanceCents(),0)))}</p><div class="mini" style="margin-top:var(--s3)"><input id="gc" inputmode="numeric" placeholder="R$ 0,00" oninput="mm(this);validateGroupContribution()" ${G.closed?'disabled':''}><button id="groupContributionButton" onclick="contrib()" ${G.closed?'disabled':''}>Contribuir</button></div><p class="err" id="groupContributionError" role="alert"></p>
 ${G.cloudId&&meM.c>0?`<button class="o s" style="width:100%;margin-top:var(--s1)" onclick="openGroupWithdrawal()">Retirar da meta</button>`:''}</div>
 <div><h2 style="margin-top:0">Conversa</h2><div class="card"><div class="msgs">${G.msgs.map((m,mi)=>`<div class="m record-clickable ${m.uid==S.uid||m.u=='Você'?'me':''}" role="button" tabindex="0" aria-label="Abrir mensagem de ${esc(m.u)}" onclick="openGroupMessage(${mi})" onkeydown="if(event.target===this&&(event.key=='Enter'||event.key==' ')){event.preventDefault();openGroupMessage(${mi})}"><small>${esc(m.u)}</small>${esc(m.t)}${G.cloudId&&m.uid==S.uid?`<button class="mx" aria-label="Apagar mensagem" onclick="event.stopPropagation();delMsg('${m.id}')">✕</button>`:!G.cloudId&&m.u=='Você'?`<button class="mx" aria-label="Apagar mensagem" onclick="event.stopPropagation();delMsg(${mi})">✕</button>`:''}</div>`).join('')}</div>
 <div class="mini"><input id="cm" placeholder="Mensagem"><button aria-label="Enviar" onclick="send()">➤</button></div></div>
 <h2>Contribuições</h2>${history.length?`<div class="card">${[...history].reverse().map(a=>groupContributionRow(G,a)).join('')}</div>`:'<div class="card mu">Nenhuma contribuição ainda.</div>'}
 <h2>Participantes e convite</h2><div class="card"><p class="mu" style="margin:0">${G.members.length} de ${G.exp} participantes${G.isAdmin?' · você é administrador':''}</p>
 ${G.cloudId&&G.isAdmin&&!G.closed?'<button style="width:100%;margin-top:var(--s2)" onclick="openInvite()">Gerenciar convite</button>':''}
 ${G.cloudId&&(G.isAdmin&&!G.closed||!G.isAdmin)?`<button class="o" style="width:100%;margin-top:var(--s2)" onclick="delGroup()">${G.isAdmin?'Encerrar meta':'Sair da meta'}</button>`:''}
 ${!G.cloudId?`<button class="o" style="width:100%;margin-top:var(--s2)" onclick="delGroup()">Excluir meta local</button>`:''}</div></div></div>`;
}
function openNewGroup(){
 if(!Cloud||!S.uid){alert('Entre em uma conta conectada ao Firebase para criar uma meta compartilhada.');return}
 openSheet(`<b>Nova meta em grupo</b><label class="mu" for="cgn">Nome</label><input id="cgn" maxlength="80" placeholder="Ex.: Viagem em família">
 <label class="mu" for="cgdesc">Descrição (opcional)</label><input id="cgdesc" maxlength="500" placeholder="Conte um pouco sobre o objetivo">
 <label class="mu" for="cgv">Valor desejado (R$)</label><input id="cgv" inputmode="numeric" placeholder="Valor total" oninput="mm(this);gPrev()">
 <label class="mu" for="cgd">Prazo (opcional)</label><input id="cgd" type="date"><label class="mu" for="cgn2">Limite de participantes</label><input id="cgn2" type="number" min="2" max="20" value="2" oninput="gPrev()">
 <p class="mu" id="cgp" style="min-height:20px"></p><p class="err" id="groupCreateError" role="alert"></p><button id="createGroupBtn" style="width:100%" onclick="newGroup()">Criar meta em grupo</button>`);
}
function gPrev(){const t=mv($('#cgv'))||0,n=+$('#cgn2').value||0;$('#cgp').textContent=t&&n>=2?`${brl(t)} ÷ ${n} = ${brl(t/n)} por pessoa`:''}
async function newGroup(){
 const name=$('#cgn').value.trim(),description=$('#cgdesc').value.trim(),target=mv($('#cgv')),maxMembers=Number($('#cgn2').value),deadline=$('#cgd').value||null,error=$('#groupCreateError'),button=$('#createGroupBtn');
 const fail=t=>{if(error)error.textContent=t};
 if(!Cloud||!S.uid)return fail('Conecte-se ao Firebase para criar metas compartilhadas.');
 if(!name)return fail('Informe o nome da meta.');
 if(name.length>80||description.length>500)return fail('Confira o tamanho do nome ou da descrição.');
 if(!target||target<=0)return fail('Informe um valor desejado maior que zero.');
 if(!Number.isInteger(maxMembers)||maxMembers<2||maxMembers>20)return fail('Defina de 2 a 20 participantes.');
 if(deadline&&new Date(deadline+'T12:00:00').getTime()<=Date.now())return fail('Escolha um prazo futuro.');
 const id=FB.db.collection(GROUPS).doc().id,token=newId(),uid=S.uid,creatorName=groupUserName();
 const data={name,description,targetCents:toCents(target),deadline,maxMembers,memberCount:1,memberUids:[uid],creatorUid:uid,creatorName,activeInviteToken:token,status:'active',createdAt:firebase.firestore.FieldValue.serverTimestamp(),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
 const ref=groupPath(id),batch=FB.db.batch();
 batch.set(ref,data);
 batch.set(ref.collection('members').doc(uid),{uid,name:creatorName,role:'admin',joinedAt:firebase.firestore.FieldValue.serverTimestamp(),contributionCents:0,lastMovementId:'',lastMovementCents:0,lastMovementKind:''});
 batch.set(invitePath(token),groupInviteData(id,{name,description,target,dl:deadline},token));
 if(button){button.disabled=true;button.textContent='Salvando…'}groupSaving=true;
 try{
  await batch.commit();await hydrateSharedGroup(id);
  ggid=S.groups.findIndex(G=>G.cloudId==id);gid=null;tab='goals';groupNotice='Meta criada e salva. O convite já está pronto para compartilhar.';
  closeSheet();render();scrollTo(0,0);
  setTimeout(()=>{if(groupNotice){groupNotice='';if(tab=='goals')render()}},5000);
 }catch(e){console.error('Falha ao criar meta compartilhada',e);fail(e.code=='permission-denied'?'O Firestore bloqueou a criação. Publique as regras atualizadas do arquivo firestore.rules.':'Não foi possível salvar a meta. Confira sua conexão e tente novamente.');if(button){button.disabled=false;button.textContent='Criar meta em grupo'}}
 finally{groupSaving=false}
}
async function delGroup(){
 const G=GG();if(!G)return;
 if(!G.cloudId){if(!confirm('Excluir esta meta local? Sua parte guardada voltará ao saldo disponível.'))return;const value=fromCents(toCents(G.members[0].c));if(value)recordFinancialMovement({type:'withdrawal',v:value,d:Date.now(),reserveName:G.name,reserveType:'group',direction:'in',note:'Meta em grupo local excluída'});S.groups.splice(ggid,1);ggid=null;save();render();return}
 if(G.isAdmin){
  if(G.closed)return;
  if(!confirm('Encerrar esta meta? Ninguém poderá entrar ou contribuir, mas os participantes ainda poderão retirar o próprio saldo.'))return;
  try{await groupPath(G.cloudId).update({status:'closed',activeInviteToken:null,updatedAt:firebase.firestore.FieldValue.serverTimestamp()})}
  catch(e){console.error('Falha ao encerrar meta',e);alert('Não foi possível encerrar a meta. Tente novamente.');return}
  G.closed=true;G.inv='';groupNotice='Meta encerrada. Os participantes ainda podem retirar o próprio saldo.';render();return;
 }
 if(!confirm('Sair desta meta? Sua contribuição será devolvida ao saldo disponível.'))return;
 const own=toCents(G.members[0].c);
 try{
  if(own)await writeGroupMovement(G,'withdrawal',own);
  const ref=groupPath(G.cloudId),memberRef=ref.collection('members').doc(S.uid),batch=FB.db.batch();
  batch.delete(memberRef);
  batch.update(ref,{memberCount:firebase.firestore.FieldValue.increment(-1),memberUids:firebase.firestore.FieldValue.arrayRemove(S.uid),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
  await batch.commit();sharedGroupWatchers.get(G.cloudId)?.unsubs.forEach(u=>u());sharedGroupWatchers.delete(G.cloudId);S.groups=S.groups.filter(x=>x.cloudId!=G.cloudId);ggid=null;groupNotice='Você saiu da meta em grupo.';render();
 }catch(e){console.error('Falha ao sair da meta',e);alert('Não foi possível sair da meta. Confira a conexão e tente novamente.')}
}
async function writeGroupMovement(G,kind,cents){
 if(groupSaving||!G.cloudId||!Cloud||!S.uid)throw new Error('Operação indisponível.');
 const member=G.members.find(m=>m.uid==S.uid)||G.members[0],previous=toCents(member.c),next=kind=='contribution'?previous+cents:previous-cents;
 if(kind=='contribution'){const capacityError=savingCapacityError(cents);if(capacityError)throw new Error(capacityError)}
 if(kind=='withdrawal'&&(cents<=0||cents>previous))throw new Error('O valor excede o saldo desta meta.');
 const now=Date.now(),id=newId(),value=fromCents(cents),oldValue=member.c,historyLength=G.h.length;
 const movement=recordFinancialMovement({type:kind=='contribution'?'saving':'withdrawal',v:value,d:now,reserveName:G.name,reserveType:'group',direction:kind=='contribution'?'out':'in',note:kind=='contribution'?'Aporte em meta compartilhada':'Retirada de meta compartilhada'});
 member.c=fromCents(next);G.h.push({id,movementId:id,u:member.n,uid:S.uid,v:value,d:now,kind:kind=='contribution'?'deposit':'withdrawal'});
 groupSaving=true;
 try{
  const ref=groupPath(G.cloudId),batch=FB.db.batch();
  batch.update(ref.collection('members').doc(S.uid),{contributionCents:next,lastMovementId:id,lastMovementCents:cents,lastMovementKind:kind,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
  batch.set(ref.collection('contributions').doc(id),{uid:S.uid,name:member.n,kind,amountCents:cents,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
  batch.set(FB.db.collection('users').doc(S.uid),userDocumentData());
  await batch.commit();return id;
 }catch(e){member.c=oldValue;G.h.splice(historyLength);removeFinancialMovement(movement.id);throw e}
 finally{groupSaving=false}
}
function validateGroupContribution(){
 const cents=toCents(mv($('#gc'))||0),available=availableBalanceCents(),capacityError=savingCapacityError(cents,available),error=$('#groupContributionError'),button=$('#groupContributionButton'),balance=$('#groupAvailable');
 if(error)error.textContent=capacityError;
 if(button)button.disabled=!!capacityError;
 if(balance)balance.textContent=`Saldo disponível para guardar: ${money(fromCents(Math.max(available,0)))}`;
}
async function contrib(){
 const G=GG(),cents=toCents(mv($('#gc')));if(groupSaving)return;
 if(cents<=0)return alert('Informe um valor maior que zero.');
 if(!G||G.closed)return alert('Esta meta está encerrada.');
 const capacityError=savingCapacityError(cents);if(capacityError){const error=$('#groupContributionError');if(error)error.textContent=capacityError;return}
 if(!G.cloudId){
  const movement=recordFinancialMovement({type:'saving',v:fromCents(cents),d:Date.now(),reserveName:G.name,reserveType:'group',direction:'out'});
  G.members[0].c=fromCents(toCents(G.members[0].c)+cents);G.h.push({u:'Você',v:fromCents(cents),d:Date.now(),movementId:movement.id});save();render();return;
 }
 const button=$('button[onclick="contrib()"]');if(button)button.disabled=true;
 try{await writeGroupMovement(G,'contribution',cents);render()}
 catch(e){console.error('Falha ao contribuir para meta',e);alert(e.message=='Saldo disponível insuficiente para essa contribuição.'?e.message:'Não foi possível registrar a contribuição. Tente novamente.');if(button)button.disabled=false}
}
function openGroupWithdrawal(){const G=GG();if(!G||!G.cloudId)return;openSheet(`<b>Retirar da meta</b><p class="mu">Sua parte nesta meta: ${money(G.members[0].c)}</p><label class="mu" for="gwithdraw">Valor (R$)</label><input id="gwithdraw" inputmode="numeric" placeholder="R$ 0,00" oninput="mm(this)"><p id="groupWithdrawError" class="err" role="alert"></p><button id="groupWithdrawBtn" style="width:100%" onclick="withdrawGroup()">Retirar para o saldo disponível</button>`)}
async function withdrawGroup(){
 const G=GG(),cents=toCents(mv($('#gwithdraw'))),error=$('#groupWithdrawError'),button=$('#groupWithdrawBtn');
 if(!G||!cents){if(error)error.textContent='Informe um valor maior que zero.';return}
 if(cents>toCents(G.members[0].c)){if(error)error.textContent='O valor informado é maior que a sua parte na meta.';return}
 if(button){button.disabled=true;button.textContent='Salvando…'}
 try{await writeGroupMovement(G,'withdrawal',cents);closeSheet();render()}
 catch(e){console.error('Falha ao retirar da meta',e);if(error)error.textContent='Não foi possível registrar a retirada. Tente novamente.';if(button){button.disabled=false;button.textContent='Retirar para o saldo disponível'}}
}
async function send(){
 const G=GG(),text=$('#cm').value.trim();if(!text)return;
 if(!G.cloudId){G.msgs.push({u:'Você',t:text,d:Date.now()});save();render();return}
 const button=$('button[aria-label="Enviar"]');if(button)button.disabled=true;
 try{await groupPath(G.cloudId).collection('messages').doc(newId()).set({uid:S.uid,name:groupUserName(),text:text.slice(0,500),createdAt:firebase.firestore.FieldValue.serverTimestamp()});$('#cm').value=''}
 catch(e){console.error('Falha ao enviar mensagem',e);alert('Não foi possível enviar a mensagem. Tente novamente.')}
 finally{if(button)button.disabled=false}
}
async function delMsg(id){
 const G=GG();if(!confirm('Apagar esta mensagem?'))return;
 if(!G.cloudId){const index=Number(id);if(Number.isInteger(index)&&index>=0&&index<G.msgs.length){G.msgs.splice(index,1);save();render()}return}
 try{await groupPath(G.cloudId).collection('messages').doc(id).delete()}
 catch(e){console.error('Falha ao apagar mensagem',e);alert('Não foi possível apagar a mensagem.')}
}
const invLink=G=>groupPublicUrl(G.inv);
async function newInv(){
 const G=GG();if(!G||!G.cloudId||!G.isAdmin)return;
 if(!confirm('O link atual deixará de funcionar. Gerar um novo convite?'))return;
 const token=newId(),ref=groupPath(G.cloudId),batch=FB.db.batch(),d=sharedGroupWatchers.get(G.cloudId)?.data;
 if(!d)return alert('Aguarde a sincronização da meta e tente novamente.');
 batch.set(invitePath(token),groupInviteData(G.cloudId,G,token));
 batch.update(ref,{activeInviteToken:token,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
 try{await batch.commit();G.inv=token;openInvite()}
 catch(e){console.error('Falha ao gerar convite',e);alert('Não foi possível gerar um novo convite. Publique as regras atualizadas do Firestore e tente novamente.')}
}
async function copyText(text){
 if(navigator.clipboard&&navigator.clipboard.writeText){try{await navigator.clipboard.writeText(text);return}catch(e){}}
 const input=document.createElement('textarea');input.value=text;input.style.position='fixed';input.style.opacity='0';document.body.appendChild(input);input.select();
 const copied=document.execCommand('copy');input.remove();if(!copied)throw new Error('clipboard-unavailable');
}
async function copyInv(){
 const G=GG(),button=$('#cpb');if(!G||!G.inv)return;
 try{await copyText(invLink(G));if(button)button.textContent='Link copiado ✓'}
 catch(e){console.error('Falha ao copiar convite',e);if(button)button.textContent='Não foi possível copiar'}
}
async function shareInv(){
 const G=GG();if(!G||!G.inv)return;
 if(navigator.share){try{await navigator.share({title:'NEXO — '+G.name,text:'Entre na meta de grupo '+G.name,url:invLink(G)})}catch(e){if(e.name!='AbortError'){console.error('Falha ao compartilhar convite',e);alert('Não foi possível abrir o compartilhamento. Copie o link e envie manualmente.')}}}
 else await copyInv();
}
function openInvite(){
 const G=GG();if(!G||!G.cloudId||!G.isAdmin||!G.inv)return;
 const link=invLink(G),shareText=`Entre na meta "${G.name}" no NEXO: ${link}`;
 openSheet(`<b>Convidar para a meta</b>
 <div class="card" style="margin:var(--s2) 0"><b>${esc(G.name)}</b>${G.description?`<div class="mu">${esc(G.description)}</div>`:''}<div class="mu">Objetivo ${money(G.target)} · ${G.members.length} de ${G.exp} participantes</div></div>
 <div class="invlink">${esc(link)}</div><p id="inviteCopyStatus" class="mu" role="status"></p>
 <div class="mini" style="margin:var(--s2) 0"><button id="cpb" style="flex:1" onclick="copyInv()">Copiar link</button><button class="o" style="flex:1" onclick="shareInv()">Compartilhar</button></div>
 <a class="btnlink" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText)}">Enviar pelo WhatsApp</a>
 <button class="o" style="width:100%;margin-top:var(--s2)" onclick="newInv()">Gerar novo link</button>
 <p class="mu" style="margin:var(--s2) 0 0">O convite é válido por 30 dias e pode ser usado até atingir o limite de participantes.</p>`,'Fechar');
}

/* Comemoração do 1º lugar: uma vez por conquista da posição, na meta aberta. */
function celeb(){
 if(ggid==null||!S.groups[ggid])return;
 const G=GG(),f=ranking(G)[0],win=G.members.length>1&&f.i==0&&f.c>0;
 if(!win){if(G.cel){G.cel=false;save()}return}
 if(G.cel)return;G.cel=true;save();
 const rm=matchMedia('(prefers-reduced-motion:reduce)').matches,d=document.createElement('div');d.className='celeb';
 let h='';if(!rm)for(let i=0;i<28;i++)h+=`<i class="cf" style="left:${Math.random()*100}%;background:${CCOL[i%5]};animation-delay:${(Math.random()*.6).toFixed(2)}s"></i>`;
 d.innerHTML=h+'<div class="cc" role="status">Parabéns! Você foi quem mais contribuiu para essa meta!</div>';
 d.querySelector('.cc').onclick=()=>d.remove();document.body.appendChild(d);setTimeout(()=>d.remove(),5000);
}
