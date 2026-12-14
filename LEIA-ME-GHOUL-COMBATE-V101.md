# Abismo — correções do combate Ghoul V101

## O que foi corrigido

O teste entre jogadores estava usando o motor de **grupos V71**. As regras Ghoul V96 estavam integradas aos **duelos**, que usam outra tabela e outro fluxo de turnos. Além disso, o controlador de grupos recebia o evento do servidor e não o apresentava na área de resultados da ficha.

Esta atualização é baseada na revisão `e16ea86` do site e preserva a entrada com espadas e a votação em janela da V100.

### 1. Resultados das rolagens

- Na área de dados da ficha, aparecem os dados oficiais, os totais do ataque e da defesa, os nomes dos envolvidos, quem venceu a disputa e a diferença entre os resultados.
- Empate de ataque/defesa informa que a defesa prevaleceu, conforme a regra que o motor já usava.
- Exibe o dano e quanto foi absorvido pela Defesa ou descontado da Vida.
- A iniciativa também informa o vencedor e a margem/desempate.
- O outro jogador recebe o resultado pelas consultas do estado; não depende de quem apertou o botão. O último resultado permanece entre atualizações, sem recarregar a página.
- As rolagens oficiais do grupo são registradas também no histórico de dados da campanha. Não são recriadas no navegador.

### 2. Sanidade e regeneração Ghoul

- No início do turno do próprio Ghoul: **−5 de Sanidade com Kagunes expostas**, salvo proteção válida de Vontade Humana.
- **+2 de Vida por rodada**, limitado à Vida máxima, contabilizado no início do turno do Ghoul.
- Recarregar, consultar o estado, repetir atualizações ou trocar de guia não cobra de novo. O servidor mantém um registro privado por personagem/rodada.
- A rodada avança quando a ordem de iniciativa completa a volta. Cada Ghoul recebe seus próprios efeitos.
- Quatro Kagunes recolhidas não zeram a Sanidade. Expor as quatro continua zerando, como nas regras anteriores. Sanidade zero do Ghoul não o elimina automaticamente da luta.
- Vontade Humana conserva **1d20 puro, sucesso em 17+, uma tentativa a cada 3 rodadas mesmo se falhar**, devolução dos 5 cobrados naquela rodada e proteção até a rodada seguinte. A recarga não é zerada ao criar outro confronto.
- Não há desconto retroativo de turnos anteriores à instalação. Não há cura/reset de personagens ao instalar.

### 3. Salto de Kagune

- Continua **Ação/Reação**, disponível a partir de Duas Kagunes.
- **Como reação**, evita o golpe que está pendente contra aquele Ghoul, independentemente do valor do ataque. Não inventa um resultado infinito de defesa: o servidor resolve a fuga sem rolagem de defesa e com dano zero.
- Depois da reação, o golpe é encerrado e o confronto segue o fluxo normal de turnos. Uma requisição repetida não evita outro golpe inexistente.
- Exige Kagunes expostas e respeito às restrições da raça: com Sanidade abaixo de 30, faz o teste oficial de Vontade 15; com Sanidade zero ou três Kagunes expostas, precisa do controle concedido por Vontade Humana quando aplicável.
- O botão de reação aparece também no aviso de combate quando o personagem é o alvo. A habilidade na guia Habilidades usa a mesma operação do servidor.
- Como ação, mantém o uso narrativo de deslocamento: não foi inventado alcance, custo ou recarga nova.
- A reação foi integrada tanto aos grupos quanto aos duelos facilitados V96.

## Instalação — na ordem

1. No SQL Editor do Supabase, execute **inteiro** o arquivo `database/GHOUL-GRUPO-RESULTADOS-SALTO-V101-EXECUTAR.sql` (o mesmo SQL foi entregue separadamente). O resultado final deve mostrar `versao_instalada = 101`.
2. Extraia o ZIP e copie todo o conteúdo para a raiz do repositório local, **aceitando substituir os arquivos existentes** e mantendo a estrutura das pastas.
3. Faça commit e Push origin. Sugestão: `Corrige resultados, Sanidade Ghoul e reação Salto de Kagune`.
4. Aguarde a publicação bem-sucedida na Cloudflare. Mestre e jogadores atualizam uma vez com Ctrl+Shift+R.

O SQL requer o sistema de grupos V71 e o combate Ghoul V96 já instalados; se faltar algum, a instalação para com uma mensagem antes de aplicar as alterações. Não execute o arquivo `CONFRONTO-EM-GRUPO-V71-REFERENCIA.sql`: ele foi recuperado do pacote original apenas para documentar e testar a base, e reinstalá-lo substituiria funções mais novas.

Esta migração atualiza funções e cria uma tabela privada de controle de turnos com RLS habilitada e sem acesso direto dos jogadores. Não apaga personagens, campanhas ou históricos. Nenhuma alteração foi feita no seu banco de produção por este pacote.

## Conferência com dois jogadores

1. Inicie um confronto facilitado com dois Ghouls e conclua a iniciativa.
2. Compare a Sanidade e a Vida no início de cada turno. Recarregar a ficha não deve cobrar novamente.
3. Faça um ataque e uma defesa normal: os dois devem ver os dados, os totais, o vencedor e a diferença.
4. Com Kagunes expostas e controle do instinto, use Salto de Kagune quando receber um ataque: confira dano zero e nenhuma perda de Defesa por esse golpe. A regeneração do próximo turno pode aumentar a Vida, mas não é dano negativo.
5. Confira também o caso de restrição por Sanidade e o uso de Vontade Humana.

## Verificação realizada

260 testes automatizados passaram localmente: os testes anteriores e novos testes de PostgreSQL embarcado/DOM simulado. Cobrem cobrança única, dois Ghouls, avanço de rodada, proteção/reembolso de Vontade Humana, permissões, RLS, Sanidade zero, reação sem dano, duelos e grupos, valores oficiais e apresentação dos resultados remotos sem resetar rascunhos.

Não houve teste com sessões reais dos jogadores nem publicação em produção. Para executar os testes em desenvolvimento, entre em `tests/`, rode `npm install` e depois `npm test`.
