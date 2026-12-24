(() => {
 'use strict';
 if(window.RPG_AJUSTES_HABILIDADES_V104)return;
 const id=new URLSearchParams(location.search).get('id');
 let auth,personagem,estado=null,erro='',ocupado=false,consulta=null,barra,lista,montado=false;
 const filtros={uso:'todas',origem:'todas',categoria:'todas',busca:''};
 const q=s=>document.querySelector(s);
 const mensagem=t=>{const el=q('#mensagem');if(el)el.textContent=t};
 const ghoul=()=>document.body.dataset.rpg==='abismo'&&personagem?.raca==='Ghoul';
 const normalizar=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function corresponde(card){
   const passiva=card.classList.contains('passiva-v86'),uso=card.dataset.uso||'acao';
   const usos=filtros.uso==='todas'||(filtros.uso==='passivas'&&passiva)||(filtros.uso==='ativas'&&!passiva)
     ||(filtros.uso==='acoes'&&!passiva&&['acao','acao_reacao'].includes(uso))||(filtros.uso==='reacoes'&&!passiva&&['reacao','acao_reacao'].includes(uso));
   return usos&&(filtros.origem==='todas'||card.dataset.origem===filtros.origem)
    &&(filtros.categoria==='todas'||card.dataset.categoria===filtros.categoria)
    &&(!filtros.busca||normalizar(card.querySelector('h2')?.textContent).includes(normalizar(filtros.busca)));
 }
 function filtrar(){
   if(!barra?.isConnected||!lista?.isConnected)return;
   const cards=[...lista.querySelectorAll('.cartao-habilidade')];let visiveis=0;
   for(const card of cards){card.hidden=!corresponde(card);if(!card.hidden)visiveis++}
   barra.querySelector('output').textContent=`${visiveis} de ${cards.length} habilidade${cards.length===1?'':'s'}`;
   barra.querySelector('[data-limpar]').disabled=Object.entries(filtros).every(([k,v])=>v===(k==='busca'?'':'todas'));
   const vazio=q('#habilidades-vazio-filtro-v104');if(vazio)vazio.hidden=!cards.length||visiveis>0;
 }
 function montarFiltros(){
   if(montado)return true;lista=q('#lista-habilidades');if(!lista)return false;
   barra=document.createElement('section');barra.className='filtros-habilidades-v104';barra.setAttribute('aria-label','Filtros de habilidades');
   barra.innerHTML='<div class="campos-filtros-v104"><label>Uso<select data-filtro="uso"><option value="todas">Todos os usos</option><option value="passivas">Passivas</option><option value="ativas">Ativas</option><option value="acoes">Ações</option><option value="reacoes">Reações</option></select></label><label>Origem<select data-filtro="origem"><option value="todas">Todas as origens</option><option value="racial">Raciais</option><option value="comum">Comuns / especiais</option><option value="copiada">Copiadas</option></select></label><label>Categoria<select data-filtro="categoria"><option value="todas">Todas as categorias</option><option value="magia">Magias</option><option value="feitico">Feitiços</option><option value="tecnica">Técnicas</option></select></label><label>Nome<input type="search" data-filtro="busca" placeholder="Buscar habilidade" aria-label="Buscar habilidade pelo nome"></label></div><footer><output aria-live="polite"></output><button type="button" data-limpar>Limpar filtros</button></footer>';
   if(document.body.dataset.rpg==='marvel')barra.querySelector('[data-filtro="origem"]').closest('label').remove();
   lista.before(barra);
   const vazio=document.createElement('p');vazio.id='habilidades-vazio-filtro-v104';vazio.className='recurso-vazio';vazio.textContent='Nenhuma habilidade corresponde aos filtros. Use “Limpar filtros” para ver todas.';vazio.hidden=true;lista.after(vazio);
   for(const campo of barra.querySelectorAll('[data-filtro]'))campo.addEventListener(campo.tagName==='INPUT'?'input':'change',()=>{filtros[campo.dataset.filtro]=campo.value;filtrar()});
   barra.querySelector('[data-limpar]').onclick=()=>{Object.assign(filtros,{uso:'todas',origem:'todas',categoria:'todas',busca:''});for(const el of barra.querySelectorAll('[data-filtro]'))el.value=filtros[el.dataset.filtro];filtrar()};
   new MutationObserver(()=>{filtrar();renderizar()}).observe(lista,{childList:true});montado=true;filtrar();return true;
 }
 function requisitoSalto(){
   if(!ghoul())return '';
   if(!(personagem.estado_racial?.kagune_ativa===true||personagem.estado_racial?.kagune_ativa==='true'))return 'Exponha a Kagune primeiro.';
   const humana=window.RPG_VONTADE_HUMANA?.ativa===true;
   if(!humana&&Number(personagem.etapa_raca)===2)return 'Três Kagunes expostas: ative Vontade Humana para usar o Salto nesta rodada.';
   if(!humana&&Number(personagem.sanidade_atual)<=0)return Number(personagem.etapa_raca)>=2?'Sanidade zerada: ative Vontade Humana para usar o Salto nesta rodada.':'Sanidade zerada: recupere o controle antes de usar habilidades.';
   return '';
 }
 function renderizar(){
   const card=q('.cartao-habilidade[data-chave-racial="salto-kagune"]');
   if(card&&ghoul()){
     let resumo=card.querySelector('[data-salto-contador-v104]');if(!resumo){resumo=document.createElement('small');resumo.dataset.saltoContadorV104='';resumo.className='salto-contador-v104';resumo.setAttribute('role','status');card.querySelector('.acoes-recurso-jogador')?.before(resumo)}
     const b=card.querySelector('.usar-habilidade'),ctx=estado?.confronto,motivo=requisitoSalto();
     resumo.textContent=erro?'Limite não conferido · '+erro:!estado?'Conferindo limite de Salto…':ctx?`${estado.restantes} de 2 usos restantes neste confronto`:'2 usos por confronto · fora de combate, preparação narrativa';
     let dependencia=card.querySelector('.habilidade-bloqueio-v105');if(!dependencia){dependencia=document.createElement('small');dependencia.className='habilidade-bloqueio-v105';dependencia.id='requisito-salto-v105';dependencia.setAttribute('role','status');card.querySelector('.acoes-recurso-jogador')?.before(dependencia)}
     if(dependencia.textContent!==motivo)dependencia.textContent=motivo;dependencia.hidden=!motivo;card.classList.toggle('habilidade-dependente-bloqueada-v105',!!motivo);
     if(b){b.disabled=ocupado||!estado||!!erro||estado.esgotado===true||!!motivo;b.textContent=motivo|| (estado?.esgotado?'Salto esgotado · 2/2 usos':ocupado?'Usando Salto…':'Usar Salto de Kagune');if(motivo){b.title=motivo;b.setAttribute('aria-describedby',dependencia.id)}else{b.removeAttribute('title');if(b.getAttribute('aria-describedby')===dependencia.id)b.removeAttribute('aria-describedby')}}
   }
   if(ghoul())window.RPG_GHOUL_PASSIVAS?.controleSangue(personagem,auth);
   window.RPG_GHOUL_COMBATE?.renderizar();
 }
 async function atualizarEstado(){
   if(!auth||!id||!ghoul()){estado=null;erro='';return null}
   if(consulta)return consulta;
   const alvo=personagem.id;
   consulta=(async()=>{
     try{
       const {data,error}=await auth.cliente.rpc('obter_estado_ghoul_v104',{personagem_alvo:alvo});
       if(error)throw error;if(data?.versao!==104||data.personagem_id!==alvo)throw Error('Execute o SQL de ajustes V104.');
       if(ghoul()&&personagem.id===alvo){estado=data;erro=''}return data;
     }catch(e){estado=null;erro=/function|schema cache|PGRST202/i.test(e.message||e.code||'')?'Execute o SQL de ajustes V104 no Supabase.':e.message||'Falha ao conferir limite.';return null}
     finally{consulta=null;renderizar()}
   })();return consulta;
 }
 async function usarSalto(h){
   if(ocupado)return;if(requisitoSalto()){renderizar();return}ocupado=true;renderizar();
   try{
     await atualizarEstado();if(!estado||erro)throw Error(erro||'Não foi possível conferir o limite.');
     if(requisitoSalto()){renderizar();return}
     if(estado.esgotado)throw Error('Salto de Kagune esgotado: 2 de 2 usos neste confronto.');
     const {data,error}=await auth.cliente.rpc('usar_salto_kagune_v104',{habilidade_alvo:h.id,tentativa:crypto.randomUUID()});
     if(error)throw error;if(!data?.permitida)throw Error(data?.motivo||'O instinto impediu o Salto.');
     if(data.confronto)estado={...estado,confronto:data.confronto,usados:data.usados,restantes:data.restantes,esgotado:data.restantes===0};
     if(data.tipo==='resolucao')window.RPG_RESULTADO_COMBATE_V101?.apresentar(data);
     mensagem((data.mensagem||'Salto de Kagune realizado.')+(data.confronto?` ${data.restantes} de 2 usos restantes.`:''));
     await window.RPG_FICHA_ESTADO?.sincronizar();await window.RPG_GRUPO_V101?.atualizar();
   }catch(e){mensagem(e.message||'Não foi possível usar o Salto.');}
   finally{await atualizarEstado();ocupado=false;renderizar()}
 }
 async function iniciar(){
   auth=window.RPG_AUTH||await new Promise(resolve=>document.addEventListener('rpg:auth-pronto',e=>resolve(e.detail),{once:true}));
   personagem=window.RPG_FICHA_ESTADO?.personagem||window.RPG_RACIAL?.personagem||null;
   if(!montarFiltros()){const obs=new MutationObserver(()=>{if(montarFiltros())obs.disconnect()});obs.observe(document.body,{childList:true,subtree:true})}
   if(!personagem&&id&&auth){const {data}=await auth.cliente.from('personagens').select('*').eq('id',id).maybeSingle();personagem=data}
   await atualizarEstado();
   setInterval(()=>{if(!document.hidden&&ghoul())atualizarEstado()},15000);
 }
 window.RPG_AJUSTES_HABILIDADES_V104={filtrar,renderizar,atualizarEstado,usarSalto,requisitoSalto,get estado(){return estado},get ocupado(){return ocupado}};
 window.addEventListener('rpg:ficha-atualizada',e=>{if(e.detail?.id===id){personagem={...personagem,...e.detail};renderizar();atualizarEstado()}});
 window.addEventListener('rpg:vontade-humana-atualizada',renderizar);
 let iniciado=false;const init=()=>{if(iniciado)return;iniciado=true;iniciar().catch(e=>mensagem(e.message))};
 document.addEventListener('DOMContentLoaded',init);if(document.readyState==='complete')init();
})();
