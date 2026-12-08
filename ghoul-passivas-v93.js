(() => {
  'use strict';
  if (window.RPG_GHOUL_PASSIVAS || document.body.dataset.rpg !== 'abismo') return;
  const definicoes = Object.freeze({
    'dieta-humanos': { nome: 'Dieta de Humanos', condicao: 'Sempre ativa', teste: () => true },
    'fome-descontrolada': { nome: 'Fome Descontrolada', condicao: 'Kagune exposta, sem proteção de Vontade Humana', teste: (p, humana) => Number(p.etapa_raca || 0) < 3 && exposta(p) && !humana },
    'regeneracao-natural': { nome: 'Regeneração Natural', condicao: 'Sempre ativa · +2 Vida por rodada', teste: () => true },
    'instinto-canibal': { nome: 'Instinto Canibal', condicao: 'Sanidade entre 1 e 29, sem Vontade Humana', teste: (p, humana) => Number(p.sanidade_atual) > 0 && Number(p.sanidade_atual) < 30 && !humana },
    'descontrolado': { nome: 'Descontrolado', condicao: 'Sanidade zerada, sem Vontade Humana', teste: (p, humana) => Number(p.sanidade_atual) <= 0 && !humana },
    'fera-enjaulada': { nome: 'Fera Enjaulada', condicao: 'Três Kagunes expostas, sem Vontade Humana', teste: (p, humana) => Number(p.etapa_raca) === 2 && exposta(p) && !humana },
    'predador-completo': { nome: 'Predador Completo', condicao: 'Forma de Quatro Kagunes · bônus permanentes', teste: p => Number(p.etapa_raca) >= 3 }
  });
  function exposta(p) { return p?.estado_racial?.kagune_ativa === true || p?.estado_racial?.kagune_ativa === 'true'; }
  function obter(h) { return h?.origem_habilidade === 'racial' && h?.raca_origem === 'Ghoul' ? definicoes[h.chave_racial] || null : null; }
  function ativa(h, p) {
    const d = obter(h);
    if (!d || p?.raca !== 'Ghoul') return false;
    return d.teste(p, Number(p.etapa_raca) >= 2 && window.RPG_VONTADE_HUMANA?.ativa === true);
  }
  let versaoConferencia=0;
  async function conferirBanco(p,habilidades,auth){
    const v=++versaoConferencia,painel=document.querySelector('#painel-habilidades');if(!painel)return;
    let aviso=painel.querySelector('.ghoul-banco-v94');
    let resumo=painel.querySelector('.ghoul-resumo-v94');
    if(p?.raca!=='Ghoul'){aviso?.remove();resumo?.remove();return true}
    const minimas=Number(p.etapa_raca)>=2?6:5;
    const passivas=habilidades.filter(h=>obter(h)&&h.passiva===true&&h.tipo_uso==='passiva');
    if(!resumo){resumo=document.createElement('small');resumo.className='ghoul-resumo-v94';painel.querySelector('.painel-recurso-topo > div')?.append(resumo)}
    resumo.textContent=`V94 · ${passivas.length}/${minimas} passivas raciais · conferindo banco…`;
    let pronta=false,motivo='';
    try{
      const {data,error}=await auth.cliente.rpc('obter_configuracao_ghoul_v94',{personagem_alvo:p.id});
      if(v!==versaoConferencia||!painel.isConnected)return false;
      if(error)throw error;
      const salto=habilidades.find(h=>h.chave_racial==='salto-kagune');
      pronta=data?.versao===94&&data.ok===true&&passivas.length===minimas&&(Number(p.etapa_raca)<1||salto?.tipo_uso==='acao_reacao');
      if(!pronta)motivo='Os registros de habilidades ainda estão em uma versão anterior.';
    }catch(e){motivo=/function|schema cache|v94/i.test(e.message||'')?'O SQL V94 ainda não está disponível neste banco.':`Não foi possível conferir o banco: ${e.message||'falha de conexão'}`}
    if(v!==versaoConferencia||!painel.isConnected)return false;
    painel.dataset.versaoGhoul='94';
    if(pronta){resumo.textContent=`V94 · ${passivas.length}/${minimas} passivas raciais · banco conferido`;aviso?.remove();return true}
    resumo.textContent=`V94 · ${passivas.length}/${minimas} passivas raciais · conferir SQL`;
    if(!aviso){aviso=document.createElement('aside');aviso.className='ghoul-banco-v94';aviso.setAttribute('role','status');aviso.innerHTML='<strong>V94 · atualização do banco pendente</strong><p></p><code>database/GHOUL-CORRECAO-COMPLETA-V94-EXECUTAR.sql</code><p>Copiar arquivos no GitHub não executa o SQL no Supabase. Depois de executar o arquivo inteiro, clique abaixo.</p><button type="button">Conferir novamente</button>';painel.querySelector('.painel-recurso-topo')?.after(aviso)}
    aviso.querySelector('p').textContent=motivo+' Execute no SQL Editor do Supabase:';
    aviso.querySelector('button').onclick=()=>window.dispatchEvent(new CustomEvent('rpg:habilidade-adicionada',{detail:{personagem_id:p.id}}));
    return false;
  }
  window.RPG_GHOUL_PASSIVAS = Object.freeze({ obter, ativa, conferirBanco, chaves: Object.freeze(Object.keys(definicoes)) });
})();
