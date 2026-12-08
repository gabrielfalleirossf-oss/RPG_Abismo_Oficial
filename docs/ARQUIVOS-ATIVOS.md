# Arquivos ativos do site

Este documento separa o que compõe o site atual do que foi guardado apenas como histórico.

## Páginas

- `index.html`: entrada principal;
- `login/index.html`: login;
- `rpg/`: seleção, jogadores, mestre, fichas, NPCs e confrontos do Abismo;
- `marvel/`: seleção, jogadores, mestre, fichas, NPCs e confrontos da Marvel.

## Módulos compartilhados

Os arquivos CSS e JavaScript mantidos na raiz são carregados por mais de um caminho do site. Eles permanecem ali propositalmente para preservar as referências relativas existentes.

### Painel do mestre — V95

- `mestre.js` carrega `mestre-painel-v7.js?v=95`, responsável pelas guias e pelas mini fichas.
- `mestre-painel-v7.css?v=95` organiza as mini fichas do Escudo Abismo em quatro colunas no desktop, três em telas intermediárias, duas em tablets e uma em celulares.
- `interface-global-v61.js?v=95`, na listagem do mestre Abismo, carrega `mensagens-mestre-v95.js?v=95`: guia Mensagens, envio, filtros e contador de não lidas.
- O restante do site continua utilizando a interface de mensagens anterior. Biblioteca e regras raciais permanecem inalteradas.
- Esta atualização não requer SQL novo nem migração de dados.

## Banco de dados

Todos os scripts `.sql` foram transferidos para `database/`. Eles são ferramentas de manutenção do Supabase e não são carregados pelo navegador.

## Arquivo histórico

`archive/` contém:

- cópias antigas de páginas `index`;
- versões anteriores do combate;
- versões substituídas de estilos raciais;
- notas de correções antigas.

Nada dentro de `archive/` é necessário para o funcionamento normal do site.

## Importante

Não apague módulos da raiz apenas porque não aparecem diretamente em um HTML. Alguns são carregados dinamicamente por outros arquivos JavaScript.
