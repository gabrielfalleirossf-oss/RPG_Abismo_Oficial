(() => {
  'use strict';
  if (document.body.dataset.rpg !== 'abismo' || window.RPG_GHOUL_COMBATE) return;
  const id = new URLSearchParams(location.search).get('id');
  if (!id || document.body.classList.contains('npc-ficha')) return;
  let auth, personagem = null, confronto = null, ator = null, verificando = null, banco = null, erro = '', ocupado = false;
  const ligada = () => personagem?.estado_racial?.kagune_ativa === true || personagem?.estado_racial?.kagune_ativa === 'true';
  const aviso = texto => { const el = document.querySelector('#mensagem'); if (el) el.textContent = texto; };
  const aplica = (c = confronto, a = ator) => personagem?.raca === 'Ghoul' && c?.ativo === true && c.modo_combate === 'facilitado' && a?.tipo === 'personagem' && a.id === id;
  async function carregarPersonagem() {
    personagem = window.RPG_FICHA_ESTADO?.personagem || window.RPG_RACIAL?.personagem || personagem;
    if (!personagem && auth) {
      const {data,error} = await auth.cliente.from('personagens').select('*').eq('id',id).maybeSingle();
      if (error) throw error; personagem = data;
    }
    return personagem;
  }
  async function conferir() {
    if (verificando) return verificando;
    verificando = (async () => {
      try {
        const {data,error} = await auth.cliente.rpc('obter_ghoul_combate_v96',{personagem_alvo:id});
        if (error && !/function|schema cache|PGRST202/i.test(error.message || error.code || '')) throw Error('Não foi possível conferir o combate: ' + error.message);
        if (error || data?.versao !== 96) throw Error('Atualização necessária: execute GHOUL-COMBATE-FACILITADO-V96-EXECUTAR.sql no Supabase.');
        banco = data; erro = ''; return data;
      } catch (e) { banco = null; erro = e.message; throw e; }
      finally { verificando = null; renderizar(); }
    })();
    return verificando;
  }
  async function prepararAcao(c = confronto,a = ator) {
    await carregarPersonagem();
    if (!aplica(c,a)) return;
    const data = await conferir();
    if (data.confronto_id !== c.id || data.modo !== 'facilitado') throw Error('O confronto mudou. Aguarde a atualização antes de agir.');
  }
  function apresentarTeste(teste) {
    if (!teste) return;
    const el = document.querySelector('#resultado-dados'); if (!el) return;
    el.replaceChildren();
    const titulo = document.createElement('strong'), detalhes = document.createElement('p');
    titulo.textContent = `Vontade ${teste.total} · CD ${teste.dificuldade} · ${teste.sucesso ? 'SUCESSO' : 'FALHA'}`;
    detalhes.textContent = `Dados: ${teste.dados.join(' · ')}. Melhor ${teste.melhor}${teste.bonus ? ' + ' + teste.bonus : ''}.`;
    el.append(titulo,detalhes);
  }
  async function autorizar(tipo,detalhe) {
    await prepararAcao(confronto,ator);
    const {data,error} = await auth.cliente.rpc('autorizar_acao_ghoul_v96',{personagem_alvo:id,tipo,habilidade_alvo:detalhe?.id || null});
    if (error) throw error;
    apresentarTeste(data?.teste);
    if (!data?.aplica) throw Error('O modo do confronto mudou. Aguarde a atualização da ficha.');
    if (!data.permitida) aviso(data.motivo || 'O instinto impediu esta ação.');
    return data.permitida === true;
  }
  async function alternarKagune() {
    if (ocupado) return;
    let gravado = false;
    ocupado = true; renderizar();
    try {
      await prepararAcao(confronto,ator); await carregarPersonagem();
      if (Number(personagem.etapa_raca) >= 3 && !ligada() && !confirm('Expor as quatro Kagunes zerará sua Sanidade. Continuar?')) return;
      const {data,error} = await auth.cliente.rpc('controlar_kagune_facilitado_v96',{personagem_alvo:id});
      if (error) throw error;
      apresentarTeste(data?.teste);
      if (!data?.permitida) { aviso(data?.motivo || 'Não foi possível controlar as Kagunes.'); return; }
      gravado = true;
      await window.RPG_FICHA_ESTADO?.sincronizar();
      if (!window.RPG_FICHA_ESTADO) personagem = null;
      await carregarPersonagem();
      aviso(data.ativa ? `${data.quantidade} Kagune(s) exposta(s).${Number(personagem.etapa_raca)>=3?' Sanidade zerada.':''}` : 'Kagunes recolhidas. Nenhuma Sanidade é devolvida automaticamente.');
    } catch (e) { aviso((gravado ? 'A Kagune foi alterada, mas não foi possível atualizar a ficha: ' : '') + e.message); }
    finally { ocupado = false; renderizar(); }
  }
  function renderizar() {
    let box = document.querySelector('#ghoul-combate-v96');
    if (!aplica()) { box?.remove(); return; }
    const alvo = document.querySelector('#estado-turno-v50'); if (!alvo) return;
    if (!box) {
      box = document.createElement('section'); box.id = 'ghoul-combate-v96';
      box.innerHTML = '<header><small>INSTINTO GHOUL · COMBATE FACILITADO</small><strong></strong></header><p class="ghoul-regras-v96"></p><p class="ghoul-banco-v96" role="status"></p><div class="ghoul-acoes-v96"><button type="button" data-kagune></button><button type="button" data-humana>Vontade Humana · 1d20</button><button type="button" data-salto>Salto de Kagune · Ação/Reação</button><button type="button" data-sem-defesa>Receber golpe sem defesa</button><button type="button" data-rever>Conferir configuração</button></div>';
      alvo.after(box);
      box.querySelector('[data-kagune]').onclick = () => window.RPG_RACIAL?.alternarKagune();
      box.querySelector('[data-humana]').onclick = () => window.RPG_VONTADE_HUMANA?.ativar();
      box.querySelector('[data-salto]').onclick = () => {
        const b = document.querySelector('[data-chave-racial="salto-kagune"] .usar-habilidade');
        if (b) b.click(); else aviso('Aguarde o carregamento da habilidade Salto de Kagune.');
      };
      box.querySelector('[data-sem-defesa]').onclick = () => window.RPG_COMBATE_TURNO?.receberSemDefesa?.();
      box.querySelector('[data-rever]').onclick = () => conferir().catch(e => aviso(e.message));
    }
    const humana = window.RPG_VONTADE_HUMANA?.ativa === true;
    const sanidade = Number(personagem.sanidade_atual) || 0, etapa = Number(personagem.etapa_raca) || 0;
    const lado = confronto.personagem_a_id === id ? 'a' : 'b';
    const liberado = !confronto.pausado && confronto.fase_v60 !== 'votacao';
    const acao = liberado && confronto.fase_turno === 'ataque' && confronto.turno_lado === lado;
    const reacao = liberado && confronto.fase_turno === 'defesa' && confronto.turno_lado !== lado;
    const estado = window.RPG_VONTADE_HUMANA?.status;
    const titulo = humana ? 'Vontade Humana ativa nesta rodada' : sanidade <= 0 ? 'Descontrolado · não pode se defender' : sanidade < 30 ? 'Instinto Canibal · teste de Vontade 15' : 'Instinto sob controle';
    const strong = box.querySelector('strong'); if (strong.textContent !== titulo) strong.textContent = titulo;
    const texto = `${etapa>=3?'Bônus raciais permanentes. Expor as quatro zera Sanidade.':'Bônus raciais enquanto exposta. Kagune exposta: −5 Sanidade no início do turno.'} Regeneração: +2 Vida por rodada, sem ultrapassar o máximo.`;
    if (box.querySelector('.ghoul-regras-v96').textContent !== texto) box.querySelector('.ghoul-regras-v96').textContent = texto;
    const status = erro || (banco ? 'Efeitos e testes conferidos pelo servidor.' : 'Conferindo a integração do combate…');
    if (box.querySelector('.ghoul-banco-v96').textContent !== status) box.querySelector('.ghoul-banco-v96').textContent = status;
    box.classList.toggle('descontrolado',sanidade<=0&&!humana);
    const kagune = box.querySelector('[data-kagune]'), label = ligada() ? 'Recolher Kagune · Ação/Reação' : 'Expor Kagune · Ação/Reação';
    if (kagune.textContent !== label) kagune.textContent = label;
    kagune.disabled = ocupado || !(acao || reacao) || !banco;
    const bHumana = box.querySelector('[data-humana]'); bHumana.hidden = etapa < 2; bHumana.disabled = ocupado || !acao || !banco || !estado?.disponivel;
    const limiteSalto=window.RPG_AJUSTES_HABILIDADES_V104?.estado;
    const bSalto = box.querySelector('[data-salto]'); bSalto.hidden = etapa < 1; bSalto.disabled = ocupado || !(acao||reacao) || !ligada() || !banco || (!humana && (sanidade<=0 || etapa===2)) || limiteSalto?.esgotado===true;
    const requisitoSalto=window.RPG_AJUSTES_HABILIDADES_V104?.requisitoSalto?.()||'';
    const textoSalto=requisitoSalto||(limiteSalto?.esgotado?'Salto esgotado · 2/2 usos':`Salto de Kagune · Ação/Reação${limiteSalto?.confronto?' · '+limiteSalto.restantes+'/2 restantes':''}`);
    bSalto.title=requisitoSalto;
    if(bSalto.textContent!==textoSalto)bSalto.textContent=textoSalto;
    const sem = box.querySelector('[data-sem-defesa]'); sem.hidden = !(reacao && sanidade<=0 && !humana); sem.disabled = ocupado || !banco;
  }
  function atualizar(c,a) {
    const mudou = confronto?.id !== c?.id;
    confronto = c; ator = a;
    personagem = window.RPG_FICHA_ESTADO?.personagem || window.RPG_RACIAL?.personagem || personagem;
    renderizar();
    if (mudou && aplica() && auth) conferir().catch(e => aviso(e.message));
  }
  async function usarSalto(h){try{await prepararAcao();const {data,error}=await auth.cliente.rpc('usar_salto_kagune_v101',{habilidade_alvo:h.id});if(error)throw error;if(!data?.permitida)throw Error(data?.motivo||'O instinto impediu esta reação.');window.RPG_RESULTADO_COMBATE_V101?.apresentar(data);await window.RPG_FICHA_ESTADO?.sincronizar()}catch(e){aviso(e.message)}}
  window.RPG_GHOUL_COMBATE = {aplica,prepararAcao,autorizar,alternarKagune,usarSalto,atualizar,renderizar};
  window.addEventListener('rpg:ficha-atualizada', e => { if (e.detail?.id===id) { personagem={...personagem,...e.detail};renderizar(); } });
  window.addEventListener('rpg:vontade-humana-atualizada',renderizar);
  document.addEventListener('DOMContentLoaded',async () => {
    auth = window.RPG_AUTH || await new Promise(r => document.addEventListener('rpg:auth-pronto',e=>r(e.detail),{once:true}));
    try { await carregarPersonagem(); if (aplica()) await conferir(); renderizar(); } catch(e) { aviso(e.message); }
  });
})();
