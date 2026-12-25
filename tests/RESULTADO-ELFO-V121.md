# Verificação local · Elfo V121

Data da entrega: 25/12/2026. Base do projeto: `3a90e15c849efa292f1d6265667852f79d2886e6`.

## Resultados

- Suíte geral: **734 testes, 734 aprovados, zero falhas, zero ignorados**.
- Destes, 35 são novos testes do Elfo: 24 de PostgreSQL/integração e 11 de interface/catálogo.
- JavaScript novo verificado com `node --check`; alterações verificadas com `git diff --check`.
- Exportação mecânica mantém catálogo do navegador e catálogo SQL iguais. Instalação executada duas vezes e reaplicada com estado existente em PostgreSQL local.
- Artes: quatro PNGs de 1536×1024, 26 células distintas usadas por cartões e miniaturas. Arquivos originais não foram recortados/reprocessados por código.

## Cobertura nova

Etapas 14/17/17/20, versões evoluídas, instrumento de inventário próprio, autorização do Mestre, remoção do item, bloqueios com explicação, arcos contra Esquiva, flecha garantida sem teste de acerto, três flechas separadas, dano, término de ação, Correntes e fuga acumulativa, restrições da Fada sob Correntes, drenagem com/sem instrumento, preservação dos turnos do Elfo, ausência de cobrança duplicada por refresh, Harmonia sem autoaura, custos de Kagune separados de sangue, zeramento da quarta Kagune, +2d8 mental separado, interferência por alvo, efeitos dos três Cânticos, recarga compartilhada, ações adicionais sem nova rodada/pulso, duelo, NPC controlado pelo Mestre, tentativas idempotentes, parâmetros/turnos obsoletos, terceiros/anônimos, RLS, funções privadas e separação do Marvel.

Interface testada com happy-dom: artes/células, seleção de alvos, instruções de instalação ausente, dependência do instrumento, controles exclusivos do Mestre, confirmação de contato, destinatário aliado, preservação de rascunhos, ausência de reload, repetição de tentativa após falha e rejeição de confirmação após mudança de turno.

## Limites desta verificação

- Banco local via PGlite; não houve execução no Supabase do usuário.
- Não houve publicação, commit remoto ou push no repositório do usuário.
- Não foi possível executar a revisão em Chromium real: o ambiente oferece `/usr/bin/chromium`, mas falta o binário `/usr/lib/chromium/chromium`. Assim, os testes DOM não são apresentados como testes visuais desktop/mobile em navegador real.
- Habilidades narrativas e efeitos personalizados de texto livre continuam conduzidos pelo Mestre, conforme explicado no README. Não há alegação de automação de fatos que o compêndio não define.

## Reproduzir

Na pasta `tests`, com as dependências de desenvolvimento instaladas:

```sh
npm run test:elfos
npm test
```

Antes de publicar, recomenda-se conferir a ficha como Mestre e como jogador no navegador habitual, vincular um instrumento de teste e realizar um confronto de treino.
