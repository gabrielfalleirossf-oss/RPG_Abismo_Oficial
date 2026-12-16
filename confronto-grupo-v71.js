(()=>{'use strict';
if(window.__RPG_GRUPO_V100)return;window.__RPG_GRUPO_V100=true;
const $=(s,r=document)=>r.querySelector(s), esperar=()=>window.RPG_AUTH?Promise.resolve(window.RPG_AUTH):new Promise(r=>document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));
const qs=new URLSearchParams(location.search), paginaMestre=document.body.classList.contains('confronto-mestre'), paginaNpc=document.body.classList.contains('npc-ficha');
let auth,estado=null,grupo=qs.get('grupo'),atorTipo=paginaNpc?'npc':'personagem',atorId=qs.get('id'),ocupado=false,ultimoEvento='',verificador=null;
const grupoExplicito=grupo;
let naturezaAtaqueV107='fisico';
const base=new URL('./',document.currentScript?.src||new URL('../../../confronto-grupo-v71.js',location.href));
let intro=null,introGrupo=null,introTimers=[],votacao=null,assinaturaVoto='';
const entradas=new Set();
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fotos=new Map();
const eventosVistos=new Set();let recursosAssinatura='',versaoPublicada='';
function apresentarEvento(e){if(!e||!['iniciativa','ataque','pericia','resolucao','salto'].includes(e.tipo))return;const chave=e.evento_id||JSON.stringify(e);if(eventosVistos.has(chave))return;eventosVistos.add(chave);window.RPG_RESULTADO_COMBATE_V101?.apresentar(e)}
function receberEstado(data){
 const ultimo=(data.historico||[]).find(h=>['iniciativa','ataque','pericia','resolucao'].includes(h.tipo));
 apresentarEvento(ultimo?.detalhes||data.confronto.ultimo_evento);
 const meu=data.participantes.find(p=>p.tipo===atorTipo&&p.id===atorId);
 if(meu&&atorTipo==='personagem'){
  const patch={id:atorId};for(const k of ['vida_atual','vida_max','sanidade_atual','sanidade_max','defesa'])if(meu[k]!=null)patch[k]=meu[k];
  const assinatura=JSON.stringify(patch);if(assinatura!==recursosAssinatura){recursosAssinatura=assinatura;window.RPG_FICHA_ESTADO?.atualizar(patch)}
 }
 const versao=data.confronto.id+':'+data.confronto.versao+':'+data.confronto.rodada_racial_v101;
 if(versao!==versaoPublicada){versaoPublicada=versao;window.dispatchEvent(new CustomEvent('rpg:grupo-atualizado',{detail:data.confronto}))}
}
async function autorizarGrupo(tipo,h){const {data,error}=await auth.cliente.rpc('autorizar_acao_grupo_v101',{personagem_alvo:atorId,tipo,habilidade_alvo:h?.id||null});if(error)throw error;if(!data?.permitida)erroAcao(Error(data?.motivo||'O instinto impediu a ação.'));return data?.permitida===true}
async function alternarKaguneGrupo(){try{const {data,error}=await auth.cliente.rpc('controlar_kagune_grupo_v101',{personagem_alvo:atorId});if(error)throw error;if(!data?.permitida)throw Error(data?.motivo||'O instinto impediu a ação.');await window.RPG_FICHA_ESTADO?.sincronizar();await carregar()}catch(e){erroAcao(e)}}
async function usarSaltoGrupo(h){if(ocupado)return;try{const e=await rpc('usar_salto_kagune_v101',{habilidade_alvo:h.id});if(!e?.permitida)throw Error(e?.motivo||'O instinto impediu a reação.');apresentarEvento(e);await carregar()}catch(e){erroAcao(e)}}
function fecharVotacao(){if(votacao){const d=votacao;votacao=null;if(d.open)d.close();d.remove()}assinaturaVoto='';}
function cancelarIntro(){introTimers.forEach(clearTimeout);introTimers=[];intro?.remove();intro=null;introGrupo=null;}
function limpar(){estado=null;cancelarIntro();fecharVotacao();document.body.classList.remove('cg-pausado');$('#confronto-grupo-v71')?.remove();document.querySelectorAll('.cg-disponivel,.cg-bloqueada').forEach(l=>l.classList.remove('cg-disponivel','cg-bloqueada'));}
function erroAcao(e){const r=votacao||$('#confronto-grupo-v71');let aviso=r?.querySelector('.cg-erro-v99');if(r&&!aviso){aviso=document.createElement('p');aviso.className='cg-erro-v99';aviso.setAttribute('role','alert');r.append(aviso)}if(aviso)aviso.textContent=e.message||'Não foi possível concluir a ação.';}
async function acao(fn,args){if(ocupado)return;try{await rpc(fn,args);await carregar()}catch(e){erroAcao(e)}}
const normal=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function meuParticipante(){return estado?.participantes.find(p=>p.tipo===atorTipo&&p.id===atorId)||estado?.participantes.find(p=>p.controlavel&&!estado.mestre)}
function nome(id){return estado?.participantes.find(p=>p.participante_id===id)?.nome||'Combatente'}
function htmlHistorico(h){const e=h.detalhes||{};if(['iniciativa','ataque','pericia','resolucao'].includes(e.tipo)&&window.RPG_RESULTADO_COMBATE_V101){const r=window.RPG_RESULTADO_COMBATE_V101.linhas(e);return '<p><b>'+esc(r.titulo)+'</b><span>'+esc(r.detalhes.join(' '))+'</span></p>'}return '<p><b>'+esc(h.titulo)+'</b><span>'+esc(h.tipo==='turno-ghoul'?`${e.ator_nome}: Vida +${e.vida_recuperada||0} · Sanidade −${e.sanidade_perdida||0} · rodada ${e.rodada}`:'')+'</span></p>'}
async function rpc(fn,args){ocupado=true;try{const {data,error}=await auth.cliente.rpc(fn,args);if(error)throw error;return data}finally{ocupado=false}}
function chaveEntrada(){return 'abismo-grupo-entrada-v100-'+estado.confronto.id+'-'+(atorId||'ficha')}
function somEntrada(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),t=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();g.connect(ctx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.65);o.connect(g);o.type='triangle';o.frequency.setValueAtTime(950,t);o.frequency.exponentialRampToValueAtTime(180,t+.38);o.start(t);o.stop(t+.7);o.onended=()=>void ctx.close();if(ctx.state==='suspended')void ctx.resume().catch(()=>{})}catch{}}
function animarEntrada(){
 if(paginaMestre)return false;
 const chave=chaveEntrada();let vista=entradas.has(chave);try{vista=vista||sessionStorage.getItem(chave)==='1'}catch{}
 if(vista)return false;
 if(introGrupo===estado.confronto.id)return true;
 cancelarIntro();fecharVotacao();$('#confronto-grupo-v71')?.remove();
 const id=estado.confronto.id,tela=document.createElement('div');intro=tela;introGrupo=id;tela.className='inicio-confronto tema-'+(document.body.dataset.rpg==='marvel'?'marvel':'abismo')+' cg-intro-v100';tela.setAttribute('role','status');tela.setAttribute('aria-label','Combate iniciado');
 const src=esc(new URL('assets/confronto/espada-abismo-v36.png',base).href);
 tela.innerHTML=document.body.dataset.rpg==='marvel'?'<div class="lasers"><i></i><i></i><strong>COMBATE INICIADO</strong></div>':`<div class="espadas espadas-v36"><div class="choque-v36"><img class="espada-v36 espada-v36-esq" src="${src}" alt=""><img class="espada-v36 espada-v36-dir" src="${src}" alt=""><em></em><i></i></div><strong>COMBATE INICIADO</strong></div>`;
 document.body.append(tela);const reduzido=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;if(!reduzido)somEntrada();
 introTimers.push(setTimeout(()=>tela.classList.add('sumindo'),reduzido?150:1900));
 introTimers.push(setTimeout(()=>{if(intro!==tela)return;tela.remove();intro=null;introGrupo=null;introTimers=[];entradas.add(chave);try{sessionStorage.setItem(chave,'1')}catch{}if(estado?.confronto.id===id&&estado.confronto.ativo)desenhar()},reduzido?350:2350));
 return true;
}
function podeVotar(meu){return estado.participantes.filter(p=>p.controlavel&&(paginaMestre?p.tipo==='npc':p.participante_id===meu?.participante_id))}
function renderVotacaoFicha(meu){
 const c=estado.confronto,controlaveis=podeVotar(meu),pendentes=estado.participantes.filter(p=>!p.voto);
 const assinatura=JSON.stringify([c.id,c.pausado,estado.participantes.map(p=>[p.participante_id,p.voto,p.controlavel]),meu?.participante_id,estado.mestre]);
 if(!votacao){votacao=document.createElement('dialog');votacao.className='cg-votacao-v100';votacao.setAttribute('aria-labelledby','cg-voto-titulo-v100');votacao.setAttribute('aria-describedby','cg-voto-descricao-v100');votacao.addEventListener('cancel',e=>e.preventDefault());document.body.append(votacao);votacao.showModal()}
 if(assinatura===assinaturaVoto)return;assinaturaVoto=assinatura;
 const todosVotaram=estado.participantes.length>0&&pendentes.length===0;
 const podeDesempatar=estado.mestre&&todosVotaram;
 votacao.innerHTML=`<section><small>COMBATE INICIADO</small><h1 id="cg-voto-titulo-v100">Como este combate será disputado?</h1><p id="cg-voto-descricao-v100">${c.pausado?'Confronto pausado. Aguarde o Mestre.':controlaveis.length?'Escolha o modo de combate para esta ficha.':'Acompanhe a votação dos combatentes.'}</p><div data-escolhas-v100></div><p class="cg-votos-pendentes-v100" role="status">${pendentes.length?'Aguardando: '+esc(pendentes.map(p=>p.nome).join(', '))+'.':'Todos votaram. Aguarde a definição do modo.'}</p>${podeDesempatar?'<div class="cg-desempate"><strong>Empate na votação — Mestre, escolha o modo:</strong><button data-desempate="facilitado">Facilitado</button><button data-desempate="original">Original</button></div>':''}<p class="cg-erro-v99" role="alert"></p></section>`;
 for(const p of controlaveis){const sec=document.createElement('section');sec.className='cg-escolha-participante-v100';sec.innerHTML=`<h2>${esc(p.nome)}</h2><p>${p.voto?'Seu voto foi registrado. Aguarde os demais.':'Selecione uma opção para continuar.'}</p><div class="cg-modos-v100">${[['facilitado','✦','Facilitado','Turnos guiados, comparação e dano automáticos.'],['original','⚔','Original','O Mestre narra e os recursos são alterados manualmente.']].map(([modo,simbolo,titulo,texto])=>`<button type="button" class="cg-modo-v100${p.voto===modo?' escolhido':''}" data-voto="${modo}" data-p="${p.participante_id}" aria-pressed="${p.voto===modo}" ${p.voto||c.pausado?'disabled':''}><i aria-hidden="true">${simbolo}</i><strong>${titulo}</strong><span>${texto}</span></button>`).join('')}</div>`;votacao.querySelector('[data-escolhas-v100]').append(sec)}
 votacao.querySelectorAll('[data-voto]').forEach(b=>b.onclick=async()=>{if(ocupado)return;const d=votacao;d.querySelectorAll('button').forEach(x=>x.disabled=true);await acao('votar_confronto_grupo_v71',{confronto_alvo:c.id,participante_alvo:b.dataset.p,escolha:b.dataset.voto});if(votacao===d)d.querySelectorAll('[data-voto]').forEach(x=>{const p=estado.participantes.find(p=>p.participante_id===x.dataset.p);x.disabled=!!p?.voto||estado.confronto.pausado})});
 votacao.querySelectorAll('[data-desempate]').forEach(b=>b.onclick=()=>acao('desempatar_confronto_grupo_v71',{confronto_alvo:c.id,escolha:b.dataset.desempate}));
}
function criarBase(){
 let raiz=$('#confronto-grupo-v71');if(raiz)return raiz;raiz=document.createElement('section');raiz.id='confronto-grupo-v71';
 if(paginaMestre){const main=$('#confronto-root');main.hidden=false;main.replaceChildren(raiz)}else{const alvo=$('.ficha-combate,.painel-combate,.coluna-combate')||$('#npc-ficha-root')||$('main')||document.body;alvo.prepend(raiz)}return raiz;
}
function cartao(p){return `<article class="cg-card ${p.eliminado?'eliminado':''} ${estado.confronto.turno_participante_id===p.participante_id?'turno':''}"><div class="cg-foto"${p.foto_path?' data-foto="'+esc(p.foto_path)+'"':''}>?</div><div><small>${p.tipo==='npc'?'NPC/MONSTRO':'JOGADOR'}</small><strong>${esc(p.nome)}</strong><span>Vida ${p.vida_atual}/${p.vida_max} · Defesa ${p.defesa}</span><span>${p.iniciativa==null?'Iniciativa pendente':'Iniciativa '+p.iniciativa}${p.ordem?' · '+p.ordem+'º':''}</span></div></article>`}
async function carregarFotos(raiz){for(const el of raiz.querySelectorAll('[data-foto]')){const path=el.dataset.foto;try{let foto=fotos.get(path);if(!foto||foto.ate<Date.now()){const {data,error}=await auth.cliente.storage.from('personagens').createSignedUrl(path,3600);if(error||!data?.signedUrl)continue;foto={url:data.signedUrl,ate:Date.now()+3000000};fotos.set(path,foto)}if(!el.isConnected)continue;const img=document.createElement('img');img.src=foto.url;img.alt='';img.onerror=()=>{if(el.isConnected)el.textContent='?'};el.replaceChildren(img)}catch{}}}
function desenhar(){
 if(!paginaMestre){
  if(animarEntrada())return;
  const c=estado.confronto,meu=meuParticipante();
  if(c.fase==='votacao'){$('#confronto-grupo-v71')?.remove();renderVotacaoFicha(meu);document.body.classList.toggle('cg-pausado',c.pausado&&!estado.mestre);marcarPericias(meu);return}
  fecharVotacao();const r=criarBase();r.classList.add('cg-resumo-v100');r.innerHTML='<div id="cg-comandos"></div>';comandos(meu);document.body.classList.toggle('cg-pausado',c.pausado&&!estado.mestre);marcarPericias(meu);return;
 }
 const r=criarBase(),c=estado.confronto,meu=meuParticipante(),aliados=estado.participantes.filter(p=>p.equipe==='aliados'),inimigos=estado.participantes.filter(p=>p.equipe==='inimigos');
 r.innerHTML=`<header class="cg-topo"><div><small>CONFRONTO EM GRUPO</small><h2>${c.modo?'Modo '+c.modo:'Votação em andamento'}</h2></div><div><b>${c.pausado?'PAUSADO':c.fase.toUpperCase()}</b>${estado.mestre?'<button id="cg-encerrar">Encerrar confronto</button>':''}</div></header><div class="cg-times"><section><h3>Aliados</h3>${aliados.map(cartao).join('')}</section><span class="cg-versus">×</span><section><h3>Inimigos</h3>${inimigos.map(cartao).join('')}</section></div><div id="cg-comandos"></div>${paginaMestre?`<section class="cg-historico"><h3>Histórico deste confronto</h3>${estado.historico.map(htmlHistorico).join('')||'<p>Nenhum evento ainda.</p>'}</section>`:''}`;
 $('#cg-encerrar',r)?.addEventListener('click',async()=>{if(confirm('Encerrar este confronto para todos?')){await rpc('encerrar_confronto_grupo_v71',{confronto_alvo:c.id});await carregar()}});
 comandos(meu);
 void carregarFotos(r);
 document.body.classList.toggle('cg-pausado',c.pausado&&!estado.mestre);marcarPericias(meu);
}
function comandos(meu){const box=$('#cg-comandos'),c=estado.confronto;if(!box)return;
 if(c.pausado){box.innerHTML=`<div class="cg-aviso"><h3>Confronto pausado</h3><p>${c.duvida_contexto||'Um participante está com dúvida.'}</p>${estado.mestre?'<button id="cg-retomar">Tudo certo</button>':'<span>Aguarde o Mestre.</span>'}</div>`;$('#cg-retomar',box)?.addEventListener('click',async()=>{await rpc('retomar_confronto_grupo_v71',{confronto_alvo:c.id});carregar()});return}
 if(c.fase==='votacao'){
  const controlaveis=podeVotar(meu);
  const pendentes=estado.participantes.filter(p=>!p.voto).map(p=>p.nome),espera=estado.mestre?(pendentes.length?'Aguardando os votos de: '+pendentes.join(', ')+'.':'Todos votaram. Aguarde a definição do modo.'):'Esta ficha não pode votar neste confronto.';
  box.innerHTML=`<div class="cg-aviso"><h3>Como este combate será disputado?</h3>${controlaveis.map(p=>`<div class="cg-voto"><b>${esc(p.nome)}</b><button data-voto="facilitado" data-p="${p.participante_id}">Facilitado</button><button data-voto="original" data-p="${p.participante_id}">Original</button>${p.voto?'<span>Votou: '+esc(p.voto)+'</span>':''}</div>`).join('')||'<p>'+esc(espera)+'</p>'}${estado.mestre&&estado.participantes.every(p=>p.voto)?'<div class="cg-desempate"><b>Empate: escolha o modo</b><button data-desempate="facilitado">Facilitado</button><button data-desempate="original">Original</button></div>':''}</div>`;
  box.querySelectorAll('[data-voto]').forEach(b=>b.onclick=()=>acao('votar_confronto_grupo_v71',{confronto_alvo:c.id,participante_alvo:b.dataset.p,escolha:b.dataset.voto}));
  box.querySelectorAll('[data-desempate]').forEach(b=>b.onclick=()=>acao('desempatar_confronto_grupo_v71',{confronto_alvo:c.id,escolha:b.dataset.desempate}));return;
 }
 let texto='Aguarde seu turno.';if(meu){if(c.fase==='iniciativa'&&meu.iniciativa==null)texto='Sua vez: role Iniciativa';else if(c.fase==='iniciativa')texto='Iniciativa registrada. Aguarde os demais.';else if(c.fase==='acao'&&c.turno_participante_id===meu.participante_id)texto='Sua vez: escolha qualquer perícia';else if(c.fase==='defesa'&&c.alvo_id===meu.participante_id)texto='Você foi atacado: escolha Esquiva, Bloqueio ou outra perícia';}
 box.innerHTML=`<div class="cg-aviso"><h3>${texto}</h3><p>${c.fase==='acao'?'Perícias ofensivas ficam verdes apenas como orientação. Outras perícias continuam disponíveis.':c.fase==='defesa'?'Escolher outra perícia aceita o golpe e passa o turno.':'Cada combatente possui sua própria iniciativa.'}</p>${meu?'<button id="cg-duvida">Estou com dúvida</button>':''}</div>`;
 $('#cg-duvida',box)?.addEventListener('click',async()=>{await rpc('pausar_confronto_grupo_v71',{confronto_alvo:c.id,participante_alvo:meu.participante_id,contexto:'Dúvida durante '+c.fase});carregar()});
 if(meu&&c.modo==='facilitado'&&c.fase==='acao'&&c.turno_participante_id===meu.participante_id){const label=document.createElement('label');label.className='cg-natureza-v107';label.textContent='Natureza do próximo ataque ';const select=document.createElement('select');select.setAttribute('aria-label','Natureza do próximo ataque');for(const [value,nome] of [['fisico','Físico'],['magico','Mágico']]){const option=document.createElement('option');option.value=value;option.textContent=nome;select.append(option)}select.value=naturezaAtaqueV107;select.onchange=()=>naturezaAtaqueV107=select.value;label.append(select);box.append(label)}
 if(c.fase==='defesa'){const info=document.createElement('small');info.className='cg-natureza-v107';info.textContent='Golpe recebido: '+(c.ataque_magico_v107?'mágico':'físico');box.append(info)}
 if(meu?.raca==='Vampiro'&&c.modo==='facilitado'&&c.fase==='defesa'&&c.alvo_id===meu.participante_id){const key=Number(meu.etapa_raca)>=2?'enxame-noturno':'corpo-nevoa',original=document.querySelector(`[data-chave-racial="${key}"] .usar-habilidade`),b=document.createElement('button');b.type='button';b.dataset.reacaoVampiro=key;b.textContent=(key==='enxame-noturno'?'Enxame Noturno':'Corpo de Névoa')+' · evitar golpe físico';b.disabled=!original||original.disabled||c.ataque_magico_v107;b.title=c.ataque_magico_v107?'A transformação não evita golpes mágicos.':original?.title||'Aguarde o carregamento da habilidade.';b.onclick=()=>document.querySelector(`[data-chave-racial="${key}"] .usar-habilidade`)?.click();box.append(b)}
 if(meu?.raca==='Ghoul'&&Number(meu.etapa_raca)>=1&&c.modo==='facilitado'&&c.fase==='defesa'&&c.alvo_id===meu.participante_id){const b=document.createElement('button');b.type='button';b.className='cg-salto-v101';b.textContent='Salto de Kagune · evitar este golpe';b.disabled=!meu.kagune_ativa;b.title='Reação: evita o golpe sem rolagem de defesa. Exige Kagunes expostas e controle do instinto.';b.onclick=()=>{const usar=document.querySelector('[data-chave-racial="salto-kagune"] .usar-habilidade');if(usar)usar.click();else erroAcao(Error('Aguarde o carregamento da habilidade Salto de Kagune.'))};box.append(b)}
}
function podeRolar(p,pericia){const c=estado.confronto;if(!p||c.pausado||c.fase==='votacao')return false;if(c.fase==='iniciativa')return pericia==='Iniciativa'&&p.iniciativa==null;if(c.fase==='acao')return c.turno_participante_id===p.participante_id;if(c.fase==='defesa')return c.alvo_id===p.participante_id;return false}
function nomePericia(l){return (l?.dataset.pericia||l?.dataset.skill||l?.cells?.[0]?.textContent||l?.querySelector('span')?.textContent||'').trim()}
function ePericia(l){return ['furtividade','iniciativa','investigacao','medicina','percepcao','pontaria','esquiva','bloqueio','hth','esgrima','combate com haste','sobrevivencia','vontade'].includes(normal(nomePericia(l)))}
function linhasPericia(){return [...document.querySelectorAll('.pericia:not(.cabeca),tr')].filter(ePericia)}
function marcarPericias(meu){for(const l of linhasPericia()){const n=nomePericia(l),ok=podeRolar(meu,n);l.classList.toggle('cg-disponivel',ok&&((estado.confronto.fase==='iniciativa'&&n==='Iniciativa')||(estado.confronto.fase==='acao'&&['HtH','Pontaria','Esgrima','Combate com haste'].includes(n))||(estado.confronto.fase==='defesa'&&['Esquiva','Bloqueio'].includes(n))));l.classList.toggle('cg-bloqueada',!ok)}}
async function escolherAlvo(pericia){const meu=meuParticipante(),op=estado.participantes.filter(p=>p.equipe!==meu.equipe&&!p.eliminado);if(op.length===1)return op[0].participante_id;return new Promise(resolve=>{const d=document.createElement('dialog');d.className='cg-alvos';d.innerHTML=`<h2>Escolha o alvo</h2><div>${op.map(p=>`<button data-id="${p.participante_id}">${esc(p.nome)}<small>Vida ${p.vida_atual}/${p.vida_max}</small></button>`).join('')}</div><button data-cancelar>Cancelar</button>`;d.onclick=e=>{const b=e.target.closest('[data-id]');if(b){resolve(b.dataset.id);d.close()}if(e.target.closest('[data-cancelar]')){resolve(null);d.close()}};d.onclose=()=>{resolve(null);d.remove()};document.body.append(d);d.showModal()})}
async function agir(pericia){const meu=meuParticipante();if(!podeRolar(meu,pericia))return;if(estado.confronto.modo!=='facilitado'&&estado.confronto.fase==='defesa'&&window.RPG_RACIAL&&!await window.RPG_RACIAL.autorizarAcao('defesa'))return;let alvo=null;if(estado.confronto.fase==='acao'&&['HtH','Pontaria','Esgrima','Combate com haste'].includes(pericia)){alvo=await escolherAlvo(pericia);if(!alvo)return}else if((estado.confronto.fase==='acao'||estado.confronto.fase==='defesa')&&!['HtH','Pontaria','Esgrima','Combate com haste','Esquiva','Bloqueio'].includes(pericia)&&!confirm(`Usar ${pericia}? Esta ação passará o turno${estado.confronto.fase==='defesa'?' e aceitará o golpe':''}.`))return;
 try{const ataqueV107=estado.confronto.rpg==='abismo'&&estado.confronto.modo==='facilitado'&&estado.confronto.fase==='acao'&&['HtH','Pontaria','Esgrima','Combate com haste'].includes(pericia),args={confronto_alvo:estado.confronto.id,participante_alvo:meu.participante_id,pericia,alvo_participante:alvo};if(ataqueV107)args.magico=naturezaAtaqueV107==='magico';const e=await rpc(ataqueV107?'ataque_grupo_v107':'rolar_confronto_grupo_v71',args);apresentarEvento(e);await carregar()}catch(e){erroAcao(e)}
}
document.addEventListener('click',e=>{if(!estado||paginaMestre||document.body.classList.contains('edicao-direta-mestre')||e.target.closest('input'))return;const linha=e.target.closest('.pericia:not(.cabeca),tr');if(!ePericia(linha))return;e.preventDefault();e.stopImmediatePropagation();if(!ocupado)void agir(nomePericia(linha))},true);
async function carregar(){if(ocupado)return;try{let data=await rpc('estado_confronto_grupo_v71',{confronto_alvo:grupoExplicito||null,ator_tipo:paginaMestre?null:atorTipo,ator_id:paginaMestre?null:atorId});if(!data&&estado?.confronto?.id&&!grupoExplicito)data=await rpc('estado_confronto_grupo_v71',{confronto_alvo:estado.confronto.id,ator_tipo:atorTipo,ator_id:atorId});if(!data){limpar();return}estado=data;grupo=data.confronto.id;receberEstado(data);if(!data.confronto.ativo||data.confronto.fase==='encerrado'){limpar();return}desenhar()}catch(e){console.error('V71:',e);if(estado)erroAcao(e)}}
window.RPG_GRUPO_V101={get aplica(){return !!estado?.confronto?.ativo&&estado.confronto.rpg!=='marvel'&&estado.confronto.modo==='facilitado'},autorizar:autorizarGrupo,alternarKagune:alternarKaguneGrupo,usarSalto:usarSaltoGrupo,atualizar:carregar,escolherAlvo};
window.addEventListener('rpg:vampiro-atualizado',()=>{for(const b of document.querySelectorAll('[data-reacao-vampiro]')){const original=document.querySelector(`[data-chave-racial="${b.dataset.reacaoVampiro}"] .usar-habilidade`);b.disabled=!original||original.disabled||estado?.confronto?.ataque_magico_v107;b.title=original?.title||'Aguarde o carregamento da habilidade.'}});
async function iniciar(){auth=await esperar();if(!atorId&&!paginaMestre){for(let i=0;i<30&&!atorId;i++){await new Promise(r=>setTimeout(r,200));atorId=new URLSearchParams(location.search).get('id')||window.personagemAtual?.id}}if(!grupo&&!atorId&&!paginaMestre)return;await carregar();verificador=setInterval(()=>{if(!document.hidden)void carregar()},1300)}
window.addEventListener('pagehide',()=>{clearInterval(verificador);cancelarIntro();fecharVotacao()});
iniciar();
})();
