/* Arquivo privado da campanha. Nenhuma consulta ou alteração é feita para jogadores/Marvel. */
window.iniciarSessoesMestreV120 = function ({auth, campanha, painel}) {
  if (document.body.dataset.rpg !== 'abismo' || auth?.perfil !== 'mestre' || !painel || painel.dataset.iniciado) return;
  painel.dataset.iniciado = '1';
  const Q = s => painel.querySelector(s), cliente = auth.cliente;
  let sessoes = [], selecionada = null, ativaAtual = null, limite = 40, eventos = [], ocupada = false, sujo = false, versaoLeitura = 0;
  const statusNome = {planejada:'Planejada', ativa:'Em andamento', encerrada:'Encerrada'};
  const tipos = {inicio:'Abertura', fim:'Encerramento', nivel:'Nível', xp:'XP', item:'Inventário', habilidade:'Habilidade', personagem:'Personagem', evolucao:'Evolução', origem:'Origem', confronto:'Confronto', anotacao:'Anotação'};
  const el = (tag, texto, classe) => { const e=document.createElement(tag); if(texto!==undefined)e.textContent=texto; if(classe)e.className=classe; return e; };
  const dataHora = v => v ? new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(v)) : '—';
  const dataDia = v => v ? v.split('-').reverse().join('/') : 'Sem data prevista';
  painel.innerHTML = `<header class="sessoes-topo-v120"><div><small>Crônicas da campanha</small><h2>O próximo capítulo começa aqui.</h2><p>Planeje os encontros e acompanhe a história que seus jogadores escreveram.</p></div><button type="button" data-nova>+ Criar sessão</button></header>
    <div class="sessao-ativa-v120" hidden></div><p class="sessoes-status-v120" role="status" aria-live="polite"></p>
    <div class="sessoes-layout-v120"><aside class="sessoes-lista-v120"><label>Mostrar<select data-status><option value="">Todas as sessões</option value="planejada">Planejadas</option><option value="ativa">Em andamento</option><option value="encerrada">Encerradas</option></select></label><div data-lista></div><button type="button" data-mais-sessoes hidden>Carregar mais sessões</button></aside>
    <section class="sessao-conteudo-v120"><div data-vazio><span class="sessao-marca-v120" aria-hidden="true">✦</span><h3>As histórias merecem um registro.</h3><p>Crie sua primeira sessão ou escolha uma na lista.</p><p class="sessao-ajuda-v120">O registro automático funciona apenas enquanto uma sessão estiver ativa. Sessões antigas podem ser documentadas no relato e nas anotações.</p></div>
    <div data-detalhe hidden><form data-editor><header class="sessao-titulo-v120"><div><small data-numero></small><h3 data-titulo></h3></div><span data-estado></span></header>
    <div class="sessao-campos-v120"><label>Título<input name="titulo" required maxlength="120" placeholder="Ex.: Ecos sob a cidade"></label><label>Data prevista<input name="prevista_em" type="date"></label></div>
    <label>Planejamento <small>O que você pretende conduzir — visível somente ao Mestre</small><textarea name="planejamento" maxlength="20000" rows="5" placeholder="Cenas, pistas, encontros e possibilidades..."></textarea></label>
    <label>O que aconteceu <small>O relato real, inclusive os planos que os jogadores mudaram</small><textarea name="relato" maxlength="30000" rows="6" placeholder="Decisões, descobertas, consequências e ganchos para o próximo encontro..."></textarea></label>
    <footer class="sessao-acoes-v120"><span data-rascunho></span><button type="button" data-atualizar>Atualizar dados</button><button type="submit" data-salvar>Salvar sessão</button></footer></form>
    <div class="sessao-controle-v120"><p data-tempos></p><button type="button" data-iniciar>Iniciar sessão</button><button type="button" data-encerrar>Encerrar sessão</button></div>
    <p class="sessao-ajuda-v120" data-regras>Ao iniciar, níveis, XP, itens, habilidades comuns e confrontos passam a compor o histórico. A partir da segunda sessão iniciada, os contadores raciais avançam uma vez. Isso não cura Vida, Energia ou Sanidade.</p>
    <section class="sessao-historico-v120"><header><div><small>Memória da campanha</small><h3>Histórico da sessão</h3></div><label>Eventos<select data-tipo><option value="">Todos</option>${Object.entries(tipos).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label></header>
    <form data-nota><label>Adicionar acontecimento<textarea name="anotacao" maxlength="5000" rows="2" required placeholder="Uma descoberta, decisão ou acontecimento que merece ficar registrado..."></textarea></label><button type="submit">Registrar anotação</button></form>
    <ol data-eventos></ol><button type="button" data-mais-eventos hidden>Carregar eventos anteriores</button></section></div></section></div>`;
  const form = Q('[data-editor]'), nota = Q('[data-nota]');
  function aviso(texto, erro=false) { Q('.sessoes-status-v120').textContent=texto; Q('.sessoes-status-v120').classList.toggle('erro',erro); }
  function erro(e) { aviso('Não foi possível concluir: '+(e?.message||String(e))+' Confira a instalação do SQL V120 se esta for a primeira execução.',true); }
  function rascunho(v) { sujo=v; Q('[data-rascunho]').textContent=v?'Alterações não salvas':'Tudo salvo'; }
  function bloquear(v) { ocupada=v; painel.querySelectorAll('[data-salvar],[data-iniciar],[data-encerrar],[data-nova],[data-nota] button').forEach(b=>b.disabled=v); }
  function podeSair() { return !ocupada && (!sujo || window.confirm('Descartar as alterações não salvas desta sessão?')); }
  function desenharLista() {
    const lista=Q('[data-lista]');lista.replaceChildren();const filtro=Q('[data-status]').value;
    for(const s of sessoes.filter(s=>!filtro||s.status===filtro)) {
      const b=el('button',undefined,'sessao-cartao-v120');b.type='button';b.dataset.sessao=s.id;b.classList.toggle('selecionada',selecionada?.id===s.id);b.setAttribute('aria-pressed',String(selecionada?.id===s.id));
      b.append(el('small',`Sessão ${s.numero} · ${statusNome[s.status]}`),el('strong',s.titulo),el('span',dataDia(s.prevista_em)));b.onclick=()=>abrir(s);lista.append(b);
    }
    if(!lista.children.length)lista.append(el('p','Nenhuma sessão neste filtro.','sessao-ajuda-v120'));
    const ativa=ativaAtual||sessoes.find(s=>s.status==='ativa'),banner=Q('.sessao-ativa-v120');banner.hidden=!ativa;banner.replaceChildren();
    if(ativa){banner.append(el('span','● Sessão em andamento'),el('strong',`#${ativa.numero} — ${ativa.titulo}`));const b=el('button','Abrir sessão ativa');b.type='button';b.onclick=()=>abrir(ativa);banner.append(b);}
  }
  async function listar(mais=false) {
    let consulta=cliente.from('sessoes_abismo_v120').select('*').eq('campanha',campanha).order('numero',{ascending:false});
    if(mais&&sessoes.length)consulta=consulta.lt('numero',sessoes.at(-1).numero);
    const {data,error}=await consulta.limit(limite);if(error)throw error;
    const ativas=await cliente.from('sessoes_abismo_v120').select('*').eq('campanha',campanha).eq('status','ativa').limit(1);if(ativas.error)throw ativas.error;ativaAtual=ativas.data?.[0]||null;
    sessoes=mais?[...sessoes,...(data||[]).filter(s=>!sessoes.some(a=>a.id===s.id))]:(data||[]);
    // Mantém uma sessão aberta de outra página sem duplicá-la na lista.
    Q('[data-mais-sessoes]').hidden=(data||[]).length<limite;desenharLista();
  }
  function desenharEventos() {
    const lista=Q('[data-eventos]');lista.replaceChildren();
    for(const e of eventos){const li=el('li',undefined,`sessao-evento-v120 evento-${e.tipo}`),h=el('header');h.append(el('span',tipos[e.tipo]||'Acontecimento'),el('time',dataHora(e.criado_em)));li.append(h,el('p',e.descricao));
      if(e.tipo==='inicio'&&e.detalhes?.personagens?.length){const det=el('details'),sum=el('summary','Personagens na abertura');det.append(sum);for(const p of e.detalhes.personagens)det.append(el('p',`${p.nome} · Nível ${p.nivel??0} · ${p.xp??0} XP`));li.append(det);}
      if(e.tipo==='confronto'&&e.detalhes?.resultado)li.append(el('small','Resultado: '+(typeof e.detalhes.resultado==='string'?e.detalhes.resultado:JSON.stringify(e.detalhes.resultado))));
      if(e.tipo==='evolucao')li.append(el('small',`${e.detalhes?.raca_antes||'Sem raça'} (${e.detalhes?.etapa_antes??0}) → ${e.detalhes?.raca_depois||'Sem raça'} (${e.detalhes?.etapa_depois??0})`));
      lista.append(li);
    }
    if(!eventos.length)lista.append(el('li','Nenhum evento registrado neste filtro.','sessao-ajuda-v120'));
  }
  async function carregarEventos(mais=false) {
    if(!selecionada?.id)return;const sid=selecionada.id,leitura=++versaoLeitura;
    let consulta=cliente.from('eventos_sessao_v120').select('*').eq('sessao_id',sid).order('id',{ascending:false});
    const tipo=Q('[data-tipo]').value;if(tipo)consulta=consulta.eq('tipo',tipo);
    if(mais&&eventos.length)consulta=consulta.lt('id',eventos.at(-1).id);
    const {data,error}=await consulta.limit(50);if(leitura!==versaoLeitura||selecionada?.id!==sid)return;if(error)throw error;
    eventos=mais?[...eventos,...(data||[])]:data||[];Q('[data-mais-eventos]').hidden=(data||[]).length<50;desenharEventos();
  }
  function preencher(s) {
    selecionada={...s};if(!s.id)selecionada.tentativa=crypto.randomUUID();Q('[data-vazio]').hidden=true;Q('[data-detalhe]').hidden=false;
    Q('[data-numero]').textContent=s.id?'Sessão '+s.numero:'Novo capítulo';Q('[data-titulo]').textContent=s.titulo||'Nova sessão';Q('[data-estado]').textContent=statusNome[s.status]||'Planejada';Q('[data-estado]').dataset.estado=s.status;
    for(const c of ['titulo','prevista_em','planejamento','relato'])form.elements[c].value=s[c]||'';
    Q('[data-iniciar]').hidden=!s.id||s.status!=='planejada';Q('[data-encerrar]').hidden=s.status!=='ativa';
    Q('[data-tempos]').textContent=s.iniciada_em?`Iniciada em ${dataHora(s.iniciada_em)}`+(s.encerrada_em?` · Encerrada em ${dataHora(s.encerrada_em)}`:''):'Salve o planejamento antes de iniciar o encontro.';
    Q('.sessao-historico-v120').hidden=!s.id;Q('[data-regras]').hidden=!s.id;nota.reset();Q('[data-tipo]').value='';eventos=[];rascunho(false);desenharLista();
  }
  async function abrir(s) { if(!podeSair())return;preencher(s);try{await carregarEventos()}catch(e){erro(e)} }
  async function rpc(nome,args) { const {data,error}=await cliente.rpc(nome,args);if(error)throw error;return data; }
  Q('[data-nova]').onclick=()=>{if(podeSair()){preencher({status:'planejada'});rascunho(true);form.elements.titulo.focus();}};
  Q('[data-status]').onchange=desenharLista;
  Q('[data-tipo]').onchange=()=>carregarEventos().catch(erro);
  Q('[data-mais-eventos]').onclick=()=>carregarEventos(true).catch(erro);
  Q('[data-mais-sessoes]').onclick=()=>listar(true).catch(erro);
  form.addEventListener('input',()=>rascunho(true));
  form.onsubmit=async e=>{
    e.preventDefault();if(ocupada||!form.reportValidity())return;bloquear(true);aviso('Salvando…');
    try {const s=await rpc('salvar_sessao_v120',{campanha_alvo:campanha,sessao_alvo:selecionada?.id||selecionada?.tentativa||null,versao_esperada:selecionada?.versao||null,titulo_novo:form.elements.titulo.value.trim(),data_prevista:form.elements.prevista_em.value||null,plano:form.elements.planejamento.value,resumo:form.elements.relato.value});preencher(s);await listar();await carregarEventos();aviso('Sessão salva.');}catch(e){erro(e)}finally{bloquear(false)}
  };
  async function gerir(acao) {
    if(ocupada||!selecionada?.id)return;if(sujo){aviso('Salve suas alterações antes de '+(acao==='iniciar'?'iniciar':'encerrar')+' a sessão.',true);return;}
    const pergunta=acao==='iniciar'?'Iniciar esta sessão? Os próximos acontecimentos serão registrados aqui. A partir da segunda sessão iniciada, os contadores raciais avançam, sem curar recursos.':'Encerrar a sessão? O histórico será preservado e você ainda poderá editar o relato e registrar anotações.';
    if(!window.confirm(pergunta))return;bloquear(true);
    try{const s=await rpc('gerir_sessao_v120',{sessao_alvo:selecionada.id,acao,versao_esperada:selecionada.versao});preencher(s);await listar();await carregarEventos();aviso(acao==='iniciar'?'Sessão iniciada. Registro automático ativo.':'Sessão encerrada. História preservada.');}catch(e){erro(e)}finally{bloquear(false)}
  }
  Q('[data-iniciar]').onclick=()=>gerir('iniciar');Q('[data-encerrar]').onclick=()=>gerir('encerrar');
  Q('[data-atualizar]').onclick=async()=>{if(!podeSair())return;try{if(selecionada?.id){const {data,error}=await cliente.from('sessoes_abismo_v120').select('*').eq('id',selecionada.id).eq('campanha',campanha).single();if(error)throw error;preencher(data);await carregarEventos();}await listar();aviso('Dados atualizados.');}catch(e){erro(e)}};
  nota.onsubmit=async e=>{e.preventDefault();if(ocupada||!selecionada?.id||!nota.reportValidity())return;bloquear(true);try{await rpc('anotar_sessao_v120',{sessao_alvo:selecionada.id,anotacao:nota.elements.anotacao.value.trim()});nota.reset();await carregarEventos();aviso('Acontecimento registrado.');}catch(e){erro(e)}finally{bloquear(false)}};
  // Atualiza só o histórico visível; nunca substitui um planejamento em edição.
  const timer=setInterval(()=>{if(!painel.hidden&&!document.hidden&&!ocupada&&selecionada?.id&&selecionada.status==='ativa')carregarEventos().catch(erro);},8000);
  window.addEventListener('beforeunload',e=>{if(sujo){e.preventDefault();e.returnValue='';}});
  window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  document.addEventListener('rpg:aba-mestre-alterada',e=>{if(e.detail?.aba==='sessoes')listar().catch(erro);});
  window.RPG_SESSOES_V120={atualizar:()=>listar(),get selecionada(){return selecionada},get sujo(){return sujo}};
  listar().catch(erro);
};
