# Verificação local — Uchiha V97

**202 testes aprovados:** 16 de integração SQL V97, 13 de interface/artes V97 e 173 verificações anteriores. As expectativas de versão/cache dos testes anteriores foram atualizadas para os arquivos V97, sem retirar as verificações funcionais.

## O que foi executado

- SQL real em PostgreSQL/PGlite com V87, V92, V94, combate V62/V96 e V97, incluindo reinstalação da V97.
- Conversão do Olho da Ilusão de passivo para ativo, preservação de IDs e correção de habilidades por etapa.
- Persistência de ativação, estados independentes do Mangekyou, custos ainda não definidos e recusa de acesso a etapas bloqueadas.
- Autorizações de dono/mestre, recusa de terceiros/anônimos, confirmação da cópia pelo mestre, recusa de cópias raciais e preservação da imagem/dados da habilidade original.
- Evolução/regressão, manutenção da cópia entre Dois/Três Tomoe, preservação de habilidades comuns e regra de Sanidade Uchiha.
- Integração Ghoul V96 preservada após aplicar V97: passivas, regeneração/desconto, controle oficial e Vontade Humana.
- Interface real em Happy DOM, com Supabase simulado, nas fichas de jogador e mestre: artes, estados, ícones, menu, botões, falhas e mudanças em tempo real.
- Preservação da guia aberta, do cartão, da rolagem e de anotações não salvas ao ativar/desativar.
- Nove WEBPs válidas, caminhos sob a raiz e sob o prefixo de repositório, dois SVGs de ornamentos e carregamento dos arquivos novos.
- Sintaxe JavaScript, integridade do ZIP e `git diff --check`.

Não houve teste em sessão real da conta, captura visual em navegador completo, alteração no Supabase real ou publicação no Cloudflare. Happy DOM valida comportamento e estrutura; a aparência final deve ser conferida depois da publicação.

## Repetir os testes

Na pasta `tests`:

```sh
npm install
npm test
```

Apenas os novos:

```sh
npm run test:uchiha
```
