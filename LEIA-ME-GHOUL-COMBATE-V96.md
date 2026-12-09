# Ghoul — combate facilitado V96

Base: `c621d56` (inclui a guia Mensagens V95). Esta atualização integra **duelos jogador × jogador e jogador × NPC/monstro**, com controle pelo jogador ou pelo mestre. Não é uma atualização do motor de confrontos em grupo.

## Instalação

1. No SQL Editor do seu Supabase, execute **inteiro** o arquivo `database/GHOUL-COMBATE-FACILITADO-V96-EXECUTAR.sql`. Ele requer o combate V62 e as regras raciais V92/V94 já instaladas. Se faltar alguma delas, o próprio SQL avisa e interrompe a instalação. Não é necessário executá-las novamente em um banco já atualizado.
2. Copie o conteúdo deste pacote para a raiz do repositório no computador, mantendo as subpastas e substituindo os arquivos correspondentes. Não apague os demais arquivos do projeto.
3. Faça commit e **Push origin** no GitHub Desktop. Sugestão: `Integra Ghoul ao combate facilitado`.
4. Aguarde o Cloudflare concluir a publicação. Se ainda aparecer a versão anterior, use **Ctrl + Shift + R** uma vez.

Não foram executadas alterações no seu Supabase nem publicação automática. O SQL é transacional e repetível: não zera recursos nem cura fichas ao instalar. Faça a atualização fora de um duelo em andamento, preferencialmente.

## Regras integradas

| Regra | Como funciona no duelo facilitado |
|---|---|
| Regeneração Natural | +2 Vida no início do turno do Ghoul, uma vez por rodada e até o máximo, mesmo com Kagunes recolhidas. Não revive quem chegou a zero de Vida. |
| Fome Descontrolada | Uma a Três Kagunes expostas: −5 Sanidade no início do turno, uma vez por rodada. Não repete por atualizar, trocar de guia, receber popups ou fazer ataques extras. |
| Bônus raciais | Bloqueio +5 e Força acumulada das etapas entram no cálculo oficial, sem gravar novamente nos atributos-base. Presença racial entra no teste normal de Vontade. Na quarta etapa, esses bônus permanecem mesmo com as Kagunes recolhidas. |
| Sanidade de 1 a 29 | Defesa exige teste oficial de Vontade CD 15. Se passar, rola a defesa normalmente. Se falhar, recebe o golpe sem rolagem de defesa e o confronto continua; não fica preso aguardando uma ação impossível. Usar habilidades/itens também passa pela checagem racial. |
| Sanidade zero | Não pode se defender, usar itens ou habilidades, salvo Vontade Humana bem-sucedida. Há um botão para receber o golpe sem defesa; clicar em uma perícia de defesa também é resolvido pelo servidor sem defesa falsa ou crítico inventado. A Defesa existente ainda absorve dano normalmente. Sanidade zero do Ghoul não concede vitória automática ao inimigo. |
| Três Kagunes | Expostas: itens e outras habilidades bloqueados sem Vontade Humana. Recolher exige teste oficial de Vontade CD 17, ou controle já recuperado por Vontade Humana. |
| Vontade Humana | A partir de Três Kagunes: 1d20 puro, sucesso em 17+, uma tentativa a cada três rodadas mesmo na falha. Uma ação disponível no próprio turno, não uma reação livre durante a defesa. Com sucesso, libera o controle até o fim da rodada e devolve o desconto da Kagune efetivamente registrado naquela rodada (até 5). Não devolve o custo especial de expor quatro Kagunes. |
| Quatro Kagunes | Evoluir preserva a Sanidade; expor é que a zera. Bônus permanentes mesmo recolhidas. Recolher não devolve Sanidade automaticamente; depois de recolhidas, a recuperação normal volta a ser possível. |
| Salto de Kagune | Ação/Reação, com Kagunes expostas. A autorização respeita fase do combate, Sanidade e Três Kagunes. Continua sendo deslocamento/efeito narrativo definido pelo mestre, sem dano ou esquiva automática inventados. |

Os ataques físicos básicos continuam possíveis com Sanidade zero, pois a restrição definida para o Ghoul proíbe defesas, itens e habilidades, não seus ataques físicos comuns. Dieta de Humanos continua narrativa.

## Na interface

Na ficha de combate aparece um painel **Instinto Ghoul**, com estado de controle e atalhos de Expor/Recolher, Vontade Humana e Salto. Os botões respeitam ação/reação e fase do duelo. Quando necessário, aparece **Receber golpe sem defesa**.

Os testes normais de controle usam o melhor de Presença d20 (mínimo 1, máximo 5), somando o bônus de Vontade já configurado na ficha. Isso é diferente da **Vontade Humana**, que permanece 1d20 sem bônus. Os resultados oficiais ficam no histórico de dados.

Ativar/preparar habilidades conserva o comportamento já existente do site: não cria uma rolagem de ataque nem encerra automaticamente o turno. Não foi inventada uma economia nova de ações, alcance, dano ou recarga para o Salto. O mestre segue conduzindo esses efeitos narrativos.

As guias, rascunhos de descrição e resultado anterior de dados não são resetados ao controlar a Kagune. Um teste novo ocupa naturalmente a área de resultado de dados. As passivas e miniaturas anteriores continuam na ficha.

## Automação e rodadas

Os efeitos agora são executados pelo servidor na transição do turno, não apenas quando o dono abre a ficha. O relógio de rodadas e de recarga existente é reaproveitado. Uma rodada se completa após os turnos dos dois lados; ações bônus não criam rodadas extras. Não há efeitos durante votação, iniciativa ou pausa.

O mestre pode conduzir a ficha de um jogador e registrar as rolagens oficiais sem erro de autorização do histórico. Os botões de edição continuam sem disparar rolagens.

## Conferir após publicar

1. Inicie um duelo e escolha Facilitado. Faça a Iniciativa.
2. Confira +2 Vida/−5 Sanidade no início do turno com Kagune exposta. Atualize a ficha e confira que não cobra de novo.
3. Coloque Sanidade 29 e tente defender: confira o teste CD 15. Com falha, o golpe deve ser resolvido e o duelo deve continuar.
4. Com Sanidade zero, confira a opção de receber o golpe sem defesa. No próprio turno, use Vontade Humana quando disponível.
5. Em Três Kagunes, confira bloqueio de item/habilidade e teste CD 17 para recolher.
6. Em Quatro Kagunes, confira bônus permanentes e Sanidade zerada somente ao expor.

A publicação e estes testes na sua conta ainda precisam ser feitos. Os testes locais e seus limites estão em `VERIFICACAO-GHOUL-COMBATE-V96.md`.
