# Fada no combate facilitado — V119

Atualização sobre o commit `84a86d9` (fada foda), que contém a integração V118. Mantém as artes e regras confirmadas pelo Mestre; completa os controles na aba Combate e o indicador de vez do Guardião.

## Instalar

1. Faça backup do banco e do projeto.
2. No SQL Editor do Supabase, execute **um único arquivo completo**: `database/INSTALAR-FADAS-FACILITADO-V119.sql`. O arquivo separado `Abismo-Instalar-Fada-Facilitado-V119.sql` tem o mesmo conteúdo. Não precisa executar os dois, nem executar a V118 separadamente. O instalador aceita a base V117 ou a V118 e usa uma única transação.
3. Extraia o ZIP na raiz do projeto existente, preservando as pastas. Substitua os arquivos correspondentes e publique pelo GitHub Pages.
4. Reabra a ficha. Ao entrar em um confronto facilitado, conclua a votação e a iniciativa. Na aba **Combate**, aparecerá o painel **Tesouro Espiritual**.

Se o painel pedir V119, os arquivos carregaram, mas o banco ainda não reconheceu a atualização. Nenhum SQL foi executado automaticamente no banco de produção e nenhuma publicação foi realizada por esta entrega.

## Como jogar

- **Configurações:** escolha no seletor do próprio Combate e confirme o custo. Selecionar a forma não realiza ataque. O botão também permite encerrar a forma selecionada, respeitando a trava do Guardião.
- **Chastiefol:** após selecionar, use o botão separado “Chastiefol · perícia de Aptidão Mágica” e escolha o inimigo. Não cobra Energia novamente. O adversário escolhe Bloqueio/Esquiva; os resultados usam o motor de combate existente.
- **Guardião:** tem os atalhos Ver ficha, HTH, Passar Guardião e Interceptar. Ele age primeiro; a Fada ainda terá a própria ação depois. O botão universal de passar também muda para “Passar Guardião” nesse momento. As ações comuns ficam bloqueadas com explicação visível até ele agir ou passar.
- **Reações:** quando houver um golpe contra a Fada, Voo e Invocar Guardião/Interceptar ficam disponíveis conforme Energia, paralisia e recarga. Invocar o Guardião como reação já intercepta o golpe. O excesso de dano continua chegando à Fada.
- **Girassol e Aumentar:** ataques disponíveis diretamente no Combate quando suas formas estiverem selecionadas. Girassol sempre acerta; Aumentar mostra a barra de lâminas, o custo e a comparação de Poder. Nas Asas Primordiais, o limite gratuito é 40.
- **Fossilização:** usa seu próprio botão de ataque. O alvo pode retirar a lança em sua ação, sem teste; duas rodadas completas sem retirada causam morte. Os controles da vítima continuam disponíveis nas fichas de jogadores e NPCs.
- **Asas Primordiais:** mantém três configurações e as regras da V118; uma ativação a cada quatro sessões. Jardim de Pólen continua com registro de ativação e efeitos narrativos confirmados pelo Mestre, sem cura numérica inventada.

O painel informa vez, Energia, configurações e Vida da armadura. Botões bloqueados explicam o motivo. Pausa, paralisia, votação, iniciativa e Manifestação pendente são respeitadas. O modo original e as demais raças conservam seus fluxos.

Uma falha em uma leitura secundária após a confirmação do servidor não transforma um ataque já confirmado em falha nem incentiva repetição. As ações não recarregam a página e preservam rascunhos.

## Verificar localmente

**673 testes locais passaram.** Em `tests`, use `npm run test:fada-facilitado`; para todas as regressões, `npm test`. As verificações de banco são executadas com PostgreSQL local via PGlite, e as de interface com DOM automatizado. Não equivalem a um teste com contas reais em produção. O SQL é aplicado duas vezes no banco de teste para verificar instalação repetível e preservação do estado.
