(() => {
 'use strict';
 if(document.body.dataset.rpg!=='abismo'||window.RPG_UCHIHA)return;
 const base=new URL('./assets/uchiha/habilidades/',document.currentScript.src);
 const defs=Object.freeze({
  'sharingan':{nome:'Sharingan',min:1},'olho-ilusao':{nome:'Olho da Ilusão',min:2},
  'copia-carmesim':{nome:'Cópia Carmesim',min:2,max:2},'copia-carmesim-aprimorada':{nome:'Cópia Carmesim Aprimorada',min:3},
  'previsao-futuro':{nome:'Previsão do Futuro',min:3},'olhos-choram-sangue':{nome:'Olhos que choram sangue',min:4,menu:true},
  'susanoo':{nome:'Susanoo',min:4,filha:true},'kamui':{nome:'Kamui',min:4,filha:true},'amaterasu':{nome:'Amaterasu',min:4,filha:true}
 });
 const id=new URLSearchParams(location.search).get('id');
 let auth,personagem=null,habilidades=[],ocupada=false,modal=null,canal=null,timer=null,diagnostico=0,erroBanco='';
 const aviso=t=>{const el=document.querySelector('#mensagem');if(el)el.textContent=t;const out=modal?.querySelector('output');if(out)out.textContent=t;};
 function definicao(h,p=personagem){return p?.raca==='Uchiha'&&h?.origem_habilidade==='racial'&&h.raca_origem==='Uchiha'?defs[h.chave_racial]||null:null;}
 function disponivel(h,p=personagem){const d=definicao(h,p),etapa=Number(p?.etapa_raca)||0;return !!d&&etapa>=d.min&&(d.max===undefined||etapa<=d.max);}
 function normalizar(h,p){const d=definicao(h,p);return d?{...h,passiva:false,tipo_uso:h.tipo_uso==='passiva'?'acao':h.tipo_uso,ativa:h.passiva||h.tipo_uso==='passiva'?false:h.ativa===true}:h;}
 function arte(h,p){const d=definicao(h,p);if(!d||!disponivel(h,p))return null;return {url:new URL(h.chave_racial+'-v97.webp',base).href,alt:d.nome+' — habilidade Uchiha'};}
 function sharinganAtivo(){return habilidades.some(h=>definicao(h)&&h.chave_racial==='sharingan'&&h.ativa===true);}
 function requisito(h){
  const d=definicao(h);if(!d||h.chave_racial==='sharingan')return '';
  if(!sharinganAtivo())return 'Ative o Sharingan primeiro.';
  if(d.filha&&!habilidades.some(x=>x.chave_racial==='olhos-choram-sangue'&&x.ativa===true))return 'Ative Olhos que choram sangue primeiro.';
  return '';
 }
 function informarRequisito(card,b,motivo,h){
  let texto=card.querySelector('.habilidade-bloqueio-v105');
  if(!texto){texto=document.createElement('small');texto.className='habilidade-bloqueio-v105';texto.id='requisito-uchiha-v105-'+h.id;texto.setAttribute('role','status');b.parentElement.before(texto)}
  if(texto.textContent!==motivo)texto.textContent=motivo;texto.hidden=!motivo;
  card.classList.toggle('habilidade-dependente-bloqueada-v105',!!motivo);
  if(motivo){b.setAttribute('aria-describedby',texto.id);b.title=motivo}else{if(b.getAttribute('aria-describedby')===texto.id)b.removeAttribute('aria-describedby');b.removeAttribute('title')}
 }
 function renderizar(){
  for(const h of habilidades){
   const d=definicao(h);if(!d)continue;
   for(const card of document.querySelectorAll('[data-chave-racial="'+h.chave_racial+'"]')){
    const b=card.querySelector('.usar-habilidade');if(!b)continue;
    const motivo=requisito(h),bloqueio=motivo&&(!h.ativa||d.menu);
    const texto=bloqueio?motivo:d.menu?(h.ativa?'Escolher poder do Mangekyou':'Ativar Olhos que choram sangue'):h.ativa?'Desativar habilidade':'Ativar habilidade';
    if(b.textContent!==texto)b.textContent=texto;
    b.disabled=ocupada||!disponivel(h)||!!bloqueio;b.setAttribute('aria-pressed',String(h.ativa===true));informarRequisito(card,b,bloqueio?motivo:'',h);
    const copia=card.querySelector('.registrar-copia-v86');if(copia){copia.disabled=ocupada||!disponivel(h)||!!motivo;copia.title=motivo||'Registrar a habilidade presenciada';}
    const desligar=card.querySelector('.desativar-olhos-v98');if(desligar){desligar.hidden=!h.ativa;desligar.disabled=ocupada;}
    card.classList.toggle('uchiha-ativa-v97',h.ativa===true);
   }
  }
  if(modal){
   if(personagem?.raca!=='Uchiha'||Number(personagem?.etapa_raca)<4||!sharinganAtivo()||!habilidades.some(h=>h.chave_racial==='olhos-choram-sangue'&&h.ativa)){modal.close();return;}
   for(const card of modal.querySelectorAll('[data-poder]')){const h=habilidades.find(x=>x.chave_racial===card.dataset.poder),b=card.querySelector('button');card.classList.toggle('ativa',h?.ativa===true);b.textContent=h?.ativa?'Desativar '+h.nome:'Ativar '+(h?.nome||defs[card.dataset.poder].nome);b.disabled=ocupada||!h;b.setAttribute('aria-pressed',String(h?.ativa===true));}
  }
 }
 async function definir(h,nova){
  if(ocupada)return false;if(nova&&requisito(h)){renderizar();return false}ocupada=true;renderizar();
  try{
   const {data,error}=await auth.cliente.rpc('definir_uchiha_habilidade_v98',{habilidade_alvo:h.id,nova_ativa:nova});
   if(error)throw error;
   h.ativa=data===true;
   const atual=habilidades.find(x=>x.id===h.id);if(atual)atual.ativa=h.ativa;
   if(h.chave_racial==='olhos-choram-sangue'&&!h.ativa)for(const filha of habilidades)if(defs[filha.chave_racial]?.filha)filha.ativa=false;
   if(h.chave_racial==='sharingan'&&!h.ativa)for(const dependente of habilidades)if(definicao(dependente)&&dependente.chave_racial!=='sharingan')dependente.ativa=false;
   aviso(h.nome+(h.ativa?' ativada.':' desativada.'));
   window.dispatchEvent(new CustomEvent('rpg:uchiha-atualizada',{detail:{personagem_id:personagem.id,habilidade_id:h.id,ativa:h.ativa}}));
   return true;
  }catch(e){aviso(/function|schema cache|v98/i.test(e.message||'')?'Execute UCHIHA-CORRECAO-INTERFACE-V98-EXECUTAR.sql no Supabase antes de ativar os poderes Uchiha.':e.message);return false;}
  finally{ocupada=false;renderizar();}
 }
 function abrirMangekyou(){
  if(personagem?.raca!=='Uchiha'||Number(personagem?.etapa_raca)<4||!sharinganAtivo()||!habilidades.some(h=>h.chave_racial==='olhos-choram-sangue'&&h.ativa))return;
  if(modal){modal.focus();return;}
  const d=document.createElement('dialog');modal=d;d.className='uchiha-menu-v97';d.setAttribute('aria-labelledby','mangekyou-titulo-v97');
  d.innerHTML='<header><div><small>MANGEKYOU SHARINGAN</small><h2 id="mangekyou-titulo-v97">Olhos que choram sangue</h2></div><button type="button" data-fechar aria-label="Fechar poderes do Mangekyou">×</button></header><section class="mangekyou-poderes-v97"></section><footer><output role="status" aria-live="polite">Olhos que choram sangue está ativo. Escolha o poder desejado; custos e efeitos são definidos pelo Mestre.</output><button type="button" data-desativar-olhos>Desativar Olhos que choram sangue</button><button type="button" data-fechar>Voltar à ficha</button></footer>';
  for(const key of ['susanoo','kamui','amaterasu']){
   const h=habilidades.find(x=>x.chave_racial===key),card=document.createElement('article');card.className='mangekyou-poder-v97';card.dataset.poder=key;
   const img=document.createElement('img');img.src=new URL(key+'-v97.webp',base).href;img.alt=defs[key].nome;
   const corpo=document.createElement('div'),nome=document.createElement('h3'),desc=document.createElement('p'),info=document.createElement('small'),b=document.createElement('button');
   nome.textContent=defs[key].nome;desc.textContent=h?.descricao||'Atualize o banco para liberar este poder nesta ficha.';info.textContent='Custo, dano, duração e recarga: a definir pelo Mestre.';
   b.type='button';b.onclick=()=>{const atual=habilidades.find(x=>x.chave_racial===key);if(atual)void definir(atual,!atual.ativa);};
   corpo.append(nome,desc,info,b);card.append(img,corpo);d.querySelector('section').appendChild(card);
  }
  d.querySelectorAll('[data-fechar]').forEach(b=>b.onclick=()=>d.close());
  d.querySelector('[data-desativar-olhos]').onclick=()=>{const pai=habilidades.find(h=>h.chave_racial==='olhos-choram-sangue');if(pai)void definir(pai,false);};
  d.addEventListener('close',()=>{d.remove();if(modal===d)modal=null;document.querySelector('[data-chave-racial="olhos-choram-sangue"] .usar-habilidade')?.focus();},{once:true});
  document.body.appendChild(d);renderizar();d.showModal();
 }
 function decorar(h,el,p){
  if(p?.raca==='Uchiha'&&h.origem_habilidade==='copiada'&&!el.querySelector('.ornamentos-copia-v97')){
   const borda=document.createElement('span');borda.className='ornamentos-copia-v97';borda.setAttribute('aria-hidden','true');
   for(const tipo of ['kunai','kunai','kunai','kunai','shuriken','shuriken']){const i=document.createElement('i');i.className=tipo;borda.appendChild(i);}el.appendChild(borda);
  }
  if(!definicao(h,p))return;
  el.classList.add('habilidade-uchiha-v97');
  const custo=el.querySelector('.habilidade-metricas-v85 .mana dd');if(custo&&h.custo_magico==null)custo.textContent='A definir pelo Mestre';
  if(definicao(h,p)?.menu&&!el.querySelector('.desativar-olhos-v98')){const b=document.createElement('button');b.type='button';b.className='botao desativar-olhos-v98';b.textContent='Desativar Olhos que choram sangue';b.hidden=!h.ativa;b.onclick=()=>definir(h,false);el.querySelector('.acoes-recurso-jogador').appendChild(b);}
 }
 function mensagemBanco(){
  let el=document.querySelector('.uchiha-banco-v97');
  if(!erroBanco||personagem?.raca!=='Uchiha'){el?.remove();return;}
  if(!el){el=document.createElement('p');el.className='uchiha-banco-v97';el.setAttribute('role','status');document.querySelector('#lista-habilidades')?.before(el);}el.textContent=erroBanco;
 }
 async function conferir(){
  if(!auth||personagem?.raca!=='Uchiha')return;
  const v=++diagnostico;
  try{const {data,error}=await auth.cliente.rpc('obter_uchiha_v98',{personagem_alvo:personagem.id});if(v!==diagnostico)return;if(error||data?.versao!==98||!data.ok)throw Error('Execute UCHIHA-CORRECAO-INTERFACE-V98-EXECUTAR.sql no Supabase para sincronizar as habilidades Uchiha.');erroBanco='';}
  catch(e){if(v===diagnostico)erroBanco=e.message;}mensagemBanco();
 }
 function registrar(lista,p,acesso){habilidades=lista;personagem=p;auth=acesso;renderizar();void conferir();}
 function atualizarLinha(linha){
  const atual=habilidades.find(h=>h.id===linha.id);if(atual){Object.assign(atual,normalizar(linha,personagem));renderizar();window.dispatchEvent(new CustomEvent('rpg:uchiha-atualizada',{detail:{personagem_id:id}}));return;}
  agendarArsenal();
 }
 function agendarArsenal(){clearTimeout(timer);timer=setTimeout(()=>window.dispatchEvent(new CustomEvent('rpg:habilidade-adicionada',{detail:{personagem_id:id}})),100);}
 function observar(){
  if(!auth||!id||canal)return;
  canal=auth.cliente.channel('uchiha-habilidades-v97-'+id).on('postgres_changes',{event:'*',schema:'public',table:'habilidades_personagem',filter:'personagem_id=eq.'+id},payload=>{
   if(payload.new?.personagem_id&&payload.new.personagem_id!==id)return;
   if(payload.eventType==='UPDATE'&&payload.new?.id)atualizarLinha(payload.new);else agendarArsenal();
  }).subscribe();
 }
 window.RPG_UCHIHA={versao:98,definicao,reconhece:(h,p)=>!!definicao(h,p),disponivel,normalizar,arte,decorar,registrar,renderizar,requisito,
  oculta:(h,p)=>{const d=definicao(h,p);return !!d&&(d.filha||!disponivel(h,p));},
  usar:async h=>{if(!disponivel(h))return aviso('Esta etapa não libera a habilidade.');if(requisito(h)&&(!h.ativa||definicao(h)?.menu)){renderizar();return}if(definicao(h)?.menu){if(!h.ativa&&!await definir(h,true))return;return abrirMangekyou();}return definir(h,!h.ativa);}};
 window.addEventListener('rpg:ficha-atualizada',e=>{if(e.detail?.id===id){personagem={...personagem,...e.detail};renderizar();mensagemBanco();}});
 window.addEventListener('pagehide',()=>{clearTimeout(timer);if(canal)auth?.cliente.removeChannel(canal);canal=null;});
 window.addEventListener('pageshow',e=>{if(e.persisted){observar();agendarArsenal();}});
 async function iniciar(){auth=window.RPG_AUTH||await new Promise(r=>document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));observar();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else void iniciar();
})();
