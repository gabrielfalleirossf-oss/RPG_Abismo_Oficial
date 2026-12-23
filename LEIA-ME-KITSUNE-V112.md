# Kitsune V112 — evoluções e painel de caudas

Patch preparado sobre `128e5f2` (Kitsune). Nenhuma alteração foi publicada automaticamente no site ou executada no seu Supabase.

## Instalar

1. No SQL Editor do Supabase, execute todo o arquivo `database/KITSUNE-EVOLUCOES-CAUDAS-V112-EXECUTAR.sql`. Ele requer a Kitsune V110 já instalada (inclusive se ela foi instalada pelo pacote V111). Em caso de erro, pare e envie a mensagem; não desative os gatilhos ou o RLS.
2. Extraia o ZIP na raiz do projeto, preservando as pastas, e publique os arquivos alterados pelo fluxo habitual do seu repositório.
3. Depois que a publicação terminar, atualize a ficha com Ctrl+Shift+R.

O SQL V112 já contém a correção de validação de atributos V111. Não é necessário executar novamente o instalador completo V110/V111. Os arquivos históricos V111 incluídos são referências e dependências dos testes.

## Evoluções substituem as versões antigas

A partir da etapa Seis Caudas, estas versões antigas deixam de aparecer e de poder ser usadas:

| Versão antiga | Versão evoluída |
| --- | --- |
| Hiraishin | Hiraishin Iryo |
| Raposas Flamejantes | Raposa da Tempestade Flamejante |
| Raposa Traiçoeira | Mundo da Mentira |
| Proteção da Raposa | Blindagem da Raposa de Nove Caudas |

São 8 habilidades em Duas Caudas, 10 em Quatro Caudas, 10 em Seis Caudas e 11 em Nove Caudas. As 15 artes existentes continuam sendo usadas nas etapas correspondentes. O filtro da interface também oculta linhas antigas em cache; o servidor valida a etapa e impede usar uma versão substituída. Rebaixar a etapa restaura o repertório adequado.

## Entendendo as caudas

- **Presentes:** caudas atuais, incluindo as feridas. O máximo é 2, 4, 6 ou 9 conforme a etapa.
- **Saudáveis:** presentes menos feridas. Apenas estas podem ser sacrificadas pelas habilidades.
- **Feridas:** continuam presentes, mas estão indisponíveis para alimentar habilidades.
- **A recuperar:** máximo menos presentes; corresponde às caudas ausentes.

Exemplo em Nove Caudas: 7 presentes e 2 feridas deixam 5 saudáveis para gastar e 2 ausentes para recuperar. Usar uma habilidade desconta seu custo automaticamente. Não é necessário ajustar o total manualmente.

**Raposa Espiritual** recupera uma cauda ausente por rodada. Feridas exigem descanso completo nessa forma, confirmado pelo Mestre. Gastar caudas não reduz a etapa racial ou seus bônus.

**Espírito Menor:** ficar sem caudas ou chegar a zero de Vida leva a essa forma. A Reserva de Manifestação é separada da Energia Mágica comum: o Mestre confirma a energia absorvida. Ao chegar a 100, a Kitsune retorna com uma cauda, 20% da Vida máxima e zero de Energia Mágica. Os bloqueios do Jardim continuam valendo.

## Painel

Os quatro números ficam separados e a forma recebe nome legível. A Reserva de Manifestação tem barra e explicação própria. “Como funcionam as caudas?” traz a ajuda no próprio site.

“Ajustes do Mestre” começa recolhido. Ali estão os controles manuais de caudas presentes, feridas, absorção, forma, descanso, rodada fora de confronto e sessão. Botões indisponíveis explicam a condição necessária. Durante o confronto as rodadas avançam automaticamente.

Atualizações preservam os controles abertos, o campo em edição e as anotações não salvas. Uma leitura antiga não pode sobrescrever uma cauda que acabou de ser gasta.

## Segurança e verificação

O patch não zera fichas nem reinicia caudas, feridas, reservas, recargas, Vida, PM, XP ou inventário. Não altera as regras de Resistência, Ghoul ou Vampiro. Somente as habilidades raciais Kitsune substituídas ou fora da etapa são removidas da ficha; habilidades comuns são preservadas. RLS e autorização do Mestre continuam ativos.

Verificação local: testes de SQL em PostgreSQL/PGlite e interface em Happy DOM, incluindo fichas completas de jogador/Mestre, migração repetida, evolução/rebaixamento, permissões e preservação de recursos. Isso não substitui a conferência após publicar no ambiente real.
