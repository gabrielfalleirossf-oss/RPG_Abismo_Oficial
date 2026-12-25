# Verificação local · Sharingan V122

Data: 25/12/2026.

- **Suíte completa: 758 testes, 758 aprovados, zero falhas e zero ignorados.**
- **24 testes novos:** 16 PostgreSQL/integração e 8 de interface.
- SQL instalado duas vezes; reaplicação com Sharingan ativo mantém estado e não duplica bônus.
- Funções anteriores testadas com CRLF antes da instalação, para reproduzir o formato encontrado no SQL Editor.
- JavaScript verificado com `node --check`; alterações verificadas com `git diff --check`.

## Casos cobertos

1. Um Tomoe selecionado, mas desligado: sem bônus oculares.
2. Ativação: +3 AGI, +1 PRE, +10 Percepção, +6 Esquiva e Bloqueio.
3. Desativação: remove apenas os bônus oculares, preserva origem, base e recursos.
4. Evoluções seguintes e ativações repetidas: sem bônus duplicados.
5. Percepção e Esquiva no confronto em grupo: atributo, quantidade de dados, bônus e histórico.
6. Bloqueio no duelo: bônus correto; Força não recebe bônus indevido.
7. Empate no duelo: Agilidade ocular só participa enquanto ativa.
8. Iniciativa em grupo: usa Agilidade total sem gravar bônus na base do personagem.
9. Ajustes manuais do Mestre: preservados, sem somar origem duas vezes.
10. Histórico de perícias: não aceita modificador forjado nem quantidade indevida de D20 com Sharingan desligado.
11. Forma base e estado racial enviado pelo cliente: não falsificam ativação.
12. Dono/Mestre, terceiros/anônimos e helpers privados.
13. Ghoul, Vampiro, Kitsune, Fada e Elfo: delegação dos cálculos anteriores preservada.
14. Jogador/Mestre: atualização reativa, abertura com Sharingan já ativo e aviso quando faltar SQL.
15. Regressão de estágio e sincronização sem reload, sem perder rascunhos ou edição numérica aberta.
16. Marvel: módulo não inicia e cálculo permanece sem bônus Uchiha do Abismo.

Ambiente: PostgreSQL local via PGlite e testes de interface via happy-dom. Não houve execução no Supabase de produção, publicação no GitHub Pages ou teste visual em navegador real. Os efeitos avançados que já dependiam do Mestre permanecem narrativos; esta entrega corrige os bônus oculares.

Para reproduzir: `npm run test:sharingan` e `npm test`, dentro de `tests` com as dependências instaladas.
