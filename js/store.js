/* Dados: único ponto de acesso ao estado e ao localStorage.
   Quando existir backend, a troca acontece aqui. */
const def={user:null,income:0,incomes:[],fixed:[],vari:[],goals:[],groups:[],movements:[]};
const fresh=()=>JSON.parse(JSON.stringify(def)); // cópia: o padrão nunca é alterado
let S;try{S=Cloud?fresh():(JSON.parse(localStorage.getItem('nexo')||'null')||fresh())}catch(e){S=fresh()}
applyTheme(S.prefs&&S.prefs.theme||cachedTheme()||'dark',S.uid);
/* Normaliza uma meta em grupo (histórico, participantes esperados, link). */
const gNorm=G=>{if(!G.h)G.h=G.members.filter(m=>m.c>0).map(m=>({u:m.n,v:m.c,d:Date.now(),legacySummary:true}));G.exp=Math.max(G.exp||G.members.length,G.members.length);G.inv=G.inv||Math.random().toString(36).slice(2,10);return G};
/* O grupo de exemplo (Ana e Bruno) existia nas versões antigas. Só some se ainda estiver intocado. */
const isSeedGroup=G=>G.name=='Viagem dos amigos'&&G.target==6000&&G.members.length==3&&G.members.map(m=>m.n).join()=='Você,Ana,Bruno'&&G.members[0].c==0&&G.members[1].c==800&&G.members[2].c==500&&(G.msgs||[]).length==1&&(G.msgs[0].u=='Ana');
/* Ajusta dados antigos: remove o grupo de exemplo e dá identificador a gastos sem um. Devolve true se mudou algo. */
const normS=()=>{
 let ch=false;
 if(!S.groups){S.groups=S.group?[S.group]:[];delete S.group}
 const n0=S.groups.length;S.groups=S.groups.filter(G=>!isSeedGroup(G));if(S.groups.length!=n0)ch=true;
 S.groups.forEach(G=>{if(!G.h)ch=true;gNorm(G)});
 ['fixed','vari'].forEach(k=>(S[k]||[]).forEach(x=>{if(!x.id){x.id=newId();ch=true}}));
 if(!Array.isArray(S.incomes)){S.incomes=[];ch=true}
 S.incomes.forEach(x=>{
  if(!x.id){x.id=newId();ch=true}
  if(x.estimatedOnly){delete x.estimatedOnly;ch=true}
 });
 if(!S.incomes.length&&S.profile&&Number(S.income)>0){
  const type=S.profile.regular=='variavel'?'variavel':'fixed',now=Date.now();
  const record={id:newId(),userId:S.uid||S.email||null,type,source:type=='fixed'?'onboarding-fixed':'other',sourceLabel:type=='fixed'?'Renda fixa informada no questionário':'Renda variável informada no questionário',v:Number(S.income),d:now,createdAt:now,status:'received',receivedAt:now,details:{frequency:'monthly',...(type=='variavel'?{sourceName:'Renda informada no questionário inicial'}:{})}};
  S.incomes.push(record);S.profile.onboardingIncomeId=record.id;
  ch=true;
 }
 if(!Array.isArray(S.movements)){S.movements=[];ch=true}
 S.movements.forEach(x=>{if(!x.id){x.id=newId();ch=true}});
 if(S.profile&&S.profile.variableSpend==null&&S.profile.spend!=null){
  S.profile.variableSpend=Math.max(0,(Number(S.profile.spend)||0)-(Number(S.profile.fixedSpend)||0));ch=true;
 }
 return ch;
};
const initialMigration=normS();
const gShare=()=>fromCents(S.groups.reduce((a,G)=>a+toCents(G.members[0].c),0));
/* Salvamento: local (localStorage) ou na nuvem (Firestore, users/{uid}) com pequena espera para agrupar mudanças. */
let cloudT=null,authReady=!Cloud,pendingName='';
const cloudSave=()=>{
 cloudT=null;if(!Cloud||!S.uid||S.noSync)return;
 persistNow().catch(e=>console.warn('Falha ao salvar na nuvem',e));
};
const save=()=>{
 if(!Cloud){try{localStorage.setItem('nexo',JSON.stringify(S))}catch(e){}return}
 clearTimeout(cloudT);cloudT=setTimeout(cloudSave,700);
};
if(!Cloud&&initialMigration)save();
const userDocumentData=()=>{
 const d=JSON.parse(JSON.stringify(S));delete d.uid;delete d.noSync;
 if(Array.isArray(d.groups))d.groups=d.groups.filter(G=>!G.cloudId);
 return d;
};
/* Gravação imediata para operações que só devem confirmar após persistir. */
const persistNow=()=>{
 if(!Cloud){
  try{localStorage.setItem('nexo',JSON.stringify(S));return Promise.resolve()}
  catch(e){return Promise.reject(e)}
 }
 if(!S.uid||S.noSync)return Promise.reject(new Error('Sem conexão com a nuvem. Tente novamente.'));
 if(cloudT){clearTimeout(cloudT);cloudT=null}
 return FB.db.collection('users').doc(S.uid).set(userDocumentData());
};
if(Cloud)addEventListener('pagehide',()=>{if(cloudT){clearTimeout(cloudT);cloudSave()}});

/* Autenticação: Firebase quando configurado (e-mail/senha, Google, recuperação); senão, simulada e local. */
const AUTHERR={'auth/invalid-credential':'E-mail ou senha incorretos.','auth/wrong-password':'E-mail ou senha incorretos.','auth/user-not-found':'Não encontramos uma conta com esse e-mail.','auth/email-already-in-use':'Esse e-mail já tem uma conta. Tente entrar.','auth/weak-password':'A senha é muito fraca. Use pelo menos 6 caracteres.','auth/invalid-email':'Digite um e-mail válido.','auth/too-many-requests':'Muitas tentativas. Aguarde um pouco e tente de novo.','auth/network-request-failed':'Sem conexão com a internet.','auth/popup-closed-by-user':'A confirmação da conta foi cancelada.','auth/cancelled-popup-request':'A confirmação da conta foi cancelada.','auth/account-exists-with-different-credential':'Esse e-mail já está cadastrado com outro método de entrada.','auth/user-disabled':'Esta conta foi desativada.','auth/requires-recent-login':'Por segurança, confirme sua identidade e tente outra vez.','auth/operation-not-allowed':'Esta operação não está habilitada no Firebase.','cancel':'Ação cancelada.'};
const authFail=e=>Promise.reject(new Error(AUTHERR[e&&e.code]||(!e?.code&&e instanceof Error?e.message:'Não foi possível concluir. Tente novamente.')));
const localAuth={
 signUp:(n,e,p)=>new Promise(r=>setTimeout(()=>{S.user=n;S.email=e;S.account={name:n,email:e};if(!S.profile)S.onboarding=true;save();r()},700)),
 signIn:(e,p)=>new Promise(r=>setTimeout(()=>{const a=S.account;S.user=(a&&a.email==e)?a.name:e.split('@')[0];S.email=e;if(!S.profile)S.onboarding=true;save();r()},700)),
 google:()=>Promise.reject(new Error('Login com Google exige conectar o Firebase (veja FIREBASE_SETUP.md).')),
 reset:()=>Promise.resolve(),
 updateName:n=>{S.user=n;if(S.account)S.account.name=n;return Promise.resolve()},
 updateEmail:e=>{S.email=e;if(S.account)S.account.email=e;return Promise.resolve()},
 updatePassword:()=>Promise.reject(new Error('Alterar senha exige uma conta conectada ao Firebase.')),
 signOut:()=>{S.user=null;authMode='in';save()},
 deleteAccount:()=>Promise.resolve()
};
function reauthenticateCurrentUser(password){
 const u=FB&&FB.auth.currentUser;if(!u)return Promise.reject(new Error('Você não está conectado.'));
 return u.getIdTokenResult().then(token=>{
  if(Date.now()-new Date(token.authTime).getTime()<5*60*1000)return u;
  const provider=u.providerData.find(p=>p.providerId=='google.com');
  if(provider)return u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider()).then(()=>u);
  if(!password)throw new Error('Informe sua senha atual para confirmar esta alteração.');
  return u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,password)).then(()=>u);
 });
}
const cloudAuth={
 signUp:(n,e,p)=>{pendingName=n;return FB.auth.createUserWithEmailAndPassword(e,p).then(c=>c.user.updateProfile({displayName:n})).catch(e=>{pendingName='';return authFail(e)})},
 signIn:(e,p)=>FB.auth.signInWithEmailAndPassword(e,p).catch(authFail),
 google:()=>{const pr=new firebase.auth.GoogleAuthProvider();return FB.auth.signInWithPopup(pr).catch(e=>{if(e.code=='auth/popup-blocked'||e.code=='auth/operation-not-supported-in-this-environment')return FB.auth.signInWithRedirect(pr);throw e}).catch(authFail)},
 reset:e=>FB.auth.sendPasswordResetEmail(e).catch(authFail),
 updateName:n=>{const u=FB.auth.currentUser;if(!u)return Promise.reject(new Error('Você não está conectado.'));return u.updateProfile({displayName:n}).catch(authFail)},
 updateEmail:(email,password)=>reauthenticateCurrentUser(password).then(u=>u.updateEmail(email)).catch(authFail),
 updatePassword:(currentPassword,newPassword)=>reauthenticateCurrentUser(currentPassword).then(u=>u.updatePassword(newPassword)).catch(authFail),
 signOut:()=>{if(cloudT){clearTimeout(cloudT);cloudSave()}authMode='in';FB.auth.signOut()},
 /* Ordem segura: 1) confirmar a identidade (se o login for antigo), 2) apagar os dados, 3) apagar a conta.
    Os dados só podem ser apagados enquanto a pessoa ainda está logada, por isso a conta é a última a sair. */
 deleteAccount:()=>{
  const u=FB.auth.currentUser;
  if(!u)return Promise.reject(new Error('Você não está conectado.'));
  const reauth=()=>u.providerData.some(p=>p.providerId=='google.com')
   ?u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider())
   :askPassword().then(pw=>u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,pw)));
  return u.getIdTokenResult()
   .then(t=>Date.now()-new Date(t.authTime).getTime()<4*60*1000?null:reauth())
   .then(()=>FB.db.collection('users').doc(u.uid).delete())
   .then(()=>u.delete())
   .catch(authFail);
 }
};
/* Pede a senha numa janela própria, com o texto escondido. Cancelar devolve a recusa "cancel". */
function askPassword(){
 return new Promise((ok,no)=>{
  const d=document.createElement('div');d.className='sheet';d.id='pwsheet';
  d.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="Confirmar senha"><b>Confirme sua senha</b><p class="mu">Por segurança, digite a senha da sua conta para continuar.</p>
   <input id="pwask" type="password" autocomplete="current-password" placeholder="Senha"><button id="pwok" style="width:100%">Confirmar</button><button class="o" id="pwno" style="width:100%;margin-top:var(--s2)">Cancelar</button></div>`;
  document.body.appendChild(d);const i=d.querySelector('#pwask');i.focus();
  const end=f=>{d.remove();f()};
  d.querySelector('#pwok').onclick=()=>{const v=i.value;if(!v)return;end(()=>ok(v))};
  d.querySelector('#pwno').onclick=()=>end(()=>no({code:'cancel'}));
  i.onkeydown=e=>{if(e.key=='Enter')d.querySelector('#pwok').click()};
 });
}
/* A resposta do login pode chegar antes de app.js terminar de carregar: só redesenha quando a tela já existe. */
const rerender=()=>{if(typeof render==='function')render()};
const Auth=Cloud?cloudAuth:localAuth;

/* Importa dados salvos neste aparelho antes de existir login, se a pessoa quiser. */
function importLocal(){
 try{
  const l=JSON.parse(localStorage.getItem('nexo')||'null');
  if(l&&((l.goals&&l.goals.length)||(l.fixed&&l.fixed.length)||(l.vari&&l.vari.length)||(l.incomes&&l.incomes.length)||(l.movements&&l.movements.length)||l.profile)&&confirm('Encontramos dados salvos neste aparelho, de antes do login. Importar para a sua conta?')){
   ['income','incomes','fixed','vari','goals','groups','group','movements','profile','prefs'].forEach(k=>{if(l[k]!=null)S[k]=l[k]});
   if(l.profile)S.onboarding=false;
   localStorage.removeItem('nexo');
  }
 }catch(e){}
}
/* Quando a sessão muda: carrega (ou cria) os dados da pessoa na nuvem. */
if(Cloud){
 FB.db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
 FB.auth.getRedirectResult().catch(()=>{});
 FB.auth.onAuthStateChanged(u=>{
  if(!u){S=fresh();normS();authReady=true;rerender();return}
  FB.db.collection('users').doc(u.uid).get().then(snap=>{
   const nome=(u.email||'').split('@')[0]||'Você';
   if(snap.exists){S=Object.assign(fresh(),snap.data());S.user=S.user||u.displayName||nome}
   else{S=fresh();S.onboarding=true;S.user=pendingName||u.displayName||nome;pendingName='';importLocal()}
   S.uid=u.uid;S.email=u.email||S.email||'';applyTheme(S.prefs&&S.prefs.theme||cachedTheme(u.uid)||'dark',u.uid);const mig=normS();authReady=true;rerender();
   if(!snap.exists||mig)save();
  }).catch(err=>{
   /* Sem rede e sem cópia local: entra sem sincronizar, para nunca sobrescrever os dados da nuvem. */
   console.warn(err);S=fresh();S.uid=u.uid;S.user=u.displayName||'Você';S.email=u.email||'';S.noSync=true;applyTheme(cachedTheme(u.uid)||'dark',u.uid);normS();authReady=true;rerender();
  });
 });
}
