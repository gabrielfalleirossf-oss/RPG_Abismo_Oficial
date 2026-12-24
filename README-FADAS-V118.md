# Fadas integradas — V118

Esta entrega integra as habilidades às fichas do Jogador e do Mestre, às artes e ao confronto facilitado (grupo e duelo). **Não é o antigo pacote de preparação. Ainda precisa ser instalado no seu Supabase e publicado no GitHub Pages.**

## Instalar

1. Faça um backup do projeto e do banco antes da migração. A base de combate é o commit `58bd47f`, já com a V117. Também foi conferido o commit remoto `062387e` (fada): seus 20 arquivos são exatamente o pacote anterior de preparação e foram preservados/evoluídos nesta integração.
2. No SQL Editor do Supabase, execute **somente** `database/INSTALAR-FADAS-V118.sql` completo, até o `commit` final. O mesmo conteúdo é fornecido separadamente como `Abismo-Instalar-Fadas-V118.sql`. Não precisa executar os dois.
3. Extraia o ZIP na raiz do seu projeto, preservando as pastas e substituindo os arquivos correspondentes. Publique pelo seu fluxo habitual do GitHub Pages.
4. Reabra a ficha de uma Fada. Na aba Habilidades, devem aparecer 7, 11, 11 ou 13 cards, conforme o estágio. As versões aprimoradas substituem as anteriores.

Se aparecer “Prévia: execute INSTALAR-FADAS-V118.sql”, os cards e as imagens carregaram, mas a integração do banco ainda não foi reconhecida. Não use o ZIP antigo de preparação para instalar esta versão. Caso o SQL diga que o motor é incompatível, pare e envie o erro: a transação cancela as mudanças sem remover as proteções.

## Regras implementadas

- **Chastiefol:** selecionar a forma custa 10 de Energia e não ataca. Abaixo do botão de configuração, a perícia separada usa Aptidão Mágica; dano 1d8 + APT, evoluindo para 1d10 + APT. Atacar não cobra novamente.
- **Configurações:** normalmente uma por vez. Nas Asas Primordiais, até três selecionadas; cada ataque usa o botão da configuração correspondente.
- **Guardião:** ficha própria em uma janela ampla, com fundo original e Vida independente. Todos os cinco atributos são 5. HTH causa 1d10; Bloqueio/Desvio oferecem a interceptação garantida como reação. Sua ação acontece antes da Fada; depois, a Fada ainda pode agir. Usa a mesma posição de iniciativa, com um subturno próprio, não uma segunda iniciativa.
- **Reação do Guardião:** invocá-lo durante uma defesa já intercepta o golpe. Se já estiver invocado, abra sua ficha e use Bloqueio/Desvio. Perde a própria Vida; excesso chega à Fada e respeita suas proteções/vulnerabilidades. Invocações: duas por confronto. Trocar a forma não cura o Guardião. Trava de duas rodadas e retorno após destruição seguem o estágio do compêndio. O Mestre confirma a recuperação em repouso junto à vegetação.
- **Fossilização:** teste de Aptidão contra Bloqueio/Esquiva; ao acertar, fixa a lança, sem dano imediato inventado. A vítima tem um botão para retirar uma lança em sua ação, sem teste. Duas rodadas completas sem retirada causam morte. Trocar/encerrar a configuração cancela a tentativa. Uma tentativa por confronto.
- **Girassol:** sempre acerta. Selecionar custa 40/50 de Energia; os disparos causam 20/25 + APT, limitados a 2/3 por sessão conforme o estágio. O limite não reinicia ao trocar de forma.
- **Aumentar:** escolhe a quantidade em uma barra. Cada lâmina custa 3/4 de Energia e causa 1/2 de dano. Fora das Asas, limite pela Energia; nas Asas, até 40 lâminas gratuitas. Poder igual/menor garante acerto; Poder maior exige Aptidão contra Bloqueio/Esquiva. Poder = soma dos cinco atributos totais.
- **Vestimenta de Yggdra:** 20 de Energia, Vida igual à Vida máxima da Fada, suporta um golpe e deixa passar o excesso. Recarga de quatro rodadas. Nas Asas, uma armadura passiva é criada sem ocupar uma seleção; não foi inventada reposição infinita a cada impacto.
- **Voo:** livre fora de confronto; reação que evita um golpe, com recarga de quatro rodadas.
- **Asas Primordiais:** zera Energia, dura duas rodadas, até três configurações, custos gratuitos e dano dobrado. Uma ativação a cada quatro sessões (usou na sessão 1 → libera na 5). O contador acompanha a sessão racial; os controles do Mestre também permitem avançá-lo explicitamente.
- **Corpo Frágil:** dano físico sofrido dobrado e dano físico próprio reduzido à metade, arredondado para baixo. Tesouro mágico/espiritual não sofre a redução. O Guardião tem corpo próprio e seu dano não recebe a penalidade física da Fada.
- **Tesouro Espiritual, Repouso Feérico e Luminosidade:** cards e estados/descritivos correspondentes. Alcance, descanso e fontes que afetam a alma são confirmados pelo Mestre.
- **Jardim de Pólen:** registro de ativação/encerramento. Alvos, proteção contra ataques externos e cura continuam narrativos, conduzidos pelo Mestre: o compêndio não fornece números para automatizar esses efeitos.

## Verificação

**651 testes locais passaram**, cobrindo PostgreSQL (PGlite), interface (DOM), imagens, estágios, autorização, custos, repetição de requisições e regressão das versões anteriores. Instalação aplicada duas vezes no banco de teste para verificar repetibilidade. Nenhum SQL foi executado no banco de produção e nenhum arquivo foi publicado automaticamente.

Para repetir: em `tests`, instale as dependências e execute `npm run test:fadas`; para todas as regressões, `npm test`. O exportador mantém o catálogo do navegador e o catálogo SQL idênticos. O executável Chromium disponível no ambiente estava incompleto; não foi possível fazer a inspeção visual em navegador real. As interações foram verificadas por testes DOM e os arquivos de imagem foram validados.
