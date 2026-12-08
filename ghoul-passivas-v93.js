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
  window.RPG_GHOUL_PASSIVAS = Object.freeze({ obter, ativa, chaves: Object.freeze(Object.keys(definicoes)) });
})();
