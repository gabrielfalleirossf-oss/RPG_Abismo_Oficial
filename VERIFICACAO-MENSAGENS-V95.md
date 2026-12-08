# Verificação local — V95

Base do código: GitHub main `72e3837`.

## Resultado

**136 testes aprovados:** 18 novos testes de mensagens/painel e 118 testes anteriores, incluindo integração PostgreSQL com PGlite.

Os novos testes executam o JavaScript real do painel e da interface em Happy DOM com cliente Supabase simulado. Cobrem:

- Inicialização em ordens diferentes, guia única, formulário movido sem duplicação e retirada do quadro lateral.
- Oito mini fichas carregadas no Escudo; regras CSS de quatro/três/duas/uma coluna com escopo apenas Abismo.
- Contagem de mensagens recebidas, exclusão de mensagens próprias, deduplicação e isolamento por campanha/RPG.
- Filtros, aba oculta, documento em segundo plano e biblioteca aberta.
- Preservação de rascunhos/destinatários, envio sem recarga, bloqueio de envio duplo e erros de envio.
- Recibos pessoais por usuário/campanha, sincronização entre guias do navegador e armazenamento indisponível.
- Leitura do mestre sem modificar o recibo dos jogadores; falha de confirmação com aviso e nova tentativa.
- `99+` com contagem acessível, UPDATE de leitura, textos escapados e INSERT recebido durante uma consulta.
- Limpeza de canal e restauração após BFCache; painel Marvel com organização anterior.
- URLs dos módulos principais atualizadas para evitar cache antigo.

Também verificados: sintaxe JavaScript e `git diff --check`.

## Limites da verificação

Não houve captura visual em navegador completo, acesso ao Supabase real nem publicação no Cloudflare. Happy DOM valida estrutura e comportamento; os pontos de quebra do layout foram verificados nas regras CSS, não por medição visual de pixels. A confirmação em produção está descrita no checklist do LEIA-ME.

## Repetir os testes

Na pasta `tests`, instale as dependências de desenvolvimento e execute:

```sh
npm install
npm test
```

Para executar apenas os testes novos:

```sh
npm run test:mensagens
```
