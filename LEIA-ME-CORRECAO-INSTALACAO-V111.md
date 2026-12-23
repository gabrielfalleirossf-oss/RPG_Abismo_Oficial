# Correção de instalação V111

## Causa reproduzida

A função `sincronizar_valores_ficha()` da V67 revalidava o limite de pontos em qualquer atualização, mesmo se somente Vida ou estado racial mudassem. Algumas fichas podem legitimamente ter atributos acima do orçamento padrão por terem sido editadas pelo Mestre. No SQL Editor, normalmente não há um usuário de aplicação autenticado; por isso a validação as tratava como uma mudança de jogador e abortava a instalação V110.

## O que executar

Abra uma **nova consulta** no SQL Editor do mesmo projeto Supabase, cole e execute todo o conteúdo do instalador completo V111. Não execute apenas o trecho destacado. Ele corrige a validação primeiro e instala novamente Kitsune e Vida por Resistência, em uma única transação. Pode ser usado tanto após falha total quanto após instalação parcial.

O ZIP do site V110 continua válido. Não é necessário baixar ou trocar as imagens novamente. Depois que o SQL concluir, publique os arquivos do ZIP V110, caso ainda não tenha feito isso, e atualize a ficha com Ctrl+Shift+R.

## Preservação e proteção

- Não zera, reduz ou redistribui atributos, nível ou XP existentes.
- Não apaga inventário, habilidades comuns, histórico ou caudas já sacrificadas.
- Atualizações que não alteram atributos/nível do Abismo deixam de reprovar uma ficha apenas por valores antigos definidos pelo Mestre.
- Criação de ficha e mudanças de atributos/nível feitas pelo jogador continuam sujeitas ao limite normal. Alterações de origem na campanha principal continuam exigindo Mestre. As políticas RLS não são desativadas.
- A regra de Vida continua sendo 15 + 5 por ponto de Resistência total, sem cura automática ao aumentar o máximo; Vida acima do novo teto é limitada ao máximo. O backup administrativo previsto na V110 é mantido.
- O comportamento de validação do Marvel não foi flexibilizado.

Nenhuma consulta foi executada no banco de produção pelo assistente. A reprodução e os testes foram feitos em PostgreSQL/PGlite isolado.

## Arquivos de projeto

`database/CORRIGIR-VALIDACAO-ATRIBUTOS-V111-EXECUTAR.sql` contém somente a correção do gatilho.

`database/INSTALAR-KITSUNE-VIDA-V111-EXECUTAR.sql` contém o instalador completo recomendado: correção + Kitsune V110 + Vida V110. O SQL avulso entregue é idêntico a esse arquivo.
