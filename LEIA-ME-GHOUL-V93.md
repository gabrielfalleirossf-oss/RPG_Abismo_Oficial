# Abismo V93 — passivas do Ghoul e Salto de Kagune

Base: commit `0b9eeb8` (Habilidade de raças / V92).
Pacote incremental: preserve o projeto e copie apenas estes arquivos, mantendo
as subpastas. O site público e o banco de produção não foram alterados por nós.

## Instalação

1. Faça uma cópia de segurança e prefira instalar entre confrontos.
2. No Supabase, abra SQL Editor → New query.
3. Copie e execute TODO o conteúdo de
   `database/GHOUL-PASSIVAS-SALTO-V93-EXECUTAR.sql`.
4. Se aparecer o aviso de pré-requisito, execute antes o SQL V92 que já está na
   pasta `database/` do seu projeto. Depois execute novamente a V93.
5. Copie o conteúdo do ZIP para a pasta local do RPG usada no GitHub Desktop.
   Aceite substituir os arquivos do pacote; não apague a pasta inteira do site.
6. Revise e faça o commit: `Adiciona passivas Ghoul e Salto como Ação/Reação`.
7. Clique em Push origin, aguarde a implantação verde na Cloudflare e confira.
   Se necessário, use Ctrl+F5 uma única vez para atualizar o cache do navegador.

A V93 pode ser executada novamente sem duplicar passivas. Não reexecute os SQLs
V87/V92 depois da V93: eles contêm a versão anterior da sincronização racial.

## Mudanças

Salto de Kagune passa a **Ação/Reação**, tanto no cartão quanto no registro do
banco. A imagem e as demais regras do Salto foram preservadas. Vontade Humana
continua uma habilidade ativável, não uma passiva, com d20 puro, sucesso em 17+
e uma tentativa a cada três rodadas.

Cada passiva abaixo tem um cartão protegido, sua própria arte panorâmica e uma
miniatura na ficha de combate quando sua condição está ativa:

| Passiva | Disponibilidade | Quando aparece como efeito ativo |
| --- | --- | --- |
| Dieta de Humanos | Todas as etapas | Sempre; restrição alimentar narrativa |
| Fome Descontrolada | Todas as etapas | Kagune exposta nas etapas 1–3, sem proteção de Vontade Humana |
| Regeneração Natural | Todas as etapas | Sempre; mantém os 2 de Vida por rodada já definidos |
| Instinto Canibal | Todas as etapas | Sanidade de 1 a 29, sem proteção de Vontade Humana |
| Descontrolado | Todas as etapas | Sanidade zerada, sem proteção de Vontade Humana |
| Fera Enjaulada | Três Kagunes | As três Kagunes expostas, sem proteção de Vontade Humana |
| Predador Completo | Quatro Kagunes | Permanente, sem exigir exposição |

As passivas condicionais permanecem disponíveis para consulta em Habilidades,
mas não aparecem como ativas no combate fora da condição. Seus botões mostram
"Passiva ativa · automática" ou "Passiva condicional · inativa" e não são clicáveis.

Vontade Humana bem-sucedida suspende os ícones de Fome, Instinto, Descontrolado e
Fera Enjaulada nesta rodada. Dieta, Regeneração e Predador não são desligados.
Quando a proteção termina, os ícones necessários voltam automaticamente.

## Regras preservadas e limites desta atualização

- Regeneração: **2 de Vida por rodada**, não 3; abrir a ficha não concede cura extra.
- Kagune exposta: **5 de Sanidade**, conforme o sistema atual, sem uma segunda
  cobrança por adicionar o cartão da passiva.
- Instinto Canibal: **15 ou mais** em Vontade. Descontrolado impede defesas, itens
  e habilidades; Vontade Humana ainda pode ser tentada para recuperar o controle.
- Fera Enjaulada: na etapa de três Kagunes, itens e habilidades ficam bloqueados;
  para recolher a Kagune, o teste continua exigindo **17 ou mais**.
- Predador Completo mantém os bônus permanentes e Sanidade zerada já existentes.
- Dieta é descritiva/narrativa: não foi criado um sistema de alimentação.
- Fome usa a condição de exposição já existente. Não adiciona bônus extras nem
  detecção automática de sangue. Não foram importados os custos antigos do PDF.
- **Regeneração Voraz** e **1000-7** ficam fora deste pacote enquanto suas regras
  não forem confirmadas, pois podem contrariar os valores atualizados acima.
- Sem mudança em Uchiha, Marvel, bônus comuns, equipamentos, XP ou atributos.

Nada desta atualização exige recarregar a página ao jogar. São preservados a aba,
os rascunhos não salvos, a última rolagem, o fantasminha, fundos e favicon.

## Conferência depois de publicar

1. Abra uma ficha Ghoul como jogador e como Mestre. Veja as passivas em Habilidades.
2. Confira Salto com selo Ação/Reação e Vontade Humana ainda ativável.
3. Em combate, veja as miniaturas de Dieta e Regeneração abaixo da foto.
4. Exponha a Kagune: Fome aparece; com três Kagunes, Fera também aparece.
5. Reduza Sanidade para 29: Instinto aparece. Ao chegar a zero, Descontrolado o
   substitui. Isso não altera a rolagem que estava exibida nem a aba aberta.
6. Em um sucesso de Vontade Humana, as restrições ficam suspensas nesta rodada.
7. Na forma final, Predador Completo aparece mesmo sem Kagunes expostas.

## Testes

Em `tests/`, instale as dependências do `package.json` e execute `npm test`.
As verificações usam Happy DOM para o HTML/JS real e PGlite para SQL local,
sem acessar sua conta. Ainda é necessária uma conferência visual no navegador
e uma conferência do banco real após executar o SQL e publicar os arquivos.
