# Abismo — Mensagens em guia e Escudo em quatro colunas

## Instalar

1. Extraia este ZIP em uma pasta temporária.
2. Copie seu conteúdo para a raiz do repositório `RPG_Abismo_Oficial` no seu computador, preservando as subpastas e aceitando substituir os arquivos correspondentes. Não apague os demais arquivos do site.
3. No GitHub Desktop, confira as alterações, faça o commit e clique em **Push origin**.
4. Quando o Cloudflare concluir a publicação, abra a campanha como mestre. Se a versão antiga continuar visível, use **Ctrl + Shift + R** uma vez.

Sugestão de commit: `Move mensagens para guia e organiza escudo em 4 colunas`.

**Não execute SQL para esta atualização.** As tabelas, permissões e regras de mensagens que já existem são reaproveitadas. A atualização parte da versão `72e3837` e não substitui nem altera as correções anteriores do Ghoul.

## O que mudou

- **Mensagens** agora é a quarta guia do painel do mestre Abismo, depois de NPCs/Monstros. O quadro lateral de mensagens saiu do Escudo.
- A guia tem uma bolinha vermelha com a quantidade de mensagens não lidas. A bolinha some quando não há avisos e mostra `99+` acima de 99; o rótulo de acessibilidade mantém a contagem numérica.
- Mensagens novas de outros participantes contam, inclusive conversas entre jogadores visíveis ao mestre. Recados enviados pelo próprio mestre não geram aviso para ele.
- Abrir a guia ou seu filtro marca os recados exibidos como visualizados pelo mestre. **Isso não marca uma conversa entre jogadores como lida pelo destinatário.**
- Filtros **Todas**, **Entre jogadores** e **Com o Mestre**, envio de recados e atalho flutuante continuam disponíveis.
- Trocar de guia mantém o rascunho e o destinatário escolhido. Não há recarregamento da página para enviar, atualizar ou trocar de guia.
- As mini fichas do **Escudo do Mestre** usam quatro colunas a partir de 1200 px, três de 901 a 1199 px, duas de 561 a 900 px e uma até 560 px. NPCs e galeria de fichas completas não tiveram sua grade alterada.
- Biblioteca, confrontos, histórico de dados e botões de restauração continuam no painel. O painel Marvel mantém a organização anterior.

## Como funciona a leitura

O aviso pessoal do mestre para conversas entre jogadores é salvo **por navegador, usuário e campanha**. Outro computador/navegador pode ter sua própria contagem; limpar os dados do navegador também limpa essa lembrança. Mensagens dirigidas ao mestre continuam tendo sua confirmação de leitura sincronizada no banco existente.

Na primeira abertura após instalar, as conversas antigas entre jogadores são tratadas como histórico, evitando uma enxurrada de avisos antigos. Mensagens antigas dirigidas ao mestre e ainda não lidas continuam gerando aviso.

O painel acompanha as mensagens recentes da campanha (até 150, como a interface anterior), recebe eventos em tempo real e faz uma conferência a cada 15 segundos com a página visível. Essa conferência ajuda se a conexão de tempo real cair. Nada é apagado do histórico do banco. Mensagens recebidas com a página em segundo plano ou fora do filtro aberto continuam pendentes.

## Conferir após publicar

1. Abra a campanha como mestre e clique em **Escudo do Mestre**: confira as quatro mini fichas lado a lado em uma tela grande.
2. Em outra sessão, envie um recado como jogador. Sem abrir Mensagens no mestre, confira a bolinha aparecer com `1`.
3. Envie outro recado e confira `2`. Abra **Mensagens** e confira o aviso desaparecer.
4. Abra o filtro **Com o Mestre** e envie uma mensagem entre jogadores: o aviso deve permanecer até abrir **Entre jogadores** ou **Todas**.
5. Digite um rascunho, visite outra guia e volte: o texto e o destinatário devem continuar selecionados.
6. Teste um celular ou janela estreita: a grade deve reduzir suas colunas sem cortar os cartões.

Não foi feita publicação automática nem teste em uma sessão real da sua conta. Os testes locais estão detalhados em `VERIFICACAO-MENSAGENS-V95.md`.
