/* App: estado da interface, renderização e navegação. */
let tab='home',sub='fixed';
const NAV=[['home','◈','Início'],['exp','⇅','Gastos'],['goals','◎','Metas'],['profile','☺','Perfil']];

/* A navegação fica fora do #app: não é recriada a cada render, então o indicador desliza. */
function buildNav(){
 $('#nav').innerHTML='<div class="nav-in"><i class="ind"></i>'+NAV.map(x=>`<button data-t="${x[0]}" aria-label="${x[2]}" onclick="go('${x[0]}')"><b>${navIco(x[0])}</b><span>${x[2]}</span></button>`).join('')+'</div>';
}
function setNav(){
 const n=$('#nav .nav-in');n.style.setProperty('--i',NAV.findIndex(x=>x[0]==tab));
 n.querySelectorAll('button').forEach(b=>{const on=b.dataset.t==tab;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
}

function render(){
 clearRecordDetails('app');
 const A=$('#app'),N=$('#nav');
 document.body.classList.toggle('has-nav',!!S.user&&!S.onboarding&&authReady);aiShow(!!S.user&&!S.onboarding&&authReady);
 groupShareSync();groupMaybeLoadInvite();
 if(!authReady){N.hidden=true;A.innerHTML='<div class="login"><p class="mu">Carregando…</p></div>';return}
 if(!S.user){N.hidden=true;A.innerHTML=groupInviteCard(false)+loginView();return}
 if(S.onboarding){N.hidden=true;A.innerHTML=obView();return}
 if(groupInviteToken()){N.hidden=true;A.innerHTML=groupInviteCard(true);return}
 N.hidden=false;if(!N.firstChild)buildNav();setNav();
 let h=`<div class="row" style="margin-bottom:6px"><div class="brand col">${nexoLogo(108)}<div class="sub">SMART FINANCE</div></div>${S.noSync?'<span class="chip" style="font-size:11px">Sem conexão com a nuvem</span>':''}<button class="avbtn" aria-label="Perfil" onclick="go('profile')">${avatar(34)}</button></div>`;
 if(tab=='home')h+=home();else if(tab=='exp')h+=exp();else if(tab=='goals')h+=goals();else h+=profile();
 A.innerHTML=h;if(tab=='goals'&&ggid!=null)celeb();
 const m=$('.msgs');if(m)m.scrollTop=m.scrollHeight;
}
function go(t){if(t=='group'){t='goals';goalFilter='group'}tab=t;if(t=='goals'){gid=null;ggid=null}render();scrollTo(0,0)}

render();
