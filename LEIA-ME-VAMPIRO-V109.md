# Vampiro V109 — corações de sangue e Enxame Noturno

## O que mudou

- Corações de sangue no inventário usam uma arte exclusiva: um coração de cristal carmesim. A habilidade Armazenamento Sanguíneo mantém a arte anterior. A troca vale para corações já existentes e novos, sem alterar a quantidade de Sangue armazenada.
- A imagem do item usa enquadramento inteiro, sem cortar o coração no banner do cartão. Os demais itens não mudam.
- Enxame Noturno como **reação** custa os mesmos 20 de Sangue, garante a esquiva de um golpe físico sem rolagem de defesa e se encerra imediatamente. Não deixa transformação nem imunidade solar para o turno seguinte. Golpes mágicos continuam não sendo evitados por essa reação.
- Enxame Noturno como **ação** continua mantendo a forma até o jogador encerrá-la. Corpo de Névoa não foi alterado nesta versão.
- O botão e a confirmação indicam quando o uso será uma reação instantânea. Sem o SQL V109, essa reação fica bloqueada com a instrução de instalação; ela não é apresentada como corrigida enquanto o banco ainda usa a regra antiga.

O encerramento é feito no servidor, na mesma transação da esquiva e do custo. Funciona no confronto em grupo e no duelo legado. Repetir a mesma tentativa não desconta Sangue novamente.

## Instalar

1. Execute `database/VAMPIRO-CORACOES-ENXAME-V109-EXECUTAR.sql` no Supabase. O SQL avulso entregue é idêntico. Requer a versão Vampiro V107 que já estava no projeto.
2. Extraia o ZIP na raiz do projeto e mescle as pastas. Substitua apenas os arquivos correspondentes, sem excluir a pasta inteira do site.
3. Faça commit/push, espere a publicação e atualize com **Ctrl+Shift+R**. Os dois jogadores devem atualizar suas abas antes do próximo teste.

A instalação não apaga itens, não muda as reservas de Sangue e não encerra formas que já estavam ativas. Formas antigas que ficaram presas por uma reação da V107 ainda podem ser encerradas pelo botão existente. As novas reações não deixam esse estado residual.

O pacote foi conferido contra o commit `e5b8496` (Resete de ficha) e preserva o reset de ficha V108 publicado anteriormente. Não é necessário reinstalar seu SQL de reset para estas duas correções do Vampiro. O ZIP contém apenas arquivos novos ou diferentes dessa base; mesclar as pastas mantém todo o restante do projeto.

## Validação e limites

**450 testes passaram, sem falhas.** Os testes incluem a cadeia de SQL de combate/racial até V107 em PostgreSQL/PGlite e a interface em Happy DOM. Verificam reação física e mágica, ação persistente, custo, repetição da tentativa, autorização, falta de Sangue, fim da imunidade solar, duelo e grupo, falha transacional, novas imagens no inventário do jogador e do Mestre e preservação da V108. Não houve alteração no banco de produção nem publicação do site por esta entrega. Não houve validação visual em navegador real.

## Arte do coração

Arquivo de projeto: `assets/vampiro/itens/coracao-sangue-v109.webp`.

Gerada com a ferramenta integrada de imagens; não usa a imagem de habilidade como substituta. O original está preservado e o arquivo final foi incluído no projeto. O WebP tem resolução 1536 × 1024 e aproximadamente 157 KB, com o mesmo enquadramento do original. Prompt usado:

> Use case: stylized-concept. Asset type: polished inventory item illustration for a gothic dark fantasy RPG website named Abismo. Primary request: one crystallized blood heart, clearly an enchanted portable reserve item, not a scene showing a vampire. Subject: a single exquisite crimson ruby crystal sculpted into a stylized anatomical heart silhouette, angular translucent gemstone facets, faint inner red glow and vein-like magical light, elegant not gory. Set it resting on nearly black gothic stone, subtle crimson ambient reflections. Style/medium: high-detail dark fantasy game item concept art, painterly anime-influenced rendering matching an adult gothic fantasy world, refined cinematic material lighting. Composition/framing: landscape 3:2, heart centered and large enough to read at thumbnail size, ample dark space on left and right, keep complete heart inside central half of the frame, safe for a wide 3:1 center crop on an inventory card. Palette: obsidian black, wine red, luminous ruby crimson, subtle silver highlights. Constraints: no people, no hands, no vampire, no box, no chest, no text, no numbers, no border, no logos, no watermarks. Heart is crystalline magical object, not a bleeding organ.
