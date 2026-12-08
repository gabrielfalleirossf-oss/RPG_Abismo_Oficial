# Abismo — habilidades Ghoul V92

Atualização sobre a versão do repositório `91babe6` ("Logo abismo").
Não é um site completo: copie os arquivos deste pacote para a pasta do seu
repositório, mantendo as subpastas. Não substitua a pasta inteira do projeto.

## Instalação — banco primeiro

1. Faça uma cópia de segurança do banco/projeto. Prefira instalar entre confrontos.
2. No Supabase do RPG, abra **SQL Editor → New query**.
3. Abra `database/GHOUL-VONTADE-HUMANA-V92-EXECUTAR.sql`, copie TODO o conteúdo,
   cole na consulta e clique em **Run**. Aguarde o sucesso.
4. Copie os arquivos do ZIP para a pasta local do RPG usada no GitHub Desktop,
   mantendo caminhos como `assets/`, `database/` e `rpg/`. Aceite substituir os
   arquivos deste pacote. Não apague os demais arquivos do site.
5. No GitHub Desktop, revise as mudanças e faça o commit:
   `Adiciona artes Ghoul e Vontade Humana ativa com recarga`.
6. Clique em **Push origin**, aguarde a implantação verde da Cloudflare e abra a
   ficha atualizada. Se o navegador mantiver arquivos antigos, use Ctrl+F5 uma vez.

O SQL pressupõe o sistema já instalado de raças V87 e confrontos V62/V60/V42.
Não precisa rodar novamente os SQLs antigos. Não reexecute a V87 depois da V92,
pois ela contém a definição anterior da habilidade. Este SQL V92 pode ser repetido.
O pacote não contém credenciais nem publica/edita seu Supabase automaticamente.

## O que mudou

- **Salto de Kagune:** arte própria de um Ghoul impulsionado por duas Kagunes.
- **Vontade Humana:** arte própria, deixa de ser passiva e ganha botão de ativação.
- Artes panorâmicas de 2172 × 724, WebP, sem cortar a composição nos cartões.
- Vontade Humana disponível a partir de **Três Kagunes** (etapa interna 2).
- Role **um d20 sem bônus**, sorteado e registrado no servidor, também pelo Mestre.
- **17–20:** até o fim da rodada atual, não perde Sanidade e pode usar magias,
  feitiços, técnicas, itens e defesas apesar dos bloqueios do instinto Ghoul.
- **1–16:** falha, sem conceder proteção ou desbloqueio.
- **Ambos os resultados:** uma tentativa a cada **3 rodadas**. Uma tentativa na
  rodada 1 libera novamente na rodada 4. Reabrir a ficha ou iniciar outra luta não
  apaga a recarga.
- Sucesso devolve o desconto de Sanidade da Kagune já registrado **na rodada atual**,
  uma única vez, limitado ao que foi realmente perdido e à Sanidade máxima.
  Exemplo: 80 → 75 → sucesso → 80. Se tinha 3 e perdeu 3, devolve 3, não 5.
- Com quatro Kagunes, a Sanidade continua permanentemente zerada, mas o sucesso
  permite agir nesta rodada. Não transforma a forma permanente em temporária.
- Salto continua exigindo Kagunes expostas (ou a forma permanente). A habilidade
  não ignora exigências físicas, custo e recarga das outras habilidades.
- Miniatura de Vontade Humana aparece abaixo da foto enquanto o efeito está ativo.
- O estado é sincronizado em tempo real entre a ficha do Mestre e a do jogador,
  inclusive quando o Mestre avança uma rodada manualmente.
- Tudo é atualizado na própria ficha: não recarrega a página, não troca de aba nem
  apaga anotações ainda não salvas ou a última rolagem exibida.

## Como contar rodadas

No confronto por turnos, uma rodada termina depois dos turnos normais dos dois
lados. Ações de ataque/defesa e ataques extras não valem rodadas extras.
Regeneração e desconto da Kagune são processados uma vez por rodada.

Fora de confronto e no modo original/livre, o Mestre recebe **Avançar rodada**
na seção da raça. Em fichas da campanha **Testes**, o dono também pode avançar.
No confronto por turnos, a contagem é automática e esse botão fica oculto.

Ativar com três Kagunes ou Sanidade zero é permitido: esta é a tentativa de
recuperar o controle. Se falhar, as restrições normais continuam.

### Instalação durante um confronto antigo

A V87 não guardava quanto de Sanidade foi realmente descontado. Ao migrar, uma
cobrança antiga já identificada não é repetida, mas também não gera reembolso
retroativo sem esse registro. Os descontos registrados pela V92 são reembolsáveis
normalmente. Por isso é melhor instalar entre confrontos.

## Conferência rápida após publicar

1. Abra uma ficha Ghoul com Três Kagunes como jogador e como Mestre.
2. Em Habilidades, confira as duas artes e o botão de Vontade Humana.
3. Ative e confira d20, sucesso/falha, recarga e histórico de rolagens.
4. Em um sucesso, confira a miniatura e os recursos sem sair da aba.
5. Avance a rodada: a proteção acaba; após três avanços, o botão libera.
6. Reabra a ficha: a recarga deve continuar correta.
7. Confira que o fantasminha, fundos raciais, favicon e edição continuam funcionando.

## Testes de desenvolvimento

Em `tests/`, instale as dependências de `package.json` e execute `npm test`.
As verificações usam o HTML/JavaScript real em Happy DOM e as migrações SQL em
PostgreSQL local via PGlite, incluindo a validação de rolagens V42. Não usam sua
conta nem modificam seu banco de produção. Não substituem a conferência visual
no navegador e no Supabase após a implantação.
