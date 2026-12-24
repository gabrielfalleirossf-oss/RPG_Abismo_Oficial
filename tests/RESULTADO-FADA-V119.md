# Resultado local — combate facilitado da Fada V119

Comando final: `npm test --prefix tests`.

- Testes: 673
- Passaram: 673
- Falharam: 0
- Ignorados/cancelados: 0
- Duração: 43,8 segundos

Inclui 12 testes de PostgreSQL específicos da V119 e 10 de interface DOM, além das 651 verificações anteriores.

## Cobertura específica

- Instalação consolidada duas vezes sobre a V117, preservando Energia e configurações já selecionadas.
- Indicador de turno distingue Guardião/Fada, sem desabilitar indevidamente Pular.
- Votação, iniciativa, pausa, turno alheio, ação e reação.
- Ataque de Aptidão com defesa normal por Esquiva e resultado oficial.
- Guardião antes da Fada, defesa por Bloqueio, subturno sem rodada extra e duelo.
- Reações, paralisia e controle de outra ficha pelo Mestre.
- Repetição de requisições sem duplicar custo; token com alvo alterado rejeitado.
- Autorização, funções auxiliares privadas e RLS preservadas.
- Manifestação pendente impede novas operações e não cobra recursos.
- Ataque a NPC com defesa conduzida pelo Mestre.
- Controles diretamente na aba Combate, configurações por estágio, alvos, barra de até 40 lâminas, passiva/forma e mensagens de bloqueio.
- Falha de leitura secundária após confirmação não repete ataque, não recarrega e preserva rascunhos.
- Demais raças e modo original sem interferência do novo painel.

Testes locais, sem execução de SQL no banco de produção, sem publicação e sem acesso a contas reais dos jogadores.
