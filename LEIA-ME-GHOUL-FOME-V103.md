# Abismo V103 — Fome Descontrolada e custo da Kagune separados

## Instalação: primeiro o banco, depois os arquivos

1. No SQL Editor do Supabase, execute inteiro `database/GHOUL-FOME-SANGUE-V103-EXECUTAR.sql`. Ele requer a V101 já instalada.
2. Extraia o ZIP e copie os arquivos para a pasta do repositório, mantendo as subpastas e substituindo os correspondentes.
3. Confira no GitHub Desktop, faça commit e **Push origin**. Aguarde o Cloudflare publicar.
4. Reabra a ficha e o compêndio. Se necessário, use **Ctrl + Shift + R**.

Sugestão de commit: `Separa Fome por sangue do custo da Kagune e corrige compêndio`.

Este pacote inclui a restauração do seletor de origens V102. Não precisa aplicar o ZIP V102 novamente. Não execute os SQLs antigos V67, V94 ou V101 por cima da V103.

## Regras corrigidas

| Condição no início do turno | Perda de Sanidade |
| --- | --- |
| Sem sangue e sem Kagune exposta | 0 |
| Apenas Kagune exposta, etapas 1–3 | 5, custo da Kagune |
| Apenas presenciando sangue | 5, Fome Descontrolada |
| Sangue e Kagune exposta, etapas 1–3 | 10: duas perdas independentes de 5 |

As quatro Kagunes continuam com sua regra especial: evoluir não zera Sanidade; expor as quatro zera. Recolher não devolve pontos. Fome também pode existir na quarta forma recolhida, sem zeramento instantâneo por causa do sangue.

### Como o Mestre controla o sangue

Na ficha do personagem, entre em **Habilidades → Fome Descontrolada**. O Mestre tem o botão **Marcar presença de sangue**, que passa a **Encerrar presença de sangue** quando a condição estiver marcada.

O jogador vê o estado e o ícone da passiva no combate, mas não pode alterar a condição. A proteção também existe no banco: não basta tentar escrever diretamente na ficha.

Marcar a condição não desconta Sanidade imediatamente: o próximo turno do personagem usa a condição marcada. Encerrar impede as próximas perdas por sangue, sem devolver pontos já perdidos. A condição permanece até o Mestre encerrá-la, inclusive após uma atualização de página. Não é inferida automaticamente de uma imagem, de um ataque ou de um acerto crítico.

O controle não recarrega a ficha nem apaga anotações, foto ou a aba atual. Não é um novo botão de ativar uma habilidade do jogador: Fome continua sendo uma passiva condicional.

### Custos, turnos e Vontade Humana

- A descrição de **Expor Kagune** conserva o custo próprio de 5 de Sanidade por turno nas etapas 1–3.
- A descrição de **Fome Descontrolada** usa a presença de sangue, não a exposição da Kagune. Ela não concede bônus de atributos ou recursos.
- Nos grupos facilitados, as duas perdas são registradas separadamente no evento de início de turno. O histórico soma o total realmente descontado.
- Os duelos facilitados antigos e o processamento de turno do duelo original usam o mesmo cálculo.
- Cada personagem é cobrado uma vez por rodada no seu turno. Consultas, atualizações, ações extras e abrir/fechar a ficha não repetem o desconto.
- Votação, iniciativa e pausa não cobram os custos.
- Vontade Humana mantém o d20 puro, sucesso em 17+ e recarga de três rodadas. O sucesso impede as perdas da rodada e devolve o total efetivamente descontado naquela rodada (até 10 quando os dois custos ocorreram). Não devolve o zeramento por expor quatro Kagunes.
- Fora de um confronto com turnos processados, a condição pode ser registrada, mas não há relógio automático descontando Sanidade pelo tempo real.

## Compêndio

O PDF aberto pelo livro do site foi corrigido nas páginas 10 e 11:

- **Fome Descontrolada:** somente a perda de 5 de Sanidade por turno ao presenciar sangue.
- **Forma base / Uma Kagune:** os bônus de +2 em Força, +2 em Resistência e +30 de Sanidade máxima foram movidos para a seção de bônus da forma base, junto dos bônus que já constavam nessa seção.
- As outras 38 páginas foram preservadas visualmente. Esta revisão não reequilibra os demais custos, ataques ou habilidades do PDF.

A mudança do compêndio é uma correção da classificação desses bônus, não uma concessão adicional ao marcar sangue. A condição de Fome não altera Força, Resistência, Sanidade máxima nem os bônus raciais já calculados pelo sistema.

## Preservação e testes

Base: `00b6340` (`Ghoul facilitado`) mais a restauração V102. O site não foi publicado automaticamente e nenhum banco de produção foi alterado durante a preparação.

A instalação corrige os textos raciais existentes, sem apagar habilidades, fotos, personagens, recargas ou histórico. Não cura fichas, não cobra turnos retroativos e não marca sangue para ninguém por padrão. Pode ser reaplicada.

300 testes passaram, incluindo PostgreSQL local, autorização do Mestre, bloqueio de alterações pelo jogador, cenários 0/5/5/10, reembolso, quatro Kagunes, sincronização, interface sem reload e regressões de combate, Uchiha, mensagens e seletor de origens.

As páginas corrigidas do PDF foram renderizadas e conferidas; as outras 38 tiveram seus pixels comparados com o original. Os testes da interface usam DOM simulado, não uma sessão real do site publicado.
