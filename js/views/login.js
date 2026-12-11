/* Cadastro, entrada, Google e recuperação de senha. Usa Auth (store.js): Firebase quando configurado, senão modo local. */
let authMode='in',authNotice='';
const GLOGO='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
function loginView(){
 const up=authMode=='up',rs=authMode=='reset';
 const head=`<div class="brand">${nexoLogo(232)}</div><p class="sub">SMART FINANCE</p>`;
 if(rs)return `<div class="login">${head}<h2 style="margin:var(--s4) 0 var(--s1)">Recuperar senha</h2><p class="mu" style="margin-bottom:var(--s3)">Digite o e-mail da sua conta e enviaremos um link para criar uma nova senha.</p>
 <form onsubmit="return resetSubmit(event)" novalidate><input id="le" type="email" placeholder="E-mail" autocomplete="email"><p class="err" id="lerr" role="alert"></p><button type="submit" id="lbtn" style="width:100%">Enviar link</button></form>
 <button class="link" onclick="setAuth('in')">‹ Voltar para entrar</button></div>`;
 return `<div class="login">${head}
 <div class="tabs" style="margin:var(--s4) 0 var(--s3)"><button class="${up?'o':''}" onclick="setAuth('in')">Entrar</button><button class="${up?'':'o'}" onclick="setAuth('up')">Criar conta</button></div>
 <button type="button" class="gbtn" onclick="googleSignIn()">${GLOGO}<span>Continuar com o Google</span></button><div class="or"><span>ou</span></div>
 <form onsubmit="return authSubmit(event)" novalidate>
 ${up?'<input id="ln" placeholder="Nome" autocomplete="name">':''}
 <input id="le" type="email" placeholder="E-mail" autocomplete="email">
 <input id="lp" type="password" placeholder="Senha" autocomplete="${up?'new-password':'current-password'}"${up?' oninput="pwCheck()" aria-describedby="pwh"':''}>
 ${up?'<div class="pw" id="pw" data-l="0"><div class="pwbar" aria-hidden="true"><i></i><i></i><i></i></div><div class="pwl" id="pwl" aria-live="polite"></div><p class="pwh" id="pwh">Use 8 ou mais caracteres, com letra maiúscula, minúscula, número e símbolo.</p></div>':''}
 ${up?'<input id="lc" type="password" placeholder="Confirmar senha" autocomplete="new-password">':''}
 <p class="err" id="lerr" role="alert">${esc(authNotice)}</p>
 <button type="submit" id="lbtn" style="width:100%"${up?' disabled':''}>${up?'Criar conta':'Entrar'}</button></form>
 ${up?'':'<button class="link" onclick="setAuth(\'reset\')">Esqueci minha senha</button>'}
 ${Cloud?'':'<p class="mu" style="font-size:11px;margin-top:var(--s3)">Modo local: seus dados ficam só neste aparelho. Conecte o Firebase para entrar com o Google e sincronizar (veja FIREBASE_SETUP.md).</p>'}</div>`;
}
/* Força da senha. Forte = 8+ caracteres com minúscula, maiúscula, número e símbolo.
   Os símbolos são os mesmos que a política de senha do Firebase aceita, para que "Forte" aqui nunca seja recusada no servidor. */
const PW_NAMES=['','Fraca','Média','Forte'];
function pwScore(p){
 const rules=[[p.length>=8,'8 caracteres'],[/[a-z]/.test(p),'uma letra minúscula'],[/[A-Z]/.test(p),'uma letra maiúscula'],[/[0-9]/.test(p),'um número'],[/[\^$*.\[\]{}()?"!@#%&\/\\,><':;|_~`]/.test(p),'um símbolo (como ! @ # ?)']];
 const miss=rules.filter(r=>!r[0]).map(r=>r[1]),met=rules.length-miss.length;
 return{lvl:!p?0:!miss.length?3:(met>=3&&p.length>=6)?2:1,miss};
}
/* Atualiza o medidor e o botão enquanto a pessoa digita (sem redesenhar a tela, para não perder o foco). */
function pwCheck(){
 const w=$('#pw'),b=$('#lbtn');if(!w||!b)return;
 const p=$('#lp').value,r=pwScore(p);
 w.dataset.l=r.lvl;
 $('#pwl').textContent=r.lvl?'Senha '+PW_NAMES[r.lvl].toLowerCase():'';
 $('#pwh').textContent=r.lvl==3?'Pronto: senha forte.':p?'Falta: '+r.miss.join(', ')+'.':'Use 8 ou mais caracteres, com letra maiúscula, minúscula, número e símbolo.';
 b.disabled=r.lvl<3;
}
function setAuth(m){authMode=m;authNotice='';render()}
function authSubmit(ev){
 ev.preventDefault();authNotice='';
 const up=authMode=='up',n=up?$('#ln').value.trim():'',e=$('#le').value.trim(),p=$('#lp').value,err=t=>{$('#lerr').textContent=t;return false};
 if(up&&!n)return err('Informe seu nome.');
 if(!/^\S+@\S+\.\S+$/.test(e))return err('Digite um e-mail válido.');
 if(!up&&p.length<6)return err('A senha precisa ter pelo menos 6 caracteres.');
 if(up&&pwScore(p).lvl<3)return err('Escolha uma senha forte para criar a conta.');
 if(up&&p!==$('#lc').value)return err('As senhas não coincidem.');
 const b=$('#lbtn');b.disabled=true;b.textContent='Aguarde…';err('');
 (up?Auth.signUp(n,e,p):Auth.signIn(e,p)).then(()=>{tab='home';if(!Cloud)render()}).catch(er=>{b.disabled=false;b.textContent=up?'Criar conta':'Entrar';err(er.message)});
 return false;
}
function googleSignIn(){Auth.google().then(()=>{tab='home'}).catch(er=>{const p=$('#lerr');if(p)p.textContent=er.message})}
function resetSubmit(ev){
 ev.preventDefault();
 const e=$('#le').value.trim(),p=$('#lerr'),b=$('#lbtn');
 if(!/^\S+@\S+\.\S+$/.test(e)){p.textContent='Digite um e-mail válido.';return false}
 b.disabled=true;b.textContent='Enviando…';p.textContent='';
 Auth.reset(e).then(()=>{p.style.color='var(--yl-soft)';p.textContent=Cloud?'Se existir uma conta com esse e-mail, o link chega em instantes. Confira também o spam.':'Modo local: não há envio de e-mail. Conecte o Firebase para recuperar a senha por e-mail.';b.textContent='Enviar de novo';b.disabled=false}).catch(er=>{p.style.color='';p.textContent=er.message;b.textContent='Enviar link';b.disabled=false});
 return false;
}
