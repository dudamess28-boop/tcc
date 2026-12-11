/* Abertura da marca: roda ao abrir o app (não a cada retorno do segundo plano). Toque para pular. */
(function(){
 const s=$('#splash');if(!s)return;let done=false;
 const end=()=>{if(done)return;done=true;s.classList.add('out');setTimeout(()=>s.remove(),400)};
 s.onclick=end;
 setTimeout(end,matchMedia('(prefers-reduced-motion:reduce)').matches?1200:2800);
})();
