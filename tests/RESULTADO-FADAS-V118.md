# Resultado local — Fadas V118

24/12/2026. Comando: `npm test --prefix tests`.

- Testes: 651
- Passaram: 651
- Falharam: 0
- Cancelados/ignorados: 0
- Duração da execução final: 38,9 segundos

As 23 verificações SQL da Fada usam o motor atual de confronto, instalado duas vezes em PostgreSQL local via PGlite. Incluem grupo/duelo, turno próprio do Guardião, defesa crítica preservada, interceptação com dano bruto elevado, custos separados da perícia, Fossilização, Girassol, Aumentar, Vestimenta, Voo, Asas e sessão N+4. As demais verificações incluem interface DOM, artes/estágios, resultados de combate e regressões das versões anteriores.

Não houve teste no banco de produção. A tentativa de inspeção visual em Chromium não pôde executar porque o ambiente tinha apenas um iniciador sem o binário do navegador. A estrutura/interação da interface foi testada com DOM automatizado, sem recarregar nem perder rascunhos.
