# Abismo — confronto entre jogadores V99

## Diagnóstico

Na revisão `ed6c7a5`, as fichas Abismo carregavam o sistema antigo de duelos, mas não o controlador do confronto em grupo. O painel do mestre, por outro caminho, carregava esse controlador. O resultado corresponde ao print: o confronto existe, fica em votação e não oferece voto na ficha do jogador.

O texto “Seu voto foi registrado” era também enganoso na visão do mestre: aparecia simplesmente por não haver NPC sob seu controle, mesmo sem voto algum registrado.

## Correções

- Carregamento direto do controlador e do estilo de grupo nas fichas Abismo de jogador, mestre e no painel de confronto. O carregamento alternativo usa a mesma versão e há proteção contra inicialização duplicada.
- Votação do modo disponível na própria ficha do combatente, sem o mestre votar por ele. O mestre vê os nomes que ainda faltam votar e mantém o desempate quando o servidor o disponibiliza.
- Botões reais de perícia (`.pericia`, com spans) encaminham iniciativa/ação ao motor de grupo; compatibilidade com tabelas antigas preservada. O controlador anterior procurava apenas `tr`.
- Erros de envio de voto ficam visíveis. Nenhum voto é inventado ou gravado automaticamente.
- Fotos dos participantes usam URLs temporárias autorizadas, como as demais fichas, em vez de depender de um bucket público. A foto indisponível mostra `?`.
- Ao encerrar um grupo, o painel é removido. A ficha descobre novos confrontos pelo personagem sem precisar ser recarregada.
- Não altera banco, permissões, custos, bônus raciais ou regras SQL de combate. Não requer SQL novo.

## Instalar

1. Extraia o ZIP.
2. Copie seu conteúdo para a raiz do repositório local no GitHub Desktop. Aceite **substituir** os arquivos existentes, mantendo as pastas. Não coloque tudo dentro de uma pasta extra chamada como o ZIP.
3. Faça commit e Push origin. Sugestão: `Corrige votação e início do confronto entre jogadores`.
4. Aguarde a implantação bem-sucedida na Cloudflare.
5. Tanto mestre quanto jogadores devem atualizar suas páginas com Ctrl+Shift+R uma vez, para carregar o novo código.

O confronto que já está ativo deve aparecer nas fichas atualizadas. Não é necessário encerrar ou recriar apenas por causa desta correção. Cada jogador abre a ficha do personagem correto e vota em Facilitado ou Original. Depois da votação/desempate, cada combatente rola sua Iniciativa na ficha. Se as duas fichas pertencem à mesma conta de teste, abra cada uma separadamente para registrar o voto de cada personagem.

Se continuar parado, envie a mensagem exibida no painel ou um print do Console do navegador. O pacote corrige o frontend verificado; não houve acesso nem alteração no seu banco de produção.

## Arquivos substituídos

- `confronto-grupo-v71.js`
- `confronto-grupo-v71.css`
- `confronto-reformulado-v61.js`
- `rpg/jogadores/ficha/index.html`
- `rpg/mestre/ficha/index.html`
- `rpg/mestre/confronto/index.html`

Os nomes históricos V71/V61 são mantidos para preservar referências; a versão de cache do controlador é `?v=99`. As integrações Uchiha V98 dos HTMLs foram conservadas.

## Testes

230 testes automatizados passaram localmente. Os nove testes V99 usam duas janelas simuladas de jogador e uma de mestre, com resposta de API simulada: carregamento nos HTMLs reais, votos individuais, avanço para iniciativa, clique nos botões reais de perícia, desempate, mensagem de espera do mestre, erro no voto, foto privada, troca de grupo, ausência de grupo e inicialização duplicada.

Os demais testes incluem as migrações raciais em PostgreSQL embarcado e regressões de fichas/habilidades/Ghoul/Uchiha. Isso não equivale a um teste no banco de produção. Dentro de `tests`, use `npm install` e `npm test` em ambiente de desenvolvimento.
