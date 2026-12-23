(() => {
 'use strict';
 if(document.body.dataset.rpg!=='abismo'||window.RPG_KITSUNE_CONFRONTO)return;
 const id=new URLSearchParams(location.search).get('id');if(!id)return;
 const tipo=document.body.classList.contains('npc-ficha')?'npc':'personagem';
 const vistos=new Set();let auth,estado=null,erro='',ocupado=false,lendo=false,versao=0,timer,dialog=null;
 const texto=(el,value)=>{if(el&&el.textContent!==String(value))el.textContent=String(value)};
 const aviso=message=>{const el=document.querySelector('#mensagem');texto(el,message);let out=document.querySelector('[data-kitsune-resultado-v113]');if(!out){out=document.createElement('aside');out.dataset.kitsuneResultadoV113='1';out.className='kitsune-resultado-v113';out.setAttribute('role','status');document.body.append(out)}texto(out,message)};
 const resultado=data=>{let message=data?.mensagem||'Kitsune atualizada.';if(data?.ataque&&data?.defesa){const delta=Number(data.diferenca);message+=delta>0?' Kitsune venceu por '+delta+'.':delta<0?' O alvo resistiu por '+Math.abs(delta)+'.':' Empate: o alvo resistiu.'}return message};
 const erroLocal=e=>{const msg=e?.message||'Não foi possível concluir esta ação.';texto(dialog?.querySelector('output'),msg);aviso(msg)};
 function fechar(){if(dialog){const d=dialog;dialog=null;if(d.open)d.close();d.remove()}}
 function base(titulo,chave){
  fechar();const d=document.createElement('dialog');dialog=d;d.className='kitsune-fluxo-v113';d.dataset.fluxo=chave;
  d.innerHTML='<form><header><div><small>ESSÊNCIA KITSUNE</small><h2></h2></div><button type="button" data-fechar aria-label="Fechar">×</button></header><section data-conteudo></section><output role="status" aria-live="polite"></output><footer><button type="button" data-fechar>Agora não</button><button type="submit" data-confirmar>Confirmar</button></footer></form>';
  texto(d.querySelector('h2'),titulo);d.querySelectorAll('[data-fechar]').forEach(b=>b.onclick=()=>{if(!ocupado)fechar()});d.addEventListener('cancel',e=>{if(ocupado)e.preventDefault()});d.addEventListener('close',()=>{if(dialog===d)dialog=null;d.remove()},{once:true});document.body.append(d);return d;
 }
 async function sincronizar(){
  await window.RPG_FICHA_ESTADO?.sincronizar?.();await window.RPG_KITSUNE?.atualizarEstado?.();await window.RPG_GRUPO_V101?.atualizar?.();
  window.dispatchEvent(new CustomEvent('rpg:confronto-racial-atualizado',{detail:{personagem_id:id}}));
 }
 async function atualizar(){
  if(!auth||ocupado||lendo)return;lendo=true;const v=++versao;
  try{const{data,error}=await auth.cliente.rpc('obter_fluxo_kitsune_v113',{ator_id:id,tipo_ator:tipo});if(v!==versao)return;if(error)throw error;
   if(data?.versao!==113||data.ator_id!==id||data.tipo_ator!==tipo)throw Error('Resposta de Manifestação inválida.');const mudou=JSON.stringify(estado?.kitsune)!==JSON.stringify(data.kitsune);estado=data;erro='';if(tipo==='personagem'&&Number.isFinite(data.energia_atual))window.RPG_FICHA_ESTADO?.atualizar?.({id,energia_atual:data.energia_atual});if(mudou&&data.kitsune?.personagem_id)await window.RPG_KITSUNE?.atualizarEstado?.();renderizar();window.RPG_KITSUNE?.renderizar?.();
  }catch(e){if(v===versao){erro=/function|schema cache/i.test(e.message||'')?'Instale database/KITSUNE-CONFRONTO-MANIFESTACAO-V113-EXECUTAR.sql no Supabase.':e.message;if(!estado)renderizar();window.RPG_KITSUNE?.renderizar?.()}}
  finally{lendo=false}
 }
 async function executar(nome,args){
  if(ocupado)return false;ocupado=true;++versao;const d=dialog;d?.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
  try{const{data,error}=await auth.cliente.rpc(nome,args);if(error)throw error;aviso(resultado(data));fechar();try{await sincronizar()}catch{aviso('Operação confirmada no servidor. A atualização da ficha será tentada novamente; não repita a cobrança.')}return true}
  catch(e){erroLocal(e);return false}
  finally{ocupado=false;d?.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);await atualizar()}
 }
 function barra(d,maximo,label){
  const box=d.querySelector('[data-conteudo]'),wrap=document.createElement('label');wrap.className='kitsune-barra-v113';wrap.innerHTML='<span></span><input type="range" min="0" step="1" value="0" name="quantidade"><strong data-quantidade></strong><small data-limite></small>';texto(wrap.querySelector('span'),label);box.append(wrap);
  const input=wrap.querySelector('input');input.max=String(Math.max(0,maximo));const mudar=()=>{texto(wrap.querySelector('[data-quantidade]'),input.value+' de mana');texto(wrap.querySelector('[data-limite]'),'Máximo disponível agora: '+input.max)};input.oninput=mudar;mudar();return input;
 }
 function raposa(){
  if(!estado?.decisao_raposa||ocupado)return;const chave='raposa:'+estado.confronto.marca,d=base('Continuar como Raposa Espiritual?',chave),marca=estado.confronto.marca,token=crypto.randomUUID();vistos.add(chave);
  const box=d.querySelector('[data-conteudo]');box.innerHTML='<p>Sua vez chegou. Você pode voltar ao corpo e jogar este turno, ou continuar recuperando caudas e passá-lo novamente.</p><strong data-caudas-raposa></strong><button type="button" data-jogar>Desativar e jogar este turno</button>';
  texto(box.querySelector('strong'),`${estado.kitsune.caudas} caudas presentes · ${estado.kitsune.feridas} feridas`);
  d.querySelector('[data-jogar]').onclick=()=>executar('decidir_raposa_v113',{personagem_alvo:id,continuar:false,marca,tentativa:token});texto(d.querySelector('[data-confirmar]'),'Continuar recuperando e passar');
  d.querySelector('form').onsubmit=e=>{e.preventDefault();void executar('decidir_raposa_v113',{personagem_alvo:id,continuar:true,marca,tentativa:token})};d.showModal();
 }
 function responder(pedido){
  if(ocupado)return;const chave='pedido:'+pedido.id,d=base(pedido.aliado?'Doar mana à Kitsune':'Resistir à drenagem espiritual',chave);vistos.add(chave);
  const box=d.querySelector('[data-conteudo]'),p=document.createElement('p');p.textContent=pedido.nome_kitsune+(pedido.aliado?' pede sua ajuda para remanifestar o corpo. Você escolhe quanto deseja doar.':' tenta absorver sua mana. Role Vontade para resistir. Empate favorece sua defesa.');box.append(p);
  let input;
  if(pedido.aliado){input=barra(d,pedido.maximo,'Mana que você deseja doar');const recusar=document.createElement('button');recusar.type='button';recusar.textContent='Recusar doação';recusar.dataset.recusarDoacao='1';recusar.onclick=()=>executar('responder_manifestacao_v113',{solicitacao:pedido.id,quantidade:0,aceitar:false});box.append(recusar)}
  else{const attack=document.createElement('strong');attack.textContent=`Aptidão Mágica: ${(pedido.ataque?.dados||[]).join(' · ')} + ${pedido.ataque?.bonus||0} = ${pedido.ataque?.total??'—'}`;box.append(attack)}
  texto(d.querySelector('[data-confirmar]'),pedido.aliado?'Confirmar doação':'Rolar Vontade');
  if(estado.mestre&&!pedido.aliado){input=barra(d,pedido.maximo,'Drenagem definida pelo Mestre');const manual=document.createElement('button');manual.type='button';manual.dataset.drenagemMestre='1';manual.textContent='Confirmar quantidade como Mestre';manual.onclick=()=>executar('responder_manifestacao_v113',{solicitacao:pedido.id,quantidade:Number(input.value),aceitar:true,manual_mestre:true});box.append(manual)}
  d.querySelector('form').onsubmit=e=>{e.preventDefault();void executar('responder_manifestacao_v113',{solicitacao:pedido.id,quantidade:pedido.aliado?Number(input.value):0,aceitar:true})};d.showModal();
 }
 function manifestar(){
  if(ocupado)return;if(!estado?.pode_manifestar){aviso(motivoManifestacao());return}
  const mestre=estado.mestre,d=base(mestre?'Definir drenagem — Mestre':'Manifestação: de quem absorver mana?','selecionar'),token=crypto.randomUUID();
  const box=d.querySelector('[data-conteudo]');box.innerHTML='<p data-explicacao></p><label>Origem da mana<select name="origem"><option value="aliado">Aliado</option><option value="inimigo">Inimigo</option></select></label><label>Alvo<select name="alvo" required></select></label><p data-sem-alvos hidden></p>';
  texto(box.querySelector('[data-explicacao]'),mestre?'Você define quanto o alvo perde e a Kitsune absorve. Este ajuste manual não consome o turno.':'Do aliado: ele recebe uma solicitação e escolhe a doação. Do inimigo: Aptidão Mágica contra Vontade; vencendo, absorve 1d10. A ação encerra seu turno após a resposta.');
  const origem=d.querySelector('[name=origem]'),alvo=d.querySelector('[name=alvo]');if(mestre){origem.parentElement.hidden=true}
  const input=mestre?barra(d,0,'Mana a drenar do alvo'):null;
  const atualizarLimite=()=>{if(input){const t=estado.alvos.find(x=>x.tipo+':'+x.id===alvo.value);input.max=String(Math.max(0,Math.min(t?.mana||0,100-(estado.kitsune?.reserva||0))));input.value='0';input.oninput()}};
  const preencher=()=>{alvo.replaceChildren();for(const t of estado.alvos||[]){if(!mestre&&t.aliado!==(origem.value==='aliado'))continue;const o=document.createElement('option');o.value=t.tipo+':'+t.id;o.textContent=t.nome+(mestre?' · '+t.mana+' de mana':'');o.disabled=t.mana<=0;alvo.append(o)}const apto=[...alvo.options].find(o=>!o.disabled);if(apto)alvo.value=apto.value;const sem=box.querySelector('[data-sem-alvos]');sem.hidden=!!apto;texto(sem,'Nenhum alvo com mana disponível nesta seleção.');d.querySelector('[data-confirmar]').disabled=!apto;atualizarLimite()};origem.onchange=preencher;alvo.onchange=atualizarLimite;preencher();
  texto(d.querySelector('[data-confirmar]'),mestre?'Confirmar drenagem':'Solicitar absorção');
  d.querySelector('form').onsubmit=e=>{e.preventDefault();const t=estado?.alvos?.find(x=>x.tipo+':'+x.id===alvo.value);if(!t||!e.currentTarget.reportValidity())return;
   if(mestre){if(Number(input.value)<=0){texto(d.querySelector('output'),'Escolha a quantidade de mana a drenar.');return}void executar('drenar_manifestacao_mestre_v113',{personagem_alvo:id,alvo_tipo:t.tipo,alvo_id:t.id,quantidade:Number(input.value),tentativa:token})}
   else void executar('iniciar_manifestacao_v113',{personagem_alvo:id,alvo_tipo:t.tipo,alvo_id:t.id,tentativa:token});
  };d.showModal();
 }
 function motivoManifestacao(){
  if(erro)return erro;if(!estado)return 'Conferindo a Manifestação…';
  if(estado.kitsune?.forma!=='espirito')return 'Disponível apenas como Espírito Menor.';
  if(estado.kitsune?.bloqueio_sessao>=estado.kitsune?.sessao)return 'Aguarde o fim do bloqueio do Jardim.';
  if(estado.pedido)return 'Aguarde a resposta de '+estado.pedido.nome_alvo+'.';
  if(!estado.mestre&&!estado.confronto)return 'Manifestação só pode ser ativada em confronto.';
  if(!estado.mestre&&!estado.confronto?.vez)return 'Aguarde seu turno para usar Manifestação.';
  return estado.pode_manifestar?'':'Manifestação indisponível agora.';
 }
 function renderizar(){
  if(estado?.resultado?.evento_id&&!vistos.has('resultado:'+estado.resultado.evento_id)){vistos.add('resultado:'+estado.resultado.evento_id);aviso(resultado(estado.resultado))}
  let badge=document.querySelector('[data-kitsune-pendencias-v113]');const pendencias=estado?.pendencias||[],decisao=estado?.decisao_raposa;
  if(!pendencias.length&&!decisao){badge?.remove()}else{
   if(!badge){badge=document.createElement('button');badge.type='button';badge.dataset.kitsunePendenciasV113='1';badge.className='kitsune-notificacao-v113';document.body.append(badge)}texto(badge,decisao?'Raposa Espiritual · decidir turno':'Manifestação · '+pendencias.length+' solicitação(ões)');badge.onclick=()=>decisao?raposa():responder(pendencias[0]);
  }
  const pedido=estado?.pedido;let espera=document.querySelector('[data-kitsune-espera-v113]');if(pedido){if(!espera){espera=document.createElement('aside');espera.dataset.kitsuneEsperaV113='1';espera.className='kitsune-espera-v113';espera.setAttribute('role','status');document.body.append(espera)}texto(espera,'Manifestação: aguardando '+pedido.nome_alvo+(pedido.aliado?' escolher quanto doar.':' rolar Vontade.'))}else espera?.remove();
  if(dialog?.dataset.fluxo?.startsWith('raposa:')&&(!decisao||dialog.dataset.fluxo!=='raposa:'+estado.confronto.marca)&&!ocupado)fechar();
  if(dialog?.dataset.fluxo?.startsWith('pedido:')){const atual=pendencias.find(p=>'pedido:'+p.id===dialog.dataset.fluxo);if(!atual&&!ocupado)fechar();else if(atual?.aliado){const input=dialog.querySelector('[name=quantidade]');if(input){input.max=String(atual.maximo);if(Number(input.value)>atual.maximo)input.value=String(atual.maximo);input.oninput()}}}
  const novo=decisao?'raposa:'+estado.confronto.marca:pendencias[0]?'pedido:'+pendencias[0].id:null;
  if(novo&&!vistos.has(novo)&&!dialog&&!ocupado&&!document.querySelector('dialog[open]')){if(decisao)raposa();else responder(pendencias[0])}
 }
 const agendar=()=>{clearTimeout(timer);timer=setTimeout(()=>void atualizar(),120)};
 window.RPG_KITSUNE_CONFRONTO={manifestar,atualizar,motivoManifestacao,get estado(){return estado},get ocupado(){return ocupado}};
 async function iniciar(){
  auth=window.RPG_AUTH||await new Promise(r=>document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));await atualizar();
  const interval=setInterval(()=>{if(!document.hidden)void atualizar()},1400);
  window.addEventListener('rpg:grupo-atualizado',agendar);window.addEventListener('rpg:confronto-racial-atualizado',agendar);window.addEventListener('rpg:kitsune-atualizada',agendar);
  window.addEventListener('pagehide',()=>{clearInterval(interval);clearTimeout(timer);++versao;fechar()},{once:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else void iniciar();
})();
