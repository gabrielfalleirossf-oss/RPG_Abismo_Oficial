# Vampiro V107 — combate e corações no inventário

Patch sobre o commit `2a943da` (Vampiro V106). Nada foi publicado nem executado no banco de produção.

## Instalar

1. Com a V106 já instalada, execute inteiro `database/VAMPIRO-COMBATE-INVENTARIO-V107-EXECUTAR.sql` no Supabase.
2. Copie os arquivos do ZIP para a raiz do projeto, mantendo as pastas e substituindo os correspondentes. Faça commit/push e aguarde a publicação.
3. Atualize com Ctrl+Shift+R e reabra a ficha. A sincronização atualiza as fichas de Vampiro existentes; não é necessário recriar personagens.

O SQL é transacional e pode ser reaplicado. Não redefine o Sangue, não reinicia usos e não apaga o inventário. Não execute novamente as migrações antigas V106 após instalar a V107.

## Regras atualizadas

| Recurso | Funcionamento |
| --- | --- |
| Sangue Puro / Contaminado | Sem botão de limpar. O efeito expira após duas rodadas do confronto, automaticamente. Mantém os modificadores de Força/dano da V106. |
| Garras | Passiva incorporada ao HtH: **substitui 1d4 por 1d5** no dano, mantendo Força e modificadores. Não adiciona outro dado e não altera a rolagem para acertar. |
| Mordida | Ação própria com **1d20 puro**, sem bônus para acertar. Seleciona alvo; entra na fase de defesa. O inimigo responde com Esquiva/Bloqueio. Se acertar, dano **1d7 + Força**, com os modificadores normais. O turno segue após a defesa, como nos demais ataques. Não drena nem cura automaticamente, pois isso não foi definido. |
| Armazenamento Sanguíneo | Botão disponível ao jogador. Abre um seletor arrastável de **1 a 50**, limitado também pelo Sangue disponível. Desconta exatamente o escolhido e cria um coração no inventário. |
| Coração de Sangue | Cada item comporta até **50**. Ao usar, recupera até o limite da Reserva; o conteúdo que não couber continua no coração. O item só desaparece quando estiver vazio. Não concede Sangue gratuito nem permite falsificar o conteúdo editando/duplicando o item. |
| Corpo de Névoa | Ação/reação por 15 de Sangue; mantém três usos por confronto. Na defesa, evita automaticamente um **golpe físico**, sem rolar dados de defesa. Não evita ataques mágicos. Continua vulnerável ao Sol. |
| Enxame Noturno | A evolução **substitui** o Corpo de Névoa a partir da Lua de Sangue. A forma antiga não aparece nem continua ativa. Reação física automática por 20 de Sangue, imunidade solar na forma, vulnerabilidade mágica. |
| Soberania Carmesim | Botão bloqueado até o Vampiro **acertar efetivamente** um golpe de HtH, Pontaria, Esgrima ou Combate com haste no confronto atual. Declarar o ataque, errar, usar perícias fora de combate ou acertar uma Mordida não libera esse requisito. O desbloqueio não é herdado por outro confronto. |

As mudanças de ataque/defesa e as reações são aplicadas no servidor, tanto no combate facilitado em grupo quanto no duelo legado. Os resultados continuam aparecendo no histórico e no painel de dados. Os botões explicam seus bloqueios antes do clique, e as ações não recarregam a página inteira.

## Golpes físicos e mágicos

No turno de ataque, o painel mostra **Natureza do próximo ataque: Físico / Mágico**. Declare a natureza correta antes de escolher a perícia. O servidor guarda essa informação no golpe pendente e o defensor a vê no painel; a reação da Névoa/Enxame fica bloqueada se o golpe for mágico. A classificação não é inferida apenas de “Pontaria” ou “Esgrima”, pois essas perícias também podem representar ataques mágicos na narrativa. O Mestre continua responsável por arbitrar a declaração.

A Mordida é um ataque físico próprio. O coração é usado pelo botão de item no Inventário, não pela Regeneração Sanguínea; as duas regras são separadas.

## Duração do sangue

“Duas rodadas” é tempo de jogo, não segundos reais. Abrir a ficha ou atualizar a página não remove o efeito. Se registrado fora de um confronto, o efeito começa sua contagem quando as rodadas do próximo confronto forem processadas. No modo facilitado a contagem é automática. Modos narrativos sem avanço de rodadas continuam exigindo a condução do Mestre; este patch não inventa um cronômetro de tempo real.

## O que continua dependendo de definição

A Soberania Carmesim Aprimorada recebe o mesmo requisito de golpe confirmado, mas sua automação continua bloqueada até serem informados custo, frequência e quantidade drenada. Não foram inventados esses valores. A seleção e o controle narrativo dos alvos da Soberania básica continuam com o Mestre, como na V106; este patch automatiza o requisito de acerto, não o controle mental/paralisia.

As artes da V106 são reutilizadas: Garras e Mordida usam a ilustração de garras/presas; os corações usam a arte de armazenamento. O patch preserva as outras raças e os recursos existentes.

## Validação

Testes automatizados com Happy DOM e PostgreSQL/PGlite verificam rolagens, dano, grupo, duelo, reações físicas/mágicas, expiração, criação/consumo de corações, permissões, RLS, tentativas repetidas e regressões das demais raças. Não foi feito teste visual em navegador real nesta execução. Consulte `VALIDACAO-VAMPIRO-V107.md`.
