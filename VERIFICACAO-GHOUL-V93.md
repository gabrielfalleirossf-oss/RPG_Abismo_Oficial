# Verificação Abismo V93

Base preservada: `0b9eeb8aa144df92ab7350f9dd7d5b5bad295cbf` — Habilidade de raças.

102 testes automatizados passaram, sem falhas:

- Interações nas fichas reais de jogador/Mestre em Happy DOM 21.0.4.
- Migrações V87, V92 e V93 em PostgreSQL local via PGlite 0.6.2.
- Repetição da V93 sem duplicar registros, trocar seus IDs, curar o personagem
  ou apagar a proteção/recarga já gravada de Vontade Humana.
- Salto de Kagune como Ação/Reação no banco e no cartão.
- Disponibilidade e proteção das sete passivas por etapa, retirada ao trocar
  de raça e preservação das habilidades comuns.
- Limites de Sanidade 0, 1, 29 e 30, exposição da Kagune, etapa final e suspensão
  das restrições durante Vontade Humana bem-sucedida.
- Miniaturas e estados dos cartões atualizados sem recarga da página, mantendo
  aba, foto, anotações, rolagem, edição, transparência e os demais efeitos ativos.
- Regressão das regras V92 de d20, recarga, reembolso, autorização e RLS.
- Caminhos das sete artes sob raiz/subpasta, além dos seis fundos, quatro artes
  de Expor Kagune e favicon das treze páginas Abismo.
- Inspeção das sete novas artes, todas com 2172 × 724 pixels (3:1), WebP.
- `node --check` e `git diff --check` sem erros.

Os testes não acessaram a conta do usuário nem alteraram o Supabase ou o site
público. A migração deve ser executada e os arquivos publicados pelo usuário.
Não foi feita uma verificação visual em navegador real neste ambiente: Happy DOM
verifica estrutura e comportamento, não a renderização dos pixels da página.

Regeneração Voraz e 1000-7 não foram adicionadas: aguardam confirmação de regras.
