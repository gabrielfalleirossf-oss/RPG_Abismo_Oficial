# Ataque de Kagune — V114

Patch preparado sobre `b84731a` (Kitsune ajustes, V113). Nenhuma publicação ou execução no seu Supabase foi feita automaticamente.

## Instalar

1. Requer as atualizações anteriores até V113 no site e no banco.
2. No SQL Editor do Supabase, execute todo `database/GHOUL-ATAQUE-KAGUNE-V114-EXECUTAR.sql`. Se ocorrer erro, pare e envie a mensagem; não desative gatilhos ou RLS.
3. Extraia o ZIP na raiz do projeto, mantendo as pastas, e publique os arquivos pelo fluxo habitual do repositório.
4. Depois da publicação, atualize a ficha com Ctrl+Shift+R.

O SQL é transacional e repetível. Não reinicia fichas, confrontos, Vida, Sanidade, inventário ou histórico.

## Funcionamento

Todo Ghoul, desde Uma Kagune, recebe **Ataque de Kagune** na aba Habilidades, como ação racial protegida. O card utiliza a arte das Kagunes correspondente à etapa atual.

É um ataque físico básico no mesmo fluxo da Mordida do Vampiro:

- Exige Kagunes expostas, personagem vivo e sua vez em um confronto facilitado.
- Rola exatamente **1d20 puro**, sem bônus de perícia, para acertar.
- Em grupo, permite escolher o inimigo. No duelo, usa o oponente atual.
- O alvo responde com **Esquiva ou Bloqueio**.
- No acerto, causa **1d6 + Força**, incluindo os bônus aplicáveis de origem e raça uma única vez, conforme o cálculo de combate.
- O ataque usa a ação; o turno avança após a resolução da defesa.
- Mantém as regras existentes de críticos, Defesa, absorção, vitória e resultados do motor.

HtH continua sendo HtH: o dado dele não foi substituído. A Mordida do Vampiro continua usando seu d7.

Por ser ataque físico básico, o Ataque de Kagune não passa pelo bloqueio de magias/técnicas de controle da Fera Enjaulada. Continua disponível com Três/Quatro Kagunes expostas sob o instinto. Isso não libera outras habilidades, itens ou defesas que continuem bloqueados pelas regras de Sanidade e Vontade Humana.

Não há custo extra de Sanidade ou de Energia Mágica no ataque. As perdas normais por exposição das Kagunes e por Fome Descontrolada continuam separadas e inalteradas. Os limites do Salto de Kagune não são afetados.

## Interface e segurança

Quando a Kagune está recolhida, o botão fica desabilitado e explica que é preciso expô-la. Fora de confronto facilitado, durante votação/pausa, fora de sua vez ou com a instalação SQL pendente, o botão também informa o motivo.

A utilização não recarrega a página, não fecha a aba, não apaga anotações e não cria um efeito ativo permanente. O resultado usa o sistema existente de dados/histórico. Cancelar a seleção não rola dados nem consome a ação. Repetir uma tentativa já confirmada não rola ou aplica o ataque novamente.

O servidor confere usuário/Mestre, raça, habilidade, exposição, turno e alvo. Também impede marcar esse ataque natural como mágico pelo parâmetro genérico. A tabela de tentativas tem RLS e não permite acesso direto de jogadores. A definição é acrescentada ao catálogo racial existente para manter o ID estável nas sincronizações e evitar habilidades repetidas.

## Verificação

Testes locais com PostgreSQL/PGlite e Happy DOM: criação por etapa, ID estável, 1d20 puro, dano d6, Força total, Esquiva/Bloqueio, turno, Kagune recolhida, instinto, permissões, tentativa repetida, duelo/grupo, troca de raça, preservação da Mordida, imagem por estágio e integração nas fichas completas de jogador/Mestre. Inclui a bateria de regressão das funções anteriores. A publicação real ainda precisa ser conferida após instalar.
