/* Utilitários: seletor, formatação em R$, escape de HTML e cálculos simples. */
const $=s=>document.querySelector(s);
const brl=n=>'R$ '+Number(n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const validTheme=theme=>theme=='light'||theme=='dark';
function cachedTheme(uid){
 try{
  const theme=localStorage.getItem('nexo-theme'),owner=localStorage.getItem('nexo-theme-uid');
  return validTheme(theme)&&(!uid||owner==uid)?theme:null;
 }catch(e){return null}
}
function applyTheme(theme,uid){
 const selected=validTheme(theme)?theme:'dark';
 document.documentElement.dataset.theme=selected;
 try{localStorage.setItem('nexo-theme',selected);if(uid)localStorage.setItem('nexo-theme-uid',uid)}catch(e){}
}
const toCents=n=>Math.round((Number(n)||0)*100);
const fromCents=n=>Math.round(Number(n)||0)/100;
const sumCents=(a,k)=>a.reduce((t,x)=>t+toCents(x&&x[k]),0);
const sum=a=>fromCents(sumCents(a,'v'));
const pct=(a,b)=>Math.min(100,b?a/b*100:0);
const EXPENSE_CATEGORY_GROUPS=[
 {type:'fixed',label:'Geralmente fixas',categories:['Moradia','Aluguel','Condomínio','Internet','Mensalidades','Financiamentos','Contas','Assinaturas']},
 {type:'vari',label:'Geralmente variáveis',categories:['Alimentação','Transporte','Lazer','Compras','Restaurantes','Cuidados pessoais','Saúde','Outros']}
];
const EXPENSE_CATEGORIES=EXPENSE_CATEGORY_GROUPS.flatMap(g=>g.categories);
const EXPENSE_CATEGORY_TYPES=Object.fromEntries(EXPENSE_CATEGORY_GROUPS.flatMap(g=>g.categories.map(c=>[c,g.type])));
const expenseTypeForCategory=c=>EXPENSE_CATEGORY_TYPES[c]||'vari';
const EXPENSE_FREQUENCIES=[['once','Única'],['weekly','Semanal'],['biweekly','Quinzenal'],['monthly','Mensal'],['yearly','Anual']];
/* Identificador curto e único (para gastos e outros itens). */
const newId=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* Máscara de moeda: mm() formata o campo, mv() lê o valor (null se vazio). */
const mm=el=>{const d=el.value.replace(/\D/g,'').slice(0,11);el.value=d?brl(d/100):''};
const mv=el=>{const d=el.value.replace(/\D/g,'');return d?d/100:null};
/* Avatares: salvos só como identificador. Os ícones 3D entram quando a referência chegar. */
const AVATARS=[['estrela','Estrela'],['planeta','Planeta'],['robo','Robô'],['flor','Flor'],['fantasma','Fantasma'],['gato','Gato'],['coracao','Coração'],['alien','Alien'],['morango','Morango'],['nuvem','Nuvem'],['copo','Copo'],['dino','Dino']];
/* Mascotes "Nexo Buddies": imagens em assets/avatars. No preview de arquivo único, AVSRC traz as imagens embutidas. */
const avSrc=id=>(typeof AVSRC!=='undefined'&&AVSRC[id])||`assets/avatars/${id}.webp`;
const avTile=(id,size)=>{const a=AVATARS.find(x=>x[0]==id);return a?`<div class="av img" style="width:${size}px;height:${size}px"><img src="${avSrc(id)}" alt="${a[1]}" width="${size}" height="${size}"></div>`:`<div class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size*.45)}px;background:var(--g)">${esc(S.user[0].toUpperCase())}</div>`};
const avatar=(size=34)=>avTile(S.profile&&S.profile.avatar,size);

/* Folha modal reutilizável e botão + em bolinha de vidro. */
function openSheet(h,lb='Cancelar'){closeSheet();const d=document.createElement('div');d.className='sheet';d.id='sheet';d.onclick=e=>{if(e.target==d)closeSheet()};
 d.innerHTML=`<div class="card" role="dialog" aria-modal="true">${h}<button class="o" style="width:100%;margin-top:var(--s2)" onclick="closeSheet()">${lb}</button></div>`;
 document.body.appendChild(d);const i=d.querySelector('input');if(i)i.focus()}
const closeSheet=()=>{const d=$('#sheet');if(d)d.remove()};
const plusBtn=(fn,l)=>`<button class="plus" aria-label="${l}" onclick="${fn}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;
const recordDetailViews=new Map();
function registerRecordDetail(title,fields,scope='app'){
 const id=newId();recordDetailViews.set(id,{title,fields:fields.filter(x=>x[1]!=null&&x[1]!==''),scope});
 return id;
}
function clearRecordDetails(scope){
 for(const [id,record] of recordDetailViews)if(record.scope==scope)recordDetailViews.delete(id);
}
function openRecordDetail(id){
 const record=recordDetailViews.get(id);if(!record)return;
 openSheet(`<h3 style="margin-top:0">${esc(record.title)}</h3><div class="record-detail">${record.fields.map(([label,value])=>`<div class="record-detail-row"><span class="mu">${esc(label)}</span><b>${esc(value)}</b></div>`).join('')}</div>`,'Fechar');
}
