# Uchiha — habilidades ativas e artes V97

Base do projeto: `7f53033` (Ghoul facilitado V96). Este pacote é uma atualização sobre essa versão, não um site completo.

## Instalar

1. No SQL Editor do Supabase, execute inteiro o arquivo `database/UCHIHA-HABILIDADES-V97-EXECUTAR.sql`. Ele requer as regras raciais V92/V94 já instaladas e preserva a integração Ghoul V96.
2. Extraia o ZIP e copie seu conteúdo para a raiz do seu repositório no computador, mantendo as subpastas e substituindo os arquivos correspondentes. Não apague os demais arquivos do projeto.
3. Faça commit e **Push origin**. Sugestão: `Adiciona habilidades ativas e artes Uchiha`.
4. Aguarde a publicação no Cloudflare. Se necessário, use **Ctrl + Shift + R** uma vez para descartar o cache antigo.

Não houve execução de SQL no seu banco nem publicação automática. Não é necessário reaplicar V92/V94/V96 se elas já estão instaladas. O SQL V97 pode ser repetido sem duplicar habilidades nem resetar as ativações.

## Habilidades por etapa

| Etapa | O que aparece no arsenal |
|---|---|
| Uchiha base | Nenhuma habilidade racial. |
| Sharingan de Um Tomoe | Sharingan, com imagem e botão para ativar/desativar. |
| Sharingan de Dois Tomoe | Sharingan, Olho da Ilusão ativo e Cópia Carmesim ativa. |
| Sharingan de Três Tomoe | Poderes anteriores, Cópia Carmesim Aprimorada no lugar da cópia comum e Previsão do Futuro ativa. |
| Mangekyou Sharingan | Mantém os poderes anteriores e acrescenta o cartão **Olhos que choram sangue**. Ao clicar, abre Susanoo, Kamui e Amaterasu, cada um com sua própria arte e botão. |

O menu não ativa os três poderes sozinho nem faz uma escolha permanente/exclusiva. Cada botão altera apenas o poder escolhido. Fechar o menu não desativa o que já foi ativado; é possível abrir novamente para desativar.

## Ativação, imagens e cópias

- Os estados ficam salvos no banco e acompanham a ficha do jogador e do mestre, inclusive entre sessões do navegador.
- Habilidades ativas exibem miniaturas na área **Passivas e efeitos ativos** do combate. Não aparecem como passivas narrativas.
- Os filhos do Mangekyou ficam dentro do menu, sem duplicar três cartões na lista principal; quando ativos, aparecem normalmente nos efeitos de combate.
- Nove artes próprias, em 2172 × 724, sem recortar o assunto. Arquivos e prompts estão registrados em `docs/ARTES-UCHIHA-V97.md`.
- Uma habilidade copiada preserva a foto, nome, descrição, tipo, custo e informações da técnica original. Sua moldura tem quatro kunais nos cantos e duas shurikens nas laterais, sem bloquear os botões.
- A confirmação de uma habilidade presenciada continua sendo do mestre, pelo botão **Registrar cópia**. Ativar Cópia Carmesim não inventa automaticamente uma técnica que o personagem não presenciou. Permanece a regra atual de uma cópia registrada, substituída quando o mestre escolhe outra.
- Evoluir de Dois para Três Tomoe mantém a cópia já registrada. Regredir abaixo de Dois Tomoe retira o acesso à cópia racial, sem apagar habilidades comuns do personagem.
- O despertar e a evolução na campanha principal continuam definidos pelo mestre. A atualização não evolui ninguém automaticamente.

## Regras que não foram inventadas

Custos, dano, alcance, resistência e recarga numérica dos novos poderes ainda não foram informados. Por isso, os cartões mostram **A definir pelo Mestre**, em vez de considerar todos os poderes gratuitos ou criar um gasto fictício. A duração de ativação registra o estado até o usuário desativar; não determina automaticamente o tempo narrativo do efeito.

Os bônus raciais atuais não foram modificados nem condicionados ao novo botão de Sharingan. Ativar/desativar registra o estado do poder e seus ícones; a ligação mecânica entre esses estados e bônus pode ser definida depois. Não foi adicionada defesa automática, dano automático, imunidade ou outra vantagem ao ativar Previsão, Susanoo, Kamui, Amaterasu ou Olho da Ilusão.

A arma mítica do Susanoo continua para definição do mestre, como combinado. Sanidade de Uchiha continua sem recuperação até a nova sessão autorizada pelo mestre.

## Conferência depois de publicar

1. Teste Uchiha base e depois Um Tomoe: somente o Sharingan deve surgir ao despertar.
2. Ative, atualize a página e confira se o estado continua salvo. Desative e confira a miniatura desaparecer.
3. Em Dois Tomoe, confira Olho da Ilusão e Cópia Carmesim como habilidades ativas, não passivas.
4. Registre uma cópia como mestre e confira os ornamentos sem perder a imagem original.
5. Em Três Tomoe, confira Previsão do Futuro e Cópia Aprimorada.
6. No Mangekyou, abra o menu e ative somente Kamui. Susanoo e Amaterasu devem continuar desligados.
7. Digite uma anotação sem salvar, ative um poder e confira se a guia e o rascunho permanecem.

Nenhuma dessas ativações precisa recarregar a página. O modo Marvel, as regras Ghoul V96 e a guia Mensagens V95 não foram substituídos.
