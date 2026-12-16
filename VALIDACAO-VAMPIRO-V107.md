# Validação — Vampiro V107

Base: commit `2a943da` (Vampiro V106). Pacote incremental; não houve publicação nem acesso ao Supabase de produção.

- **408 testes aprovados, zero falhas** na suíte completa.
- PostgreSQL/PGlite: catálogo, troca de estágios, HtH com d5, Mordida com um d20 puro e dano d7, defesa do inimigo, passagem de turno, liberação da Soberania por acerto confirmado e recusa após erro.
- Grupo e duelo legado: reação física automática; ataque mágico recusado antes da cobrança; custos e limites preservados.
- Sangue Puro/Contaminado: duas rodadas reais do confronto; atualizações de tela não descontam duração; limpeza manual recusada.
- Inventário: criação com 1–50, desconto exato, conteúdo parcial, consumo sem ultrapassar o máximo, deduplicação de tentativas, proteção contra falsificação/duplicação e autorização por proprietário/Mestre.
- Happy DOM: seletor arrastável, prévia do coração, imagens, bloqueios explicativos, evolução de Névoa para Enxame, escolha/cancelamento do alvo, declaração física/mágica e preservação da página sem reload.
- Regressões de Ghoul, Uchiha, votação, animação de início, resultados e permissões aprovadas.
- Instalação SQL executada duas vezes em testes para verificar repetibilidade.
- Verificadas a sintaxe dos JavaScript modificados e a ausência de problemas em `git diff --check`.

Não foi realizado teste visual em navegador real nesta execução. As regras narrativas/custos ainda não definidos da Soberania Aprimorada continuam explicitados no LEIA-ME; não foram inventados valores.
