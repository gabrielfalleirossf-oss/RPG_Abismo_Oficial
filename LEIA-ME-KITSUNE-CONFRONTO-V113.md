# Kitsune V113 — Raposa Espiritual e Manifestação no confronto

Patch sobre `e4bac33` (Kitsune V112). Não foi publicado no GitHub Pages e nenhum SQL foi executado no seu Supabase automaticamente.

## Instalação

1. Requer o pacote Kitsune V112 instalado no site e no banco.
2. Execute **todo** `database/KITSUNE-CONFRONTO-MANIFESTACAO-V113-EXECUTAR.sql` no SQL Editor do Supabase. Não execute os instaladores antigos depois deste. Se ocorrer erro, pare e envie a mensagem; não desative RLS ou gatilhos.
3. Extraia os arquivos deste ZIP na raiz do seu projeto, mantendo as pastas. Publique pelo fluxo habitual do repositório.
4. Aguarde a publicação e atualize a ficha com Ctrl+Shift+R.

O SQL é transacional e repetível. Não inicia, encerra ou reinicia confrontos na instalação. Não zera caudas, feridas, Vida, reserva, inventário ou histórico. As substituições de habilidades evoluídas da V112 são mantidas.

## Raposa Espiritual

Em confronto, a ativação só é permitida na vez da Kitsune e **passa o turno imediatamente** depois da confirmação. Fora de confronto, a transformação continua disponível para a recuperação narrativa/descanso.

Quando a vez da Kitsune volta, aparece uma janela:

- **Desativar e jogar este turno:** encerra a forma sem gastar a ação atual.
- **Continuar recuperando e passar:** mantém a forma e passa o turno outra vez.

A recuperação permanece em uma cauda por rodada, sem curar feridas automaticamente. Descanso completo na forma de Raposa Espiritual continua sendo confirmado pelo Mestre. Fechar a janela não escolhe por você nem passa o turno; um botão permite reabri-la.

## Manifestação — jogador

A habilidade permanece associada à forma Espírito Menor. Na visão do jogador, só fica disponível **em confronto, no seu próprio turno**, respeitando o bloqueio do Jardim das Almas.

Ao ativar, o jogador escolhe entre aliado e inimigo e seleciona um participante válido do confronto:

- **Aliado:** a ficha do aliado recebe uma notificação e uma janela com uma barra deslizante. O aliado escolhe quanto doar ou recusa. O limite é o menor valor entre sua mana atual e o que falta para completar a reserva de 100. A Kitsune não pode confirmar em nome de outro jogador.
- **Inimigo:** o servidor rola Aptidão Mágica da Kitsune. A ficha do alvo recebe o pedido para rolar Vontade. Usa-se a convenção do confronto: até 5d20 conforme o atributo, conservando o maior e somando o bônus pertinente. O empate favorece a resistência. Se a Kitsune vencer, absorve 1d10, limitado à mana restante do alvo e ao espaço na reserva.

Enquanto a resposta está pendente, o confronto aguarda essa resolução. Após doação, recusa ou teste, o turno da Kitsune passa. Custos, reserva e avanço do turno são aplicados juntos, sem cobrança duplicada ao repetir o mesmo pedido. NPCs também podem ser alvos; o Mestre responde por eles.

O resultado informa os totais e a diferença da disputa. As solicitações aparecem como um botão de notificação, inclusive quando a ficha do aliado não é de Kitsune. Atualizações preservam o valor e o foco da barra.

## Manifestação — Mestre

Na ficha da Kitsune aberta pelo Mestre, o botão de Manifestação oferece seleção do alvo e uma barra para **definir a quantidade drenada diretamente**. O débito sai da mana real do alvo e entra na reserva. O limite é a mana disponível e o que falta para 100.

Esse controle manual também pode ser usado fora do confronto, com alvos vivos da mesma campanha. Dentro do confronto, os alvos são seus participantes. O ajuste manual não consome o turno por conta própria.

Se já houver uma solicitação pendente, o Mestre pode respondê-la: confirmar/recusar uma doação, rolar Vontade para o alvo ou, no pedido inimigo, confirmar uma quantidade manual. Resolver um pedido pendente conclui a ação e passa o turno da Kitsune. Solicitações da campanha também aparecem para o Mestre nas fichas; a ficha de NPC carrega o mesmo módulo de respostas.

O controle antigo de registrar energia confirmada na reserva continua disponível apenas ao Mestre como ajuste narrativo, sem pressupor um doador. Para debitar mana de um alvo, use a nova seleção de Manifestação.

## Retorno ao corpo e zero de Vida

Ao completar 100 na reserva, a Kitsune retorna com uma cauda, 20% da Vida máxima e zero de Energia Mágica; a reserva é consumida. A Kitsune que chega a zero de Vida e entra em Espírito Menor permanece na ordem do confronto para ter a chance de remanifestar. A exceção é exclusiva dessa raça/forma: a derrota das outras raças e as regras existentes de Sanidade não são removidas. Confrontos encerrados antes da instalação não são reabertos.

## Segurança e testes

As tabelas de solicitações e tentativas têm RLS e não aceitam leitura/escrita direta de jogadores. As RPCs conferem controle da ficha, campanha, participante, forma, bloqueio, turno e quantidade. Só o alvo ou o Mestre responde à solicitação. Os testes e sorteios são feitos no servidor, não enviados pelo navegador.

Pausa, troca de turno ou encerramento do confronto tornam a solicitação indisponível até existir um contexto válido; a pausa não debita mana. Pedidos antigos não podem cobrar novamente. A instalação preserva pedidos pendentes válidos. O reset/troca de raça remove os estados vinculados à Kitsune por cascata.

Verificação local: **546 testes aprovados**, incluindo SQL em PostgreSQL/PGlite e interface em Happy DOM. Cobre grupo e duelo, doação/recusa, drenagem contra inimigo, NPC, controle do Mestre, zero de Vida, permissões, repetição de pedidos, atualização sem reload e regressões das outras raças. Não é uma validação da publicação no ambiente real.
