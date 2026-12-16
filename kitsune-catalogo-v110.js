/* Compêndio: páginas 21–26. Reserva de Manifestação: 100, decisão do Mestre. */
(() => { 'use strict'; window.RPG_KITSUNE_CATALOGO_V110=Object.freeze({
 "natureza-espiritual": {
  "chave": "natureza-espiritual",
  "nome": "Natureza Espiritual",
  "min": 0,
  "uso": "passiva",
  "pm": 0,
  "caudas": 0,
  "duracao": "Enquanto Espírito Menor",
  "recarga": "Automática",
  "descricao": "Ao chegar a 0 de Vida, o corpo desaparece e assume Espírito Menor. Não pode atacar, defender nem usar habilidades comuns; imune a ataques físicos e vulnerável a magia, maldições e ataques espirituais. Pequenas barreiras e percepção espiritual são conduzidas pelo Mestre."
 },
 "remanifestacao": {
  "chave": "remanifestacao",
  "nome": "Remanifestação",
  "min": 0,
  "uso": "acao",
  "pm": 0,
  "caudas": 0,
  "duracao": "Até acumular 100",
  "recarga": "Reserva de Manifestação",
  "descricao": "Como Espírito Menor, acumule 100 de Energia na Reserva de Manifestação. Aliados escolhem quanto cedem. Contra inimigo, dispute Aptidão Mágica contra Vontade; vencendo, absorve 1d10. O Mestre confirma a disputa. Ao completar a reserva, retorna com uma cauda, 20% da Vida máxima e 0 de Energia Mágica."
 },
 "raposa-espiritual": {
  "chave": "raposa-espiritual",
  "nome": "Raposa Espiritual",
  "min": 0,
  "uso": "acao",
  "pm": 0,
  "caudas": 0,
  "duracao": "Até encerrar a forma",
  "recarga": "Uma cauda por rodada",
  "descricao": "Assume uma pequena raposa espiritual semitransparente para recuperar uma cauda por rodada. Não pode mover-se, atacar, defender ou usar outras habilidades nesta forma e recebe dano dobrado. Caudas feridas só se recuperam nesta forma durante um descanso completo."
 },
 "extincao-caudas": {
  "chave": "extincao-caudas",
  "nome": "Extinção das Caudas",
  "min": 0,
  "uso": "passiva",
  "pm": 0,
  "caudas": 0,
  "duracao": "Sem caudas",
  "recarga": "Automática",
  "descricao": "Quando fica sem caudas, entra imediatamente em Espírito Menor."
 },
 "nucleo-espiritual": {
  "chave": "nucleo-espiritual",
  "nome": "Núcleo Espiritual",
  "min": 0,
  "uso": "passiva",
  "pm": 0,
  "caudas": 0,
  "duracao": "Permanente",
  "recarga": "Condicional",
  "descricao": "As caudas são extensões físicas da alma. Ataques direcionados a elas recebem -5 no resultado, causam o dobro do dano final e são considerados espirituais. O Mestre confirma a direção e aplicação do golpe."
 },
 "ferimento-espiritual": {
  "chave": "ferimento-espiritual",
  "nome": "Ferimento Espiritual",
  "min": 0,
  "uso": "passiva",
  "pm": 0,
  "caudas": 0,
  "duracao": "Até descanso completo",
  "recarga": "Condicional",
  "descricao": "Um único ataque dirigido a uma cauda que retire pelo menos 30% da Vida máxima a deixa ferida: ela não pode ser sacrificada nem alimentar habilidades. Recupera-se assumindo Raposa Espiritual durante descanso completo. O Mestre marca a lesão e confirma o descanso."
 },
 "raposas-flamejantes": {
  "chave": "raposas-flamejantes",
  "nome": "Raposas Flamejantes",
  "min": 0,
  "uso": "acao",
  "pm": 0,
  "caudas": 1,
  "duracao": "Instantânea",
  "recarga": "Sem recarga",
  "descricao": "Sacrifica uma cauda para manifestar uma raposa de chamas que explode ao tocar o inimigo, causando 2d4 + Aptidão Mágica. Alvo, acerto e aplicação do dano são conduzidos pelo Mestre."
 },
 "hiraishin": {
  "chave": "hiraishin",
  "nome": "Hiraishin",
  "min": 0,
  "uso": "acao",
  "pm": 10,
  "caudas": 0,
  "duracao": "Instantânea",
  "recarga": "4 rodadas",
  "descricao": "Com permissão consciente, marca uma criatura de espírito compatível e teleporta-se até ela por 10 de Energia Mágica. Recarga de quatro rodadas. O Mestre confirma o vínculo, o destino e as exceções narrativas.",
  "rodadas": 4
 },
 "raposa-traicoeira": {
  "chave": "raposa-traicoeira",
  "nome": "Raposa Traiçoeira",
  "min": 1,
  "uso": "acao",
  "pm": 0,
  "caudas": 1,
  "duracao": "Conduzida pelo Mestre",
  "recarga": "Sem recarga",
  "descricao": "Sacrifica uma cauda para criar uma ilusão que afeta visão e audição do inimigo. Alvo, resistência e duração são conduzidos pelo Mestre."
 },
 "protecao-raposa": {
  "chave": "protecao-raposa",
  "nome": "Proteção da Raposa",
  "min": 1,
  "uso": "acao",
  "pm": 0,
  "caudas": 3,
  "duracao": "Instantânea",
  "recarga": "1 uso por confronto",
  "descricao": "Sacrifica três caudas para curar 50% da Vida máxima de um aliado ou de si própria, sem ultrapassar o máximo. Uma vez por confronto.",
  "limite": 1
 },
 "tempestade-flamejante": {
  "chave": "tempestade-flamejante",
  "nome": "Raposa da Tempestade Flamejante",
  "min": 2,
  "uso": "acao",
  "pm": 0,
  "caudas": 2,
  "duracao": "Dano e paralisia de 1 turno",
  "recarga": "4 rodadas",
  "descricao": "Sacrifica duas caudas para manifestar uma grande raposa de chamas azuis e raios. Causa 4d8 + Aptidão Mágica e paralisa por um turno. Uma vez a cada quatro rodadas. O Mestre resolve acerto, dano e paralisia.",
  "rodadas": 4
 },
 "hiraishin-iryo": {
  "chave": "hiraishin-iryo",
  "nome": "Hiraishin Iryo",
  "min": 2,
  "uso": "acao",
  "pm": 15,
  "caudas": 0,
  "duracao": "Instantânea",
  "recarga": "4 rodadas",
  "descricao": "Com permissão consciente, marca espíritos compatíveis. Por 15 de Energia Mágica, teleporta-se ao marcado. Alternativamente, sacrifica duas caudas e transfere até 30 da própria Vida ao marcado. Recarga de quatro rodadas.",
  "rodadas": 4
 },
 "mundo-mentira": {
  "chave": "mundo-mentira",
  "nome": "Mundo da Mentira",
  "min": 2,
  "uso": "acao",
  "pm": 0,
  "caudas": 3,
  "duracao": "Conduzida pelo Mestre",
  "recarga": "Sem recarga",
  "descricao": "Sacrifica três caudas para criar até três ilusões que enganam a própria realidade. Pode usar Hiraishin Iryo nas ilusões. O Mestre confirma as ilusões e conduz seus efeitos."
 },
 "blindagem-nove-caudas": {
  "chave": "blindagem-nove-caudas",
  "nome": "Blindagem da Raposa de Nove Caudas",
  "min": 2,
  "uso": "acao",
  "pm": 0,
  "caudas": 3,
  "duracao": "Instantânea",
  "recarga": "1 uso por confronto",
  "descricao": "Sacrifica três caudas para curar 75% da Vida máxima de um aliado ou de si própria, sem ultrapassar o máximo. Uma vez por confronto.",
  "limite": 1
 },
 "jardim-almas": {
  "chave": "jardim-almas",
  "nome": "Jardim das Almas Renascidas",
  "min": 3,
  "uso": "acao",
  "pm": 0,
  "caudas": 9,
  "duracao": "3 rodadas",
  "recarga": "3 sessões",
  "descricao": "Sacrifica nove caudas. Por três rodadas, assume uma enorme raposa imortal, imóvel e sem outras ações. Aliados marcados pelo Hiraishin Iryo retornam à vida ou recuperam toda a Vida e recebem +15% de dano. O Mestre confirma os vínculos e conduz o efeito coletivo. Depois, permanece Espírito Menor no restante da sessão e por toda a seguinte."
 }
}); })();
