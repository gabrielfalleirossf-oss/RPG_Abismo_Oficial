(() => {
 'use strict';if(document.body.dataset.rpg!=='abismo'||window.RPG_KITSUNE_ATAQUES_V117)return;
 const id=new URLSearchParams(location.search).get('id'),chaves=['raposas-flamejantes','tempestade-flamejante'];
 let auth,estado,erro='',ocupado=false,lendo=false,modal,timer,interval,versao=0;
 const text=(el,t)=>{if(el&&el.textContent!==String(t))el.textContent=String(t)};
 const aplica=h=>chaves.includes(h?.chave_racial)&&h.origem_habilidade==='racial'&&h.raca_origem==='Kitsune';
 function requisito(){const turno=estado?.turno;if(erro)return erro;if(!turno)return 'Conferindo alvos e poder do confronto…';if(turno.paralisia_acao&&turno.confronto?.vez)return 'Ação paralisada: use Pular turno.';if(!turno.pode_agir)return turno.motivo||'Aguarde seu turno e retorne à forma corporal.';return ''}
 function renderizar(){
  const ks=window.RPG_KITSUNE?.estado;if(!ks?.aplica)return;
  const header=document.querySelector('.kitsune-reserva-v110 header');if(header&&estado){let poder=header.querySelector('[data-poder-kitsune-v117]');if(!poder){poder=document.createElement('small');poder.dataset.poderKitsuneV117='1';header.append(poder)}text(poder,`Poder ${estado.poder} · soma dos cinco atributos totais`)}
  for(const key of chaves){const card=document.querySelector(`[data-chave-racial="${key}"]`);if(!card)continue;const b=card.querySelector('.usar-habilidade');if(!b)continue;
   if(ks.confronto?.modo!=='facilitado')continue;
   const h={chave_racial:key,origem_habilidade:'racial',raca_origem:'Kitsune'},motivo=window.RPG_KITSUNE.requisito(h)||requisito();
   let info=card.querySelector('[data-ataque-kitsune-v117]');if(!info){info=document.createElement('small');info.dataset.ataqueKitsuneV117='1';info.className='kitsune-requisito-v110';info.id='kitsune-ataque-motivo-'+key;b.parentElement.before(info)}
   text(info,motivo||'Escolha um inimigo. Poder = soma dos cinco atributos totais.');b.disabled=ocupado||!!motivo;b.title=motivo;b.setAttribute('aria-describedby',info.id);text(b,ocupado?'Preparando ataque…':motivo?'Ataque indisponível':'Escolher alvo e atacar');
  }
  if(modal){const motivo=requisito(),mudou=estado?.turno?.marca!==modal.dataset.marca;modal.querySelector('[type=submit]').disabled=ocupado||!!motivo||mudou;modal.querySelectorAll('[data-fechar]').forEach(b=>b.disabled=ocupado);if(mudou)text(modal.querySelector('output'),'O turno mudou. Feche e escolha novamente o ataque.')}
 }
 async function atualizar(){const ks=window.RPG_KITSUNE?.estado;if(!auth||!ks?.aplica||ocupado||lendo)return;lendo=true;const v=++versao;
  try{const{data,error}=await auth.cliente.rpc('obter_combate_kitsune_v117',{personagem_alvo:id});if(v!==versao)return;if(error)throw error;if(data?.versao!==117||data.personagem_id!==id)throw Error('Instale KITSUNE-COMBATE-V117.sql.');estado=data;erro=''}
  catch(e){if(v===versao){estado=null;erro=/function|schema cache|PGRST202/i.test(e.message||'')?'Instale KITSUNE-COMBATE-V117.sql.':e.message}}finally{lendo=false;renderizar()}
 }
 async function usar(h){
  if(!aplica(h)||ocupado||modal||requisito())return;const alvos=(estado.alvos||[]).filter(a=>!a.aliado&&a.vivo);if(!alvos.length)return;
  const d=document.createElement('dialog');modal=d;d.className='kitsune-dialog-v110 kitsune-ataque-v117';d.dataset.marca=estado.turno.marca;d.setAttribute('aria-labelledby','kitsune-ataque-titulo-v117');
  d.innerHTML='<form><header><h2 id="kitsune-ataque-titulo-v117"></h2><button type="button" data-fechar aria-label="Fechar">×</button></header><p data-custo></p><label>Inimigo<select name="alvo" required></select></label><p data-previa role="status"></p><small>Poder é a soma de Força, Agilidade, Resistência, Presença e Aptidão Mágica totais. O dano usa a Aptidão Mágica da Kitsune.</small><output role="status" aria-live="polite"></output><footer><button type="button" data-fechar>Cancelar</button><button type="submit">Confirmar ataque</button></footer></form>';
  text(d.querySelector('h2'),h.nome||window.RPG_KITSUNE_CATALOGO_V110[h.chave_racial].nome);text(d.querySelector('[data-custo]'),h.chave_racial==='tempestade-flamejante'?'Custo: 2 caudas saudáveis · dano 4d8 + Aptidão · recarga 4 rodadas':'Custo: 1 cauda saudável · dano 2d4 + Aptidão');
  const select=d.querySelector('select');for(const a of alvos){const o=document.createElement('option');o.value=a.tipo+':'+a.id;o.textContent=a.nome+' · poder '+a.poder;select.append(o)}
  let token=crypto.randomUUID();function previa(){const a=alvos.find(x=>x.tipo+':'+x.id===select.value),garantido=estado.poder>=a.poder;token=crypto.randomUUID();text(d.querySelector('[data-previa]'),`Seu poder: ${estado.poder} · alvo: ${a.poder}. `+(garantido?'Acerto garantido, sem teste de ataque ou defesa.':'Você rola Aptidão Mágica; o alvo escolhe Esquiva ou Bloqueio.')+(h.chave_racial==='tempestade-flamejante'?(garantido?' Se acertar: paralisa ação e reação.':' Se acertar: paralisa apenas a ação.') :''))}select.onchange=previa;previa();
  d.querySelectorAll('[data-fechar]').forEach(b=>b.onclick=()=>{if(!ocupado)d.close()});d.addEventListener('cancel',e=>{if(ocupado)e.preventDefault()});d.onclose=()=>{d.remove();modal=null};
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();if(ocupado||requisito()||estado.turno.marca!==d.dataset.marca||!e.currentTarget.reportValidity())return;const a=alvos.find(x=>x.tipo+':'+x.id===select.value);ocupado=true;++versao;renderizar();
   try{const{data,error}=await auth.cliente.rpc('atacar_kitsune_v117',{habilidade_alvo:h.id,alvo_tipo:a.tipo,alvo_id:a.id,tentativa:token,marca_turno:d.dataset.marca});if(error)throw error;if(!data?.combate_evento)throw Error('Resposta de ataque inválida. Confira o confronto.');text(document.querySelector('#mensagem'),data.mensagem);window.RPG_RESULTADO_COMBATE_V101?.apresentar(data.combate_evento);d.close();
    try{await window.RPG_KITSUNE.atualizarEstado();await window.RPG_FICHA_ESTADO?.sincronizar();await window.RPG_GRUPO_V101?.atualizar();await window.RPG_TURNO_V117?.atualizar()}catch{text(document.querySelector('#mensagem'),'Ataque confirmado no servidor. Aguarde a atualização dos recursos.')}
   }catch(e){text(d.querySelector('output'),e.message||'Não foi possível atacar.')}finally{ocupado=false;await atualizar();renderizar()}
  };document.body.append(d);d.showModal();renderizar();
 }
 const agendar=()=>{clearTimeout(timer);timer=setTimeout(()=>void atualizar(),100)};
 for(const event of ['rpg:kitsune-atualizada','rpg:grupo-atualizado','rpg:turno-atualizado-v117'])window.addEventListener(event,agendar);
 window.RPG_KITSUNE_ATAQUES_V117={aplica,requisito,usar,renderizar,atualizar,get estado(){return estado},get ocupado(){return ocupado}};
 async function iniciar(){auth=window.RPG_AUTH||await new Promise(r=>document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));await atualizar();interval=setInterval(()=>{if(!document.hidden)void atualizar()},1700)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else void iniciar();window.addEventListener('pagehide',()=>{clearInterval(interval);clearTimeout(timer);++versao});
})();
