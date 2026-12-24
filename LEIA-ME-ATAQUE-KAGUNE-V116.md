# Abismo — Ataque de Kagune em Perícias (V116)

## Instalação

Este pacote foi preparado sobre o commit `b84731a` (Kitsune V113) do repositório RPG_Abismo_Oficial. Não foi publicado nem executado no banco de produção.

1. Faça um backup do banco e dos arquivos atuais do site.
2. Execute **todo** `database/INSTALAR-ATAQUE-KAGUNE-CORRIGIDO-V115.sql` no editor SQL do Supabase. Esse é o instalador corrigido e completo: não execute o antigo SQL V114 antes dele. Requer a V113 já instalada. Ele também pode ser executado caso a V114 já esteja instalada.
3. Copie o conteúdo deste ZIP para a raiz do site, preservando as pastas e incluindo as imagens. Publique os arquivos. São necessárias as alterações de JavaScript e dos arquivos index.html, não apenas o SQL.
4. Reabra a ficha. Os arquivos alterados têm versões de cache atualizadas.

Se a instalação acusar incompatibilidade, não remova triggers, RLS ou validações. Envie o erro completo para conferir o formato real das funções. Não é necessário resetar nenhuma ficha nem reiniciar um confronto.

## Resultado

- Ghoul tem a linha **Ataque de Kagune** na tabela **Perícias**, tanto na ficha do jogador quanto na do Mestre.
- A linha e o card da habilidade usam o mesmo ataque oficial e a mesma seleção de inimigo. Não são uma rolagem livre nem uma habilidade persistente.
- Acerto: **1d20 puro**, como a Mordida. O inimigo responde com Esquiva ou Bloqueio. Dano no acerto: **1d6 + Força total**, incluindo origem e bônus racial uma vez só.
- Precisa estar vivo, com Kagunes expostas, no próprio turno de ataque de um confronto facilitado. Botão desabilitado explica a condição ausente antes do clique.
- O ataque permanece físico mesmo se outro ataque tiver sido configurado como mágico. O turno segue depois da resposta de defesa.
- O card usa a arte existente de Kagune correspondente a cada um dos quatro estágios. Os quatro arquivos WEBP estão incluídos no pacote.
- Não altera dano do HtH, Mordida, limite do Salto, Sanidade ou atributos. Não permite editar um bônus de treino fictício para o ataque.
- Mantém a aba, as anotações não salvas e a ficha sem recarregar. Clique repetido não duplica a rolagem.

## Validação e limites

Foram executados **575 testes locais, todos aprovados** (0 falhas), incluindo a suíte de regressão existente. Usam PostgreSQL via PGlite e fichas completas em Happy DOM. Incluem grupo, duelo, defesa, dano, duplicação de requisições, permissões, mudança de raça, edição do Mestre e caminhos das imagens na raiz/subpasta. O log está em `tests/resultado-v116.txt`. Rodar em `tests/`: `npm install --ignore-scripts` e `npm test`.

Esses testes não substituem validar a implantação e o esquema real do Supabase. Não foi feito teste com contas reais de jogadores em produção.

## Kitsune — trabalho ainda pendente

Este pacote **não declara a Kitsune 100% pronta** e não muda suas regras. A auditoria confirmou o fluxo existente de Raposa Espiritual, Manifestação e evoluções. Foram identificadas lacunas: outras ações ainda registram custo sem resolver todos os efeitos/passagem de turno, acerto/paralisia dos ataques não estão definidos e ilusões dependem da decisão do Mestre.

Antes de concluir a integração, confirmar com o Mestre:

1. Rolagem para acertar Raposas Flamejantes e Tempestade Flamejante: maior de até 5d20 conforme Aptidão, ou 1d20 + Aptidão, ou automático? O alvo pode responder com Esquiva/Bloqueio?
2. Paralisia da Tempestade: perde só a próxima ação ou também suas reações?
3. Efeito mecânico, resistência por Vontade e duração de Raposa Traiçoeira e Mundo da Mentira.

Não foi automatizado um efeito numérico que o compêndio deixa indefinido.
