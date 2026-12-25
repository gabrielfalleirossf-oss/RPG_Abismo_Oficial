# Correção do Sharingan · V122

Atualização pontual sobre os arquivos do Elfo V121. Não foi publicada no site nem executada no banco de produção.

## O que foi corrigido

A etapa **Sharingan de Um Tomoe** libera a habilidade, mas não concede mais os bônus apenas por estar selecionada. Os bônus exigem a habilidade racial **Sharingan ativa** e acompanham seu estado também nas etapas seguintes, sem acumular várias vezes:

| Bônus ocular | Desligado | Ligado |
|---|---:|---:|
| Agilidade | 0 | +3 |
| Presença | 0 | +1 |
| Percepção | 0 | +10 |
| Esquiva | 0 | +6 |
| Bloqueio | 0 | +6 |

Esses valores são adicionais. Os pontos-base, os bônus de origem e os ajustes manuais de perícia do Mestre permanecem. Não houve nova cobrança de Sanidade/Energia nem alteração de recarga, custo ou efeitos dos poderes avançados.

O servidor lê o estado verdadeiro da habilidade protegida; não confia em um campo de estado racial enviado pelo navegador. A ficha consulta o servidor ao abrir, ao receber uma alteração Uchiha, ao voltar à janela e periodicamente enquanto visível. Não recarrega a página, não substitui descrições em edição e não escreve os bônus nos atributos-base.

## Como aplicar

1. Faça backup do projeto e do banco.
2. Extraia o ZIP sobre o projeto existente, mantendo as pastas e os arquivos que não estão no pacote. Ele é um complemento da versão do site V121, não um site independente.
3. Publique os arquivos atualizados no repositório.
4. Execute **inteiro**, no SQL Editor do Supabase, o arquivo `Abismo-Correcao-Sharingan-V122.sql`. Não selecione somente um trecho. O SQL requer as habilidades Uchiha V98 e o motor de combate já existente na base V119/V121.
5. Reabra a ficha. Ligue e desligue o Sharingan e confira os atributos e as três perícias da tabela. Verifique também uma ficha de jogador e a visão do Mestre.

Se faltar o SQL, a ficha informa a necessidade da V122 e não apresenta os bônus oculares como confirmados. Publique os arquivos **e** aplique o SQL: atualizar só um dos lados não conclui a correção.

## Proteções e compatibilidade

- SQL em transação única, repetível, sem apagar fichas, itens, habilidades, recursos ou históricos antigos.
- Mantém as autorizações existentes. A consulta do novo estado só atende ao dono ou ao Mestre autorizado para aquela ficha; os helpers internos não são RPCs públicas.
- Não cria tabelas, não desativa RLS e não remove o validador existente do histórico.
- Normaliza CRLF antes de validar os pontos conhecidos do motor. Se uma função tiver uma estrutura incompatível, interrompe a transação sem remover validações para forçar a instalação.
- Atualiza o cálculo de atributos/Poder, rolagens em grupo, perícias do duelo, desempate de Agilidade e novos registros de perícia no histórico.
- Os históricos anteriores não são reescritos. Não altera o método de dados do duelo nem o transforma em outro sistema de combate.
- Ghoul, Vampiro, Kitsune, Fada e Elfo continuam delegando seus cálculos às implementações anteriores. Marvel não recebe o módulo ou os bônus Uchiha do Abismo.
- O restante das habilidades avançadas do Uchiha continua com os efeitos/custos narrativos já existentes. Esta entrega corrige os bônus do Sharingan; não automatiza todo o Mangekyou.

## Testes

Na pasta `tests`:

```sh
npm run test:sharingan
npm test
```

Detalhes em `tests/RESULTADO-SHARINGAN-V122.md`. Testes locais não equivalem a uma validação no Supabase de produção nem a uma sessão de jogo real.
