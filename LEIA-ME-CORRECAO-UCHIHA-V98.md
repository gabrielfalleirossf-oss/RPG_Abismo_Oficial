# Abismo — imagens e interface Uchiha V98

## O que foi corrigido

As nove artes estavam no repositório, mas faltava integrar os arquivos existentes. Na revisão `7059376`, os HTMLs ainda carregavam os controladores antigos e não referenciavam o módulo Uchiha. A publicação consultada também apresentava essas referências. Por isso as imagens apareciam como estrelas e os poderes do Mangekyou surgiam separados no arsenal.

Este pacote inclui tanto os arquivos novos quanto os arquivos existentes que precisam ser substituídos. Não é uma atualização apenas de imagens ou apenas de SQL.

- Imagens próprias nas habilidades Uchiha do jogador e do mestre.
- Susanoo, Kamui e Amaterasu ficam somente na interface do Mangekyou.
- Clicar em **Ativar Olhos que choram sangue** salva a ativação e abre a escolha ilustrada. Nenhum dos três poderes é ativado automaticamente.
- Cada poder pode ser ativado/desativado dentro dessa janela. Fechá-la não desliga a habilidade nem o poder escolhido.
- **Desativar Olhos que choram sangue** encerra a habilidade e seus poderes ativos na mesma operação do banco.
- Atualizações na ficha e nos ícones de combate sem recarregar a página.
- Cópias continuam com moldura de kunais/shurikens. Progressão, bônus raciais e regras Ghoul foram preservados. Nenhum custo, dano ou limite numérico novo foi inventado.

## Instalação — na ordem

1. No SQL Editor do seu Supabase, execute todo o conteúdo de `database/UCHIHA-CORRECAO-INTERFACE-V98-EXECUTAR.sql`. O mesmo SQL foi entregue separadamente. O resultado final deve indicar `versao_instalada = 98`. Requer as regras V92/V94 já existentes; não é necessário reaplicar a V97.
2. Extraia este ZIP. Copie **todo o conteúdo** para a raiz do repositório local aberto pelo GitHub Desktop (onde ficam `personagem.js`, `ficha-recursos.js` e a pasta `rpg`). **Aceite substituir os arquivos existentes**, preservando a estrutura das pastas.
3. Antes do commit, confira se existem alterações nos arquivos abaixo — não apenas arquivos adicionados:
   - `ficha-recursos.js`
   - `personagem.js`
   - `mestre-ficha-completa.js`
   - `racas-visuais-v89.js`
   - `sistema-racial-v87.js`
   - `rpg/jogadores/ficha/index.html`
   - `rpg/mestre/ficha/index.html`
4. Faça commit e Push origin. Sugestão: `Corrige imagens Uchiha e seleção dos poderes do Mangekyou`.
5. Aguarde o sucesso da nova implantação na Cloudflare. Depois abra a ficha e use Ctrl+Shift+R uma vez para conferir a atualização.

Não crie uma pasta extra com o nome do ZIP dentro do repositório. As imagens continuam com nomes terminados em `v97.webp`: isso é intencional, pois as artes foram reutilizadas sem perda de qualidade.

## Conferência rápida

Na ficha de um Uchiha no Mangekyou, devem aparecer cinco habilidades raciais no arsenal principal: Sharingan, Olho da Ilusão, Cópia Carmesim Aprimorada, Previsão do Futuro e Olhos que choram sangue. Habilidades comuns/copiadas continuam aparecendo normalmente.

Antes da ativação, a janela não aparece. Depois de ativar Olhos que choram sangue, a janela mostra somente Susanoo, Kamui e Amaterasu, cada um com sua arte. Escolha um poder; confira o ícone no combate. Desative a habilidade-pai e confira se o poder também encerrou. O fluxo é igual para jogador e mestre.

Se uma ficha antiga tinha um dos três poderes ativo antes desta correção, a migração mantém esse poder e ativa o estado-pai para não apagar a escolha anterior.

## Verificação realizada

221 testes automatizados passaram em ambiente local: interface DOM simulada para mestre/jogador, migrações em PostgreSQL embarcado, permissões, reinstalação, carregamento tardio, estados do Mangekyou e regressões das funcionalidades anteriores. Nenhuma implantação nem alteração no banco de produção foi realizada por este pacote.

Os testes ficam em `tests/`. Execute `npm install` e `npm test` dentro dessa pasta em uma cópia de desenvolvimento.
