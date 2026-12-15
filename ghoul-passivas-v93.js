(() => {
  'use strict';
  if (window.RPG_GHOUL_PASSIVAS || document.body.dataset.rpg !== 'abismo') return;
  const definicoes = Object.freeze({
    'dieta-humanos': { nome: 'Dieta de Humanos', condicao: 'Sempre ativa', teste: () => true },
    'fome-descontrolada': { nome: 'Fome Descontrolada', condicao: 'Presenciando sangue, condição marcada pelo Mestre · −5 Sanidade por turno', teste: (p, humana) => p.presenciando_sangue_v103 === true && !humana },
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
  const descricaoFome = 'Quando o Ghoul presencia sangue, perde 5 de Sanidade por turno. Esta passiva não concede bônus. O Mestre marca e encerra a presença de sangue. A perda é separada do custo da Kagune: se ambas as condições estiverem ativas, perde 10 de Sanidade por turno. Vontade Humana bem-sucedida impede as perdas nesta rodada.';
  const descricaoKagune = 'Expõe ou recolhe as Kagunes. Nas etapas de Uma a Três Kagunes, a exposição ativa os bônus da etapa e custa 5 de Sanidade no início do turno, independentemente da presença de sangue. Com Quatro Kagunes, os bônus são permanentes: evoluir preserva a Sanidade e expor as quatro é que a zera. Recolher não devolve Sanidade automaticamente. Este custo pertence à Kagune, não à passiva Fome Descontrolada.';
  const descricaoVontade = 'Ative e role 1d20, sem bônus. Com 17 ou mais, não perde Sanidade e pode usar magias, feitiços, técnicas, itens e defesas nesta rodada, mesmo sob o instinto Ghoul. Devolve as perdas por sangue e pelo custo da Kagune já cobradas nesta rodada, até o total efetivamente perdido. Sucesso ou falha: uma tentativa a cada 3 rodadas. Não anula nem reembolsa o zeramento de Sanidade por expor as quatro Kagunes.';
  function normalizar(h, p) {
    if(p?.raca !== 'Ghoul' || h?.origem_habilidade !== 'racial' || h.raca_origem !== 'Ghoul') return h;
    if(h.chave_racial === 'fome-descontrolada') return {...h, descricao:descricaoFome, duracao:'Enquanto presenciar sangue', tipo_uso:'passiva', passiva:true};
    if(h.chave_racial === 'controle-kagune') return {...h, descricao:descricaoKagune};
    if(h.chave_racial === 'vontade-humana') return {...h, descricao:descricaoVontade};
    if(h.chave_racial === 'salto-kagune') return {...h,recarga:'2 usos por confronto',descricao:'Utiliza as Kagunes expostas para saltar como ação ou reação. Como reação no combate facilitado, evita o golpe recebido sem rolagem de defesa. Pode usar somente duas vezes por confronto, somando ações e reações; depois fica bloqueado até outro confronto. Respeita as restrições de Sanidade e Vontade Humana; o Mestre define o alcance do deslocamento.'};
    return h;
  }
  function controleSangue(p, auth) {
    const card=document.querySelector('.cartao-habilidade[data-chave-racial="fome-descontrolada"]');
    if(!card || p?.raca !== 'Ghoul') return;
    let controle=card.querySelector('.controle-sangue-v103');
    if(!controle){controle=document.createElement('div');controle.className='controle-sangue-v103';controle.innerHTML='<small role="status"></small>';card.querySelector('.acoes-recurso-jogador')?.after(controle)}
    const ativo=p.presenciando_sangue_v103===true, mestre=auth?.perfil==='mestre'||window.RPG_AJUSTES_HABILIDADES_V104?.estado?.mestre===true, botao=card.querySelector('.usar-habilidade');
    if(!botao)return;
    controle.querySelector('small').textContent=ativo?'Presenciando sangue · −5 Sanidade por turno':'Sem sangue presenciado · esta passiva não desconta Sanidade';
    botao.hidden=false;botao.toggleAttribute('data-sangue-ghoul-v103',mestre);botao.disabled=!mestre||botao.getAttribute('aria-busy')==='true';botao.textContent=mestre?(ativo?'Encerrar presença de sangue':'Marcar presença de sangue'):(ativo?'Fome ativa · condição do Mestre':'Fome inativa · condição do Mestre');botao.setAttribute('aria-pressed',String(ativo));
    if(!mestre){botao.onclick=null;return}
    botao.onclick=async()=>{
      if(botao.disabled)return;botao.disabled=true;botao.setAttribute('aria-busy','true');
      try{
        const {data,error}=await auth.cliente.rpc('definir_presenca_sangue_v103',{personagem_alvo:p.id,presenciando:!ativo});
        if(error)throw error;if(!data||data.id!==p.id)throw Error('O banco não confirmou a condição.');
        if(window.RPG_FICHA_ESTADO)window.RPG_FICHA_ESTADO.atualizar(data);
        else window.dispatchEvent(new CustomEvent('rpg:ficha-atualizada',{detail:data}));
        const msg=document.querySelector('#mensagem');if(msg)msg.textContent=!ativo?'Presença de sangue marcada. O desconto começa no próximo turno, sem cobrança extra agora.':'Presença de sangue encerrada. Os pontos já perdidos não são devolvidos.';
      }catch(e){const msg=document.querySelector('#mensagem');if(msg)msg.textContent=/function|schema cache|v103/i.test(e.message||'')?'Execute o SQL GHOUL-FOME-SANGUE-V103 no Supabase antes de usar esta condição.':e.message||'Não foi possível marcar o sangue.'}
      finally{botao.disabled=false;botao.removeAttribute('aria-busy')}
    };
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
  window.RPG_GHOUL_PASSIVAS = Object.freeze({ obter, ativa, normalizar, controleSangue, conferirBanco, chaves: Object.freeze(Object.keys(definicoes)) });
})();
