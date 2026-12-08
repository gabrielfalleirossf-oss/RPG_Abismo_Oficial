# Miniatura de Kagune e ícone da guia — V91

Base: commit `6e7f4d6866b05790dcee064688f0f7f1901ccfdb`, com as alterações de transparência e ações sem recarregar da V90.

## Miniatura do efeito Ghoul

No painel **Passivas e efeitos ativos**, abaixo do retrato/identidade, o símbolo genérico de Expor Kagune é substituído por uma miniatura da arte aprovada do estágio atual. Um contador e um rótulo acessível indicam 1, 2, 3 ou 4 Kagunes expostas.

- Funciona para mestre e jogador.
- Aparece quando `estado_racial.kagune_ativa` é verdadeiro ou `"true"`.
- Desaparece ao recolher, preservando os outros efeitos ativos.
- Na quarta forma (`etapa_raca >= 3`), permanece visível, respeitando a forma permanente.
- Ao mudar de estágio, atualiza a miniatura imediatamente; o carregamento dos cartões de habilidades continua separado.
- A imagem mantém a proporção, sem cortes. A fotografia do personagem não é alterada.
- São reutilizadas as quatro artes WebP da V89. Não há novos uploads ao Supabase, novas regras ou recarregamento da ficha.

## Logo na guia

A logo original `assets/logo-rpg.png` foi convertida, sem redesenho, para:

- ICO com tamanhos de 16, 32, 48 e 64 pixels;
- PNG de 32 pixels;
- PNG de 180 pixels para atalho em dispositivos Apple.

Os links foram adicionados às 13 páginas ativas de entrada (`index.html`), login e Abismo (`rpg/`), usando caminhos relativos válidos tanto na raiz da Cloudflare quanto em uma subpasta de repositório. Os arquivos ficam em `assets/icons/`. Páginas Marvel e arquivo histórico não foram alterados.

## Verificação

Passaram **45 testes automatizados**: 28 testes de interação em DOM simulado e 17 testes de caminhos, imagens e cache. Foram executados os módulos reais com HTML das fichas e dados simulados, sem acesso ao banco real. Foram conferidas a sintaxe do JavaScript, as dimensões/canais das imagens e a integridade do ZIP.

A validação de layout visual e da aparência da guia no navegador de produção ainda deve ser feita após publicar. Navegadores podem manter o favicon anterior em cache; os novos nomes e versões minimizam esse problema.

Para repetir, com as dependências de teste da V90 instaladas:

```bash
node --test tests/ficha-interacoes-v90.test.mjs tests/racas-visuais-v89.test.cjs tests/favicon-v91.test.cjs
```

## Aplicar

Copie o conteúdo do ZIP para a raiz da cópia local de `RPG_Abismo_Oficial`, preservando as subpastas e substituindo os arquivos de mesmo nome. Não apague os arquivos que já existem. Faça commit e **Push origin** no GitHub Desktop. A Cloudflare fará a implantação automática.

Não precisa executar SQL. O pacote não publica sozinho. Abra uma nova guia do site após a implantação; se necessário, use `Ctrl + F5` uma vez.

Sugestão de commit: `Adiciona miniatura da Kagune ativa e favicon do Abismo`.
