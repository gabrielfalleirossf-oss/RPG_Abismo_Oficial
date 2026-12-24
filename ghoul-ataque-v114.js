(() => {
 'use strict';if(document.body.dataset.rpg!=='abismo'||window.RPG_ATAQUE_KAGUNE_V114)return;
 const id=new URLSearchParams(location.search).get('id');let p,auth,habilidade,estado=null,erro='',ocupado=false,lendo=false,versao=0,interval,timer,pendente;
 const q=s=>document.querySelector(s),texto=(el,t)=>{if(el&&el.textContent!==String(t))el.textContent=String(t)};
 const reconhece=(h,personagem=p)=>personagem?.raca==='Ghoul'&&h?.origem_habilidade==='racial'&&h.raca_origem==='Ghoul'&&h.chave_racial==='ataque-kagune';
 const descricao='Ataque físico básico com as Kagunes expostas. Role 1d20 puro para acertar; o alvo responde com Esquiva ou Bloqueio. Se acertar, causa 1d6 + Força total da ficha. Usa sua ação e o turno segue após a defesa. Por funcionar como ataque básico, não exige Vontade Humana na Fera Enjaulada.';
 const normalizar=(h,personagem)=>reconhece(h,personagem)?{...h,nome:'Ataque de Kagune',descricao,categoria_magica:'tecnica',tipo_uso:'acao',passiva:false,ativa:false,custo_magico:0,dano:'1d6 + Força',duracao:'Ataque e defesa do alvo',recarga:'Sem recarga'}:h;
 function requisito(){
  if(p?.raca!=='Ghoul')return 'Ataque exclusivo de Ghoul.';
  if(!habilidade?.id)return 'Sincronize as habilidades raciais para liberar o Ataque de Kagune.';
  if(!(p.estado_racial?.kagune_ativa===true||p.estado_racial?.kagune_ativa==='true'))return 'Exponha a Kagune para atacar.';
  if(erro)return erro;if(!estado)return 'Conferindo o turno de ataque…';return estado.disponivel?'':estado.motivo||'Aguarde seu turno de ataque.';
 }
 function renderizar(){
  const lista=q('#lista-pericias');let linha=q('[data-ataque-kagune-v116]'),ajuda=q('#pericia-kagune-motivo-v116');
  if(p?.raca!=='Ghoul'){linha?.remove();ajuda?.remove();return}
  const motivo=requisito(),rotulo=motivo||'Ataque físico · acerto 1d20 puro · dano 1d6 + Força. O inimigo responde com Esquiva ou Bloqueio.';
  if(lista&&!linha){linha=document.createElement('button');linha.type='button';linha.className='pericia';linha.dataset.ataqueKaguneV116='1';linha.dataset.pericia='Ataque de Kagune';linha.innerHTML='<span>Ataque de Kagune</span><span>(1d20)</span><span>1d6 + FOR</span><span>—</span>';linha.onclick=e=>{e.preventDefault();e.stopImmediatePropagation();void usarPericia()};lista.append(linha)}
  if(linha){linha.disabled=ocupado||!!motivo;linha.title=rotulo;linha.setAttribute('aria-disabled',String(linha.disabled));linha.classList.toggle('acao-disponivel-v50',!linha.disabled);linha.classList.toggle('turno-bloqueado-v52',linha.disabled);
   if(!ajuda){ajuda=document.createElement('small');ajuda.id='pericia-kagune-motivo-v116';ajuda.className='habilidade-bloqueio-v105';ajuda.setAttribute('role','status');linha.after(ajuda)}texto(ajuda,rotulo);linha.setAttribute('aria-describedby',ajuda.id)}
  const card=q('[data-chave-racial="ataque-kagune"]');if(!card)return;
  const b=card.querySelector('.usar-habilidade');if(!b)return;let info=card.querySelector('[data-requisito-kagune-v114]');
  if(!info){info=document.createElement('small');info.dataset.requisitoKaguneV114='1';info.id='requisito-kagune-v114';info.className='habilidade-bloqueio-v105';info.setAttribute('role','status');b.parentElement.before(info)}
  texto(info,motivo||'Também disponível na tabela de Perícias · 1d20 puro · dano 1d6 + Força');
  b.disabled=ocupado||!!motivo;b.title=motivo;b.setAttribute('aria-describedby',info.id);texto(b,ocupado?'Preparando ataque…':motivo?'Ataque indisponível':'Atacar com a Kagune');card.classList.toggle('habilidade-dependente-bloqueada-v105',!!motivo);
 }
 async function atualizar(){
  if(!auth||p?.raca!=='Ghoul'||ocupado||lendo)return;lendo=true;const v=++versao;
  try{const{data,error}=await auth.cliente.rpc('obter_ataque_kagune_v114',{personagem_alvo:id});if(v!==versao)return;if(error)throw error;if(data?.versao!==114||data.personagem_id!==id||!data.aplica)throw Error('O banco não confirmou o Ataque de Kagune V114.');estado=data;p={...p,...data.personagem};erro=''}
  catch(e){if(v===versao){estado=null;erro=/function|schema cache|PGRST202/i.test(e.message||e.code||'')?'Execute INSTALAR-ATAQUE-KAGUNE-CORRIGIDO-V115.sql no Supabase.':e.message}}
  finally{lendo=false;renderizar()}
 }
 function registrar(habilidades,personagem,acesso){p=personagem;auth=acesso;habilidade=habilidades.find(h=>reconhece(h,p));if(p?.raca!=='Ghoul'){estado=null;erro='';++versao;pendente=null;renderizar();return}renderizar();void atualizar();if(!interval)interval=setInterval(()=>{if(!document.hidden)void atualizar()},1500)}
 function usarPericia(){if(document.body.classList.contains('edicao-direta-mestre'))return;if(habilidade)return usar(habilidade);renderizar()}
 // Window capture precedes the legacy document listeners (group and duel). This row
 // must never become a generic skill roll, bypass its target picker, or accept a hit.
 window.addEventListener('click',e=>{const linha=e.target.closest?.('[data-ataque-kagune-v116]');if(!linha)return;e.preventDefault();e.stopImmediatePropagation();if(!linha.disabled)void usarPericia()},true);
 async function usar(h){
  if(ocupado||!reconhece(h)||requisito()){renderizar();return}ocupado=true;++versao;renderizar();
  try{
   let alvo=null;
   if(estado.confronto?.tipo==='grupo'){
    if(!window.RPG_GRUPO_V101?.escolherAlvo)throw Error('Aguarde o carregamento da seleção de alvos do confronto.');
    alvo=await window.RPG_GRUPO_V101.escolherAlvo('Ataque de Kagune');if(!alvo)return;
   }
   const chave=[h.id,alvo,estado.marca||estado.confronto?.id].join(':');if(pendente?.chave!==chave)pendente={chave,tentativa:crypto.randomUUID()};
   const{data,error}=await auth.cliente.rpc('atacar_kagune_v114',{habilidade_alvo:h.id,alvo_participante:alvo,tentativa:pendente.tentativa});if(error)throw error;
   if(data?.versao!==114||data.personagem_id!==id||!data.combate_evento)throw Error('Resposta de ataque inválida. Confira o confronto antes de tentar novamente.');
   pendente=null;estado=data;texto(q('#mensagem'),data.mensagem);window.RPG_RESULTADO_COMBATE_V101?.apresentar(data.combate_evento);
   try{await window.RPG_FICHA_ESTADO?.sincronizar();await window.RPG_GRUPO_V101?.atualizar()}catch{texto(q('#mensagem'),'Ataque confirmado no servidor. Aguarde a atualização da ficha; não repita a rolagem.')}
  }catch(e){texto(q('#mensagem'),e.message||'Não foi possível realizar o ataque.')}
  finally{ocupado=false;renderizar();await atualizar()}
 }
 const agendar=()=>{clearTimeout(timer);timer=setTimeout(()=>void atualizar(),120)};
 window.addEventListener('rpg:ficha-atualizada',e=>{if(e.detail?.id!==id)return;++versao;const raca=p?.raca;p={...p,...e.detail};if(p.raca!==raca){estado=null;pendente=null}renderizar();agendar()});
 window.addEventListener('rpg:grupo-atualizado',agendar);window.addEventListener('rpg:confronto-racial-atualizado',agendar);
 window.addEventListener('pagehide',()=>{clearInterval(interval);clearTimeout(timer);++versao},{once:true});
 window.RPG_ATAQUE_KAGUNE_V114={reconhece,normalizar,registrar,renderizar,atualizar,usar,usarPericia,requisito,get estado(){return estado},get ocupado(){return ocupado}};
})();
