# Fundos raciais e Expor Kagune — V89

Base: branch `main`, commit `854ee0e0a31dc1f2f983c5e5dd395d29a76ae3f0`.

## O que foi corrigido

O sistema atual define `--raca-fundo` somente no painel de progressão. Não há módulo ativo que aplique o cenário à ficha inteira. A versão antiga de estilos raciais foi arquivada e não é carregada pelos HTML atuais. O fundo padrão `.fundo` também tem uma camada de cor opaca.

O novo módulo compartilha o mesmo comportamento entre mestre e jogador: lê a raça do personagem que a ficha já carregou, usa os cenários existentes e coloca uma camada fixa atrás da interface. O fundo padrão é ocultado apenas enquanto existe um cenário racial válido. As superfícies ficam parcialmente translúcidas, sem reduzir a opacidade de textos, imagens ou botões. Sem raça definida, o fundo padrão volta. A escolha manual de cor continua disponível.

## Imagens de Expor Kagune

Somente a habilidade racial cuja `chave_racial` é `controle-kagune` recebe a arte automática:

| `etapa_raca` | Arte |
| --- | --- |
| 0 | 1 kagune |
| 1 | 2 kagunes |
| 2 | 3 kagunes |
| 3 | 4 kagunes |

Os quatro arquivos WebP preservam os 2172 × 724 pixels das artes aprovadas. O enquadramento usa proporção 3:1 e `object-fit: contain`, sem cortar tentáculos. A arte representa a habilidade do estágio, mesmo quando as Kagunes estão recolhidas; o estado ativo continua sendo mostrado pelo sistema existente.

## Publicar

1. Copie as pastas e arquivos do pacote de atualização para a raiz da cópia local de `RPG_Abismo_Oficial`, preservando as subpastas. Substitua os arquivos de mesmo nome; não apague o restante do projeto.
2. Faça o commit e envie com **Push origin** no GitHub Desktop.
3. Aguarde a implantação automática da Cloudflare e abra novamente a ficha. Se uma aba antiga permanecer aberta, use `Ctrl + F5` uma vez.

Sugestão de commit: `Corrige fundos das racas e adiciona artes da Kagune por estagio`.

Não é necessário executar SQL, alterar permissões ou reenviar imagens ao Supabase. Este pacote não publica por conta própria: a publicação ocorre após o push do repositório.

## Escopo e testes

- Os mesmos módulos atendem jogador e mestre.
- As regras raciais, custos, bônus, passivas, reset e funções do banco não foram alterados.
- Os HTML do Abismo e os carregadores de recursos usam novas versões de cache.
- As páginas Marvel não carregam o módulo visual novo; o seletor de artes também recusa esse universo.
- Atualizações recebidas por `rpg:ficha-atualizada` reaplicam o fundo e atualizam a arte quando raça/estágio mudam.

Testes sem dependências: `node --test tests/racas-visuais-v89.test.cjs`. Conferem os caminhos e a existência das dez imagens, os quatro estágios, aplicação/remoção de cenários, tema manual, limites de valores, exclusão de habilidades não raciais e carregadores das páginas.

Teste de integração local adicional: `tests/racas-visuais-v89.browser.cjs`. Usa Playwright e autenticação/dados simulados; não faz requisições nem alterações no banco real. Esse teste de navegador não foi executado neste ambiente: o executável Chromium não está instalado e seu download foi bloqueado. Portanto, a aparência final ainda precisa ser conferida no navegador após a implantação.

Para executar, com Node.js, Playwright e Chromium instalados:

```bash
# Terminal 1, na raiz do repositório
python -m http.server 8765 --bind 127.0.0.1

# Terminal 2, na mesma raiz
node tests/racas-visuais-v89.browser.cjs
```

O teste de navegador foi preparado para cobrir as seis raças e quatro artes nos dois perfis, troca de raça/estágio, dados, reset exclusivo do mestre, tema manual, limpeza do fundo, celular e publicação sob subpasta de repositório. Os arquivos de cenários já existentes em `assets/` são reaproveitados.
