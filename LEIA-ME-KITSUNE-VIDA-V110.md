# Abismo V110 — Kitsune e Vida por Resistência

## Instalação

Base conferida: `fc9b7a9` (Coração de sangue, V109).

1. No Supabase, execute **primeiro** `database/KITSUNE-HABILIDADES-V110-EXECUTAR.sql` e **depois** `database/VIDA-RESISTENCIA-V110-EXECUTAR.sql`. O SQL avulso da entrega reúne os dois, nessa ordem.
2. Extraia o ZIP na raiz do projeto, mesclando as pastas e substituindo somente os arquivos correspondentes.
3. Faça commit/push, espere a publicação e atualize as fichas do Mestre e dos jogadores com Ctrl+Shift+R.

Não houve publicação nem alteração no banco de produção durante a preparação desta atualização. As migrações são repetíveis. Instale preferencialmente fora de uma sessão em andamento.

## Vida e Resistência

Para as **fichas de personagem do Abismo**:

`Vida máxima = 15 + 5 × máx(0, Resistência base + bônus de origem + bônus raciais ativos)`

A regra usa a mesma Resistência exibida na ficha. Aumentar o máximo **não cura**, inclusive ao expor Kagune ou ativar Eclipse. Reduzir o máximo limita a Vida atual ao novo teto. Uma ficha com 0 de Vida não é revivida por ganhar Resistência. Personagens novos nascem com a Vida cheia correspondente à origem e à raça presentes na criação.

Exemplos: RES total 0 → Vida máxima 15; RES 3 → 30; RES 8 → 55. Penalidades não reduzem a Vida máxima para menos de 15. Os atributos-base não são adulterados para incorporar bônus.

As fichas existentes são recalculadas sem cura. Antes da primeira conversão, uma cópia privada da ficha é registrada em `vida_backup_v110`, com RLS e sem acesso direto dos clientes. A tabela serve para recuperação administrativa, não há botão de desfazer. NPCs/monstros continuam com os valores livres definidos pelo Mestre; Marvel não é alterado por essa regra. No editor do Mestre do Abismo, a Vida máxima passa a ser somente leitura, pois é derivada da Resistência.

## Kitsune: 15 cartões com arte individual

| Etapa mínima | Habilidades/características adicionadas |
| --- | --- |
| Duas Caudas | Natureza Espiritual; Remanifestação; Raposa Espiritual; Extinção das Caudas; Núcleo Espiritual; Ferimento Espiritual; Raposas Flamejantes; Hiraishin |
| Quatro Caudas | Raposa Traiçoeira; Proteção da Raposa |
| Seis Caudas | Raposa da Tempestade Flamejante; Hiraishin Iryo; Mundo da Mentira; Blindagem da Raposa de Nove Caudas |
| Nove Caudas | Jardim das Almas Renascidas |

Os cartões aparecem conforme o estágio, participam dos filtros já existentes e usam as próprias artes tanto no cartão quanto nos ícones de efeitos ativos. Habilidades comuns, inventário e outras raças são preservados. A evolução concede as novas caudas da etapa; simplesmente atualizar a página ou sincronizar não regenera caudas sacrificadas.

## Controles e automações

- Custos de Energia Mágica e caudas saudáveis são descontados no servidor. Caudas feridas não podem alimentar habilidades. O botão fica bloqueado com o motivo antes do clique.
- Hiraishin, Hiraishin Iryo e Tempestade têm recarga de quatro rodadas. Proteção e Blindagem controlam um uso por confronto. Recargas sobrevivem a atualizar/abrir a ficha.
- Proteção cura 50% da Vida máxima e Blindagem 75%, arredondando para cima e limitando ao máximo, sem ressuscitar. O jogador escolhe o alvo da mesma campanha. Hiraishin Iryo permite teleporte (quantidade 0) ou transferência de 1 a 30 de Vida própria, cobrando duas caudas adicionais; não permite criar Vida do nada nem ultrapassar o que o alvo pode receber. O Mestre confirma vínculo e permissão antes do uso.
- Raposa Espiritual tem botão próprio para encerrar. Regenera uma cauda a cada rodada; não recupera ferimentos sem descanso completo confirmado pelo Mestre.
- No grupo facilitado, Raposa não ataca nem rola defesa e recebe dano dobrado. Espírito Menor evita golpes físicos, mas não mágicos. Jardim evita dano durante sua duração. As regras narrativas de deslocamento, maldições, visão espiritual e ataques especificamente direcionados às caudas continuam sendo conduzidas pelo Mestre.
- O corpo chegar a 0 de Vida ou ficar sem caudas coloca a forma espiritual no estado racial. Isso **não ressuscita automaticamente um participante eliminado** do confronto: o Mestre conduz o retorno à cena e o combate não é reiniciado à força.
- A Reserva de Manifestação exige **100 de Energia**, conforme decisão do Mestre. O Mestre confirma a doação de um aliado ou a disputa de Aptidão Mágica contra Vontade (absorção 1d10), ajusta a Energia cedida no doador e registra o valor absorvido no painel. A remanifestação devolve uma cauda, 20% da Vida máxima (arredondados para cima) e 0 PM. Não é uma cura gratuita acionável pelo jogador.
- Jardim sacrifica nove caudas, dura três rodadas, tem recarga de três sessões e impede remanifestar no restante da sessão atual e na seguinte. Imobilidade, ressurreição/cura dos aliados marcados e +15% de dano coletivo exigem a condução do Mestre; o site não inventa marcas ou alvos nem aplica ressurreição em toda a campanha.

As rodadas avançam automaticamente nos confrontos. Fora deles, o Mestre pode avançar uma rodada pelo painel, sem recarregar a página. O Mestre também marca Espírito Menor, quantidade de caudas feridas, descanso completo e início da próxima sessão. Os controles privados não ficam disponíveis para jogadores.

**Limite desta entrega:** o combate automático específico de formas da Kitsune está integrado ao confronto em grupo facilitado. No duelo legado, o Mestre ainda conduz imunidades, bloqueios de ação e dano dobrado das formas. As habilidades ofensivas registram custo e recarga, mas acerto, alvo, explosões, paralisia, ilusões e efeitos espaciais continuam narrativos — isso é informado no cartão e na confirmação. Não são ataques d20 automáticos novos.

## Validação

**486 testes passaram, sem falhas.** Testes SQL usam PostgreSQL/PGlite e a cadeia real de migrações até V109. Os testes de interface usam Happy DOM, com seleção de alvo, cancelamento sem custo, pré-requisitos, autorização, recargas, integração nas fichas completas do jogador e Mestre e ausência de reload. As 15 artes foram inspecionadas; os originais foram preservados e os arquivos WebP estão no projeto. Os prompts e os caminhos das artes estão em `ARTES-KITSUNE-V110.md`. Não houve teste visual em navegador real nem teste no banco de produção.
