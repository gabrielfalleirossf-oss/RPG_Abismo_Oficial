# Verificação da atualização Ghoul V92

Base: `91babe653a9ef91ef379976567cbc3f8e92ae3d0` — Logo abismo.

82 testes automatizados passaram, sem falhas. Verificações executadas:

- HTML/JavaScript reais das fichas de jogador e Mestre em Happy DOM 21.0.4.
- SQL racial V87 e validação de rolagens V42, seguidos da migração V92, em
  PostgreSQL local via PGlite 0.6.2. Migração executada novamente para verificar
  repetibilidade e preservação dos registros.
- D20 sem modificador: limite 16/17, sucesso/falha, histórico e autorização.
- Recarga de três rodadas, proteção temporária, reembolso de 5 ou do saldo real,
  perda de Sanidade impedida no servidor e término no fim da rodada.
- Sanidade zero, forma permanente, personagens de outras raças e etapas inferiores.
- Contagem de rodadas, ataques extras, instalação durante turno legado,
  avanço manual no modo original e na campanha Testes.
- RLS de leitura da recarga para dono/Mestre, ausência de escrita direta,
  bloqueio de anônimos/terceiros e tratamento de dados nulos.
- Realtime do efeito, cancelamento, falhas de conexão, cliques duplicados,
  preservação da aba, rascunhos, última rolagem e elementos existentes da ficha.
- Regressão: fundos de seis raças, quatro artes de Expor Kagune, miniaturas,
  fantasminha, favicon, reset de recursos, edição e sessão Uchiha.
- Sintaxe JavaScript (`node --check`) e `git diff --check` sem erros.
- As duas artes finais foram inspecionadas e têm 2172 × 724 pixels, WebP.

Esses testes não acessam sua conta. O site público e o banco real não foram
alterados. Ainda é necessário executar o SQL V92, publicar os arquivos e conferir
a aparência no navegador. Não foi realizado teste visual em navegador real neste
ambiente; Happy DOM testa interações e estrutura, não a renderização de pixels.
