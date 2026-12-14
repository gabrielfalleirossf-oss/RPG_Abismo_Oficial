# Arquivos ativos do site

Este documento separa o que compõe o site atual do que foi guardado apenas como histórico.

## Páginas

- `index.html`: entrada principal;
- `login/index.html`: login;
- `rpg/`: seleção, jogadores, mestre, fichas, NPCs e confrontos do Abismo;
- `marvel/`: seleção, jogadores, mestre, fichas, NPCs e confrontos da Marvel.

## Módulos compartilhados

Os arquivos CSS e JavaScript mantidos na raiz são carregados por mais de um caminho do site. Eles permanecem ali propositalmente para preservar as referências relativas existentes.

### Ghoul nos grupos e resultados — V101

- `combate-resultados-v101.js?v=101`: resultados oficiais, nomes, totais, margem e dano na área de dados.
- `confronto-grupo-v71.js?v=101` e `.css?v=101`: recebem resultados remotos e recursos atualizados, preservando a entrada e a votação V100.
- `ficha-recursos.js?v=101`, carregado por `personagem.js?v=101` e `mestre-ficha-completa.js?v=101`: encaminha a reação Salto para o servidor, sem recarregar a ficha.
- `sistema-racial-v87.js?v=101`, `ghoul-combate-v96.js?v=101`, `vontade-humana-v92.js?v=101`: integração do grupo e da recarga/controle Ghoul.
- `database/GHOUL-GRUPO-RESULTADOS-SALTO-V101-EXECUTAR.sql`: instalar antes da publicação. Não reinstalar o SQL V71 de referência.
- `LEIA-ME-GHOUL-COMBATE-V101.md`: instalação e regras preservadas. Os nomes históricos V71/V87/V96 não indicam cache antigo; a referência ativa usa `v=101`.

### Confronto em grupo — V100

- `confronto-grupo-v71.js?v=100` e `.css?v=100`: carregados diretamente nas fichas Abismo e no painel de confronto.
- Na ficha: animação original das espadas, depois votação em janela; após os votos, aviso compacto de turno. Equipes e histórico permanecem na página dedicada do mestre.
- `confronto-reformulado-v61.js`: carregamento alternativo aponta também para V100 e respeita o módulo já carregado.
- `confronto-v9.css?v=100` e `assets/confronto/espada-abismo-v36.png`: arte e animações originais reutilizadas.
- Votos individuais respeitam os participantes controláveis da ficha. Consultas de estado não repetem a animação nem recriam a janela desnecessariamente.
- `LEIA-ME-CONFRONTO-V100.md`: instalação e verificação. Não requer SQL novo.

### Painel do mestre — V95

- `mestre.js` carrega `mestre-painel-v7.js?v=95`, responsável pelas guias e pelas mini fichas.
- `mestre-painel-v7.css?v=95` organiza as mini fichas do Escudo Abismo em quatro colunas no desktop, três em telas intermediárias, duas em tablets e uma em celulares.
- `interface-global-v61.js?v=95`, na listagem do mestre Abismo, carrega `mensagens-mestre-v95.js?v=95`: guia Mensagens, envio, filtros e contador de não lidas.
- O restante do site continua utilizando a interface de mensagens anterior. Biblioteca e regras raciais permanecem inalteradas.
- Esta atualização não requer SQL novo nem migração de dados.

### Ghoul em duelo facilitado — V96

- `ghoul-combate-v96.js` e `.css`: painel racial e atalhos no combate do jogador e do mestre, sem recarregar a ficha.
- `sistema-racial-v87.js?v=96`: encaminha ações do Ghoul no facilitado para os testes oficiais.
- `combate-turnos-v57.js?v=96`: usa o motor oficial para defesa Ghoul, inclusive sem defesa por Sanidade zerada.
- `vontade-humana-v92.js?v=96`: confere a instalação antes de ativar a habilidade durante um duelo facilitado.
- `database/GHOUL-COMBATE-FACILITADO-V96-EXECUTAR.sql`: necessário antes da publicação; aplica a integração no servidor, preservando a condução original e os demais RPGs.

### Uchiha — correção das imagens e interface V98 (ativa)

- `uchiha-habilidades-v98.js?v=98` e `.css?v=98`: substituem a interface V97 nas duas fichas Abismo.
- `ficha-recursos.js?v=98`, `personagem.js?v=98`, `mestre-ficha-completa.js?v=98`, `racas-visuais-v89.js?v=98` e `sistema-racial-v87.js?v=98` precisam ser substituídos, junto dos dois HTMLs em `rpg/jogadores/ficha/` e `rpg/mestre/ficha/`.
- As nove artes continuam em `assets/uchiha/habilidades/*-v97.webp`; o número do arquivo da arte não indica interface antiga.
- Susanoo, Kamui e Amaterasu não são cartões do arsenal principal: aparecem somente na janela aberta pela ativação de Olhos que choram sangue. Desativar a habilidade-pai encerra os três poderes no servidor.
- `database/UCHIHA-CORRECAO-INTERFACE-V98-EXECUTAR.sql`: migração repetível, substitui a instalação V97 e conserva as regras Ghoul V96.
- `LEIA-ME-CORRECAO-UCHIHA-V98.md`: instalação e conferência. Os arquivos V97 abaixo permanecem como histórico, não como interface ativa.

### Uchiha — habilidades ilustradas V97 (histórico)

- `uchiha-habilidades-v97.js` e `.css`: cartões ativos, estados persistidos, miniaturas no combate, menu do Mangekyou e moldura de kunais/shurikens nas cópias.
- `assets/uchiha/habilidades/`: nove artes WEBP 2172 × 724; `assets/uchiha/ornamentos/`: os dois ornamentos SVG da moldura.
- `ficha-recursos.js?v=97`, `personagem.js?v=97`, `mestre-ficha-completa.js?v=97`, `racas-visuais-v89.js?v=97` e `sistema-racial-v87.js?v=97` integram os novos poderes às duas fichas Abismo.
- `database/UCHIHA-HABILIDADES-V97-EXECUTAR.sql`: executar antes da publicação. Preserva a sincronização Ghoul e a integração V96 já instalada.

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
