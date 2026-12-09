# Verificação — Ghoul no combate facilitado V96

## Testes locais

173 testes aprovados: 25 de integração SQL V96, 12 de interface V96 e 136 verificações anteriores (incluindo atualização da expectativa de cache de Vontade Humana para a V96).

- PostgreSQL/PGlite executando os SQL reais V87, V92, V94, V62 e V96, incluindo reinstalação da V96.
- Regras automáticas com ficha fechada, limites de recursos, repetição de eventos, ações bônus e mudança de rodada.
- Bloqueio racial, Força acumulada, bônus editados e preservação dos atributos-base.
- Limites de Sanidade 0/29/30, teste oficial de controle, sucesso/falha, ausência de defesa e continuidade do combate.
- Vontade Humana: dado puro, reembolso, fase de uso, duração e recarga por três rodadas de ações reais.
- Quatro Kagunes, recolhimento, Salto como reação e restrições de itens/habilidades.
- Autorizações, funções internas sem acesso direto, bloqueio da antiga RPC com aprovação de teste enviada pelo cliente, controle do mestre/NPC e preservação de vitória por dano letal.
- Não aplicação da integração automática ao modo Original, duelos sem Ghoul e Marvel.
- Happy DOM executando os módulos reais de interface/turnos, com Supabase simulado, para jogador e mestre: atalhos, envio de ações, falhas, troca de fase, rascunhos e ausência de recarregamento.
- Regressões anteriores de raças, imagens, passivas, ícones, interações, SQL e mensagens.

Não houve acesso ao banco real, publicação automática nem captura visual em navegador completo. Os testes de interface verificam comportamento/DOM; a aparência final precisa ser conferida no site publicado.

## Executar novamente

Na pasta `tests`:

```sh
npm install
npm test
```

Somente os testes novos:

```sh
npm run test:ghoul-combate
```
