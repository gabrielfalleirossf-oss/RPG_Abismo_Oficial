(() => {
 'use strict';if(window.RPG_TURNO_V117)return;
 if(document.body.dataset.rpg==='abismo'){
  const base=document.currentScript?.src||new URL('../../../turno-confronto-v117.js',location.href).href;
  if(!window.RPG_ELFO_CAMPO_V121&&!document.querySelector('script[src*="elfo-campo-v121.js"]')){const script=document.createElement('script');script.src=new URL('elfo-campo-v121.js?v=121',base).href;document.head.append(script)}
  if(!document.querySelector('link[href*="elfo-v121.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('elfo-v121.css?v=121',base).href;document.head.append(css)}
 }
 const id=new URLSearchParams(location.search).get('id'),tipo=document.body.classList.contains('npc-ficha')?'npc':'personagem';
 let auth,estado,erro='',ocupado=false,lendo=false,timer,interval,versao=0,pendente,ultimoEvento,mensagemAcao='';const bloqueados=new Map();
 const text=(el,t)=>{if(el&&el.textContent!==String(t))el.textContent=String(t)};
 const avisar=t=>{mensagemAcao=t||'';text(document.querySelector('#mensagem'),mensagemAcao);text(document.querySelector('[data-turno-mensagem-v117]'),mensagemAcao)};
 function renderizar(){
  decorarParalisia();
  let painel=document.querySelector('[data-turno-pular-v117]');
  if(!id||!estado?.confronto){painel?.remove();return}
  if(!painel){const alvo=document.querySelector('#painel-combate .rolar-dados,.rolar-dados,#npc-ficha-root,.coluna-combate,#painel-combate');if(!alvo)return;painel=document.createElement('section');painel.dataset.turnoPularV117='1';painel.className='turno-pular-v117';painel.innerHTML='<output data-turno-mensagem-v117 role="status"></output><button type="button" aria-describedby="turno-motivo-v117">Pular turno</button><button type="button" data-aceitar-v117 hidden>Receber golpe · reação paralisada</button><small id="turno-motivo-v117" role="status" aria-live="polite"></small>';painel.querySelector('button').onclick=()=>void pular();painel.querySelector('[data-aceitar-v117]').onclick=()=>void pular(true);alvo.before(painel)}
  const b=painel.querySelector('button'),motivo=erro||estado.motivo;
  b.disabled=ocupado||!!motivo;b.title=motivo||'Encerra esta ação sem rolar dados.';
  text(b,ocupado?'Passando turno…':estado.guardiao_pendente?'Passar Guardião':estado.paralisia_acao?'Pular turno · paralisia':'Pular turno');
  const aceitar=painel.querySelector('[data-aceitar-v117]');aceitar.hidden=!estado.pode_aceitar;aceitar.disabled=ocupado||!!erro;
  text(aceitar,estado.paralisia_reacao?'Receber golpe · reação paralisada':'Resolver golpe · forma espiritual');text(painel.querySelector('[data-turno-mensagem-v117]'),mensagemAcao);
  text(painel.querySelector('small'),motivo||(estado.guardiao_pendente?'O Guardião age primeiro. Passar aqui encerra só a ação dele; a Fada mantém a sua.':estado.paralisia_acao?'Sua ação está paralisada. Passe a vez para continuar o confronto.':'Você pode abrir mão desta ação. Nenhum dado será rolado.'));
 }
 function motivoParalisia(){if(estado?.elfo_flecha)return 'Aguarde as flechas do Elfo. O alvo responde por Esquiva no painel de Ressonância.';return estado?.confronto?.vez&&estado.paralisia_acao?'Ação paralisada: use Pular turno.':estado?.confronto?.fase==='defesa'&&estado.paralisia_reacao?'Reação paralisada: receba o golpe sem rolagem de defesa.':''}
 function decorarParalisia(){const motivo=motivoParalisia();if(!motivo){if(!bloqueados.size)return;for(const[b,antes]of bloqueados){b.disabled=antes.disabled;b.title=antes.title;b.closest('[data-chave-racial],.cartao-habilidade')?.querySelector('[data-paralisia-v117]')?.remove()}bloqueados.clear();for(const api of ['RPG_KITSUNE','RPG_VAMPIRO','RPG_UCHIHA','RPG_ATAQUE_KAGUNE_V114','RPG_AJUSTES_HABILIDADES_V104'])window[api]?.renderizar?.();return}
  for(const b of document.querySelectorAll('.pericia:not(.cabeca),.usar-habilidade')){if(!bloqueados.has(b))bloqueados.set(b,{disabled:b.disabled,title:b.title});b.disabled=true;b.title=motivo;const card=b.closest('[data-chave-racial],.cartao-habilidade');if(card){let info=card.querySelector('[data-paralisia-v117]');if(!info){info=document.createElement('small');info.dataset.paralisiaV117='1';info.setAttribute('role','status');b.before(info)}text(info,motivo)}}
 }
 window.addEventListener('click',e=>{if(motivoParalisia()&&e.target.closest?.('.pericia:not(.cabeca),.usar-habilidade')){e.preventDefault();e.stopImmediatePropagation();text(document.querySelector('#mensagem'),motivoParalisia());renderizar()}},true);
 function receber(data){if(data?.versao!==117||data.ator_id!==id||data.ator_tipo!==tipo)throw Error('Resposta de turno inválida. Instale a atualização V117.');const assinatura=JSON.stringify(estado);estado=data;erro='';renderizar();const ev=data.confronto?.evento,chave=ev?.evento_id||JSON.stringify(ev);if(ev&&chave!==ultimoEvento){ultimoEvento=chave;if(ev.tipo==='turno-pulado'||ev.kitsune_v117)window.RPG_RESULTADO_COMBATE_V101?.apresentar(ev)}if(assinatura!==JSON.stringify(data))window.dispatchEvent(new CustomEvent('rpg:turno-atualizado-v117',{detail:data}))}
 async function atualizar(){if(!auth||!id||ocupado||lendo)return;lendo=true;const v=++versao;try{const{data,error}=await auth.cliente.rpc('obter_turno_v117',{tipo_ator:tipo,ator_id:id});if(v!==versao)return;if(error)throw error;receber(data)}catch(e){erro=/function|schema cache|PGRST202/i.test(e.message||'')?'Instale CONFRONTO-PULAR-TURNO-V117.sql.':e.message;renderizar()}finally{lendo=false}}
 async function pular(aceitar=false){
  if(ocupado||erro||!(aceitar?estado?.pode_aceitar:estado?.pode_pular))return;
  const marca=estado.marca;if(!window.confirm(aceitar?'Resolver o golpe sem rolar defesa, respeitando as proteções da sua forma?':(estado.guardiao_pendente?'Passar somente a ação do Guardião? Depois será a vez da Fada.':'Pular esta ação e passar a vez?')))return;
  if(pendente?.marca!==marca||pendente.aceitar!==aceitar)pendente={marca,aceitar,tentativa:crypto.randomUUID()};ocupado=true;++versao;renderizar();
  try{const{data,error}=await auth.cliente.rpc(aceitar?'aceitar_golpe_paralisado_v117':'pular_turno_v117',{tipo_ator:tipo,ator_id:id,marca,tentativa:pendente.tentativa});if(error)throw error;receber(data);pendente=null;avisar(data.mensagem);window.RPG_RESULTADO_COMBATE_V101?.apresentar(data.evento);
   try{await window.RPG_FICHA_ESTADO?.sincronizar();await window.RPG_GRUPO_V101?.atualizar();await window.RPG_KITSUNE_CONFRONTO?.atualizar()}catch{avisar('Turno passado no servidor. Aguarde a sincronização da ficha.')}
  }catch(e){avisar(e.message||'Não foi possível passar o turno.');erro=e.message;renderizar()}
  finally{ocupado=false;await atualizar();renderizar()}
 }
 const agendar=()=>{clearTimeout(timer);timer=setTimeout(()=>void atualizar(),80)};
 for(const e of ['rpg:grupo-atualizado','rpg:confronto-racial-atualizado','rpg:kitsune-atualizada','rpg:fada-atualizada-v118'])window.addEventListener(e,agendar);
 window.RPG_TURNO_V117={atualizar,pular,renderizar,get estado(){return estado},get ocupado(){return ocupado}};
 async function iniciar(){if(!id)return;auth=window.RPG_AUTH||await new Promise(r=>document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));await atualizar();interval=setInterval(()=>{if(!document.hidden)void atualizar()},1600)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else void iniciar();
 window.addEventListener('pagehide',()=>{clearTimeout(timer);clearInterval(interval);++versao},{once:true});
})();
