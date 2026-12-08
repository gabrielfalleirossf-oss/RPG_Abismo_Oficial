# Fantasminha e ficha sem recarregamentos — V90

Base: commit `386f0fd628245432269fcde1d32bb1971a0439a7` (`Arte das kagunes e fundo das raças`). Esta atualização preserva os cenários e as quatro artes da V89.

## Controle de transparência

O botão 👻 reaparece abaixo dos controles de tema e dados, nos dois perfis. Cada clique muda a opacidade das superfícies: 100%, 75%, 50%, 25%, 0%. Textos, fotografias, artes e botões não recebem opacidade reduzida.

A preferência é salva no navegador, separadamente de qualquer dado do personagem. A primeira visita usa 75%, próximo à aparência dos painéis da V89; visitas seguintes restauram o valor escolhido. A preferência também acompanha a troca de raça e de aba. O controle funciona pelo teclado e tem rótulo acessível.

## Ações atualizadas na própria ficha

- Expor/recolher Kagune: atributos, perícias, bônus raciais, indicadores e texto dos botões são atualizados sem recriar o cartão.
- Ativar/desativar habilidades comuns: mantém o cartão e atualiza o ícone de efeito ativo.
- Processamento de turno racial: atualiza Vida/Sanidade, sem apagar o resultado dos dados.
- Iniciar sessão Uchiha: atualiza Sanidade sem recarregar.
- Restaurar combate (mestre/treino): atualiza os recursos retornados pelo servidor e mantém nível, XP, energia e a aba atual.
- Trocar raça/estágio: atualiza cenário, progressão, atributos e artes das habilidades, fechando somente o seletor quando a operação termina.
- Salvar/cancelar edição direta do mestre: restaura os elementos da ficha no lugar e mantém os manipuladores de rolagem.
- Alterar origem na ficha de treino: atualiza a origem e seus números no lugar.
- Distribuir pontos: mantém os campos raciais ao atualizar o estado local.

Os rascunhos de descrição não são sobrescritos por atualizações de recursos. Cancelar uma edição direta continua descartando o rascunho dessa edição, como esperado, mas não reinicia a página.

## Implementação e cuidados

`ficha-interacoes-v90.js` mantém um estado compartilhado, atualiza elementos existentes e usa o evento `rpg:ficha-atualizada`. As consultas de sincronização são enfileiradas; uma gravação não reaproveita uma leitura antiga em andamento. Quando habilitado no Supabase, o canal Realtime já autorizado também aplica atualizações do próprio personagem sem uma nova carga de página.

Os RPCs e regras no banco continuam iguais. Bloqueio com Sanidade zero, teste de Vontade 15, teste 17 para recolher três Kagunes e a quarta forma permanente não foram removidos. Cliques repetidos são bloqueados durante o processamento. Falhas liberam os botões e exibem mensagem; não há recarga automática como recuperação de erro.

Na edição de perícias, o bônus racial exibido é descontado antes de salvar o bônus base, evitando aplicá-lo duas vezes ao atualizar a ficha.

Os observadores da progressão substituem a sondagem periódica de montagem. Eventos de turno recebidos enquanto o turno anterior está em processamento ficam pendentes para nova conferência. A proteção contra processamento duplicado continua sendo a do RPC existente.

O novo módulo é carregado somente nas fichas Abismo. As rotas Marvel mantêm o comportamento anterior quando esse módulo não está presente. Navegação intencional, saída da ficha, autenticação e criação/exclusão de personagens não foram alteradas.

## Testes realizados

35 testes automatizados passaram: 22 testes de interação com DOM simulado e 13 testes de regressão dos visuais. A simulação executa os módulos reais de jogador/mestre e carrega o HTML das fichas, com banco/autenticação substituídos por dados de teste. Nenhum dado real foi alterado.

Cobertura: transparência e preferência, ativar/desativar, cliques repetidos, falhas de RPC/leitura, valores e ícones, preservação de cartão/aba/rolagem/rascunho, atualizações Realtime, quatro estágios, teste de Vontade 17, turno racial, reset nos dois perfis, início de sessão, origem e salvar/cancelar edições sem duplicar bônus. Também foram verificadas a sintaxe dos JavaScripts e a integridade do ZIP.

Não houve inspeção visual em um navegador gráfico neste ambiente; o teste de DOM não valida pixels, posicionamento físico nem conexão Realtime com o banco de produção. Confira a aparência após publicar.

Para repetir os testes, com Node.js 24 e npm:

```bash
npm install --prefix tests --ignore-scripts
node --test tests/ficha-interacoes-v90.test.mjs tests/racas-visuais-v89.test.cjs
```

As dependências de teste não são necessárias para o site funcionar.

## Publicação

Copie o conteúdo do ZIP para a raiz do repositório local, substituindo os arquivos de mesmo nome e preservando as subpastas. Faça commit e **Push origin**; a Cloudflare fará a implantação automática. O pacote não publica sozinho. Não é necessário executar SQL.

Sugestão de commit: `Restaura transparencia e atualiza ficha sem recarregar`.
