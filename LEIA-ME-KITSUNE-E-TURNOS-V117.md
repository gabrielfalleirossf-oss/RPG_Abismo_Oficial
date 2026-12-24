# Abismo e Marvel — Kitsune e Pular turno V117

## Como instalar

Este pacote reúne a correção da Kagune V116 e os ajustes V117. Foi preparado sobre o commit `b84731a` (base Kitsune V113) do repositório RPG_Abismo_Oficial. Não foi publicado nem executado no banco de produção.

1. Faça backup do banco e dos arquivos do site.
2. No Supabase, execute **todo** `database/INSTALAR-KITSUNE-E-TURNOS-V117.sql`, sem selecionar trechos. É o instalador consolidado: inclui o SQL corrigido da Kagune V115, Pular Turno e Kitsune V117. Não precisa executar separadamente os outros SQLs deste pacote. Requer a base V113 já instalada.
3. Copie os arquivos do ZIP para a raiz do site, preservando as pastas, inclusive os arquivos index.html, os novos scripts/CSS e as imagens. Publique a atualização.
4. Reabra as fichas. Os carregadores alterados têm versões de cache atualizadas.

Se aparecer incompatibilidade de catálogo ou de função, pare e envie o erro completo. Não remova RLS, triggers ou validações para prosseguir. Cada etapa SQL é transacional; uma etapa incompatível é cancelada sem remover as proteções existentes. Não há reset de ficha ou encerramento dos confrontos nesta instalação.

## Poder e ataques da Kitsune

**Poder = Força + Agilidade + Resistência + Presença + Aptidão Mágica**, usando os totais exibidos na ficha, incluindo origem e raça. Não é a quantidade de caudas, nível, XP nem somente Aptidão. NPCs usam os cinco atributos definidos pelo Mestre. O poder não recebe o limite de cinco dados dos testes.

O jogador escolhe o inimigo e confirma antes de gastar caudas. Funciona contra personagens e NPCs/monstros do mesmo confronto.

| Comparação | Acerto | Paralisia da Tempestade no acerto |
| --- | --- | --- |
| Poder do inimigo igual ou menor | Automático, sem teste de ataque ou defesa | Perde a próxima ação e não pode reagir até passar essa ação |
| Poder do inimigo maior | Teste de Aptidão Mágica; inimigo escolhe Esquiva ou Bloqueio | Perde somente a próxima ação; pode reagir |

- **Raposas Flamejantes:** 1 cauda saudável; dano 2d4 + Aptidão Mágica total; sem paralisia.
- **Raposa da Tempestade Flamejante:** 2 caudas saudáveis; dano 4d8 + Aptidão Mágica total; recarga de quatro rodadas.
- Contra poder maior, o teste de Aptidão mantém a convenção existente do jogo: maior resultado de até cinco d20 conforme o atributo. O dano é calculado separadamente e não usa Força.
- Defesa bem-sucedida evita o dano e a paralisia; não devolve o custo do ataque.
- Os ataques são mágicos: Corpo de Névoa/Enxame não ganham a esquiva física contra eles. Proteções já existentes, como a imortalidade do Jardim, continuam respeitadas.
- Custos, dano, defesa, paralisia, recarga e avanço da ação são tratados no servidor. Cancelar a seleção não cobra nada. Repetir uma requisição não duplica dano nem custo.
- Cada habilidade conserva sua imagem própria. As habilidades evoluídas continuam substituindo as anteriores.

## Pular turno

- Botão na aba de combate das fichas de jogador, Mestre e NPC/monstro, em **Abismo e Marvel**, confrontos **em grupo e duelos**, modos **facilitado e original**.
- Só passa a ação do combatente controlado e na vez correta. Não rola dados, não cria um ataque e não gasta mana/caudas por si só.
- Votação, iniciativa, pausa, defesa pendente e uma solicitação de Manifestação aguardando resposta bloqueiam o botão com uma explicação.
- Mantém as regras existentes de rodada e ações bônus. Efeitos normais de início de turno continuam sendo processados pelo motor.
- Quando a ação está paralisada, o botão permite abrir mão dela e remove a paralisia dessa ação. Reações bloqueadas terminam ao passar essa ação.
- Se houver um golpe contra quem não pode reagir, aparece um controle separado para resolvê-lo sem rolagem de defesa. Não é uma esquiva nem anula dano.
- Sem recarregar a página, trocar a aba ou apagar textos não salvos. O servidor também rejeita cliques repetidos, marcas de turno antigas e tentativas de controlar outra ficha.

## Ilusões e outras regras

Raposa Traiçoeira e Mundo da Mentira continuam narrativas: o jogador decide a ilusão e o Mestre conduz os efeitos. Não foram inventadas penalidades, durações ou testes de resistência. O encerramento fica com o botão **Pular turno**, sem prever o resultado da ilusão.

As curas já definidas continuam limitadas aos aliados do confronto e passam a ação após resolver. Raposa Espiritual conserva o fluxo V113: ativar passa a vez; na próxima vez o jogador pode sair da forma e jogar ou continuar recuperando caudas e passar. Manifestação conserva a doação consentida e os testes contra inimigos; o Mestre mantém seu controle de quantidade.

Este ajuste não inventa automações para os efeitos que o compêndio deixa sob condução do Mestre: vínculos/destinos do Hiraishin, ilusões, golpes narrados nas caudas e confirmação dos aliados vinculados/efeitos coletivos do Jardim continuam com essa condução.

## Kagune e preservação das outras raças

O Ataque de Kagune permanece na tabela de Perícias e no card ilustrado por estágio: acerto 1d20 puro, defesa do alvo e dano 1d6 + Força total. A Mordida continua com d7; o Salto de Kagune mantém o limite de dois usos por confronto. Os cinco atributos não são regravados com bônus raciais.

## Testes

Rodar em `tests/`: `npm install --ignore-scripts` e `npm test`. Para os novos testes: `npm run test:v117`.

O log da execução entregue está em `tests/resultado-v117.txt`. Foram testados PostgreSQL via PGlite e interfaces em Happy DOM, incluindo fichas de jogador/Mestre, NPCs, grupo/duelo, original/facilitado, poderes menor/igual/maior, atributos de todas as raças/etapas com diferentes origens, paralisia parcial/completa, custos, recarga, erros, permissões, reinstalação e regressão das outras raças.

São testes locais. Não houve teste com contas reais em produção nem garantia de que o banco remoto possui exatamente o mesmo esquema: por isso o instalador confere os pontos de integração e interrompe diante de incompatibilidade.
