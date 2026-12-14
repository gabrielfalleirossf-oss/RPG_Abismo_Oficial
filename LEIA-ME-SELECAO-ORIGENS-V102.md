# Abismo — restauração da seleção de origens V102

## Como instalar

1. Extraia o ZIP.
2. Copie os arquivos extraídos para a pasta do repositório no computador, mantendo as subpastas e substituindo os arquivos correspondentes.
3. No GitHub Desktop, confira as alterações, faça o commit e use **Push origin**.
4. Aguarde a publicação do Cloudflare e abra novamente a criação de personagem. Se ainda aparecer a tela antiga, use **Ctrl + Shift + R**.

Sugestão de commit: `Restaura seletor de origens e corrige layout da criação`.

**Não precisa executar SQL para esta correção.** Não execute novamente o SQL antigo V67: este pacote restaura a interface, não modifica o banco. As origens adicionais já faziam parte da configuração anterior do projeto.

## O que voltou

- Botão **Escolher origem**, em vez de três imagens enormes no formulário.
- Galeria das dez origens originais, com suas imagens: Nerd, Lutador, Bodybuilder, Atleta, Socorrista, Delinquente, Professor, Funcionário da escola, Ex-militar e Angatubense.
- Ao abrir uma origem, imagem, história, atributos e perícias separados, com indicação dos bônus e penalidades.
- Botões para voltar à galeria e **Escolher esta origem**.
- Depois de confirmar, resumo compacto no formulário e botão **Alterar origem**.
- Cancelar uma nova escolha mantém a origem já confirmada; não apaga nome, história, outros textos ou a foto enviada.
- Área da foto com altura limitada e adaptação para telas menores.
- Painéis ocultos do seletor permanecem ocultos, mesmo com as regras de grade do CSS.
- Versões dos arquivos renovadas nas páginas de criação, seleção e ficha, tanto do Abismo quanto do Marvel, pois compartilham os mesmos arquivos.

## Causa e preservação das correções anteriores

O JavaScript da criação havia voltado à versão antiga com três cartões, enquanto o CSS já esperava o seletor em janela. Isso produzia a lista vertical gigante e esticava o painel da foto.

O catálogo foi recuperado do pacote original V67 sem mudar descrições ou valores. Apenas os trechos do catálogo e da criação foram restaurados. A lógica atual de seleção de personagens, ficha, bônus raciais e carregamento dos recursos de combate foi preservada, sem substituir o arquivo inteiro pela versão antiga.

Base utilizada: `00b6340` (`Ghoul facilitado`). Este pacote é uma atualização dessa base; não é uma cópia completa do site e ainda precisa ser publicada por você.

## Verificação

- 277 testes automatizados passaram, incluindo 17 testes novos da criação/seletor e as regressões de Ghoul, Uchiha, votação, confronto e mensagens.
- Confirmados os arquivos de todas as imagens e seus caminhos na raiz e em subpastas.
- Confirmados os fluxos de confirmar, voltar, cancelar, trocar origem e criar, preservando os textos e a foto.
- Confirmado que a lógica posterior à criação no `personagem.js` continua idêntica à base atual.
- Verificação de sintaxe JavaScript e `git diff --check` sem erros.

Os testes de interface usam um DOM simulado; não substituem uma conferência visual no navegador após a publicação.
