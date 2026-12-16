(() => {
 'use strict';
 if(document.body.dataset.rpg!=='abismo'||window.RPG_VAMPIRO)return;
 const defs=window.RPG_VAMPIRO_CATALOGO_V106,base=new URL('./assets/vampiro/habilidades/',document.currentScript.src);
 const id=new URLSearchParams(location.search).get('id');
 const tentativasItens=new Map();
 let p=null,auth=null,lista=[],estado=null,erro='',ocupado=false,escolhendoAlvo=false,versao=0,modal=null,canal=null,timer=null;
 const q=s=>document.querySelector(s);
 const texto=(el,t)=>{if(el&&el.textContent!==String(t))el.textContent=String(t)};
 const aviso=t=>{texto(q('#mensagem'),t);texto(modal?.querySelector('output'),t)};
 function definicao(h,personagem=p){return personagem?.raca==='Vampiro'&&h?.origem_habilidade==='racial'&&h.raca_origem==='Vampiro'?defs?.[h.chave_racial]||null:null}
 function disponivel(h,personagem=p){const d=definicao(h,personagem),etapa=Number(personagem?.etapa_raca)||0;return !!d&&etapa>=d.min&&(d.max===undefined||etapa<=d.max)}
 function normalizar(h,personagem){const d=definicao(h,personagem);return d?{...h,nome:d.nome,descricao:d.descricao,passiva:d.uso==='passiva',tipo_uso:d.uso,custo_magico:null,duracao:d.duracao,recarga:d.recarga,dano:d.dano||null}:h}
 function arte(h,personagem){const d=definicao(h,personagem);return d&&disponivel(h,personagem)?{url:new URL((h.chave_racial==='mordida'?'garras-presas':h.chave_racial)+'-v106.webp',base).href,alt:d.nome+' — habilidade Vampiro'}:null}
 function sangue(){return estado?.estado||p?.estado_racial?.vampiro||{}}
 function ativa(h,personagem=p){
  const d=definicao(h,personagem);if(!d||!disponivel(h,personagem))return false;
  const s=personagem===p?sangue():personagem?.estado_racial?.vampiro||{};
  switch(h.chave_racial){
   case 'sangue-puro':return s.puro>0;case 'sangue-contaminado':return s.contaminado>0;
   case 'maldicao-solar':return s.sol===true&&!s.enxame&&!s.eclipse;
   case 'anemia-reversa':return s.anemia===true;case 'dominio-eclipse':return s.eclipse===true;
   case 'eclipse-eterno':return s.eclipse===true;case 'corpo-nevoa':return s.nevoa===true;case 'enxame-noturno':return s.enxame===true;
   case 'soberania-carmesim':return s.soberania===true;
   case 'arsenal-hematico':case 'arsenal-hematico-aprimorado':return s.criacoes>0;
   default:return d.uso==='passiva'&&!d.condicional;
  }
 }
 function requisito(h){
  const d=definicao(h);if(!d)return '';
  if(!disponivel(h))return 'Esta etapa ainda não libera a habilidade.';
  if(d.uso==='passiva')return '';
  if(erro||!estado?.pronto)return erro||'Conferindo a Reserva de Sangue…';
  if(h.chave_racial.startsWith('soberania-carmesim')&&!estado.golpe_confirmado)return 'Acerte um golpe com HtH, Pontaria, Esgrima ou Combate com haste neste confronto primeiro.';
  if(d.pendente)return 'Aguardando regras do Mestre: custo e limites ainda não definidos.';
  if(p?.vida_atual<=0)return 'Personagem fora de combate.';
  const ctx=estado.confronto,s=sangue();
  if(ctx&&(ctx.pausado||ctx.votacao||['votacao','iniciativa','encerrado'].includes(ctx.fase)))return 'Aguarde o início ou retorno do confronto.';
  if(d.limite&&!ctx)return 'Inicie um confronto para controlar os usos desta habilidade.';
  if(d.limite&&(estado.usos?.[h.chave_racial]||0)>=d.limite)return `Limite atingido: ${d.limite} de ${d.limite} usos neste confronto.`;
  if(h.chave_racial==='mordida'&&(!ctx||ctx.modo!=='facilitado'||!estado.pode_atacar))return 'Mordida exige seu turno de ação em um confronto facilitado.';
  if(['corpo-nevoa','enxame-noturno'].includes(h.chave_racial)&&ctx?.modo==='facilitado'){
   if(!estado.pode_atacar&&!estado.pode_reagir)return 'Aguarde seu turno ou um ataque contra você.';
   if(estado.pode_reagir&&estado.ataque_magico)return 'Esta transformação não evita golpes mágicos. Use outra defesa.';
   if(h.chave_racial==='enxame-noturno'&&estado.pode_reagir&&!estado.enxame_reacao_instantanea_v109)return 'Execute database/VAMPIRO-CORACOES-ENXAME-V109-EXECUTAR.sql para liberar a reação instantânea.';
  }
  if(h.chave_racial==='regeneracao-sanguinea'&&p.vida_atual>=p.vida_max)return 'Sua Vida já está no máximo.';
  if(['corpo-nevoa','enxame-noturno'].includes(h.chave_racial)&&(s.nevoa||s.enxame))return 'Encerre sua transformação atual primeiro.';
  if(h.chave_racial==='eclipse-eterno'&&s.eclipse)return 'Eclipse Eterno já está ativo.';
  if(h.chave_racial.startsWith('arsenal-hematico')&&s.criacoes>=(Number(p.etapa_raca)>=2?2:1))return 'Desfaça uma criação do Arsenal para liberar espaço.';
  const custo=['regeneracao-sanguinea','armazenamento-sanguineo'].includes(h.chave_racial)?1:d.custo||0;
  return s.sangue_atual<custo?`Sangue insuficiente: exige ${custo}, disponível ${s.sangue_atual||0}.`:'';
 }
 function emitir(){window.dispatchEvent(new CustomEvent('rpg:vampiro-atualizado',{detail:{personagem_id:id}}))}
 function receber(data){
  if(data?.versao!==106||data.regras!==107||!data.aplica||data.personagem?.id!==id||!data.pronto)throw Error('Execute o SQL database/VAMPIRO-COMBATE-INVENTARIO-V107-EXECUTAR.sql no Supabase.');
  estado=data;erro='';p={...p,...data.personagem};
  if(window.RPG_FICHA_ESTADO)window.RPG_FICHA_ESTADO.atualizar(data.personagem);
  else window.dispatchEvent(new CustomEvent('rpg:ficha-atualizada',{detail:p}));
  renderizar();emitir();
  if(data.item_id)window.dispatchEvent(new CustomEvent('rpg:item-adicionado',{detail:{personagem_id:id}}));
  if(data.combate_evento){window.RPG_RESULTADO_COMBATE_V101?.apresentar(data.combate_evento);void window.RPG_GRUPO_V101?.atualizar();window.dispatchEvent(new CustomEvent('rpg:confronto-racial-atualizado'));}
  return data;
 }
 async function atualizarEstado(){
  if(!auth||p?.raca!=='Vampiro')return;
  const v=++versao;
  try{const {data,error}=await auth.cliente.rpc('obter_vampiro_v106',{personagem_alvo:id});if(v!==versao)return;if(error)throw error;receber(data)}
  catch(e){if(v===versao){erro=/function|schema cache|v10[67]/i.test(e.message||'')?'Execute o SQL database/VAMPIRO-COMBATE-INVENTARIO-V107-EXECUTAR.sql no Supabase.':e.message;estado=null;renderizar()}}
 }
 async function executar(nome,args){
  if(ocupado)return;const racaEsperada=p?.raca,etapaEsperada=p?.etapa_raca;ocupado=true;renderizar();
  try{const {data,error}=await auth.cliente.rpc(nome,args);if(error)throw error;if(p?.raca!==racaEsperada||p?.etapa_raca!==etapaEsperada)return false;receber(data);aviso(data.mensagem||'Vampiro atualizado.');return true}
  catch(e){aviso(e.message||'Não foi possível concluir a ação.');return false}
  finally{ocupado=false;renderizar()}
 }
 function confirmar(h){
  if(modal)return;
  const d=defs[h.chave_racial],s=sangue(),dialog=document.createElement('dialog'),tentativa=crypto.randomUUID();modal=dialog;dialog.className='vampiro-dialog-v106';
  dialog.setAttribute('aria-labelledby','vampiro-dialog-titulo');
  dialog.innerHTML='<form><header><h2 id="vampiro-dialog-titulo"></h2><button type="button" data-fechar aria-label="Fechar">×</button></header><p data-descricao></p><label data-quantidade hidden>Sangue a converter <input type="number" min="1" step="1" required></label><small data-previa></small><p data-narrativa hidden>O registro desconta o custo e controla os usos. O Mestre confirma o alvo e conduz o ataque, a reação ou o controle; não há resolução automática desses efeitos.</p><output role="status" aria-live="polite"></output><footer><button type="button" data-fechar>Cancelar</button><button type="submit">Confirmar uso</button></footer></form>';
  const reacaoEnxame=h.chave_racial==='enxame-noturno'&&estado?.confronto?.modo==='facilitado'&&estado.pode_reagir;
  texto(dialog.querySelector('h2'),d.nome+(reacaoEnxame?' — reação':''));texto(dialog.querySelector('[data-descricao]'),reacaoEnxame?'Garante a esquiva deste golpe físico, sem rolar defesa. O Enxame Noturno se desativa imediatamente após a esquiva; você não permanece transformado.':d.descricao);
  const input=dialog.querySelector('input'),regen=h.chave_racial==='regeneracao-sanguinea',armazenar=h.chave_racial==='armazenamento-sanguineo';
  input.disabled=!regen&&!armazenar;dialog.querySelector('[data-quantidade]').hidden=!regen&&!armazenar;
  if(armazenar){dialog.querySelector('[data-quantidade]').firstChild.textContent='Sangue para cristalizar';input.type='range';input.max=Math.min(50,s.sangue_atual);input.value=Math.min(50,s.sangue_atual);input.setAttribute('aria-label','Sangue para cristalizar no coração');input.oninput=()=>texto(dialog.querySelector('[data-previa]'),`${input.value} de Sangue → coração ${input.value}/50 · Reserva restante: ${s.sangue_atual-Number(input.value)}`);input.oninput()}
  if(regen){input.max=Math.min(s.sangue_atual,Math.ceil((p.vida_max-p.vida_atual)/(s.eclipse?2:1)));input.value=Math.min(5,Number(input.max));input.oninput=()=>texto(dialog.querySelector('[data-previa]'),`${input.value||0} de Sangue → ${Math.min(p.vida_max-p.vida_atual,(Number(input.value)||0)*(s.eclipse?2:1))} de Vida`);input.oninput()}
  else if(!armazenar)texto(dialog.querySelector('[data-previa]'),`Custo: ${d.custo||0} de Sangue${reacaoEnxame?' · Esquiva instantânea, sem manter a forma':''}${d.limite?' · '+((estado.usos?.[h.chave_racial]||0)+1)+'º uso de '+d.limite:''}`);
  dialog.querySelector('[data-narrativa]').hidden=!d.narrativa;
  dialog.querySelectorAll('[data-fechar]').forEach(b=>b.onclick=()=>{if(!ocupado)dialog.close()});
  dialog.querySelector('form').onsubmit=async e=>{e.preventDefault();if(ocupado||requisito(h)){aviso(requisito(h));return}if((regen||armazenar)&&!input.checkValidity()){input.reportValidity();return}
   const ok=await executar('usar_vampiro_v106',{habilidade_alvo:h.id,quantidade:regen||armazenar?Number(input.value):0,encerrar:false,tentativa});if(ok)dialog.close();};
  dialog.addEventListener('cancel',e=>{if(ocupado)e.preventDefault()});
  dialog.addEventListener('close',()=>{dialog.remove();modal=null;q(`[data-chave-racial="${h.chave_racial}"] .usar-habilidade`)?.focus()},{once:true});
  document.body.append(dialog);dialog.showModal();
 }
 async function usar(h){
  if(!definicao(h)||requisito(h)||ocupado||escolhendoAlvo){renderizar();return}
  if(h.chave_racial==='mordida'){
   let alvo=null;escolhendoAlvo=true;renderizar();
   try{if(window.RPG_GRUPO_V101?.aplica){alvo=await window.RPG_GRUPO_V101.escolherAlvo('Mordida');if(!alvo)return}}
   finally{escolhendoAlvo=false;renderizar()}
   return executar('morder_vampiro_v107',{habilidade_alvo:h.id,alvo_participante:alvo,tentativa:crypto.randomUUID()});
  }
  confirmar(h);
 }
 function arteItem(item){return Number(item?.vampiro_sangue_v107)>0?{url:new URL('../itens/coracao-sangue-v109.webp',base).href,alt:'Coração de Sangue — '+item.vampiro_sangue_v107+'/50',classe:'coracao-sangue-v109'}:null}
 async function usarItem(item){if(!tentativasItens.has(item.id))tentativasItens.set(item.id,crypto.randomUUID());const ok=await executar('usar_coracao_v107',{item_alvo:item.id,tentativa:tentativasItens.get(item.id)});if(ok)tentativasItens.delete(item.id);return ok}
 function decorar(h,card,personagem){
  const d=definicao(h,personagem);if(!d)return;
  card.classList.add('habilidade-vampiro-v106');card.style.setProperty('--raca-cor','#d72851');
  const custo=card.querySelector('.mana');texto(custo?.querySelector('dt'),'Custo de Sangue');
  texto(custo?.querySelector('dd'),d.custo===null?(['regeneracao-sanguinea','armazenamento-sanguineo'].includes(h.chave_racial)?'Quantidade escolhida':'A definir pelo Mestre'):d.custo===0?'Sem custo':d.custo+' de Sangue');
  if(d.alternavel&&!card.querySelector('[data-encerrar-vampiro]')){
   const b=document.createElement('button');b.type='button';b.className='botao';b.dataset.encerrarVampiro='1';b.textContent=h.chave_racial.startsWith('arsenal-hematico')?'Desfazer uma criação':'Encerrar forma';
   let tentativa=null;b.onclick=async()=>{tentativa=tentativa||crypto.randomUUID();const ok=await executar('usar_vampiro_v106',{habilidade_alvo:h.id,quantidade:0,encerrar:true,tentativa});if(ok)tentativa=null};card.querySelector('.acoes-recurso-jogador').append(b);
  }
 }
 function controleMestre(card,h){
  if(!estado?.mestre)return;
  const comandos={
   'maldicao-solar':[[sangue().sol?'Encerrar exposição solar':'Marcar exposição solar','sol',sangue().sol?0:1]],
   'sangue-puro':[['Registrar sangue de Elfo','sangue-puro',null]],
   'sangue-contaminado':[['Registrar sangue contaminado','sangue-contaminado',null]],
   'anemia-reversa':[['Aplicar perda de 30% da Vida máxima','anemia',null]]
  }[h.chave_racial];
  if(!comandos)return;
  let painel=card.querySelector('.vampiro-condicoes-v106');
  if(!painel){painel=document.createElement('div');painel.className='vampiro-condicoes-v106';card.querySelector('.acoes-recurso-jogador').after(painel)}
  while(painel.children.length>comandos.length)painel.lastElementChild.remove();
  comandos.forEach(([rotulo,comando,valor],i)=>{let b=painel.children[i];if(!b){b=document.createElement('button');b.type='button';b.className='botao';painel.append(b)}texto(b,rotulo);b.disabled=ocupado;b.onclick=()=>{if(comando==='anemia'&&!window.confirm('Aplicar uma nova ingestão de sangue Ghoul? Perderá 30% da Vida máxima (arredondado para cima).'))return;void executar('configurar_vampiro_v106',{personagem_alvo:id,comando,valor})}});
 }
 function criarReserva(){
  if(p?.raca!=='Vampiro')return;
  const topo=q('#painel-habilidades .painel-recurso-topo'),energia=q('#painel-combate .recurso.energia');
  for(const [alvo,tipo] of [[topo,'habilidades'],[energia,'combate']]){
   if(!alvo||q(`.reserva-vampiro-v106[data-local="${tipo}"]`))continue;
   const el=document.createElement('section');el.className='reserva-vampiro-v106';el.dataset.local=tipo;
   el.innerHTML='<header><span>Reserva de Sangue</span><strong></strong></header><div class="sangue-trilho-v106" role="progressbar" aria-label="Reserva de Sangue"><i></i></div><small role="status"></small><div data-mestre hidden><label>Atual<input type="number" min="0" step="1" required data-atual></label><button type="button" data-salvar-atual>Salvar</button><label>Máximo<input type="number" min="1" step="1" max="100000" required data-max></label><button type="button" data-salvar-max>Salvar máximo</button></div>';
   el.querySelector('[data-salvar-atual]').onclick=()=>{const n=el.querySelector('[data-atual]');if(n.reportValidity())void executar('configurar_vampiro_v106',{personagem_alvo:id,comando:'sangue-atual',valor:Number(n.value)})};
   el.querySelector('[data-salvar-max]').onclick=()=>{const n=el.querySelector('[data-max]');if(n.reportValidity())void executar('configurar_vampiro_v106',{personagem_alvo:id,comando:'sangue-max',valor:Number(n.value)})};
   alvo.after(el);
  }
 }
 function renderizar(){
  const aplica=p?.raca==='Vampiro';document.body.classList.toggle('vampiro-v106',aplica);
  if(!aplica){document.querySelectorAll('.reserva-vampiro-v106').forEach(e=>e.remove());for(const linha of document.querySelectorAll('[data-dano-vampiro]')){linha.removeAttribute('data-dano-vampiro');linha.removeAttribute('title')}return}
  criarReserva();const s=sangue();
  for(const el of document.querySelectorAll('.reserva-vampiro-v106')){
   texto(el.querySelector('strong'),estado?.pronto?`${s.sangue_atual} / ${s.sangue_max}`:'—');
   texto(el.querySelector('small'),erro||'Sangue sustenta os poderes do Vampiro. Não usa Sanidade.');
   const barra=el.querySelector('[role="progressbar"]');barra.setAttribute('aria-valuemin','0');barra.setAttribute('aria-valuemax',String(s.sangue_max||100));barra.setAttribute('aria-valuenow',String(s.sangue_atual||0));barra.querySelector('i').style.width=(s.sangue_max?100*s.sangue_atual/s.sangue_max:0)+'%';
   el.querySelector('[data-mestre]').hidden=!estado?.mestre;
   for(const [atributo,campo] of [['data-atual','sangue_atual'],['data-max','sangue_max']]){const input=el.querySelector('['+atributo+']');if(document.activeElement!==input)input.value=s[campo]??'';input.disabled=ocupado;}
   el.querySelector('[data-atual]').max=String(s.sangue_max||100);el.querySelectorAll('button').forEach(b=>b.disabled=ocupado||!estado?.pronto);
  }
  for(const h of lista){const d=definicao(h);if(!d)continue;const card=q(`.cartao-habilidade[data-chave-racial="${h.chave_racial}"]`);if(!card)continue;
   decorar(h,card,p);const b=card.querySelector('.usar-habilidade'),passiva=d.uso==='passiva',motivo=requisito(h),ativo=ativa(h),usados=estado?.usos?.[h.chave_racial]||0;
   b.disabled=ocupado||escolhendoAlvo||passiva||!!motivo;
   texto(b,passiva?(ativo?'Passiva ativa':'Passiva condicional · inativa'):motivo?'Habilidade indisponível':d.limite?`Usar habilidade · ${Math.max(0,d.limite-usados)}/${d.limite}`:h.chave_racial.startsWith('arsenal-hematico')?'Criar · '+(s.criacoes||0)+'/'+(p.etapa_raca>=2?2:1):'Usar habilidade');
   if(!passiva&&!motivo&&h.chave_racial==='enxame-noturno'&&estado?.confronto?.modo==='facilitado'&&estado.pode_reagir)texto(b,'Reagir · esquiva garantida');
   b.setAttribute('aria-pressed',String(ativo));
   let info=card.querySelector('.vampiro-requisito-v106');if(!info){info=document.createElement('small');info.className='vampiro-requisito-v106';info.id='vampiro-requisito-'+h.id;info.setAttribute('role','status');b.parentElement.before(info)}
   const status=motivo||((h.chave_racial==='sangue-puro'||h.chave_racial==='sangue-contaminado')&&ativo?`${h.chave_racial==='sangue-puro'?s.puro:s.contaminado} rodada(s) restantes`:d.narrativa?'Efeito conduzido pelo Mestre.':d.limite&&!passiva?`${usados} de ${d.limite} usos neste confronto`:'');
   texto(info,status);info.hidden=!status;if(status)b.setAttribute('aria-describedby',info.id);else b.removeAttribute('aria-describedby');b.title=status;
   card.classList.toggle('habilidade-dependente-bloqueada-v105',!!motivo);card.classList.toggle('vampiro-ativa-v106',ativo);
   const encerrar=card.querySelector('[data-encerrar-vampiro]');if(encerrar){encerrar.hidden=!ativo;encerrar.disabled=ocupado||!estado?.pronto;}
   controleMestre(card,h);
  }
  modal?.querySelectorAll('button').forEach(b=>b.disabled=ocupado);
  for(const linha of document.querySelectorAll('.pericia:not(.cabeca)')){const nome=linha.dataset.pericia||linha.querySelector('span')?.textContent.trim();if(nome==='HtH'){linha.dataset.danoVampiro='Garras · dano 1d5 + Força';linha.title='O dado normal do HtH passa de 1d4 para 1d5. Não soma um dado extra.'}}
 }
 function registrar(habilidades,personagem,acesso){lista=habilidades;p=personagem;auth=acesso;renderizar();if(p.raca==='Vampiro')void atualizarEstado()}
 function agendar(){clearTimeout(timer);timer=setTimeout(()=>void atualizarEstado(),120)}
 function observar(){
  if(canal||!auth?.cliente.channel||!id)return;
  canal=auth.cliente.channel('vampiro-v106-'+id).on('postgres_changes',{event:'*',schema:'public',table:'personagens',filter:'id=eq.'+id},agendar)
   .on('postgres_changes',{event:'*',schema:'public',table:'confrontos',filter:'rpg=eq.abismo'},agendar)
   .on('postgres_changes',{event:'*',schema:'public',table:'confrontos_grupo_v71',filter:'rpg=eq.abismo'},agendar).subscribe();
 }
 window.addEventListener('rpg:ficha-atualizada',e=>{if(e.detail?.id===id){const antes=p?.raca,etapa=p?.etapa_raca;p={...p,...e.detail};const mudou=antes!==p.raca||etapa!==p.etapa_raca;if(mudou)versao++;if(p.raca!=='Vampiro'){estado=null;erro=''}else if(estado&&e.detail.estado_racial?.vampiro)estado={...estado,personagem:p,estado:e.detail.estado_racial.vampiro};renderizar();if(mudou)agendar()}});
 window.addEventListener('rpg:confronto-racial-atualizado',agendar);
 window.addEventListener('rpg:grupo-atualizado',agendar);
 window.addEventListener('pagehide',()=>{clearTimeout(timer);if(canal)auth?.cliente.removeChannel(canal);canal=null});
 window.addEventListener('pageshow',e=>{if(e.persisted){observar();agendar()}});
 const observer=new MutationObserver(()=>{if(p?.raca==='Vampiro'&&((q('#painel-habilidades .painel-recurso-topo')&&!q('[data-local="habilidades"].reserva-vampiro-v106'))||(q('#painel-combate .recurso.energia')&&!q('[data-local="combate"].reserva-vampiro-v106'))))renderizar()});observer.observe(document.body,{childList:true,subtree:true});
 window.RPG_VAMPIRO={definicao,disponivel,normalizar,arte,arteItem,usarItem,ativa,requisito,registrar,decorar,renderizar,usar,atualizarEstado,oculta:(h,personagem)=>!!definicao(h,personagem)&&!disponivel(h,personagem),get estado(){return estado},get ocupado(){return ocupado||escolhendoAlvo}};
 async function iniciar(){auth=window.RPG_AUTH||await new Promise(r=>document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));observar()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar,{once:true});else void iniciar();
})();
