/* V95 — guia do mestre. Recibos pessoais não alteram a leitura dos jogadores. */
window.iniciarMensagensMestreV95 = async function(auth) {
  if (window.RPG_MENSAGENS_MESTRE_V95 || auth?.perfil !== "mestre" || document.body.dataset.rpg !== "abismo" || document.body.dataset.masterPage !== "lista") return;
  const Q = s => document.querySelector(s);
  const campanha = new URLSearchParams(location.search).get("campanha") || "Testes";
  const rpg = "abismo", uid = auth.usuario.id;
  const storageKey = "abismo:mensagens-v95:" + encodeURIComponent(uid) + ":" + encodeURIComponent(campanha);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let mensagens = [], destinatarios = [], filtro = "todas", vistos = new Set(), iniciado = false;
  let busca = null, leitura = null, parado = false, canal, observador, timer;
  let sequencia = 0, statusErro = "", enviando = false;
  const eventos = new Map();
  const form = Q(".compor-v61");
  const propria = m => m.remetente_usuario_id === uid;
  const valida = m => m && m.id && m.rpg === rpg && m.campanha === campanha;
  const noFiltro = m => filtro === "todas" || (filtro === "mestre" ? m.destinatario_tipo === "mestre" || propria(m) : m.destinatario_tipo === "jogador" && !propria(m));
  const naoLida = m => !propria(m) && !vistos.has(m.id) && (m.destinatario_tipo !== "mestre" || !m.lida);
  const visivel = () => !document.hidden && Q(".pagina-mestre")?.dataset.abaMestre === "mensagens" && !Q("#painel-mensagens-v95")?.hidden && !Q(".gaveta-v61.aberta") && !Q("dialog[open]");

  function lerRecibos() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (data?.versao === 95 && Array.isArray(data.ids)) { vistos = new Set(data.ids.filter(id => typeof id === "string")); iniciado = true; }
    } catch { /* Navegação privada: recibos permanecem nesta página. */ }
  }
  function guardarRecibos() {
    if (!iniciado) return;
    try {
      // Combina recibos de outras guias antes de salvar, sem perder leituras concorrentes.
      const anterior = JSON.parse(localStorage.getItem(storageKey));
      if (anterior?.versao === 95 && Array.isArray(anterior.ids)) for (const id of anterior.ids) if (typeof id === "string") vistos.add(id);
      const recentes = [...vistos].slice(-3000);
      vistos = new Set(recentes);
      localStorage.setItem(storageKey, JSON.stringify({versao:95, ids:recentes}));
    } catch { /* Falha de armazenamento não bloqueia mensagens. */ }
  }
  function status(texto = "") {
    statusErro = texto;
    const el = Q("#mensagens-status-v95");
    if (el) el.textContent = texto;
  }
  function badge() {
    const n = mensagens.filter(naoLida).length;
    for (const selector of [".badge-mensagens-v95", ".mensagem-atalho-v61 .badge-v61"]) {
      const el = Q(selector); if (!el) continue;
      el.textContent = n ? (n > 99 ? "99+" : String(n)) : "";
      el.hidden = !n;
    }
    const label = n ? `Mensagens, ${n} não lida${n === 1 ? "" : "s"}` : "Mensagens, nenhuma não lida";
    Q('[data-painel="mensagens"]')?.setAttribute("aria-label", label);
    Q(".mensagem-atalho-v61")?.setAttribute("aria-label", label);
    const aviso = Q("#mensagens-notificacao-v95");
    if (aviso && aviso.dataset.contagem !== String(n)) {
      aviso.dataset.contagem = String(n);
      aviso.textContent = n ? `${n} mensagem${n === 1 ? "" : "s"} não lida${n === 1 ? "" : "s"} na campanha.` : "Nenhuma mensagem não lida.";
    }
  }
  function htmlMensagem(m) {
    const date = new Date(m.criado_em);
    const horario = Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("pt-BR", {dateStyle:"short",timeStyle:"short"}).format(date);
    return `<article class="mensagem-v61 ${propria(m) ? "enviada" : "recebida"}${naoLida(m) ? " nao-lida" : ""}"><header><strong>${esc(m.remetente_nome)}</strong><small>${esc(horario)}</small></header><em>Para ${esc(m.destinatario_nome)}</em><p>${esc(m.texto)}</p></article>`;
  }
  function render() {
    const lista = Q(".central-lista-v61");
    if (lista) {
      const rows = mensagens.filter(noFiltro);
      lista.innerHTML = rows.length ? rows.map(htmlMensagem).join("") : '<p class="mensagens-vazio-v61">Nenhuma mensagem neste filtro.</p>';
    }
    badge();
  }
  function montar() {
    const destino = Q("#mensagens-central-v95"), compor = Q("#mensagens-compor-v95");
    if (!destino || !compor || !form) return false;
    if (form.parentNode !== compor) compor.appendChild(form); // Move o formulário: mantém rascunho e destinatário.
    Q(".escudo-campanha")?.classList.remove("com-mensagens-v61");
    if (!Q(".central-mensagens-v95")) {
      const central = document.createElement("section");
      central.className = "central-mensagens-v61 central-mensagens-v95";
      central.innerHTML = '<header><small>Comunicação em tempo real</small><h2>Conversas da campanha</h2><button type="button" class="mensagens-atualizar-v95">↻ Atualizar</button></header><nav class="central-filtros-v61" aria-label="Filtrar mensagens"><button type="button" class="ativo" data-f="todas" aria-pressed="true">Todas</button><button type="button" data-f="jogadores" aria-pressed="false">Entre jogadores</button><button type="button" data-f="mestre" aria-pressed="false">Com o Mestre</button></nav><div class="central-lista-v61"></div>';
      destino.replaceChildren(central);
      central.querySelectorAll("[data-f]").forEach(b => b.onclick = () => {
        filtro = b.dataset.f;
        central.querySelectorAll("[data-f]").forEach(x => { x.classList.toggle("ativo", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        render(); void marcarVisiveis();
      });
      Q(".mensagens-atualizar-v95").onclick = () => Promise.all([carregarDestinatarios(),atualizar()]);
      const aviso = document.createElement("p"); aviso.id = "mensagens-notificacao-v95";
      aviso.className = "sr-mensagens-v95"; aviso.setAttribute("role", "status"); aviso.setAttribute("aria-live", "polite");
      Q(".painel-mestre-abas").after(aviso);
    }
    status(statusErro); render();
    if (window.RPG_ABRIR_MENSAGENS_PENDENTE && window.RPG_PAINEL_MESTRE) {
      window.RPG_ABRIR_MENSAGENS_PENDENTE = false; void window.RPG_PAINEL_MESTRE.abrir("mensagens");
    }
    return true;
  }
  async function carregarDestinatarios() {
    try {
      const res = await auth.cliente.rpc("listar_destinatarios_mensagem", {alvo_rpg:rpg,alvo_campanha:campanha});
      if (res.error) throw res.error;
      destinatarios = res.data || [];
      const select = form.elements.namedItem("destinatario"), anterior = select.value;
      select.replaceChildren();
      // Mestre não precisa enviar mensagens para si próprio.
      for (const d of destinatarios.filter(d => d.usuario_id !== uid)) {
        const op = document.createElement("option"); op.value = "jogador:" + d.usuario_id; op.textContent = d.nome; select.appendChild(op);
      }
      if ([...select.options].some(o => o.value === anterior)) select.value = anterior;
      if (!select.options.length) { const op = document.createElement("option"); op.value = ""; op.textContent = "Nenhum jogador disponível"; select.appendChild(op); }
    } catch (error) { Q(".compor-v61 output").textContent = "Não foi possível carregar os destinatários: " + error.message; }
  }
  function ordenar(rows) {
    return rows.sort((a,b) => (Date.parse(b.criado_em) || 0) - (Date.parse(a.criado_em) || 0) || String(b.id).localeCompare(String(a.id))).slice(0,150);
  }
  async function carregar() {
    if (busca) return busca;
    busca = (async () => {
      const inicio = sequencia;
      try {
        const res = await auth.cliente.from("mensagens_campanha").select("*").eq("rpg",rpg).eq("campanha",campanha).order("criado_em",{ascending:false}).limit(150);
        if (res.error) throw res.error;
        if (parado) return false;
        const mapa = new Map((res.data || []).filter(valida).map(m => [m.id,m]));
        // INSERT/UPDATE ocorridos durante a consulta prevalecem sobre seu snapshot.
        for (const [id, ev] of eventos) if (ev.seq > inicio || (ev.tipo === "INSERT" && !mapa.has(id))) mapa.set(id, {...mapa.get(id), ...ev.row});
        mensagens = ordenar([...mapa.values()]);
        if (!iniciado) {
          // Primeiro uso: não transforma conversas históricas entre jogadores em avisos novos.
          for (const m of mensagens) if (!eventos.has(m.id) && (propria(m) || m.destinatario_tipo !== "mestre" || m.lida)) vistos.add(m.id);
          iniciado = true; guardarRecibos();
        }
        const confirmados = new Set((res.data || []).map(m => m.id));
        for (const [id, ev] of eventos) if (ev.seq <= inicio && confirmados.has(id)) eventos.delete(id);
        status(""); render(); return true;
      } catch (error) { status("Não foi possível atualizar as mensagens: " + error.message + ". Use Atualizar para tentar novamente."); return false; }
    })();
    try { return await busca; } finally { busca = null; }
  }
  async function marcarVisiveis() {
    if (!iniciado || !visivel() || parado) return;
    if (leitura) { await leitura; if (visivel() && mensagens.some(m => naoLida(m) && noFiltro(m))) return marcarVisiveis(); return; }
    const rows = mensagens.filter(m => !propria(m) && noFiltro(m));
    const ids = rows.filter(m => !m.lida && m.destinatario_tipo === "mestre").map(m => m.id);
    for (const m of rows) vistos.add(m.id);
    guardarRecibos(); render();
    if (!ids.length) return;
    leitura = (async () => {
      try {
        const res = await auth.cliente.from("mensagens_campanha").update({lida:true}).eq("rpg",rpg).eq("campanha",campanha).eq("destinatario_tipo","mestre").eq("lida",false).in("id",ids);
        if (res.error) throw res.error;
        for (const m of mensagens) if (ids.includes(m.id)) m.lida = true;
      } catch (error) { status("Mensagem visualizada, mas não foi possível sincronizar a confirmação de leitura: " + error.message); }
      render();
    })();
    try { await leitura; } finally { leitura = null; }
  }
  async function atualizar() { if (await carregar()) await marcarVisiveis(); }
  async function enviar(e) {
    e.preventDefault(); if (enviando) return;
    const select = form.elements.namedItem("destinatario"), input = form.elements.namedItem("texto"), out = form.querySelector("output"), b = form.querySelector(".enviar-v61");
    const texto = input.value.trim(), destinatario = destinatarios.find(d => "jogador:" + d.usuario_id === select.value && d.usuario_id !== uid);
    if (!destinatario || !texto) { out.textContent = "Escolha um jogador e escreva uma mensagem."; return; }
    enviando = true; b.disabled = true; out.classList.remove("sucesso"); out.textContent = "Enviando…";
    try {
      const nome = auth.usuario.user_metadata?.nome_exibicao || auth.usuario.user_metadata?.name || auth.usuario.email?.split("@")[0] || "Mestre";
      const res = await auth.cliente.from("mensagens_campanha").insert({rpg,campanha,remetente_usuario_id:uid,remetente_nome:nome,destinatario_tipo:"jogador",destinatario_usuario_id:destinatario.usuario_id,destinatario_nome:destinatario.nome,texto});
      if (res.error) throw res.error;
      if (input.value.trim() === texto) input.value = "";
      out.classList.add("sucesso"); out.textContent = "Recado enviado com sucesso."; await atualizar();
    } catch (error) { out.textContent = "Não foi possível enviar: " + error.message; }
    finally { enviando = false; b.disabled = false; }
  }
  function receber(payload) {
    const row = payload.new;
    if (parado || !valida(row) || !["INSERT","UPDATE"].includes(payload.eventType)) return;
    const anterior = mensagens.find(m => m.id === row.id);
    if (!anterior && payload.eventType === "UPDATE") return;
    eventos.set(row.id, {seq:++sequencia,row,tipo:payload.eventType});
    mensagens = ordenar([...mensagens.filter(m => m.id !== row.id), {...anterior,...row}]);
    const presentes = new Set(mensagens.map(m => m.id));
    for (const id of eventos.keys()) if (!presentes.has(id)) eventos.delete(id);
    render(); void marcarVisiveis();
  }
  function abaMudou() { if (visivel()) void atualizar(); }
  function visibilidadeMudou() { if (!document.hidden) void atualizar(); }
  function storageMudou(e) { if (e.key !== storageKey) return; lerRecibos(); render(); if (visivel()) void marcarVisiveis(); }
  function pronto() { if (montar()) { observador?.disconnect(); if (visivel()) void atualizar(); } }
  function iniciarCanal() {
    canal = auth.cliente.channel("mensagens-mestre-v95-" + campanha + "-" + uid)
      .on("postgres_changes", {event:"*",schema:"public",table:"mensagens_campanha",filter:"rpg=eq." + rpg}, receber)
      .subscribe(estado => { if (estado === "SUBSCRIBED" && !parado) void atualizar(); });
    timer = setInterval(() => { if (!document.hidden) void atualizar(); },15000);
  }
  function parar() { parado = true; clearInterval(timer); if (canal) auth.cliente.removeChannel(canal); observador?.disconnect(); }
  lerRecibos(); form.onsubmit = enviar;
  window.RPG_MENSAGENS_MESTRE_V95 = {atualizar};
  if (!montar()) { observador = new MutationObserver(pronto); observador.observe(document.body,{childList:true,subtree:true}); }
  document.addEventListener("rpg:painel-mestre-pronto",pronto);
  document.addEventListener("rpg:aba-mestre-alterada",abaMudou);
  document.addEventListener("visibilitychange",visibilidadeMudou);
  window.addEventListener("storage",storageMudou);
  window.addEventListener("pagehide",parar);
  window.addEventListener("pageshow", e => { if (e.persisted && parado) { parado = false; iniciarCanal(); pronto(); void atualizar(); } });
  iniciarCanal();
  await Promise.all([carregarDestinatarios(),atualizar()]);
};
