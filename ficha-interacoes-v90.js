(() => {
  "use strict";
  if (window.RPG_FICHA_ESTADO || document.body.dataset.rpg !== "abismo") return;
  let personagem = null, auth = null, canal = null, fila = Promise.resolve(), fotoAtual;
  const numero = v => Number(v) || 0;
  const q = seletor => document.querySelector(seletor);
  function texto(seletor, valor) {
    const el = q(seletor), novo = String(valor);
    if (el && el.textContent !== novo) el.textContent = novo;
  }

  function renderizar() {
    const p = personagem;
    if (!p) return;
    window.RPG_VISUAIS_RACIAIS?.aplicar(p);
    texto("#nome-ficha", p.nome || "—");
    texto("#descricao-nome", p.nome || "—");
    document.querySelectorAll(".identidade-dados div").forEach(div => {
      if (div.querySelector("dt")?.textContent.trim().toLowerCase() === "origem") {
        const dd = div.querySelector("dd"); if (dd) dd.textContent = p.origem || "Desconhecida";
      }
    });
    texto(".origem-descricao-controle strong", p.origem || "Desconhecida");
    // Never overwrite an open numeric editor or an unsaved description.
    if (document.body.classList.contains("edicao-direta-mestre")) return;
    const origem = (window.RPG_ORIGENS || window.mestreOrigens || {})[p.origem] || {};
    const racial = window.RPG_bonusRacial?.(p) || { atributos: {}, pericias: {} };
    for (const campo of ["agilidade", "forca", "apt_magica", "presenca", "resistencia"]) {
      const botao = q(`.atributo[data-atributo="${campo}"]`);
      texto(`.atributo[data-atributo="${campo}"] strong`, numero(p[campo]) + numero(origem.atributos?.[campo]) + numero(racial.atributos?.[campo]));
      // Attribute rolls have their own capture handler and server-side rules.
      if (botao) botao.disabled = false;
    }
    const resTotal=Math.max(0,numero(p.resistencia)+numero(origem.atributos?.resistencia)+numero(racial.atributos?.resistencia));
    const recursoVida=q('#vida-ficha')?.closest('.recurso');if(recursoVida){let info=recursoVida.querySelector('.resistencia-vida-v110');if(!info){info=document.createElement('small');info.className='resistencia-vida-v110';recursoVida.append(info)}info.textContent=`Vida máxima: 15 + (5 × ${resTotal} RES)`+(p.vida_max!==15+5*resTotal?' · confira o SQL V110':'');}
    document.querySelectorAll("#lista-pericias .pericia:not(.cabeca)").forEach(linha => {
      if (linha.dataset.ataqueKaguneV116) return; // Ataque racial nativo, sem bônus/treino de perícia comum.
      const nome = linha.dataset.pericia || linha.children[0]?.textContent.trim();
      const base = Object.prototype.hasOwnProperty.call(p.bonus_pericias || {}, nome) ? numero(p.bonus_pericias[nome]) : numero(origem.pericias?.[nome]);
      const bonus = base + numero(racial.pericias?.[nome]), el = linha.children[2];
      if (el && !el.querySelector("input")) el.textContent = bonus > 0 ? `+${bonus}` : String(bonus);
    });
    for (const recurso of ["vida", "energia", "sanidade"]) {
      const atual = numero(p[`${recurso}_atual`]), max = numero(p[`${recurso}_max`]);
      texto(`#${recurso}-ficha`, `${atual} / ${max}`);
      const barra = q(`#barra-${recurso}`), percentual = `${max > 0 ? Math.max(0, Math.min(100, atual / max * 100)) : 0}%`;
      if (barra) { barra.style.setProperty("--valor", percentual); barra.style.width = percentual; }
      texto(`.controles-treino[data-campo="${recurso}"] .valor-controle`, `${atual} / ${max}`);
    }
    texto(".defesa-pentagrama > strong", p.defesa ?? 10);
    texto('.controles-treino[data-campo="defesa"] .valor-controle', p.defesa ?? 10);
    q(".defesa-pentagrama")?.setAttribute("aria-label", `Defesa: ${p.defesa ?? 10}`);
    texto("#nivel-ficha", p.nivel ?? 0);
    texto("#experiencia-ficha", `${p.experiencia ?? 0} / ${100 + Math.floor(numero(p.nivel) / 5) * 10} XP`);
    texto("#pontos-atributo strong", p.pontos_atributo ?? 0);
    q("#pontos-atributo")?.classList.toggle("esgotado", numero(p.pontos_atributo) <= 0);
  }

  function atualizar(dados) {
    if (!personagem || !dados || (dados.id && dados.id !== personagem.id)) return personagem;
    personagem = { ...personagem, ...dados, id: personagem.id };
    window.dispatchEvent(new CustomEvent("rpg:ficha-atualizada", { detail: { ...personagem } }));
    renderizar();
    return personagem;
  }

  function sincronizar() {
    // Queue reads after successful writes; don't reuse an older in-flight read.
    const consulta = fila.catch(() => {}).then(async () => {
      if (!auth || !personagem) throw Error("A ficha ainda está carregando.");
      const { data, error } = await auth.cliente.from("personagens").select("*").eq("id", personagem.id).eq("rpg", "abismo").maybeSingle();
      if (error) throw error;
      if (!data) throw Error("Não foi possível atualizar esta ficha.");
      return atualizar(data);
    });
    fila = consulta;
    return consulta;
  }

  async function atualizarFoto() {
    if (!auth || !personagem || fotoAtual === personagem.foto_path) return;
    const caminho = personagem.foto_path;
    fotoAtual = caminho;
    if (!caminho) return;
    try {
      const { data, error } = await auth.cliente.storage.from("personagens").createSignedUrl(caminho, 3600);
      if (error) throw error;
      if (!data?.signedUrl || personagem.foto_path !== caminho) return;
      for (const seletor of ["#foto-ficha", "#foto-descricao-mestre", "#foto-descricao-preview"]) {
        const img = q(seletor);
        const arquivoPendente = q('#form-descricao input[name="foto"]')?.files?.length;
        if (img && !(seletor !== "#foto-ficha" && (arquivoPendente || document.body.classList.contains("edicao-direta-mestre")))) img.src = data.signedUrl;
      }
      const vazio = q("#retrato-vazio"); if (vazio) vazio.hidden = true;
    } catch (erro) { fotoAtual = undefined; console.warn("Foto da ficha:", erro.message); }
  }

  function iniciar(dados, acesso) {
    if (!dados?.id || !acesso) return;
    if (personagem?.id === dados.id) return;
    personagem = { ...dados }; auth = acesso;
    renderizar();
    if (canal) auth.cliente.removeChannel?.(canal);
    canal = auth.cliente.channel(`ficha-estado-v90-${dados.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "personagens", filter: `id=eq.${dados.id}` }, payload => {
        if (payload.new?.id === personagem.id) atualizar(payload.new);
      }).subscribe();
  }
  window.addEventListener("rpg:ficha-atualizada", evento => {
    if (!personagem || evento.detail?.id !== personagem.id) return;
    personagem = { ...personagem, ...evento.detail };
    renderizar(); atualizarFoto();
  });
  window.addEventListener("pagehide", () => { if (canal && auth) { auth.cliente.removeChannel?.(canal); canal = null; } });
  window.addEventListener("pageshow", evento => {
    if (evento.persisted && personagem && auth) { const p = personagem, a = auth; personagem = null; iniciar(p, a); sincronizar().catch(console.warn); }
  });

  function criarFantasma() {
    if (q("#fantasma-ficha-v90")) return;
    const niveis = [100, 75, 50, 25, 0], chave = "rpg-transparencia-ficha-abismo";
    let nivel = 75;
    try { const salvo = localStorage.getItem(chave); if (salvo !== null && niveis.includes(Number(salvo))) nivel = Number(salvo); } catch (_) {}
    const botao = document.createElement("button");
    botao.id = "fantasma-ficha-v90"; botao.type = "button";
    botao.innerHTML = '<span aria-hidden="true">👻</span><small aria-hidden="true"></small>';
    const pintar = () => {
      document.body.dataset.transparenciaFicha = String(nivel);
      document.body.style.setProperty("--ficha-opacidade-v90", String(nivel / 100));
      document.body.style.setProperty("--ficha-interno-v90", String(nivel / 100 * .82));
      botao.querySelector("small").textContent = `${nivel}%`;
      const proximo = niveis[(niveis.indexOf(nivel) + 1) % niveis.length];
      botao.title = `Opacidade dos painéis: ${nivel}%. Clique para ${proximo}%.`;
      botao.setAttribute("aria-label", botao.title);
    };
    botao.onclick = () => { nivel = niveis[(niveis.indexOf(nivel) + 1) % niveis.length]; try { localStorage.setItem(chave, String(nivel)); } catch (_) {} pintar(); };
    window.addEventListener("storage", evento => {
      if (evento.key === chave && evento.newValue !== null && niveis.includes(Number(evento.newValue))) { nivel = Number(evento.newValue); pintar(); }
    });
    document.body.appendChild(botao); pintar();
  }
  window.RPG_FICHA_ESTADO = Object.freeze({ iniciar, atualizar, sincronizar, renderizar, get personagem() { return personagem; } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", criarFantasma, { once: true }); else criarFantasma();
})();
