# Verificação da correção Ghoul V94

Base: `8662927884e1c1f9f7c830b4ff52cd34dbdbc99d`, com as artes V93 já publicadas
no repositório. O print fornecido mostrava cartões com dados anteriores (Salto
como Ação e ausência das passivas). Não houve acesso autenticado ao Supabase
para confirmar se faltou aplicar SQL, se foi aplicado em outro projeto ou se
uma consulta antiga sobrescreveu a sincronização.

118 testes automatizados passaram, incluindo:

- HTML/JavaScript reais das duas fichas em Happy DOM 21.0.4.
- SQL V87, validação de rolagens V42, gatilho de derrota V53, V92 e V94 em
  PostgreSQL local via PGlite 0.6.2; também testada atualização a partir da V93.
- V94 repetível e suficiente para sincronizar passivas/Salto depois da V92,
  sem exigir que a V93 tenha sido executada no banco.
- Espera pela sincronização racial inicial, inclusive com resposta lenta.
- Aviso de banco desatualizado, contagem de passivas e atualização dos cartões
  pelo botão Conferir novamente, sem recarga da página.
- Exposição de Quatro Kagunes controlável; cancelamento sem mudar recursos;
  evolução e turnos com as quatro recolhidas preservam Sanidade.
- Expor as quatro zera Sanidade; enquanto expostas não aceita cura ou reset.
  Recolher não devolve pontos; recuperação posterior passa a ser permitida.
- Os bônus de Predador Completo permanecem com as Kagunes recolhidas, sem mostrar
  falsamente o ícone de Expor Kagune como ativo.
- Vontade Humana, autorização, recarga de três rodadas e reembolso de 5 preservados;
  não reembolsa o custo especial de exposição das quatro.
- Sanidade zero do Ghoul não encerra o confronto; Vida zero e derrota por Sanidade
  de outras raças continuam funcionando.
- Fichas antigas já zeradas não são curadas automaticamente pela instalação.
- Regressões de fotos, rascunhos, aba aberta, rolagem, fantasminha, ícones, fundos,
  edição, Uchiha e favicon. Sintaxe JS e `git diff --check` sem erros.

As sete imagens V93 foram reutilizadas, sem nova geração nem substituição de arte.
Não houve alteração do site público nem execução de SQL no banco real.
Happy DOM testa estrutura e comportamento, não a renderização de pixels em um
navegador real. Ainda é necessária a conferência do usuário após instalar e publicar.
