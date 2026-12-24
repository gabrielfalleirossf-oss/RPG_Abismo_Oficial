# Abismo V120 — Sessões e Marvel básica

## Instalação

Este é um pacote de atualização sobre o commit `1854265d6861298598369eb6a680bc52de58f24e` (Fada combatente / V119), não uma cópia completa do site.

1. Faça um backup do banco no Supabase antes da instalação.
2. Execute **todo** o arquivo `database/SESSOES-E-MARVEL-V120.sql`, incluindo o `COMMIT` final, no SQL Editor. O arquivo SQL entregue separadamente tem o mesmo conteúdo.
3. Publique os arquivos deste ZIP na raiz do repositório, preservando as pastas e substituindo as versões correspondentes. Não crie uma pasta V120 em volta do conteúdo.
4. Abra a campanha Abismo como Mestre. A guia **Sessões** fica ao lado de **Mensagens**. Se necessário, faça uma atualização completa da página uma vez para carregar os novos arquivos.

Não execute migrações antigas depois desta atualização. Se o SQL apresentar erro, envie o erro completo; não desative RLS, triggers ou validações para contorná-lo. A instalação é uma única transação, repetível, e não precisa executar as tabelas/funções uma por uma.

## Sessões

- **Criar sessão:** título, data prevista opcional, planejamento e relato. Planejamento e histórico são privados do Mestre do Abismo; jogadores e usuários da Marvel não têm acesso a essas tabelas.
- **Iniciar:** começa o registro automático. Só uma sessão pode ficar ativa por campanha; Testes e Principal são independentes.
- **Histórico automático:** alterações de nível/XP, entrada de personagens, itens recebidos/alterados/removidos, habilidades comuns/copiadas recebidas/alteradas/removidas, evolução racial, origem e início/encerramento de confrontos. Atualizações automáticas de passivas raciais não enchem a linha do tempo.
- **Acontecimentos narrativos:** use “Adicionar acontecimento” ou escreva no relato. O site não interpreta conversas para adivinhar descobertas e decisões.
- **Encerrar:** interrompe a coleta de novos eventos. O histórico permanece, e o Mestre ainda pode completar o relato ou acrescentar anotações.
- Os eventos guardam nomes e informações do momento em que ocorreram. Renomear um item ou personagem não reescreve o passado.
- Filtros e os botões de carregar mais permitem consultar sessões e eventos antigos. Sessões encerradas não têm botão de apagar.
- Os registros só começam após a sessão ser iniciada. O sistema não reconstrói automaticamente acontecimentos de antes da instalação; esses podem ser anotados manualmente.
- Edições têm controle de versão. Uma alteração feita em outra aba não é sobrescrita silenciosamente; o texto local continua no formulário em caso de conflito.

## Contadores por sessão

A primeira sessão iniciada estabelece a referência e não avança os contadores. Cada sessão posterior iniciada na mesma campanha avança uma vez os contadores raciais das fichas, inclusive os estados privados da Kitsune e da Fada.

Isso **não** restaura Vida, Energia ou Sanidade do personagem. Não use novamente os comandos individuais “nova sessão” nas fichas para o mesmo encontro, pois eles são controles manuais adicionais. Descanso e restauração de recursos continuam sendo decisões separadas do Mestre.

## Marvel

- O cartão da entrada agora mostra **EM BREVE**. O acesso à estrutura básica continua disponível.
- Foram retirados o seletor de origens do Abismo, raça/evolução, Sanidade nas fichas de personagem, biblioteca/compêndio do Abismo e filtros de habilidades raciais/copiadas da interface da Marvel.
- Permanecem contas, personagens, nomes, fotos, histórias, atributos investidos, nível, XP, perícias básicas, dados, inventário e habilidades comuns.
- O SQL neutraliza somente origem, raça, estágio e estado racial nas fichas `rpg = 'marvel'`. Os leitores compartilhados deixam de somar bônus do Abismo para essas fichas. Gravações futuras também mantêm essa separação.
- Habilidades com `origem_habilidade` igual a `racial` ou `copiada` em fichas Marvel são arquivadas e retiradas. Habilidades comuns e itens não são apagados.
- Antes da limpeza, os valores antigos são copiados para `marvel_regras_backup_v120` e as habilidades removidas para `marvel_habilidades_backup_v120`. Essas tabelas têm RLS habilitada e não são acessíveis pelo cliente; sua consulta/restauração é administrativa no Supabase.
- A limpeza pode recalcular o máximo de Energia sem o bônus de origem. Não concede cura; a Energia atual só é limitada ao novo máximo quando necessário. O Abismo mantém suas regras.

## Verificação

Testes automatizados locais de interface com Happy DOM e de SQL/PostgreSQL com PGlite. A suíte inclui regressão do combate e das raças, permissões/RLS, sessões, contadores, registros, tentativas repetidas, preservação de rascunho e isolamento da Marvel.

Não houve publicação no GitHub nem execução no banco de produção. Após instalar, faça um teste de ponta a ponta com uma sessão na campanha Testes: iniciar, conceder XP e um item, conferir o histórico e encerrar.

`MANIFESTO-V120.json` identifica a base e os hashes dos arquivos do pacote. Os arquivos de testes são para desenvolvimento; não são necessários para executar o site publicado.
