# Abismo V94 — passivas visíveis e exposição de Quatro Kagunes

Esta correção usa como base o commit `8662927` (Habilidades passivas do Ghoul).
Ela corrige tanto o código da ficha quanto as funções do banco. **Push no GitHub
não executa arquivos SQL no Supabase.**

## Primeiro: atualizar o banco do RPG

1. Faça uma cópia de segurança e prefira instalar entre confrontos.
2. No **mesmo projeto Supabase usado pelo RPG**, abra SQL Editor → New query.
3. Abra `database/GHOUL-CORRECAO-COMPLETA-V94-EXECUTAR.sql` deste pacote.
4. Copie TODO o conteúdo, cole no editor e clique em Run.
5. Confira o sucesso e a tabela final com `versao_instalada = 94`.

O SQL avulso entregue junto do ZIP tem o mesmo conteúdo e também pode ser usado.

**Basta o SQL V94** para esta correção. Ele inclui a sincronização das passivas e
do Salto, mesmo se você não tiver executado a V93. A V92 é o pré-requisito: se o
SQL avisar que ela falta, execute a V92 já existente no projeto e depois a V94.
Não reexecute V87, V92 ou V93 depois de aplicar a V94, pois são versões antigas.

## Depois: atualizar os arquivos do site

1. Copie os arquivos do ZIP para a pasta local do RPG, mantendo as subpastas.
   Aceite substituir os arquivos deste pacote, sem apagar o resto do projeto.
2. No GitHub Desktop, revise e faça o commit:
   `Corrige passivas Ghoul e Sanidade ao expor quatro Kagunes`.
3. Clique em Push origin e aguarde a implantação verde na Cloudflare.
4. Abra a ficha e, se o navegador guardar a interface antiga, use Ctrl+F5 uma vez.

## O que estava acontecendo com as passivas

O print mostrava os registros anteriores: Salto como Ação e nenhuma passiva,
apesar de os arquivos V93 já estarem no repositório. Isso é compatível com SQL
não aplicado, aplicado em outro projeto, ou substituído por um SQL mais antigo.
Sem acesso ao banco autenticado, não é possível afirmar qual dessas causas ocorreu.

A V94 sincroniza as passivas existentes e corrige Salto para Ação/Reação. A ficha
também espera essa sincronização inicial antes de buscar os cartões, evitando
perder uma atualização por diferença de tempo entre o carregamento dos módulos.

Na aba Habilidades, aparece a contagem **V94 · 5/5 ou 6/6 passivas raciais
carregadas**, conforme a etapa. Se o banco estiver antigo ou a conferência falhar,
há um aviso visível com o nome do SQL e o botão **Conferir novamente**. Esse botão
atualiza os cartões sem recarregar a página.

## Regra correta das Quatro Kagunes

| Evento | Sanidade | Bônus raciais |
| --- | --- | --- |
| Evoluir para Quatro Kagunes | Mantém o valor anterior; começa recolhida | Permanentes |
| Permanecer com elas recolhidas | Não é zerada por estar na quarta etapa | Permanentes |
| Expor as quatro | Zera naquele momento | Permanentes |
| Tentar recuperar Sanidade com as quatro expostas | Continua em zero | Permanentes |
| Recolher as quatro | Não devolve pontos automaticamente | Permanentes |
| Recuperar Sanidade depois de recolher | Permitido pelas regras normais | Permanentes |

O botão de exposição fica disponível na quarta etapa; não mostra mais a opção
desativada "Forma permanente". Ele avisa que expor zera Sanidade e pede confirmação.
A miniatura de Kagune aparece somente com exposição real. Predador Completo tem
sua própria miniatura e continua ativo mesmo com as Kagunes recolhidas.

Sanidade zero ainda impede manipular Kagunes e usar habilidades, conforme a regra
Ghoul já definida. **Vontade Humana pode ser tentada** e, com 17+, permite recuperar
o controle nesta rodada, inclusive para recolher. Sua proteção não anula nem
reembolsa o custo especial de zerar a Sanidade ao expor as quatro Kagunes.

Salto de Kagune é Ação/Reação, mas continua exigindo Kagunes realmente expostas.
Os bônus permanentes da quarta etapa não significam exposição permanente.

Também foi corrigida uma regra antiga de confronto que tratava Sanidade zero
como derrota automática: para Ghoul de Abismo, isso é descontrole racial, não
derrota. Vida zero continua encerrando o confronto. As outras raças/NPCs mantêm
o comportamento anterior.

### Se uma ficha já foi zerada pelo erro antigo

Esta atualização **não inventa o valor anterior nem restaura fichas em massa**.
Depois de executar o SQL, com as Kagunes recolhidas, o Mestre pode corrigir a
Sanidade pelo lápis da ficha. O reset de recursos também funciona recolhida,
mas lembre que ele restaura Vida e Defesa junto; use a edição se quiser mudar
somente a Sanidade.

## O que foi preservado

- As sete passivas e as artes V93; Vontade Humana continua ativável, não passiva.
- Regeneração de 2 de Vida, perda de 5 de Sanidade nas etapas anteriores,
  teste puro de Vontade Humana em 17+ e uma tentativa a cada três rodadas.
- Aba aberta, rascunhos, última rolagem, foto, fantasminha, fundos e favicon.
- Nenhuma restauração automática de recursos, alteração de XP ou de atributos.
- Regeneração Voraz e 1000-7 continuam aguardando confirmação das regras.

## Conferência rápida

1. Abra uma ficha Ghoul como jogador e Mestre; confira contagem das passivas.
2. Confirme Salto com Ação/Reação e os cartões com suas imagens.
3. Evolua uma ficha de treino para quatro Kagunes: a Sanidade não deve cair.
4. Exponha as quatro: a Sanidade deve zerar sem recarregar a ficha ou encerrar
   automaticamente o confronto por isso.
5. Obtenha sucesso em Vontade Humana, recolha e confira que não houve cura gratuita.
6. Com elas recolhidas, teste a recuperação de Sanidade autorizada.

O site público e o banco real não foram alterados por nós. São necessários o SQL
e a publicação acima. Os testes automatizados não substituem a conferência visual
no navegador e na sua conta após a implantação.
