(() => {
  'use strict';
  if (document.body.dataset.rpg !== 'abismo' || window.RPG_VONTADE_HUMANA) return;
  const id = new URLSearchParams(location.search).get('id');
  if (!id) return;
  let auth, status = null, erro = '', versao = 0, ocupada = false, dialogo = null, consultaReserva = null;
  const mensagem = texto => { const el = document.querySelector('#mensagem'); if (el) el.textContent = texto; };
  function publicar() {
    renderizar();
    window.dispatchEvent(new CustomEvent('rpg:vontade-humana-atualizada', { detail: status }));
  }
  function aplicar(dados) { status = dados; erro = ''; publicar(); return status; }
  function renderizar() {
    document.querySelectorAll('[data-chave-racial="vontade-humana"] .usar-habilidade').forEach(b => {
      b.textContent = erro ? 'Configuração necessária' : !status ? 'Conferindo recarga…' : status.ativa ? 'Ativa nesta rodada' : status.recarga_restante > 0 ? `Recarga: ${status.recarga_restante} rodada(s)` : 'Rolar Vontade Humana · 1d20';
      b.disabled = ocupada || !status?.possui || !status.disponivel;
      b.setAttribute('aria-pressed', String(status?.ativa === true));
      b.title = erro || '17 ou mais: controle do instinto até o fim da rodada. Uma tentativa a cada 3 rodadas.';
    });
    const raiz = document.querySelector('.progressao-racial-v62');
    let painel = raiz?.querySelector('.vontade-estado-v92');
    if (!status?.possui) { painel?.remove(); return; }
    if (!painel && raiz) {
      painel = document.createElement('section'); painel.className = 'vontade-estado-v92';
      painel.innerHTML = '<div><small>VONTADE HUMANA</small><strong></strong><span></span></div><button type="button">Avançar rodada</button>';
      raiz.appendChild(painel);
    }
    if (!painel) return;
    painel.classList.toggle('ativa', status.ativa === true);
    painel.querySelector('strong').textContent = status.ativa ? 'O humano venceu o instinto' : status.recarga_restante > 0 ? `Recarga: ${status.recarga_restante} rodada(s)` : 'Uma chance de retomar o controle';
    painel.querySelector('span').textContent = `${status.confronto_id||status.grupo_id ? `Rodada ${status.rodada_combate} do confronto` : 'Fora de confronto · rodada conduzida pelo Mestre'} · 1d20 puro · sucesso em 17+`;
    const b = painel.querySelector('button'); b.hidden = !status.pode_avancar; b.disabled = ocupada;
    b.onclick = avancarRodada;
  }
  function erroRPC(e) {
    erro = /v92|function|schema cache/i.test(e?.message || '') ? 'Execute database/GHOUL-VONTADE-HUMANA-V92-EXECUTAR.sql no Supabase antes de usar Vontade Humana.' : e?.message || 'Não foi possível conferir Vontade Humana.';
    status = null; publicar(); mensagem(erro);
  }
  async function atualizarStatus() {
    if (!auth) return null;
    const v = ++versao;
    try {
      const { data, error } = await auth.cliente.rpc('obter_vontade_humana_v92', { personagem_alvo: id });
      if (v !== versao) return status;
      if (error) throw error;
      return aplicar(data);
    } catch (e) { if (v === versao) erroRPC(e); return null; }
  }
  async function avancarRodada() {
    if (ocupada || !status?.pode_avancar) return;
    ocupada = true; renderizar();
    try {
      const { data, error } = await auth.cliente.rpc('avancar_rodada_racial_v92', { personagem_alvo: id });
      if (error) throw error;
      ++versao; aplicar(data);
    } catch (e) { mensagem(e.message); }
    finally { ocupada = false; renderizar(); }
  }
  async function ativar() {
    if (ocupada || dialogo) return;
    if (window.RPG_GHOUL_COMBATE?.aplica()) {
      try { await window.RPG_GHOUL_COMBATE.prepararAcao(); } catch(e) { mensagem(e.message); return; }
    }
    if (ocupada || dialogo) return;
    ocupada = true; renderizar();
    await atualizarStatus();
    if (!status?.disponivel || !status.possui) { ocupada = false; renderizar(); return; }
    const d = document.createElement('dialog'); dialogo = d;
    d.className = 'modal-racial-v86 vontade-modal-v92';
    d.setAttribute('aria-labelledby', 'vontade-titulo-v92');
    d.innerHTML = '<article><header><small>HUMANIDADE CONTRA O INSTINTO</small><h2 id="vontade-titulo-v92">Vontade Humana</h2><button type="button" data-fechar aria-label="Fechar">×</button></header><p>Role <strong>1d20 sem bônus</strong>. Com <strong>17 ou mais</strong>, você não perde Sanidade e pode usar habilidades, itens e defesas até o fim desta rodada.</p><p class="vontade-aviso-v92">A tentativa entra em recarga por 3 rodadas, mesmo se falhar. As perdas por sangue e pelo custo da Kagune já cobradas nesta rodada serão devolvidas se passar. O zeramento por expor quatro Kagunes não é reembolsado.</p><div class="vontade-resultado-v92" role="status" aria-live="polite">A humanidade ainda resiste.</div><footer><button type="button" data-cancelar>Cancelar</button><button type="button" class="principal" data-rolar-vontade>Rolar 1d20</button></footer></article>';
    document.body.appendChild(d);
    let rolando = false, concluido = false;
    const fechar = () => { if (!rolando) d.close(); };
    d.querySelector('[data-fechar]').onclick = fechar;
    d.querySelector('[data-cancelar]').onclick = fechar;
    d.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
    d.addEventListener('close', () => { d.remove(); dialogo = null; ocupada = false; renderizar(); }, { once: true });
    const b = d.querySelector('[data-rolar-vontade]');
    b.onclick = async () => {
      if (rolando) return; if (concluido) return fechar();
      rolando = true; b.disabled = true; b.textContent = 'Rolando…';
      d.querySelectorAll('[data-fechar],[data-cancelar]').forEach(el => el.disabled = true);
      try {
        const { data, error } = await auth.cliente.rpc('ativar_vontade_humana_v92', { personagem_alvo: id });
        if (error) throw error;
        concluido = true; ++versao; aplicar(data);
        const resultado = d.querySelector('.vontade-resultado-v92'); resultado.replaceChildren();
        const dado = document.createElement('strong'); dado.textContent = String(data.dado);
        const texto = document.createElement('span');
        texto.textContent = data.sucesso ? `SUCESSO · controle recuperado nesta rodada${data.restaurado ? ` · +${data.restaurado} Sanidade devolvida` : ''}.` : 'FALHA · o instinto resistiu. Nova tentativa em 3 rodadas.';
        resultado.classList.toggle('sucesso', data.sucesso === true); resultado.append(dado, texto);
        b.textContent = 'Concluir';
        // A rolagem já está gravada: uma falha de leitura não permite rolar de novo.
        try { await window.RPG_FICHA_ESTADO?.sincronizar(); } catch (_) { mensagem('Rolagem salva. Não foi possível atualizar os recursos agora; a recarga permanece registrada.'); }
      } catch (e) {
        concluido = true; b.textContent = 'Fechar';
        d.querySelector('.vontade-resultado-v92').textContent = `${e.message || 'Falha de conexão.'} Confira o histórico antes de tentar novamente.`;
        await atualizarStatus();
      } finally {
        rolando = false; b.disabled = false;
        d.querySelectorAll('[data-fechar],[data-cancelar]').forEach(el => el.disabled = false);
        d.querySelector('[data-cancelar]').textContent = 'Fechar';
      }
    };
    d.showModal();
  }
  window.RPG_VONTADE_HUMANA = { atualizarStatus, ativar, avancarRodada, renderizar,
    get ativa() { return status?.ativa === true; }, get status() { return status; } };
  window.addEventListener('rpg:ficha-atualizada', e => { if (e.detail?.id === id) atualizarStatus(); });
  window.addEventListener('rpg:grupo-atualizado',()=>atualizarStatus());
  window.addEventListener('rpg:confronto-racial-atualizado', atualizarStatus);
  window.addEventListener('rpg:progressao-pronta', renderizar);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizarStatus(); });
  document.addEventListener('DOMContentLoaded', async () => {
    auth = window.RPG_AUTH || await new Promise(resolve => document.addEventListener('rpg:auth-pronto', e => resolve(e.detail), { once: true }));
    await atualizarStatus();
    auth.cliente.channel(`vontade-humana-v92-${id}`).on('postgres_changes', {
      event: '*', schema: 'public', table: 'ghoul_vontade_v92', filter: `personagem_id=eq.${id}`
    }, atualizarStatus).subscribe(estado => {
      if (estado === 'SUBSCRIBED') { clearInterval(consultaReserva); consultaReserva = null; }
      else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(estado) && !consultaReserva) {
        consultaReserva = setInterval(() => { if (!document.hidden && status?.possui) atualizarStatus(); }, 15000);
      }
    });
  });
})();
