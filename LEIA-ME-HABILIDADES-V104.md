# Abismo V104 — Salto limitado, controle do Mestre e filtros de habilidades

## Instalação — use este SQL único

1. No SQL Editor do Supabase, execute inteiro `database/INSTALAR-AJUSTES-HABILIDADES-V104.sql`. Ele reúne V103 e V104 numa transação e requer a V101 já instalada. Pode executar mesmo se já instalou a V103.
2. Extraia o pacote e copie seus arquivos para a pasta do repositório, mantendo as subpastas e substituindo os arquivos correspondentes.
3. Confira as alterações no GitHub Desktop, faça commit e **Push origin**. Aguarde a publicação do Cloudflare.
4. Abra novamente a ficha e use **Ctrl + Shift + R** se aparecer a interface antiga.

Sugestão de commit: `Limita Salto de Kagune e adiciona filtros e controle de sangue`.

Execute somente o instalador completo acima. Os SQLs componentes V103 e V104 estão incluídos para referência; não é necessário executá-los separadamente. Não execute novamente V67, V94 ou V101 por cima da instalação atual.

O pacote inclui a interface V103 e preserva a restauração do seletor de origens V102. Não é necessário aplicar os ZIPs anteriores novamente.

## 1. Salto de Kagune: 2 usos por confronto

- O personagem tem dois usos no total, somando **ação e reação**.
- O cartão informa quantos usos restam. Depois do segundo, o botão fica bloqueado até um novo confronto.
- A reação continua evitando o golpe sem rolagem de defesa no modo facilitado. As restrições de Sanidade, exposição e Vontade Humana continuam valendo.
- O limite é conferido no banco. Atualizar a página, abrir outra guia, sincronizar habilidades, recolher/reexpor a Kagune, recriar o cartão ou reaplicar o SQL não recupera usos.
- Cada personagem tem seu próprio contador, vinculado ao confronto, não ao ID da habilidade.
- A terceira tentativa é negada antes de resolver o golpe ou rolar um teste de instinto. Tentativas negadas não consomem uso.
- Repetir a mesma solicitação identificada não executa outra vez o efeito nem consome outro uso.
- Um confronto novo libera dois usos; reabrir o mesmo registro não reinicia o limite.
- Em modos originais, o uso é registrado, mas a execução narrativa continua a cargo do Mestre. Fora de confronto, a preparação narrativa não consome usos de combate.
- Clientes que ainda chamarem a RPC antiga V101 também respeitam o limite.

Não é possível reconstruir com segurança quantos saltos já ocorreram antes da instalação. O contador começa a registrar os usos a partir desta atualização. Para testar um confronto completo com dois usos desde o começo, inicie um novo confronto após publicar.

## 2. Fome Descontrolada: comando visível para o Mestre

Na guia **Habilidades**, o botão principal de Fome Descontrolada passa a ser **Marcar presença de sangue** ou **Encerrar presença de sangue** para o Mestre. Não é necessário clicar no antigo botão desabilitado de “passiva automática”.

Abra a ficha pelo painel do Mestre. Caso a mesma conta esteja numa interface de jogador, o comando também pode aparecer quando o servidor confirmar que essa conta é realmente Mestre. A interface não concede esse papel: o banco continua impedindo jogadores de alterar a condição.

O controle não recarrega a ficha nem apaga a aba, rolagens ou textos em edição. Falhas de gravação exibem a mensagem e liberam o botão, sem inventar uma ativação.

Regras preservadas da V103:

| Estado no início do turno | Perda de Sanidade |
| --- | --- |
| Sem sangue e sem Kagune exposta | 0 |
| Somente Kagune exposta, etapas 1–3 | 5, custo da Kagune |
| Somente sangue marcado | 5, Fome Descontrolada |
| Sangue e Kagune exposta, etapas 1–3 | 10: duas perdas separadas |

Marcar sangue não cobra imediatamente nem retroage ao turno já processado. Encerrar não devolve pontos já perdidos. Vontade Humana e a regra especial das quatro Kagunes permanecem preservadas.

## 3. Filtros da guia Habilidades

- **Uso:** todos, passivas, ativas (não passivas), ações ou reações.
- **Origem:** todas, raciais, comuns/especiais ou copiadas.
- **Categoria:** todas, magias, feitiços ou técnicas.
- **Nome:** busca sem diferenciar acentos ou maiúsculas.
- **Limpar filtros:** retorna à lista completa.

Os filtros combinam entre si. Por exemplo, selecione **Reações + Raciais** para ver somente as reações raciais. Habilidades de **Ação/Reação** aparecem tanto em ações quanto em reações.

O contador informa quantas habilidades estão sendo mostradas. Quando nenhuma corresponde, aparece uma explicação com a opção de limpar. Filtrar apenas oculta cartões: não desativa habilidades, não altera passivas e não remove os efeitos ativos da ficha de combate.

Os filtros e sua seleção permanecem enquanto a lista de cartões recebe atualizações. Não há recarregamento de página. Disponíveis nas fichas de personagens de jogador e Mestre, tanto Abismo quanto Marvel.

## Compatibilidade e verificação

Base publicada conferida: `da19a06` (`Correção da seleção de origens`). Essa versão ainda não incluía o módulo de controle de sangue V103. O pacote entrega os arquivos necessários juntos, com versões de cache renovadas.

Foram executados 327 testes automatizados, incluindo PostgreSQL local e interface em DOM simulado: limite 2/2, ação + reação, isolamento por personagem, concorrência, repetição de solicitação, instalação completa sobre V101, reaplicação sem reset, autorização do Mestre, controle de sangue, filtros combinados e regressões anteriores de Ghoul, Uchiha, confronto, mensagens, origens e compêndio.

Não houve publicação automática nem alteração do banco de produção. É necessário executar o SQL e publicar os arquivos para as mudanças aparecerem no site.
