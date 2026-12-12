# Abismo — animação e votação do confronto V100

## Fluxo da ficha

1. Ao receber um novo confronto, a ficha exibe a animação das espadas já usada no Abismo, com “COMBATE INICIADO”.
2. Somente após terminar a animação, abre a janela de votação sobre a ficha, com as opções Facilitado e Original.
3. Ao votar, a opção fica marcada e a janela informa que está aguardando os demais. Nenhum voto é enviado automaticamente.
4. Quando o servidor conclui a votação/desempate, a janela fecha. A ficha fica com um aviso compacto de iniciativa/turno, sem o painel de equipes na coluna de combate.

O painel completo de Aliados/Inimigos e histórico continua somente na página dedicada do mestre (`rpg/mestre/confronto/`). Na ficha do personagem, mesmo quando a conta também é mestre, a interface usa o participante daquela ficha e respeita o campo `controlavel` recebido do servidor. Não altera permissões no banco nem permite votos de terceiros.

A animação acontece uma vez por confronto/personagem na sessão da aba. Atualizações de estado não a reiniciam nem recriam a janela continuamente. Um novo confronto tem sua própria entrada. Se o confronto for encerrado durante a animação, a votação antiga não será aberta depois. Com preferência do sistema por movimento reduzido, a entrada é abreviada.

## Instalar

**Não requer SQL. Não precisa mexer no Supabase.**

1. Extraia o ZIP e copie seu conteúdo para a raiz do repositório local, aceitando substituir os arquivos existentes e mantendo as pastas.
2. Faça commit e Push origin. Sugestão: `Restaura animação e votação em janela no confronto`.
3. Aguarde a implantação bem-sucedida na Cloudflare.
4. Mestre e jogadores devem atualizar as páginas uma vez com Ctrl+Shift+R.

O confronto que já está ativo pode ser usado para conferir a nova entrada. Não é necessário encerrá-lo ou recriá-lo só para instalar esta correção. Se a janela estiver aguardando votos, cada combatente precisa votar pela ficha correta; o mestre mantém a opção de desempate na sua tela quando aplicável.

## Arquivos

- `confronto-grupo-v71.js` e `.css`: nomes históricos preservados, versão de cache `100`.
- `confronto-reformulado-v61.js`: carregamento alternativo atualizado para a mesma versão.
- `rpg/jogadores/ficha/index.html`, `rpg/mestre/ficha/index.html`, `rpg/mestre/confronto/index.html`: carregamento direto da V100 e do estilo da animação original.
- `confronto-v9.css` e `assets/confronto/espada-abismo-v36.png`: recursos originais da animação, incluídos sem alterações para garantir o carregamento.
- Testes de grupo atualizados em `tests/confronto-grupo-v99.ui.test.mjs` (o nome histórico do arquivo foi mantido).

Preserva as integrações raciais, artes Uchiha e correções de iniciativa da V99. Não altera o SQL do motor de confronto, custos, dano, recargas ou regras raciais.

## Verificação

236 testes automatizados passaram localmente. Os 15 testes do fluxo V100 verificam animação antes da votação, ausência das equipes na ficha, duas fichas votando, avanço para iniciativa, botões reais de perícia, preservação de foco entre consultas, entrada única, painel dedicado do mestre, controle autorizado por ficha, desempate, erro de envio, encerramento durante a animação e descoberta do próximo grupo.

Os testes da interface usam DOM e API simulados; as regressões SQL são executadas em PostgreSQL embarcado. A tentativa adicional de renderização em Chromium não pôde ser executada porque o binário do navegador não estava instalado no ambiente. Não houve acesso ao banco nem publicação em produção.

Em uma cópia de desenvolvimento, execute `npm install` e `npm test` na pasta `tests/`.
