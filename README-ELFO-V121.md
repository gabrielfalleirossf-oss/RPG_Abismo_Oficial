# Elfo V121 · Abismo

Implementação sobre a base `3a90e15` do site. Não foi publicada no GitHub Pages nem executada no Supabase de produção.

## Instalar

1. Faça uma cópia do projeto e um backup do banco antes de atualizar.
2. Extraia o ZIP **sobre o projeto existente**, mantendo suas pastas. É uma atualização, não um site independente. Não apague os arquivos que não estão no ZIP.
3. Publique os arquivos atualizados e a pasta `assets/elfo/` no seu repositório.
4. No SQL Editor do Supabase, execute **todo** o arquivo `Abismo-Instalar-Elfos-V121.sql`, até o `commit;`. Requer o combate facilitado V119 já instalado. Não execute os fragmentos `ELFO-*.sql` isoladamente.
5. Reabra a ficha. Se o banco ainda não estiver atualizado, os cartões mostram uma prévia e os botões ficam bloqueados com instruções; não simulam uma ativação bem-sucedida.
6. Como Mestre, abra **Inventário** na ficha do Elfo e clique em **Definir como instrumento** no item desejado.

O instalador é transacional e repetível: se encontrar uma função incompatível, a transação falha sem aplicar uma atualização parcial. Não desative as validações existentes para forçar a instalação. As novas tabelas têm RLS e não aceitam alterações diretas do cliente; as operações passam por funções com autorização de dono/Mestre.

## Conteúdo

São 26 definições com 26 ilustrações originais, reunidas em quatro atlas PNG, sem alterar as imagens geradas. Cada cartão usa uma célula em proporção 3:1; os ícones ativos usam o centro dessa mesma célula. Não há música nem áudio adicionado.

| Etapa | Cartões disponíveis | Substituições |
|---|---:|---|
| Primeira Ressonância | 14 | Naturais, Estado de Harmonia, Arco Etéreo, Calmaria |
| Convergência Harmônica | 17 | Acrescenta Correntes, Interferência e Transferência |
| Sinfonia Ancestral | 17 | Versões ancestrais substituem as seis famílias anteriores |
| Cântico do Mundo | 20 | Acrescenta os três poderes finais |

As habilidades comuns e o inventário não são apagados. Regressões de etapa retiram apenas as versões raciais indisponíveis. O módulo só se aplica a Elfos do Abismo, não ao Marvel.

## Regras confirmadas e controles

- **Instrumento:** somente o Mestre pode vincular um item existente no inventário daquele Elfo. Itens de outras fichas são recusados. Se o item for removido ou transferido, deixa de servir como instrumento. Não é a fonte de todos os poderes: bloqueia apenas as funções que o exigem.
- **Arcos:** Pontaria com Aptidão Mágica. O alvo responde no painel de Ressonância por Esquiva ou aceita o golpe sem defesa; Bloqueio não é oferecido. Arco Etéreo: 15 PM, 1d8 + APT, recarga de quatro rodadas. Legado: 25 PM uma vez, três flechas de 1d10 + APT, a primeira garantida e as duas seguintes resolvidas separadamente. O dano ignora a Defesa física e mantém as proteções mágicas próprias já existentes no motor.
- **Correntes:** impedem ação, reação e movimento. Romper usa Força, acumula os resultados e consome a ação mesmo quando consegue libertar. Poder é a soma dos cinco atributos totais. Contra Poder menor, a prisão tem a duração automática do compêndio; o teste do Elfo ainda registra a resistência para as tentativas de fuga. Contra Poder igual/maior, mantém a resistência acumulativa, sem inventar uma duração adicional.
- **Harmonia:** aliados na mesma equipe recebem redução de 1/2 nos custos conforme a etapa. Não inclui o Elfo e não soma várias auras. Não reduz dano, drenagens ou a perda de Fome por presenciar sangue. O custo periódico da Kagune é separado; expor quatro Kagunes continua zerando Sanidade.
- **Transferência/Elo:** sem instrumento, exige contato inicial confirmado e Vontade superior a 15; com instrumento, dispensa ambos. Não pede consentimento ou resistência extra ao alvo. Drena 1d4/1d6 por cinco rodadas, sem sequestrar os turnos seguintes do Elfo. Elo permite um destinatário aliado. A drenagem comum usa somente a mana disponível. O recebimento respeita o máximo do destinatário e o excedente se dissipa.
- **Interferências:** selecionam os ouvintes/alvos na janela própria. Harmônica pode incluir aliados; Ancestral só inimigos. Aplicam +3/+5 aos custos definidos pelo compêndio. O custo é tratado como custo de uso, não como uma alteração genérica em qualquer perda de mana.
- **Mente Centenária:** +2d8 em resistência mental, com botão específico e os dois d8 separados no resultado. Não adiciona 2d8 a todo teste de Vontade, às Correntes ou à drenagem. Melodia da Identidade gasta a ação e exige instrumento; o Mestre pode registrar o efeito e sua dificuldade.
- **Transe:** iniciar a meditação não cura instantaneamente. O Mestre confirma a recuperação de Vida/Energia/Sanidade após o repouso efetivamente cumprido na cena.

### Exemplo das Correntes

O teste do Elfo dá **14 + 5 de Vontade = resistência 19**. A vítima tenta romper e consegue 8: fica com **8/19**, consumindo sua ação. Em sua próxima ação, consegue 12: a soma vira **20/19**, então se liberta. Essa segunda tentativa também consome a ação. Enquanto presa, não reage nem se movimenta. O bônus mental de 2d8 não participa desse cálculo.

### Cântico do Mundo

Os três poderes não têm custo inicial. Duram duas rodadas e compartilham uma recarga de três sessões: usar um na sessão 1 libera novamente na sessão 4. O avanço usa o contador de sessões já existente; não cria outro contador de campanha nem restaura recursos.

- A transferência é processada **no turno do Elfo**, incluindo o turno de ativação, uma vez por marca de turno; ações extras e atualizações de tela não a repetem.
- **Dissonância Soberana:** 10 de cada outra criatura para o Elfo; falta de mana consome Sanidade e depois Vida da origem. Silencia os demais e dobra o dano mágico do Elfo.
- **Harmonia Sacrificial:** o Elfo entrega 10 para cada outra criatura, inclusive inimigos. Paga a insuficiência com sua Sanidade e depois Vida; o Elfo não pode usar magia. Dano mágico dobrado no campo.
- **Sinfonia do Mundo:** exige instrumento, drena até 15 de mana disponível de cada inimigo ao destinatário aliado escolhido, sem inventar perda de Sanidade/Vida nessa variante. Dano mágico do Elfo ×2,5, com arredondamento para baixo em Vida inteira.
- As ações adicionais do catálogo, ataques raciais reconhecidos pelo motor e registros de habilidades comuns usam os limites de duas/três magias e duas/três habilidades. Não criam novas rodadas, não repetem regeneração e não cobram novamente efeitos de início de turno. Ataques físicos comuns continuam consumindo a ação normal.
- Habilidades comuns cadastradas pelo Mestre registram custo/uso/ação; seus efeitos personalizados continuam sendo resolvidos pelo Mestre. O sistema não deduz dano, alcance ou dificuldade a partir de texto livre.

## O que permanece narrativo

Voz de Harmonia, Calmaria/Concórdia, Sexto Sentido, idiomas, aprendizado e efeitos de longevidade não ganham números que o compêndio não forneceu. Os cartões identificam a condução do Mestre. Calmaria não decide automaticamente se uma criatura ouviu, foi ameaçada ou está sob uma ordem absoluta. Movimento é uma restrição informada na ficha; o site não possui um tabuleiro com deslocamento físico automatizado.

## Verificação

Veja `tests/RESULTADO-ELFO-V121.md`. Foram usados PostgreSQL local via PGlite e testes DOM com happy-dom. Isso não equivale a uma sessão de jogo no banco real. A revisão em Chromium não pôde ser executada porque o ambiente possui apenas o lançador, sem o binário do navegador; não há alegação de validação visual em navegador real.
